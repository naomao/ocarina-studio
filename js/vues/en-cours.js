import { el } from "../outils.js?v=39";
import * as stock from "../stockage.js?v=39";
import * as journal from "../journal.js?v=39";
import * as diff from "../difficulte.js?v=39";
import { ligne } from "./ligne-chanson.js?v=39";
import { bacCd } from "./bac-cd.js?v=39";
import * as chrono from "../chrono.js?v=39";

let derniere = ""; // la chanson laissée devant, pour la retrouver en revenant sur la page

// Accès rapide aux chansons « En cours », la plus récemment travaillée en premier.
export function vueEnCours(racine) {
  const stats = new Map(journal.parChanson().map((r) => [r.chanson, r]));
  const enCours = stock.toutes().filter((c) => c.statut === "en-cours");
  const actif = chrono.etat()?.chanson || "";
  // D'abord les chansons travaillées (la plus récente en haut), puis celles sans séance.
  enCours.sort((a, b) => (stats.get(b.id)?.derniere || "").localeCompare(stats.get(a.id)?.derniere || ""));

  if (!enCours.length) {
    racine.replaceChildren(
      el("h2", { text: "Chansons en cours" }),
      el("p", { class: "vide", text: "Aucune chanson en cours pour l'instant. Choisis « En cours » sur la page d'une chanson pour la retrouver ici." }),
    );
    return null;
  }

  const etat = (c) => (c.id === actif ? "chrono lancé" : `niveau ${diff.niveau(c)}`);
  const detail = (c) => {
    const s = stats.get(c.id);
    return s ? `Dernière fois : ${journal.texteJour(s.derniere).toLowerCase()} · ${journal.texteDuree(s.duree)} au total` : "Pas encore de séance enregistrée";
  };
  const ouvrir = (id) => (location.hash = `#/chanson/${encodeURIComponent(id)}`);

  const fiche = el("div", { class: "fiche-bac" });
  function montrer(i) {
    const c = enCours[i];
    derniere = c.id;
    // Un seul chrono à la fois : s'il tourne déjà pour une chanson, on y retourne au lieu d'effacer son temps.
    const boutonChrono = actif
      ? el("button", { type: "button", icone: "chrono", text: "Voir le chrono", onclick: () => ouvrir(actif) })
      : el("button", {
          type: "button", icone: "chrono", text: "Lancer le chrono",
          onclick: () => {
            chrono.demarrer(c.id);
            ouvrir(c.id);
          },
        });
    fiche.replaceChildren(
      el("h3", { class: "nom-bac", text: stock.titreDepuisAbc(c.abc).replace(/-(?=\S)/g, "-\u2060") }) /* « dirai-je » reste sur une ligne */,
      el("p", { class: "detail-bac" }, stats.has(c.id) ? [el("span", { class: "prefixe", text: "Dernière fois : " }), detail(c).replace("Dernière fois : ", "")] : detail(c)),
      el("div", { class: "actions-bac" },
        el("button", { type: "button", class: "principal", icone: "lecture", text: stats.has(c.id) ? "Reprendre" : "Commencer", onclick: () => ouvrir(c.id) }),
        boutonChrono),
    );
  }

  const depart = Math.max(0, enCours.findIndex((c) => c.id === derniere));
  const bac = bacCd(enCours.map((c) => ({ id: c.id, titre: stock.titreDepuisAbc(c.abc), etat: etat(c) })), {
    depart, surChoix: montrer, surOuvrir: (i) => ouvrir(enCours[i].id),
  });
  montrer(depart);

  const fleches = enCours.length > 1 && el("div", { class: "fleches-bac" },
    el("button", { type: "button", class: "rond", icone: "gauche", "aria-label": "CD précédent", onclick: () => bac.avancerDe(-1) }),
    el("button", { type: "button", class: "rond", icone: "droite", "aria-label": "CD suivant", onclick: () => bac.avancerDe(1) }));

  racine.replaceChildren(el("div", { class: "page-en-cours" },
    el("h2", { text: "Chansons en cours" }),
    bac.element,
    el("div", { class: "cote-bac" }, fiche, fleches),
    enCours.length > 1 && el("details", { class: "suite-bac" }, el("summary", { text: "Voir la liste" }),
      el("ul", { class: "liste-chansons" }, enCours.map((c) => el("li", {}, ligne(c, detail(c), etat(c)))))),
  ));
  return bac.nettoyer;
}

export function nombreEnCours() {
  return stock.toutes().filter((c) => c.statut === "en-cours").length;
}
