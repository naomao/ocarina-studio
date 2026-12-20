// Karaoké : on joue avec la partition, le micro écoute, et chaque note est jugée juste ou fausse.
import { ecouterMicro } from "./hauteur.js?v=14";
import { contexteAudio, Metronome, tempsParMesure } from "./lecteur.js?v=14";
import { DECALAGE_OCTAVE_SON } from "./notes.js?v=14";

const ABCJS = window.ABCJS;
export const LATENCE_MS = 90; // retard du micro : le son entendu arrive un peu après
const TOLERANCE = 0.5; // demi-ton : au-delà, la note est fausse
const PART_JUSTE = 0.5; // il faut être juste sur au moins la moitié de la note

// notes : liste des notes de la partition (celles de partition.mesures(), à plat, avec leur numéro de mesure).
export class Karaoke {
  constructor(visuel, notes, { surNote, surEcoute, surJugement, surFin }) {
    this.visuel = visuel;
    this.parSc = new Map(notes.map((n) => [n.startChar, n]));
    this.rappels = { surNote, surEcoute, surJugement, surFin };
    this.actif = false;
  }

  // options : { qpm, mesure, clic, melodie: { instrument } | null, boucle: { debut, fin } | null }
  async demarrer({ qpm, mesure, clic = true, melodie = null, boucle = null }) {
    this.arreter();
    const ctx = contexteAudio();
    this.actif = true;
    let synth = null;
    if (melodie) {
      synth = new ABCJS.synth.CreateSynth();
      await synth.init({ visualObj: this.visuel, options: { program: melodie.instrument, midiTranspose: DECALAGE_OCTAVE_SON, qpm, chordsOff: true } });
      await synth.prime();
      if (!this.actif) return;
    }
    this.synth = synth;
    this.couper = await ecouterMicro(ctx, (m) => this.mesureMicro(m));
    if (!this.actif) return this.couper();

    this.minuteur = new ABCJS.TimingCallbacks(this.visuel, {
      qpm,
      eventCallback: (ev) => {
        if (!ev || (this.finMs !== null && ev.milliseconds >= this.finMs - 5)) return this.terminer();
        this.rappels.surNote?.(ev);
      },
    });
    // Fenêtre de temps de chaque note à jouer.
    const evs = (this.minuteur.noteTimings || []).filter((e) => e.type === "event");
    const debut = boucle ? evs.find((e) => e.measureNumber >= boucle.debut) : evs[0];
    const apres = boucle ? evs.find((e) => e.measureNumber > boucle.fin) : null;
    this.debutMs = debut ? debut.milliseconds : 0;
    this.finMs = apres ? apres.milliseconds : null;
    const msParRonde = (4 * 60000) / qpm;
    this.attendues = [];
    evs.forEach((e, i) => {
      if (e.milliseconds < this.debutMs - 1 || (this.finMs !== null && e.milliseconds >= this.finMs - 1)) return;
      const n = this.parSc.get(e.startChar);
      if (!n || n.type !== "note") return;
      const fin = evs[i + 1]?.milliseconds ?? e.milliseconds + n.duree * msParRonde;
      this.attendues.push({ note: n, ev: e, debut: e.milliseconds - this.debutMs, fin: fin - this.debutMs, total: 0, justes: 0, jouees: 0, jugee: false });
    });
    this.prochaine = 0;

    // Une mesure de décompte au métronome, puis c'est parti.
    const metro = new Metronome(() => {});
    this.metro = metro;
    metro.demarrer({ qpm, mesure });
    const compose = tempsParMesure(mesure) !== mesure.num;
    const dureeTemps = ((compose ? 3 : 1) / mesure.den / 0.25) * (60000 / qpm);
    const decompte = 100 + tempsParMesure(mesure) * dureeTemps;
    this.attente = setTimeout(() => {
      if (!this.actif) return;
      if (!clic) metro.arreter();
      this.t0 = performance.now();
      synth?.start();
      this.minuteur.start();
      if (this.debutMs > 0) {
        synth?.seek(this.debutMs / 1000, "seconds");
        this.minuteur.setProgress(this.debutMs / 1000, "seconds");
      }
    }, decompte);
    return { decompte, nombre: this.attendues.length };
  }

  mesureMicro(m) {
    if (!this.actif) return;
    const attendue = this.t0 ? this.noteA(performance.now() - this.t0 - LATENCE_MS) : null;
    this.rappels.surEcoute?.(m, attendue?.note || null);
    if (!this.t0) return;
    const t = performance.now() - this.t0 - LATENCE_MS;
    if (attendue) {
      // On ignore le tout début de la note (le temps de poser les doigts).
      const attaque = Math.min(120, (attendue.fin - attendue.debut) * 0.25);
      if (t >= attendue.debut + attaque) {
        attendue.total++;
        if (m) {
          attendue.jouees++;
          if (Math.abs(m.midi - (attendue.note.midi + DECALAGE_OCTAVE_SON)) <= TOLERANCE) attendue.justes++;
        }
      }
    }
    // Les notes dont le temps est passé sont jugées.
    while (this.prochaine < this.attendues.length && this.attendues[this.prochaine].fin <= t) this.juger(this.attendues[this.prochaine++]);
  }

  noteA(t) {
    for (let i = this.prochaine; i < this.attendues.length; i++) {
      const a = this.attendues[i];
      if (t < a.debut) return null;
      if (t < a.fin) return a;
    }
    return null;
  }

  juger(a) {
    if (a.jugee) return;
    a.jugee = true;
    a.juste = a.total > 0 ? a.justes / a.total >= PART_JUSTE : false;
    a.silence = a.jouees === 0;
    this.rappels.surJugement?.(a);
  }

  terminer() {
    if (!this.actif || this.finissant) return;
    this.finissant = true;
    this.synth?.stop();
    this.minuteur?.stop();
    this.metro?.arreter();
    // On laisse au micro le temps d'entendre la dernière note.
    setTimeout(() => {
      this.attendues.forEach((a) => this.juger(a));
      const justes = this.attendues.filter((a) => a.juste).length;
      const total = this.attendues.length;
      this.arreter();
      this.rappels.surFin?.({ justes, total, score: total ? Math.round((100 * justes) / total) : 0, notes: this.attendues });
    }, LATENCE_MS + 150);
  }

  arreter() {
    this.actif = false;
    this.finissant = false;
    clearTimeout(this.attente);
    this.synth?.stop();
    this.minuteur?.stop();
    this.metro?.arreter();
    this.couper?.();
    this.couper = null;
    this.synth = this.minuteur = this.metro = null;
    this.t0 = null;
  }
}
