import { vueBibliotheque } from "./vues/bibliotheque.js?v=29";
import { vueAjouter } from "./vues/ajouter.js?v=29";
import { vueChanson } from "./vues/chanson.js?v=29";
import { vueDoigtes } from "./vues/doigtes.js?v=29";
import { vueJournal } from "./vues/journal.js?v=29";
import { vueAccordeur } from "./vues/accordeur.js?v=29";
import { vueDoublons } from "./vues/doublons.js?v=29";
import { vueLecons, vueLecon } from "./vues/lecons.js?v=29";
import { vueEntrainement } from "./vues/entrainement.js?v=29";
import { vueSouffle } from "./vues/souffle.js?v=29";
import { vueReglages } from "./vues/reglages.js?v=29";
import * as synchro from "./synchro.js?v=29";
import { vueEnCours, nombreEnCours } from "./vues/en-cours.js?v=29";

const racine = document.querySelector("#contenu");
let nettoyer = () => {};

function router() {
  nettoyer();
  nettoyer = () => {};
  const chemin = location.hash.replace(/^#/, "") || "/";
  const [, page, param] = chemin.split("/");
  document.querySelectorAll(".entete nav a").forEach((a) => {
    const cible = a.getAttribute("href").replace(/^#\//, "");
    a.classList.toggle("actif", cible === (page || "") || (cible === "" && ["chanson", "dossier", "doublons"].includes(page)) || (cible === "lecons" && ["entrainement", "souffle"].includes(page)));
  });
  if (page === "chanson" && param) nettoyer = vueChanson(racine, decodeURIComponent(param)) || nettoyer;
  else if (page === "dossier" && param) vueBibliotheque(racine, decodeURIComponent(param));
  else if (page === "ajouter") nettoyer = vueAjouter(racine) || nettoyer;
  else if (page === "doigtes") nettoyer = vueDoigtes(racine) || nettoyer;
  else if (page === "doublons") vueDoublons(racine);
  else if (page === "en-cours") vueEnCours(racine);
  else if (page === "lecons" && param) nettoyer = vueLecon(racine, decodeURIComponent(param)) || nettoyer;
  else if (page === "lecons") vueLecons(racine);
  else if (page === "souffle") nettoyer = vueSouffle(racine) || nettoyer;
  else if (page === "entrainement") nettoyer = vueEntrainement(racine) || nettoyer;
  else if (page === "reglages") nettoyer = vueReglages(racine) || nettoyer;
  else if (page === "accordeur") nettoyer = vueAccordeur(racine) || nettoyer;
  else if (page === "journal") nettoyer = vueJournal(racine) || nettoyer;
  else vueBibliotheque(racine);
  majCompteur();
  window.scrollTo(0, 0);
}

// Petit nombre à côté de « En cours » dans le menu.
function majCompteur() {
  const badge = document.querySelector(".entete nav .compteur");
  if (!badge) return;
  const n = nombreEnCours();
  badge.textContent = n;
  badge.hidden = n === 0;
}
// Le statut se change sur la page d'une chanson : on remet le nombre à jour après chaque clic.
document.addEventListener("click", () => setTimeout(majCompteur, 0));

window.addEventListener("hashchange", router);
router();

// Synchro entre appareils : petit indicateur dans l'en-tête, et la page se met à jour
// quand des nouveautés arrivent (sauf si on est en train d'écrire).
const indicateur = document.querySelector(".etat-synchro");
window.addEventListener(synchro.EVENEMENT_ETAT, ({ detail }) => {
  indicateur.hidden = !synchro.active();
  indicateur.textContent = { "en-cours": "☁️ synchro…", ok: "☁️ ✓", erreur: "☁️ ⚠️" }[detail.etat] || "";
  indicateur.title = detail.etat === "erreur" ? detail.message : "Synchronisation";
});
window.addEventListener("ocarina-recu", () => {
  const actif = document.activeElement;
  if (actif && ["INPUT", "TEXTAREA", "SELECT"].includes(actif.tagName)) return;
  if ((location.hash || "").startsWith("#/reglages")) return majCompteur();
  router();
});
synchro.demarrerAuto();

// Appli installable et utilisable hors connexion.
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Service worker :", e));
}
