// Karaoké : on joue avec la partition, le micro écoute, et chaque note est jugée juste ou fausse.
import { ecouterMicro } from "./hauteur.js?v=28";
import { contexteAudio, Metronome, tempsParMesure } from "./lecteur.js?v=28";
import { DECALAGE_OCTAVE_SON } from "./notes.js?v=28";
import * as stats from "./stats-notes.js?v=28";

const ABCJS = window.ABCJS;
export const LATENCE_MS = 90; // retard du micro : le son entendu arrive un peu après
// Réglages indulgents : l'ocarina bouge un peu avec le souffle, et le micro a du retard.
export const TOLERANCE = 0.65; // en demi-tons : plus près de la bonne note que de ses voisines
const AVANCE_MS = 150; // on accepte une note jouée un peu en avance…
const RETARD_MS = 300; // … ou un peu en retard
const PART_JUSTE = 0.35; // juste sur au moins un tiers de la durée de la note…
const JUSTE_MAX_MS = 400; // … et 0,4 s suffit pour les notes longues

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
      await synth.init({ visualObj: this.visuel, options: { program: melodie.instrument, midiTranspose: DECALAGE_OCTAVE_SON + (this.visuel.transposition || 0), qpm, chordsOff: true } });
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
      this.attendues.push({ note: n, ev: e, debut: e.milliseconds - this.debutMs, fin: fin - this.debutMs, justes: 0, jouees: 0, jugee: false });
    });
    this.prochaine = 0;
    this.dernierT = undefined;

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
    const t = this.t0 ? performance.now() - this.t0 - LATENCE_MS : null;
    const attendue = t !== null ? this.noteA(t) : null;
    this.rappels.surEcoute?.(m, attendue?.note || null);
    if (t === null) return;
    const dt = this.dernierT === undefined ? 30 : Math.min(100, t - this.dernierT);
    this.dernierT = t;
    // Chaque note compte le temps passé sur sa hauteur, avec un peu de marge avant et après.
    if (m) {
      for (let i = this.prochaine; i < this.attendues.length; i++) {
        const a = this.attendues[i];
        if (t < a.debut - AVANCE_MS) break;
        if (t > a.fin + RETARD_MS) continue;
        if (t >= a.debut && t < a.fin) a.jouees++;
        if (Math.abs(m.midi - (a.note.midi + DECALAGE_OCTAVE_SON)) <= TOLERANCE) a.justes += dt;
      }
    }
    // Les notes dont le temps (avec la marge) est passé sont jugées.
    while (this.prochaine < this.attendues.length && this.attendues[this.prochaine].fin + RETARD_MS <= t) this.juger(this.attendues[this.prochaine++]);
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
    const besoin = Math.min(JUSTE_MAX_MS, (a.fin - a.debut) * PART_JUSTE);
    a.juste = a.justes >= besoin;
    a.silence = a.jouees === 0 && !a.juste;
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
      stats.enregistrer(this.attendues.map((a) => ({ midi: a.note.midi, juste: a.juste })));
      this.arreter();
      this.rappels.surFin?.({ justes, total, score: total ? Math.round((100 * justes) / total) : 0, notes: this.attendues });
    }, LATENCE_MS + RETARD_MS + 50);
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

// Karaoké simple : pas de tempo. On attend que chaque note soit jouée juste avant de passer
// à la suivante. Une note est « juste du premier coup » si aucune fausse note n'a été tenue avant.
const TENUE_JUSTE_MS = 150; // temps à tenir la bonne note pour la valider
const TENUE_FAUSSE_MS = 600; // une fausse note tenue aussi longtemps compte comme une erreur
const CREUX = 0.65; // note répétée : un creux de volume sous 65 % du maximum récent = coup de langue

export class KaraokeSimple {
  constructor(notes, { surCourante, surEcoute, surErreur, surJugement, surFin }) {
    this.toutes = notes;
    this.rappels = { surCourante, surEcoute, surErreur, surJugement, surFin };
    this.actif = false;
  }

  async demarrer({ boucle = null } = {}) {
    this.arreter();
    // On saute les silences et les notes liées (elles continuent la note d'avant).
    this.attendues = this.toutes
      .filter((n) => n.type === "note" && !n.lie && (!boucle || (n.mesure >= boucle.debut && n.mesure <= boucle.fin)))
      .map((note) => ({ note, erreurs: 0, juste: false }));
    if (!this.attendues.length) throw new Error("Aucune note à jouer.");
    this.i = 0;
    this.actif = true;
    this.reinitialiser();
    this.attenteRelache = false;
    this.hauteurPrecedente = null;
    this.recents = [];
    this.couper = await ecouterMicro(contexteAudio(), (m, volume, t) => this.mesureMicro(m, volume, t), { intervalle: 0 });
    if (!this.actif) return this.couper();
    this.rappels.surCourante?.(this.attendues[0], 0, this.attendues.length);
    return { nombre: this.attendues.length };
  }

