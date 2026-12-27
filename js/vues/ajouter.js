import { el } from "../outils.js?v=35";
import * as stock from "../stockage.js?v=35";
import { champDossier } from "./dossier.js?v=35";
import { editeurClavier } from "./clavier.js?v=35";

export function vueAjouter(racine) {
  const titre = el("input", { type: "text", placeholder: "Titre (si l'ABC n'en a pas)", class: "champ" });
  const dossier = champDossier();
  const zone = el("textarea", {
    class: "zone-abc",
    rows: 12,
    spellcheck: "false",
    placeholder: "Colle ici une partition au format ABC (par exemple depuis abcnotation.com).",
  });
  const apercu = el("div", { class: "apercu" });
  const erreurs = el("p", { class: "message", role: "status" });

  function texteFinal() {
    return stock.separerMorceaux(zone.value).map((m) => stock.completerAbc(m, titre.value.trim()));
  }

  function majApercu() {
    erreurs.textContent = "";
    if (!zone.value.trim()) {
      apercu.replaceChildren();
      return;
    }
    const morceaux = texteFinal();
    const [visuel] = window.ABCJS.renderAbc(apercu, morceaux[0], { responsive: "resize" });
    const avert = visuel?.warnings || [];
    const plus = morceaux.length > 1 ? `${morceaux.length} morceaux détectés (aperçu du premier). ` : "";
    erreurs.textContent = plus + (avert.length ? `${avert.length} problème(s) de lecture : vérifie la partition.` : "");
  }
  zone.addEventListener("input", majApercu);
  titre.addEventListener("input", majApercu);

  const fichier = el("input", { type: "file", accept: ".abc,.txt,text/plain" });
  fichier.addEventListener("change", async () => {
    if (fichier.files[0]) {
      zone.value = await fichier.files[0].text();
      majApercu();
    }
  });

  const MODE = "ocarina-studio.mode-ajout";
  let mode = localStorage.getItem(MODE) || "clavier";
  const editeur = editeurClavier({ titre: () => titre.value.trim(), dossier });
  const partieAbc = el("div", {});
  const onglets = el("div", { class: "onglets" });
  function afficherMode() {
    localStorage.setItem(MODE, mode);
    onglets.replaceChildren(...[["clavier", "Clavier d'ocarina", "note"], ["abc", "Texte ABC", "texte"]].map(([id, nom, ic]) =>
      el("button", { type: "button", class: `onglet${id === mode ? " actif" : ""}`, icone: ic, text: nom, onclick: () => { mode = id; afficherMode(); } })));
    editeur.element.hidden = mode !== "clavier";
    partieAbc.hidden = mode !== "abc";
    titre.placeholder = mode === "clavier" ? "Titre de la chanson" : "Titre (si l'ABC n'en a pas)";
    if (mode !== "clavier") editeur.arreter();
  }

  function enregistrer() {
    if (mode === "clavier") {
      if (editeur.vide()) {
        erreurs.textContent = "Ajoute d'abord quelques notes.";
        return;
      }
      if (!titre.value.trim()) {
        erreurs.textContent = "Donne un titre à ta chanson.";
        titre.focus();
        return;
      }
      editeur.arreter();
      const id = stock.ajouter(editeur.abc(), dossier.querySelector("input").value);
      editeur.viderBrouillon();
      location.hash = `#/chanson/${encodeURIComponent(id)}`;
      return;
    }
    if (!zone.value.trim()) {
      erreurs.textContent = "La partition est vide.";
      return;
    }
    const ids = texteFinal().map((abc) => stock.ajouter(abc, dossier.querySelector("input").value));
    location.hash = ids.length === 1 ? `#/chanson/${encodeURIComponent(ids[0])}` : "#/";
  }

  partieAbc.append(
    el("p", { class: "aide", text: "Colle une partition ABC, ou choisis un fichier .abc. L'aperçu s'affiche en dessous : écoute-la ensuite sur sa page pour vérifier." }),
    zone,
    el("label", { class: "aide" }, "Ou un fichier : ", fichier),
    apercu,
  );
  racine.replaceChildren(
    el(
      "section",
      {},
      el("p", {}, el("a", { href: "#/", text: "← Bibliothèque" })),
      el("h2", { text: "Ajouter une chanson" }),
      onglets,
      titre,
      dossier,
      editeur.element,
      el("div", {}, partieAbc),
      erreurs,
      el("button", { type: "button", class: "principal grand", text: "Enregistrer dans ma bibliothèque", onclick: enregistrer }),
    ),
  );
  afficherMode();
  return () => editeur.arreter();
}
