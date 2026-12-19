import { el } from "../outils.js?v=11";
import { NOTES } from "../notes.js?v=11";
import { dessinOcarina } from "../dessin.js?v=11";
import { contexteAudio } from "../lecteur.js?v=11";

function jouerNote(midiEcrit) {
  const ctx = contexteAudio();
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.frequency.value = 440 * 2 ** ((midiEcrit + 12 - 69) / 12);
  const t = ctx.currentTime;
  vol.gain.setValueAtTime(0, t);
  vol.gain.linearRampToValueAtTime(0.3, t + 0.05);
  vol.gain.setValueAtTime(0.3, t + 1.1);
  vol.gain.linearRampToValueAtTime(0, t + 1.3);
  osc.connect(vol).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 1.35);
}

export function vueDoigtes(racine) {
  racine.replaceChildren(
    el(
      "section",
      {},
      el("h2", { text: "Les 21 doigtés" }),
      el("p", { class: "aide", text: "Rond noir = trou bouché, rond blanc = trou ouvert. L'accordeur affiche une octave au-dessus de la note écrite (Do grave = C5)." }),
      el(
        "ul",
        { class: "grille-doigtes" },
        NOTES.map((n) =>
          el(
            "li",
            { class: "carte" },
            el("div", { class: "tete" }, el("span", { class: "solfege", text: n.solfege }), el("span", { class: "stl", text: n.stl })),
            el("div", { class: "lettre", text: `${n.lettre} · ${n.id}` }),
            dessinOcarina(n.ouverts, { titre: `Doigté ${n.solfege} ${n.id}` }),
            n.remarque ? el("p", { class: "remarque", text: n.remarque }) : null,
            el("button", { type: "button", class: "ecouter", text: "▶ Écouter", onclick: () => jouerNote(n.midi) }),
          ),
        ),
      ),
    ),
  );
}
