// Écoute de la partition (abcjs) et métronome.
const ABCJS = window.ABCJS;

export const INSTRUMENTS = [
  { id: 79, nom: "Ocarina" },
  { id: 73, nom: "Flûte" },
  { id: 0, nom: "Piano" },
];

let contexte;
export function contexteAudio() {
  contexte ??= new (window.AudioContext || window.webkitAudioContext)();
  if (contexte.state === "suspended") contexte.resume();
  window.abcjsAudioContext = contexte;
  return contexte;
}

// Temps par mesure : 6/8, 9/8, 12/8 se comptent en temps pointés.
export function tempsParMesure({ num, den }) {
  return den === 8 && num % 3 === 0 && num > 3 ? num / 3 : num;
}

function motifBatterie(mes) {
  const n = tempsParMesure(mes);
  return "d".repeat(n) + " 76" + " 77".repeat(n - 1) + " 60" + " 30".repeat(n - 1);
}

export class Lecteur {
  constructor(visuel, { surNote, surFin }) {
    this.visuel = visuel;
    this.surNote = surNote;
    this.surFin = surFin;
    this.synth = null;
    this.minuteur = null;
  }

  // boucle : { debut, fin } en numéros de mesure (0 = première), ou null pour tout jouer.
  async jouer({ qpm, instrument, metronome, mesure, boucle = null }) {
    this.arreter();
    contexteAudio();
    const synth = new ABCJS.synth.CreateSynth();
    const options = { program: instrument, midiTranspose: 12 + (this.visuel.transposition || 0), qpm, chordsOff: true };
    const intro = metronome && !boucle;
    if (metronome) Object.assign(options, { drum: motifBatterie(mesure), drumBars: 1, drumIntro: intro ? 1 : 0 });
    await synth.init({ visualObj: this.visuel, options });
    await synth.prime();
    this.synth = synth;
    let debutMs = 0;
    let finMs = null;
    this.minuteur = new ABCJS.TimingCallbacks(this.visuel, {
      qpm,
      extraMeasuresAtBeginning: intro ? 1 : 0,
      eventCallback: (ev) => {
        if (!ev) {
          if (boucle) {
            this.recommencer(debutMs);
            return "continue";
          }
          this.surFin?.();
          return "continue";
        }
        if (boucle && finMs !== null && ev.milliseconds >= finMs - 5) {
          this.allerA(debutMs);
          return;
        }
        this.surNote?.(ev);
      },
    });
    if (boucle) {
      const evs = (this.minuteur.noteTimings || []).filter((e) => e.type === "event" && e.measureNumber !== undefined);
      const premier = evs.find((e) => e.measureNumber >= boucle.debut);
      const apres = evs.find((e) => e.measureNumber > boucle.fin);
      debutMs = premier ? premier.milliseconds : 0;
      finMs = apres ? apres.milliseconds : null;
    }
    synth.start();
    this.minuteur.start();
    if (debutMs > 0) this.allerA(debutMs);
  }

  allerA(ms) {
    const s = ms / 1000;
    this.synth?.seek(s, "seconds");
    this.minuteur?.setProgress(s, "seconds");
  }

  recommencer(ms) {
    if (!this.synth) return;
    this.synth.stop();
    this.minuteur.stop();
    this.synth.start();
    this.minuteur.start();
    this.allerA(ms);
  }

  arreter() {
    this.synth?.stop();
    this.minuteur?.stop();
    this.synth = null;
    this.minuteur = null;
  }
}

// Métronome seul, pour jouer soi-même : un clic par temps, le premier accentué.
export class Metronome {
  constructor(surTemps) {
    this.surTemps = surTemps;
    this.actif = false;
  }

  demarrer({ qpm, mesure }) {
    this.arreter();
    const ctx = contexteAudio();
    const compose = tempsParMesure(mesure) !== mesure.num;
    const tempsEnRonde = (compose ? 3 : 1) / mesure.den; // 1/4 = noire, 3/8 = noire pointée
    const dureeTemps = (tempsEnRonde / 0.25) * (60 / qpm);
    const n = tempsParMesure(mesure);
    this.actif = true;
    let prochain = ctx.currentTime + 0.1;
    let temps = 0;
    const planifier = () => {
      while (prochain < ctx.currentTime + 0.2) {
        this.clic(ctx, prochain, temps === 0);
        const t = temps;
        const delai = Math.max(0, (prochain - ctx.currentTime) * 1000);
        setTimeout(() => this.actif && this.surTemps?.(t, n), delai);
        prochain += dureeTemps;
        temps = (temps + 1) % n;
      }
    };
    planifier();
    this.intervalle = setInterval(planifier, 50);
  }

  clic(ctx, quand, fort) {
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.frequency.value = fort ? 1500 : 1000;
    vol.gain.setValueAtTime(fort ? 0.5 : 0.3, quand);
    vol.gain.exponentialRampToValueAtTime(0.001, quand + 0.05);
    osc.connect(vol).connect(ctx.destination);
    osc.start(quand);
    osc.stop(quand + 0.06);
  }

  arreter() {
    this.actif = false;
    clearInterval(this.intervalle);
    this.surTemps?.(-1, 0);
  }
}
