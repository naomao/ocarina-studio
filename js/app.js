import { vueBibliotheque } from "./vues/bibliotheque.js?v=9";
import { vueAjouter } from "./vues/ajouter.js?v=9";
import { vueChanson } from "./vues/chanson.js?v=9";
import { vueDoigtes } from "./vues/doigtes.js?v=9";
import { vueJournal } from "./vues/journal.js?v=9";
import { vueDoublons } from "./vues/doublons.js?v=9";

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
  else if (page === "journal") nettoyer = vueJournal(racine) || nettoyer;
  else vueBibliotheque(racine);
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", router);
router();
