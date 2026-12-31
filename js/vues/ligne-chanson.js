// Une chanson sur une ligne : le titre à gauche, l'état et le niveau à droite.
import { el } from "../outils.js?v=39";
import * as stock from "../stockage.js?v=39";
import * as diff from "../difficulte.js?v=39";

export function ligne(c, detail = "", etat = null) {
  const statut = c.statut && c.statut !== "decouvrir" ? c.statut : "";
  const niveau = `niveau ${diff.niveau(c)}`;
  return el("a", { href: `#/chanson/${encodeURIComponent(c.id)}`, class: `ligne-chanson ${statut}` },
    el("span", { class: "titre" }, stock.titreDepuisAbc(c.abc), detail ? el("span", { class: "chemin", text: detail }) : null),
    el("span", { class: "etat" }, etat ?? [statut ? el("span", { class: "statut-ligne", text: stock.statut(c).nom.toLowerCase() }) : null, niveau]));
}
