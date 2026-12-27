import { el } from "../outils.js?v=34";
import * as stock from "../stockage.js?v=34";
import * as journal from "../journal.js?v=34";
import * as diff from "../difficulte.js?v=34";
import { ligne } from "./ligne-chanson.js?v=34";
import * as chrono from "../chrono.js?v=34";

// Accès rapide aux chansons « En cours », la plus récemment travaillée en premier.
export function vueEnCours(racine) {
  const stats = new Map(journal.parChanson().map((r) => [r.chanson, r]));
  const enCours = stock.toutes().filter((c) => c.statut === "en-cours");
  const chronoActif = chrono.etat()?.chanson || "";
  // D'abord les chansons travaillées (la plus récente en haut), puis celles sans séance.
  enCours.sort((a, b) => (stats.get(b.id)?.derniere || "").localeCompare(stats.get(a.id)?.derniere || ""));

  function carte(c) {
    const s = stats.get(c.id);
    const detail = s
      ? `Dernière fois : ${journal.texteJour(s.derniere).toLowerCase()} · ${journal.texteDuree(s.duree)} au total`
      : "Pas encore de séance enregistrée";
    return el("li", {}, ligne(c, detail, c.id === chronoActif ? "chrono lancé" : `niveau ${diff.niveau(c)}`));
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
