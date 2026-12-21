// Cases de la grille sous la portée (dessin d'ocarina, nom de note, chiffre STL).
import { el } from "../outils.js?v=21";
import { solfege, lettre, chiffreStl, doigte, dansEtendue } from "../notation.js?v=21";
import { dessinOcarina } from "../dessin.js?v=21";

// Chiffre STL avec ses marques de durée : soulignés (croches), tirets (notes longues), point (pointée).
export function celluleStl(note) {
  const temps = note.duree / 0.25;
  const chiffre = note.type === "silence" ? { chiffre: "0", octave: 0 } : chiffreStl(note.midi, note.bemols);
  const span = el("span", { class: "chiffre" });
  span.append(el("span", { class: "point-dessus", text: chiffre.octave > 0 ? "•".repeat(chiffre.octave) : "" }));
  span.append(el("span", { class: "valeur", text: chiffre.chiffre }));
  span.append(el("span", { class: "point-dessous", text: chiffre.octave < 0 ? "•".repeat(-chiffre.octave) : "" }));
  let soulignes = 0;
  let suite = "";
  if (temps >= 1) {
    const entiers = Math.floor(temps + 1e-6);
    suite = " –".repeat(entiers - 1);
    if (temps - entiers >= 0.49) suite += " ·";
  } else {
    soulignes = temps > 0.4 ? 1 : 2;
    if ([0.75, 0.375].some((v) => Math.abs(temps - v) < 0.01)) suite = " ·";
  }
  span.classList.add(`souligne-${soulignes}`);
  return el("span", { class: "stl-note" }, span, suite ? el("span", { class: "duree", text: suite }) : null);
}

export function cellule(note, style) {
  const largeur = Math.max(0.5, note.duree / 0.25);
  const attrs = { class: "note", style: `flex-grow:${largeur}`, dataset: { sc: note.startChar } };
  if (note.type === "silence") {
    return el("div", { ...attrs, class: "note silence" },
      style === "stl" || style === "combine" ? celluleStl(note) : el("span", { class: "nom", text: "–" }),
    );
  }
  const hors = !dansEtendue(note.midi);
  if (hors) attrs.class += " hors-etendue";
  if (note.lie) attrs.class += " lie";
  const d = doigte(note.midi);
  const dessin = () => (d ? dessinOcarina(d.ouverts) : el("span", { class: "hors", text: "hors étendue" }));
  switch (style) {
    case "ocarina":
      return el("div", attrs, dessin(), el("span", { class: "nom petit", text: lettre(note.midi, note.bemols) }));
    case "lettres":
      return el("div", attrs, el("span", { class: "nom", text: lettre(note.midi, note.bemols) }));
    case "solfege":
      return el("div", attrs, el("span", { class: "nom", text: solfege(note.midi, note.bemols) }));
    case "stl":
      return el("div", attrs, celluleStl(note));
    default:
      return el("div", attrs, dessin(), el("span", { class: "nom petit", text: solfege(note.midi, note.bemols) }), celluleStl(note));
  }
}

