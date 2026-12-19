import { vueBibliotheque } from "./vues/bibliotheque.js?v=4";
import { vueAjouter } from "./vues/ajouter.js?v=4";
import { vueChanson } from "./vues/chanson.js?v=4";
import { vueDoigtes } from "./vues/doigtes.js?v=4";

const racine = document.querySelector("#contenu");
let nettoyer = () => {};

function router() {
  nettoyer();
  nettoyer = () => {};
  const chemin = location.hash.replace(/^#/, "") || "/";
  const [, page, param] = chemin.split("/");
  document.querySelectorAll(".entete nav a").forEach((a) => {
    const cible = a.getAttribute("href").replace(/^#\//, "");
    a.classList.toggle("actif", cible === (page || "") || (cible === "" && ["chanson", "dossier"].includes(page)));
  });
  if (page === "chanson" && param) nettoyer = vueChanson(racine, decodeURIComponent(param)) || nettoyer;
  else if (page === "dossier" && param) vueBibliotheque(racine, decodeURIComponent(param));
  else if (page === "ajouter") vueAjouter(racine);
  else if (page === "doigtes") vueDoigtes(racine);
  else vueBibliotheque(racine);
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", router);
router();
