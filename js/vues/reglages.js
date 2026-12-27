import { el, telecharger } from "../outils.js?v=34";
import * as stock from "../stockage.js?v=34";
import * as journal from "../journal.js?v=34";
import * as synchro from "../synchro.js?v=34";

const LIEN_CLE = "https://github.com/settings/tokens/new?scopes=gist&description=Ocarina%20Studio";
const FORMAT = new Intl.DateTimeFormat("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit" });

// Copie de sauvegarde : tout dans un fichier, ou l'inverse.
function blocSauvegarde() {
  const message = el("p", { class: "message", role: "status" });
  const fichier = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  fichier.addEventListener("change", async () => {
    const f = fichier.files[0];
    if (!f) return;
    try {
      const texte = await f.text();
      const { ajoutees: n, rangees: r, remplacees: m } = stock.importer(texte);
      const s = journal.importerSeances(JSON.parse(texte).journal);
      const morceaux = [];
      if (n) morceaux.push(`${n} chanson${n > 1 ? "s" : ""} ajoutée${n > 1 ? "s" : ""}`);
      if (m) morceaux.push(`${m} mise${m > 1 ? "s" : ""} à jour`);
      if (s) morceaux.push(`${s} séance${s > 1 ? "s" : ""} ajoutée${s > 1 ? "s" : ""} au journal`);
      if (r) morceaux.push(`${r} rangée${r > 1 ? "s" : ""} dans leur dossier`);
      message.textContent = morceaux.length ? morceaux.join(", ") + "." : "Rien de nouveau : ces chansons sont déjà là.";
    } catch (e) {
      message.textContent = "Import impossible : " + e.message;
    }
    fichier.value = "";
  });
  return el("div", { class: "reglages" },
    el("p", { text: "Tes chansons et ton journal sont gardés dans ce navigateur. Exporte-les de temps en temps pour ne rien perdre, ou pour les passer sur un autre appareil. Les enregistrements audio restent sur l'appareil." }),
    el("div", { class: "actions" },
      el("button", {
        type: "button",
        text: "Exporter chansons et journal",
        onclick: () => {
          const date = new Date().toISOString().slice(0, 10);
          telecharger(`ocarina-studio-${date}.json`, stock.exporter(journal.seances()));
        },
      }),
      el("button", { type: "button", text: "Importer un fichier", onclick: () => fichier.click() })),
    fichier,
    message);
}

export function vueReglages(racine) {
  const zone = el("div", { class: "reglages" });
  const message = el("p", { class: "message", role: "status" });

  function texteEtat() {
    const r = synchro.reglages();
    const e = synchro.etat();
    if (e.etat === "en-cours") return "Synchronisation…";
    if (e.etat === "erreur") return "Problème de synchro : " + e.message;
    return r?.derniere ? `✓ Dernière synchro : ${FORMAT.format(new Date(r.derniere))}` : "";
  }

  function afficher() {
    const r = synchro.reglages();
    if (r?.jeton) {
      zone.replaceChildren(
        el("p", {}, "Cet appareil est synchronisé avec le compte GitHub ", el("strong", { text: r.compte || "" }), "."),
        el("p", { class: "etat-synchro-detail", text: texteEtat() }),
        el("p", { class: "aide", text: "Tes chansons, leurs statuts, tes notes, ton niveau, tes séances et ton objectif se mettent à jour tout seuls sur tous tes appareils connectés. Les enregistrements audio restent sur l'appareil où tu les as faits." }),
        el("div", { class: "actions" },
          el("button", { type: "button", class: "principal", text: "Synchroniser maintenant", onclick: async () => {
            message.textContent = "";
            try {
              const { change } = await synchro.synchroniser();
              message.textContent = change ? "C'est à jour, avec les nouveautés de tes autres appareils." : "C'est à jour.";
            } catch (e) {
              message.textContent = e.message;
            }
            afficher();
          } }),
          el("button", { type: "button", text: "Arrêter la synchro sur cet appareil", onclick: () => {
            synchro.deconnecter();
            message.textContent = "Synchro arrêtée ici. Tes données restent sur cet appareil.";
            afficher();
          } }),
        ),
      );
      return;
    }
    const champ = el("input", { type: "password", class: "champ", placeholder: "Colle ta clé ici (elle commence par ghp_)", autocomplete: "off", "aria-label": "Clé GitHub" });
    const bouton = el("button", { type: "submit", class: "principal", text: "Connecter cet appareil" });
    zone.replaceChildren(
      el("p", { text: "Pour retrouver tes chansons et tes séances sur ton iPhone et ton Mac, Ocarina Studio peut les ranger dans un petit fichier privé de ton compte GitHub." }),
      el("ol", { class: "etapes" },
        el("li", {}, "Ouvre ", el("a", { href: LIEN_CLE, target: "_blank", rel: "noopener", text: "cette page GitHub" }), " (connecte-toi si besoin)."),
        el("li", { text: "Dans « Expiration », choisis « No expiration ». La case « gist » est déjà cochée : ne coche rien d'autre." }),
        el("li", { text: "Tout en bas, clique sur le bouton vert « Generate token », puis copie la clé qui s'affiche (ghp_…)." }),
        el("li", { text: "Colle-la ci-dessous et clique sur « Connecter cet appareil »." }),
        el("li", { text: "Garde la clé dans tes notes : tu la colleras aussi sur ton autre appareil, au même endroit." }),
      ),
      el("form", { class: "connexion", onsubmit: async (ev) => {
        ev.preventDefault();
        if (!champ.value.trim()) return;
        bouton.disabled = true;
        message.textContent = "Connexion…";
        try {
          const { change } = await synchro.connecter(champ.value);
          message.textContent = change ? "Connecté ! Les données de tes autres appareils sont arrivées." : "Connecté ! Tes données sont maintenant synchronisées.";
          afficher();
        } catch (e) {
          if (!synchro.active()) synchro.deconnecter();
          message.textContent = e.message;
          bouton.disabled = false;
          afficher();
        }
      } }, champ, bouton),
      el("p", { class: "aide", text: "Cette clé ne donne accès qu'à ce petit fichier (les « gists »), rien d'autre de ton compte. Elle reste sur cet appareil." }),
    );
  }

  const ecouter = () => {
    const d = zone.querySelector(".etat-synchro-detail");
    if (d) d.textContent = texteEtat();
  };
  window.addEventListener(synchro.EVENEMENT_ETAT, ecouter);
  racine.replaceChildren(el("h2", { text: "Réglages" }), el("h3", { text: "Synchroniser mes appareils" }), zone, message,
    el("h3", { text: "Sauvegarde" }), blocSauvegarde());
  afficher();
  return () => window.removeEventListener(synchro.EVENEMENT_ETAT, ecouter);
}
