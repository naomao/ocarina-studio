import { el } from "../outils.js?v=11";
import * as stock from "../stockage.js?v=11";
import { champDossier } from "./dossier.js?v=11";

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

  function enregistrer() {
    if (!zone.value.trim()) {
      erreurs.textContent = "La partition est vide.";
      return;
    }
    const ids = texteFinal().map((abc) => stock.ajouter(abc, dossier.querySelector("input").value));
    location.hash = ids.length === 1 ? `#/chanson/${encodeURIComponent(ids[0])}` : "#/";
  }

  racine.replaceChildren(
    el(
      "section",
      {},
      el("p", {}, el("a", { href: "#/", text: "← Bibliothèque" })),
      el("h2", { text: "Ajouter une chanson" }),
      el("p", { class: "aide", text: "Colle une partition ABC, ou choisis un fichier .abc. L'aperçu s'affiche en dessous : écoute-la ensuite sur sa page pour vérifier." }),
      titre,
      dossier,
      zone,
      el("label", { class: "aide" }, "Ou un fichier : ", fichier),
      erreurs,
      apercu,
      el("button", { type: "button", class: "principal", text: "Enregistrer dans ma bibliothèque", onclick: enregistrer }),
    ),
  );
}
