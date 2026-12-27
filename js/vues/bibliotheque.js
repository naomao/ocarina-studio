import { el } from "../outils.js?v=34";
import * as stock from "../stockage.js?v=34";
import { rendreGlissable } from "../glisser.js?v=34";
import { ligne } from "./ligne-chanson.js?v=34";
import { defileCd } from "./defile-cd.js?v=34";
import * as diff from "../difficulte.js?v=34";

// Le dernier CD regardé, pour le retrouver au retour d'une chanson.
const CLE_CD = "ocarina-studio.cd";

export function vueBibliotheque(racine, chemin = "") {
  const liste = el("div", { class: "bibliotheque" });
  const recherche = el("input", {
    type: "search",
    placeholder: "Rechercher…",
    class: "recherche",
    "aria-label": "Rechercher une chanson",
  });
  const message = el("p", { class: "message", role: "status" });
  const CLE_TRI = "ocarina-studio.tri";
  const tri = el("select", { "aria-label": "Trier les chansons", class: "tri" },
    [["titre", "Trier par titre"], ["niveau", "Trier par niveau"], ["statut", "Trier par statut"]].map(([v, t]) =>
      el("option", { value: v, text: t, selected: (localStorage.getItem(CLE_TRI) || "titre") === v })));
  tri.addEventListener("change", () => {
    localStorage.setItem(CLE_TRI, tri.value);
    afficher();
  });
  const ORDRE_STATUT = { "en-cours": 0, decouvrir: 1, maitrisee: 2 };
  function trier(liste) {
    if (tri.value === "niveau") return [...liste].sort((a, b) => diff.niveau(a) - diff.niveau(b) || diff.analyser(a.abc).score - diff.analyser(b.abc).score);
    if (tri.value === "statut") return [...liste].sort((a, b) => ORDRE_STATUT[stock.statut(a).id] - ORDRE_STATUT[stock.statut(b).id]);
    return liste;
  }

  const sansAccents = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const lienDossier = (c) => (c ? `#/dossier/${encodeURIComponent(c)}` : "#/");

  function ligneChanson(c, avecDossier = false) {
    const titre = stock.titreDepuisAbc(c.abc);
    const lien = ligne(c, avecDossier && c.dossier ? c.dossier.replaceAll("/", " › ") : "");
    rendreGlissable(lien, {
      etiquette: titre,
      auDepot(dossier) {
        if ((c.dossier || "") === dossier) return;
        stock.deplacer(c.id, dossier);
        message.textContent = `« ${titre} » rangée dans ${dossier ? dossier.replaceAll("/", " › ") : "Sans dossier"}.`;
        afficher();
      },
    });
    return el("li", {}, lien);
  }

  // Un CD par dossier. Un petit sous-dossier (moins de 3 chansons) rejoint le CD de son dossier parent.
  function categories(chansons) {
    const parChemin = new Map();
    for (const c of chansons) {
      const d = c.dossier || "";
      if (!parChemin.has(d)) parChemin.set(d, []);
      parChemin.get(d).push(c);
    }
    const profondeur = (d) => d.split("/").length;
    for (const d of [...parChemin.keys()].sort((a, b) => profondeur(b) - profondeur(a))) {
      if (!d.includes("/") || parChemin.get(d).length >= 3) continue;
      const parent = d.slice(0, d.lastIndexOf("/"));
      parChemin.set(parent, [...(parChemin.get(parent) || []), ...parChemin.get(d)]);
      parChemin.delete(d);
    }
    return [...parChemin.entries()]
      .map(([c, l]) => ({ chemin: c, nom: c ? c.split("/").pop() : "Sans dossier", chansons: l }))
      .sort((a, b) => !a.chemin - !b.chemin || a.nom.localeCompare(b.nom, "fr"));
  }

  // Le CD demandé dans l'adresse, sinon celui de la dernière visite, sinon celui du milieu.
  function indexDepart(cats, voulu, secours) {
    if (voulu !== null) {
      const exact = cats.findIndex((c) => c.chemin === voulu);
      if (exact >= 0) return exact;
      const proche = cats.findIndex((c) => c.chansons.some((x) => (x.dossier || "") === voulu) || (voulu && c.chemin.startsWith(voulu + "/")));
      if (proche >= 0) return proche;
    }
    return Math.min(secours ?? Math.floor((cats.length - 1) / 2), cats.length - 1);
  }

  let cats = [];
  let actuel = 0;
  let cd = null;
  const nomCd = el("h3", { class: "nom-cd" });
  const compteCd = el("p", { class: "compte-cd" });
  const chansonsCd = el("ul", { class: "liste-chansons" });
  const contenuCd = el("div", { class: "contenu-cd" },
    el("div", { class: "tete-cd" }, nomCd, compteCd, tri),
    chansonsCd,
    el("p", { class: "astuce", text: "Pour ranger une chanson ailleurs, fais-la glisser sur un autre CD. Sur iPhone, appuie longtemps dessus avant de la glisser." }));

  function remplirCd() {
    const c = cats[actuel];
    const n = c.chansons.length;
    nomCd.textContent = c.nom;
    compteCd.textContent = `${n} chanson${n > 1 ? "s" : ""}, ${actuel + 1} / ${cats.length}`;
    chansonsCd.replaceChildren(...trier(c.chansons).map((x) => ligneChanson(x, (x.dossier || "") !== c.chemin)));
  }

  function memoriser() {
    sessionStorage.setItem(CLE_CD, cats[actuel].chemin);
    try {
      history.replaceState(null, "", lienDossier(cats[actuel].chemin));
    } catch {} // Safari refuse au-delà de 100 changements d'adresse en 30 secondes
  }

  function choisir(i) {
    actuel = i;
    memoriser();
    remplirCd();
    contenuCd.classList.remove("change");
    void contenuCd.offsetWidth; // relance l'apparition
    contenuCd.classList.add("change");
  }

  function afficher() {
    const chansons = stock.toutes();
    const filtre = sansAccents(recherche.value.trim());
    cd?.nettoyer();
    cd = null;
    if (filtre) {
      const trouvees = chansons.filter((c) =>
        sansAccents(`${stock.titreDepuisAbc(c.abc)} ${stock.compositeurDepuisAbc(c.abc)} ${c.dossier || ""}`).includes(filtre),
      );
      liste.replaceChildren(
        trouvees.length
          ? el("ul", { class: "liste-chansons" }, trier(trouvees).map((c) => ligneChanson(c, true)))
          : el("p", { class: "vide", text: "Aucune chanson trouvée." }),
      );
      return;
    }
    if (!chansons.length) {
      liste.replaceChildren(el("p", { class: "vide", text: "Ta bibliothèque est vide. Ajoute une première chanson pour commencer." }));
      return;
    }
    const avant = cats[actuel]?.chemin;
    const voulu = avant ?? (chemin || sessionStorage.getItem(CLE_CD));
    const secours = cats.length ? actuel : null; // CD vidé de sa dernière chanson : on passe à son voisin
    cats = categories(chansons);
    actuel = indexDepart(cats, voulu, secours);
    if (avant !== undefined && cats[actuel].chemin !== avant) memoriser();
    cd = defileCd(cats, { depart: actuel, surChoix: choisir });
    remplirCd();
    liste.replaceChildren(cd.element, contenuCd);
  }
  recherche.addEventListener("input", afficher);

  const zoneRecherche = el("div", { class: "barre-recherche", hidden: true }, recherche);
  const boutonRecherche = el("button", {
    type: "button", class: "rond", icone: "loupe", "aria-label": "Rechercher une chanson", "aria-expanded": "false",
    onclick: () => {
      zoneRecherche.hidden = !zoneRecherche.hidden;
      boutonRecherche.setAttribute("aria-expanded", String(!zoneRecherche.hidden));
      if (!zoneRecherche.hidden) return recherche.focus();
      if (!recherche.value) return;
      recherche.value = "";
      afficher();
    },
  });

  const enDouble = stock.doublons().reduce((t, g) => t + g.length - 1, 0);
  racine.replaceChildren(
    el(
      "section",
      { class: "page-bibliotheque" },
      el("div", { class: "barre" },
        el("h2", { text: "Ma bibliothèque" }),
        el("div", { class: "actions" },
          boutonRecherche,
          el("a", { href: "#/ajouter", class: "bouton", icone: "plus", text: "Ajouter" })),
      ),
      enDouble && !chemin
        ? el("p", { class: "encart" }, `Tu as ${enDouble} chanson${enDouble > 1 ? "s" : ""} en double. `, el("a", { href: "#/doublons", text: "Voir et nettoyer" }))
        : null,
      zoneRecherche,
      message,
      liste,
    ),
  );
  afficher();
  return () => cd?.nettoyer();
}
