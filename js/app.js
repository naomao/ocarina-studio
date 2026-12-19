import { vueBibliotheque } from "./vues/bibliotheque.js?v=11";
import { vueAjouter } from "./vues/ajouter.js?v=11";
import { vueChanson } from "./vues/chanson.js?v=11";
import { vueDoigtes } from "./vues/doigtes.js?v=11";
import { vueJournal } from "./vues/journal.js?v=11";
import { vueAccordeur } from "./vues/accordeur.js?v=11";
import { vueDoublons } from "./vues/doublons.js?v=11";
import { vueEnCours, nombreEnCours } from "./vues/en-cours.js?v=11";

const racine = document.querySelector("#contenu");
let nettoyer = () => {};

function router() {
  nettoyer();
  nettoyer = () => {};
  const chemin = location.hash.replace(/^#/, "") || "/";
  const [, page, param] = chemin.split("/");
  document.querySelectorAll(".entete nav a").forEach((a) => {
    const cible = a.getAttribute("href").replace(/^#\//, "");
    a.classList.toggle("actif", cible === (page || "") || (cible === "" && ["chanson", "dossier", "doublons"].includes(page)));
  });
  if (page === "chanson" && param) nettoyer = vueChanson(racine, decodeURIComponent(param)) || nettoyer;
  else if (page === "dossier" && param) vueBibliotheque(racine, decodeURIComponent(param));
  else if (page === "ajouter") vueAjouter(racine);
  else if (page === "doigtes") vueDoigtes(racine);
  else if (page === "doublons") vueDoublons(racine);
  else if (page === "en-cours") vueEnCours(racine);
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

// Appli installable et utilisable hors connexion.
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Service worker :", e));
}
