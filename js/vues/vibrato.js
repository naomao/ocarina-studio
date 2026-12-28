// Exercice de vibrato : faire onduler une note au rythme de la bulle, le micro dessine les vagues.
import { el, ecrire, preparerToile } from "../outils.js?v=38";
import { NOTES, DECALAGE_OCTAVE_SON } from "../notes.js?v=38";
import { dessinOcarina } from "../dessin.js?v=38";
import { contexteAudio } from "../lecteur.js?v=38";
import { ecouterMicro } from "../hauteur.js?v=38";
import { analyserVibrato } from "../vibrato.js?v=38";
import { REUSSITE } from "../progres-lecons.js?v=38";
import { texteNote } from "./cellules.js?v=38";
import { enTeteExercice } from "./lecons.js?v=38";

const NOTE_PERDUE_MS = 500;

// Fait entendre une note qui ondule, au rythme demandé.
function jouerVibrato(midi, periode, vagues) {
  const ctx = contexteAudio();
  const osc = ctx.createOscillator();
  const onde = ctx.createOscillator();
  const largeur = ctx.createGain();
  const vol = ctx.createGain();
  const t = ctx.currentTime;
  const duree = (vagues * periode) / 1000;
  osc.frequency.value = 440 * 2 ** ((midi + DECALAGE_OCTAVE_SON - 69) / 12);
  onde.frequency.value = 1000 / periode;
  largeur.gain.value = 25; // en cents
  vol.gain.setValueAtTime(0, t);
  vol.gain.linearRampToValueAtTime(0.3, t + 0.05);
  vol.gain.setValueAtTime(0.3, t + duree - 0.2);
  vol.gain.linearRampToValueAtTime(0, t + duree);
  onde.connect(largeur).connect(osc.detune);
  osc.connect(vol).connect(ctx.destination);
  for (const o of [osc, onde]) {
    o.start(t);
    o.stop(t + duree + 0.05);
  }
  return () => {
    for (const o of [osc, onde]) o.stop();
  };
}

export function exerciceVibrato(ex, { prendre, scoreInitial, surScore }) {
  const { titre, maj } = enTeteExercice(ex, scoreInitial);
  const n = NOTES.find((x) => x.midi === ex.midi);
  const nom = texteNote(n, n.solfege.split(" / ")[0]);
  const bulle = el("div", { class: "bulle-souffle", hidden: true }, el("span", { class: "phase", text: "hou-hou" }));
  const toile = el("canvas", { class: "acc-courbe", hidden: true });
  const direct = el("p", { class: "verif" });
  const resultat = el("p", { class: "kara-resultat", role: "status" });
  const bouton = el("button", { type: "button", class: "principal", icone: "micro", text: "Commencer" });
  const total = ex.ondes * ex.periode + ex.periode; // une vague de marge pour se lancer
  let actif = false;
  let couper = null;
  let couperSon = null;
  let points = [];

  function dessiner() {
    const { ctx, L, H } = preparerToile(toile);
    const x = (t) => (t / total) * L;
    ctx.strokeStyle = "rgba(243,236,221,0.18)";
    ctx.beginPath();
    for (let t = ex.periode; t < total; t += ex.periode) ctx.moveTo(x(t), 0), ctx.lineTo(x(t), H);
    ctx.stroke();
    if (!points.length) return;
    const milieu = points.reduce((s, p) => s + p.c, 0) / points.length;
    ctx.strokeStyle = "#e8d9bb";
    ctx.lineWidth = 3;
    ctx.beginPath();
    points.forEach((p, i) => {
      const y = H / 2 - (Math.max(-60, Math.min(60, p.c - milieu)) / 60) * (H / 2 - 8);
      i ? ctx.lineTo(x(p.t), y) : ctx.moveTo(x(p.t), y);
    });
    ctx.stroke();
  }

  function stop() {
    actif = false;
    couper?.();
    couper = null;
    couperSon?.();
    couperSon = null;
    bulle.hidden = true;
    bulle.classList.remove("vague");
    ecrire(bouton, "Commencer", "micro");
  }

  function terminer() {
    stop();
    const a = analyserVibrato(points, ex.periode);
    const score = Math.min(100, Math.round((100 * a.regulieres) / (ex.ondes - 1)));
    direct.textContent = "";
    if (!a.vagues) {
      resultat.textContent = "La note est restée droite : pousse un peu plus l'air sur chaque « hou ».";
      return;
    }
    const conseil = score >= REUSSITE ? "Exercice réussi ! 🎉"
      : a.periodeMoyenne > ex.periode * 1.2 ? "Tes vagues sont un peu lentes : suis la bulle."
      : a.periodeMoyenne && a.periodeMoyenne < ex.periode * 0.8 ? "Tes vagues sont un peu rapides : suis la bulle."
      : "Essaie de faire des vagues toutes pareilles, sans couper l'air.";
    const large = a.largeur > 90 ? " Elles sont très grandes : tu peux souffler plus doucement." : "";
    resultat.textContent = `${score} % de vagues régulières. ${conseil}${large}`;
    maj(surScore(score));
  }

  bouton.addEventListener("click", async () => {
    if (actif) return stop(), (direct.textContent = "");
    prendre(stop);
    actif = true;
    points = [];
    resultat.textContent = "";
    direct.className = "verif";
    direct.textContent = `Regarde la bulle, inspire, puis joue ${nom} en suivant ses vagues.`;
    ecrire(bouton, "Arrêter", "arret");
    bulle.style.setProperty("--duree", `${ex.periode / 2}ms`);
    bulle.hidden = false;
    bulle.classList.add("vague");
    toile.hidden = false;
    dessiner();
    const cible = ex.midi + DECALAGE_OCTAVE_SON;
    let debut = null;
    let derniere = 0;
    try {
      const fermer = await ecouterMicro(contexteAudio(), (m, volume, t) => {
        if (!actif) return;
        // Tolérance large : l'air qui pousse fait monter la note, c'est le but.
        const c = m ? (m.midi - cible) * 100 : null;
        if (c !== null && Math.abs(c) <= 90) {
          debut ??= t;
          derniere = t;
          points.push({ t: t - debut, c });
          direct.textContent = "Continue…";
          dessiner();
        } else if (debut === null && c !== null) {
          direct.textContent = "Ce n'est pas la bonne note : regarde le doigté.";
        }
        if (debut === null) return;
        if (t - debut >= total) terminer();
        else if (t - derniere > NOTE_PERDUE_MS) {
          stop();
          direct.textContent = "";
          resultat.textContent = "La note s'est arrêtée avant la fin : respire bien et recommence.";
        }
      }, { intervalle: 0 });
      // Arrêté pendant la demande d'autorisation du micro.
      if (actif) couper = fermer;
      else fermer();
    } catch (e) {
      stop();
      direct.textContent = "";
      resultat.textContent = e.name === "NotAllowedError" ? "Le micro est bloqué : autorise-le pour ce site." : "Impossible d'utiliser le micro.";
    }
  });

  const element = el("div", { class: "exercice tenue vibrato" }, titre,
    el("div", { class: "tenue-corps" },
      dessinOcarina(n.ouverts, { titre: `Doigté ${n.solfege}` }),
      el("div", {},
        el("p", { text: `Joue ${nom} et fais ${ex.ondes} vagues sans couper le son.` }),
        el("div", { class: "commandes" },
          el("button", { type: "button", icone: "lecture", text: "Écouter", onclick: () => {
            prendre(stop);
            couperSon = jouerVibrato(ex.midi, ex.periode, ex.ondes);
          } }), bouton),
        bulle, toile, direct, resultat)));
  return { element };
}