  reinitialiser() {
    this.tenueJuste = 0;
    this.tenueFausse = 0;
    this.hauteurFausse = null;
    this.dernier = null;
  }

  mesureMicro(m, volume, t) {
    if (!this.actif || this.i >= this.attendues.length) return;
    const dt = this.dernier === null ? 30 : Math.min(100, t - this.dernier);
    this.dernier = t;
    const a = this.attendues[this.i];
    // Juste après une note validée, on l'entend encore un peu : ce n'est pas une erreur.
    // Et si la suivante est la même note, il faut d'abord la relâcher (coup de langue ou pause).
    // On garde le volume des 200 dernières ms : un coup de langue (« du ») fait un creux bref.
    this.recents = (this.recents || []).filter((r) => t - r.t <= 200);
    const maxRecent = this.recents.reduce((x, r) => Math.max(x, r.v), 0);
    this.recents.push({ t, v: volume });
    const creux = m === null || volume < maxRecent * CREUX;
    if (this.attenteRelache) {
      const memeNote = m && Math.abs(m.midi - this.hauteurPrecedente) <= 0.8;
      if (!m || !memeNote || creux) this.attenteRelache = false;
      else {
        // Toujours la note d'avant, sans coup de langue : on attend, sans compter d'erreur.
        this.rappels.surEcoute?.(m, this.attendues[this.i - 1].note);
        return;
      }
    }
    this.rappels.surEcoute?.(m, a.note);
    if (!m) {
      this.tenueJuste = this.tenueFausse = 0;
      return;
    }
    if (Math.abs(m.midi - (a.note.midi + DECALAGE_OCTAVE_SON)) <= TOLERANCE) {
      this.tenueJuste += dt;
      this.tenueFausse = 0;
      this.pic = Math.max(this.pic || 0, volume);
      if (this.tenueJuste >= TENUE_JUSTE_MS) this.valider(m, volume);
      return;
    }
    this.tenueJuste = 0;
    // On joue encore la note d'avant (on n'est pas encore passé à la suivante) : pas une erreur.
    if (this.hauteurPrecedente != null && Math.abs(m.midi - this.hauteurPrecedente) <= 0.5) {
      this.tenueFausse = 0;
      this.hauteurFausse = null;
      return;
    }
    const h = Math.round(m.midi);
    if (h !== this.hauteurFausse) {
      this.hauteurFausse = h;
      this.tenueFausse = 0;
      this.fauteComptee = false;
    }
    this.tenueFausse += dt;
    if (this.tenueFausse >= TENUE_FAUSSE_MS && !this.fauteComptee) {
      this.fauteComptee = true;
      a.erreurs++;
      this.rappels.surErreur?.(a, h - DECALAGE_OCTAVE_SON);
    }
  }

  valider(m, volume) {
    const a = this.attendues[this.i];
    a.juste = a.erreurs === 0;
    this.rappels.surJugement?.(a);
    this.hauteurPrecedente = m.midi;
    this.pic = volume;
    this.i++;
    const suivante = this.attendues[this.i];
    this.reinitialiser();
    this.attenteRelache = true;
    if (!suivante) return this.terminer();
    this.rappels.surCourante?.(suivante, this.i, this.attendues.length);
  }

  // Passe la note actuelle (elle compte comme ratée).
  passer() {
    if (!this.actif || this.i >= this.attendues.length) return;
    const a = this.attendues[this.i];
    a.erreurs = Math.max(1, a.erreurs);
    a.juste = false;
    a.passee = true;
    this.rappels.surJugement?.(a);
    this.i++;
    this.reinitialiser();
    this.attenteRelache = false;
    if (this.i >= this.attendues.length) return this.terminer();
    this.rappels.surCourante?.(this.attendues[this.i], this.i, this.attendues.length);
  }

  terminer() {
    const justes = this.attendues.filter((a) => a.juste).length;
    const total = this.attendues.length;
    const notes = this.attendues;
    stats.enregistrer(notes.map((a) => ({ midi: a.note.midi, juste: a.juste })));
    this.arreter();
    this.rappels.surFin?.({ justes, total, score: Math.round((100 * justes) / total), notes });
  }

  arreter() {
    this.actif = false;
    this.couper?.();
    this.couper = null;
  }
}
