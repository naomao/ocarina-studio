import { vueBibliotheque } from "./vues/bibliotheque.js?v=39";
import { vueAjouter } from "./vues/ajouter.js?v=39";
import { vueChanson } from "./vues/chanson.js?v=39";
import { vueDoigtes } from "./vues/doigtes.js?v=39";
import { vueJournal } from "./vues/journal.js?v=39";
import { vueAccordeur } from "./vues/accordeur.js?v=39";
import { vueDoublons } from "./vues/doublons.js?v=39";
import { vueLecons, vueLecon } from "./vues/lecons.js?v=39";
import { vueEntrainement } from "./vues/entrainement.js?v=39";
import { vueSouffle } from "./vues/souffle.js?v=39";
import { vueEchauffement } from "./vues/echauffement.js?v=39";
import { vueReglages } from "./vues/reglages.js?v=39";
import * as synchro from "./synchro.js?v=39";
import { vueEnCours, nombreEnCours } from "./vues/en-cours.js?v=39";

import { ecrire } from "./outils.js?v=39";
import { icone } from "./icones.js?v=39";

const racine = document.querySelector("#contenu");
const boutonPlus = document.querySelector(".bouton-plus");
let nettoyer = () => {};

function router() {
  nettoyer();
  nettoyer = () => {};
  const chemin = location.hash.replace(/^#/, "") || "/";
  const [, page, param] = chemin.split("/");
  document.querySelectorAll(".entete nav a").forEach((a) => {
    const cible = a.getAttribute("href").replace(/^#\//, "");
    const actif = cible === (page || "") || (cible === "" && ["chanson", "dossier", "doublons"].includes(page)) || (cible === "lecons" && ["entrainement", "souffle", "echauffement"].includes(page));
    a.classList.toggle("actif", actif);
    if (actif) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (page === "chanson" && param) nettoyer = vueChanson(racine, decodeURIComponent(param)) || nettoyer;
  else if (page === "dossier" && param) nettoyer = vueBibliotheque(racine, decodeURIComponent(param)) || nettoyer;
  else if (page === "ajouter") nettoyer = vueAjouter(racine) || nettoyer;
  else if (page === "doigtes") nettoyer = vueDoigtes(racine) || nettoyer;
  else if (page === "doublons") vueDoublons(racine);
  else if (page === "en-cours") nettoyer = vueEnCours(racine) || nettoyer;
  else if (page === "lecons" && param) nettoyer = vueLecon(racine, decodeURIComponent(param)) || nettoyer;
  else if (page === "lecons") vueLecons(racine);
  else if (page === "souffle") nettoyer = vueSouffle(racine) || nettoyer;
  else if (page === "echauffement") nettoyer = vueEchauffement(racine) || nettoyer;
  else if (page === "entrainement") nettoyer = vueEntrainement(racine) || nettoyer;
  else if (page === "reglages") nettoyer = vueReglages(racine) || nettoyer;
  else if (page === "accordeur") nettoyer = vueAccordeur(racine) || nettoyer;
  else if (page === "journal") nettoyer = vueJournal(racine) || nettoyer;
  else nettoyer = vueBibliotheque(racine) || nettoyer;
  document.body.classList.toggle("avec-lueurs", page === "chanson"); // la page d'une chanson garde un reste de la couleur de son CD
  document.body.classList.toggle("avec-cd", !page || page === "dossier" || (page === "en-cours" && nombreEnCours() > 0)); // lueurs du fond plus fortes
  boutonPlus.classList.toggle("actif", !!document.querySelector("#menu-plus .actif"));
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

// Sur téléphone, le menu est une barre en bas ; « Plus » ouvre les autres pages.
document.querySelectorAll(".entete nav [data-icone]").forEach((e) => e.prepend(icone(e.dataset.icone)));
const menuPlus = document.querySelector("#menu-plus");
function ouvrirMenu(ouvert) {
  menuPlus.classList.toggle("ouvert", ouvert);
  boutonPlus.setAttribute("aria-expanded", String(ouvert));
}
boutonPlus.addEventListener("click", () => ouvrirMenu(!menuPlus.classList.contains("ouvert")));
document.addEventListener("click", (e) => {
  if (!e.target.closest(".bouton-plus")) ouvrirMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !menuPlus.classList.contains("ouvert")) return;
  ouvrirMenu(false);
  boutonPlus.focus();
});

// Petite apparition en douceur, seulement quand on change de page.
const profondeur = (hash) => hash.split("/").filter((x) => x && x !== "#").length + (/^#\/(souffle|entrainement|echauffement|doublons)/.test(hash) ? 1 : 0);
let avant = profondeur(location.hash);
function animerEntree() {
  const ici = profondeur(location.hash);
  racine.classList.remove("entree");
  racine.classList.toggle("avance", ici > avant);
  racine.classList.toggle("recule", ici < avant);
  avant = ici;
  void racine.offsetWidth; // relance l'animation
  racine.classList.add("entree");
}
racine.addEventListener("animationend", (e) => e.target === racine && racine.classList.remove("entree"));

window.addEventListener("hashchange", () => {
  router();
  animerEntree();
});
router();

// Synchro entre appareils : petit indicateur dans l'en-tête, et la page se met à jour
// quand des nouveautés arrivent (sauf si on est en train d'écrire).
const indicateur = document.querySelector(".etat-synchro");
window.addEventListener(synchro.EVENEMENT_ETAT, ({ detail }) => {
  indicateur.hidden = !synchro.active();
  const [texte, nomIcone] = { "en-cours": ["Synchro…", "actualiser"], ok: ["À jour", "coche"], erreur: ["Synchro en panne", "alerte"] }[detail.etat] || ["", ""];
  ecrire(indicateur, texte, nomIcone);
  indicateur.classList.toggle("panne", detail.etat === "erreur");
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
