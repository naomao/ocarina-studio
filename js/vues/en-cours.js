import { el } from "../outils.js?v=33";
import * as stock from "../stockage.js?v=33";
import * as journal from "../journal.js?v=33";
import * as diff from "../difficulte.js?v=33";
import * as chrono from "../chrono.js?v=33";

// Accès rapide aux chansons « En cours », la plus récemment travaillée en premier.
export function vueEnCours(racine) {
  const stats = new Map(journal.parChanson().map((r) => [r.chanson, r]));
  const enCours = stock.toutes().filter((c) => c.statut === "en-cours");
  const chronoActif = chrono.etat()?.chanson || "";
  // D'abord les chansons travaillées (la plus récente en haut), puis celles sans séance.
  enCours.sort((a, b) => (stats.get(b.id)?.derniere || "").localeCompare(stats.get(a.id)?.derniere || ""));

  function carte(c) {
    const s = stats.get(c.id);
    const titre = stock.titreDepuisAbc(c.abc);
    return el("li", {}, el("a", { href: `#/chanson/${encodeURIComponent(c.id)}`, class: "carte-chanson" },
      el("span", { class: "titre" }, titre, c.id === chronoActif ? el("span", { class: "badge statut-en-cours", icone: "chrono", text: "chrono lancé" }) : null),
      el("span", { class: "etoiles", title: `Niveau ${diff.niveau(c)} sur 5`, text: diff.etoiles(diff.niveau(c)) }),
      el("span", { class: "derniere", text: s
        ? `Dernière fois : ${journal.texteJour(s.derniere).toLowerCase()} · ${journal.texteDuree(s.duree)} au total`
        : "Pas encore de séance enregistrée" }),
      c.dossier ? el("span", { class: "chemin", text: c.dossier.replaceAll("/", " › ") }) : null,
    ));
  }

  racine.replaceChildren(
    el("h2", { text: "Chansons en cours" }),
    enCours.length
      ? el("ul", { class: "liste-chansons" }, enCours.map(carte))
      : el("p", { class: "vide", text: "Aucune chanson en cours pour l'instant. Ouvre une chanson et appuie sur « En cours », ou lance le chrono : elle apparaîtra ici." }),
    el("p", { class: "aide-en-cours", text: "Astuce : quand tu maîtrises une chanson, passe-la en « Maîtrisée » dans sa page, elle quittera cette liste." }),
  );
}

export function nombreEnCours() {
  return stock.toutes().filter((c) => c.statut === "en-cours").length;
}
