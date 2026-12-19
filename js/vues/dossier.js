import { el } from "../outils.js?v=10";
import * as stock from "../stockage.js?v=10";

// Champ texte avec la liste des dossiers existants ; "/" crée un sous-dossier.
export function champDossier(valeur = "") {
  const idListe = "dossiers-" + Math.random().toString(36).slice(2);
  const entree = el("input", {
    type: "text",
    class: "champ",
    list: idListe,
    placeholder: "Dossier, par exemple Zelda/Majora's Mask (laisser vide = sans dossier)",
    "aria-label": "Dossier",
  });
  entree.value = valeur;
  return el(
    "div",
    { class: "champ-dossier" },
    entree,
    el("datalist", { id: idListe }, stock.dossiers().map((d) => el("option", { value: d }))),
  );
}
