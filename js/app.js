import { vueBibliotheque } from "./vues/bibliotheque.js";
import { vueAjouter } from "./vues/ajouter.js";
import { vueChanson } from "./vues/chanson.js";
import { vueDoigtes } from "./vues/doigtes.js";

const racine = document.querySelector("#contenu");
let nettoyer = () => {};

function router() {
  nettoyer();
  nettoyer = () => {};
  const chemin = location.hash.replace(/^#/, "") || "/";
  const [, page, param] = chemin.split("/");
  document.querySelectorAll("nav a").forEach((a) => {
    const cible = a.getAttribute("href").replace(/^#\//, "");
    a.classList.toggle("actif", cible === (page || "") || (cible === "" && page === "chanson"));
  });
  if (page === "chanson" && param) nettoyer = vueChanson(racine, decodeURIComponent(param)) || nettoyer;
  else if (page === "ajouter") vueAjouter(racine);
  else if (page === "doigtes") vueDoigtes(racine);
  else vueBibliotheque(racine);
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", router);
router();
