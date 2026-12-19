import { el, telecharger } from "../outils.js?v=3";
import * as stock from "../stockage.js?v=3";

export function vueBibliotheque(racine) {
  const liste = el("div", { class: "bibliotheque" });
  const recherche = el("input", {
    type: "search",
    placeholder: "Rechercher une chanson…",
    class: "recherche",
    "aria-label": "Rechercher une chanson",
  });
  const message = el("p", { class: "message", role: "status" });

  const FERMES = "ocarina-studio.dossiers-fermes";
  const fermes = new Set(JSON.parse(localStorage.getItem(FERMES) || "[]"));

  const sansAccents = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  function carte(c, avecDossier = false) {
    return el(
      "li",
      {},
      el(
        "a",
        { href: `#/chanson/${encodeURIComponent(c.id)}`, class: "carte-chanson" },
        el("span", { class: "titre", text: stock.titreDepuisAbc(c.abc) }),
        el("span", { class: "compositeur", text: stock.compositeurDepuisAbc(c.abc) }),
        avecDossier && c.dossier ? el("span", { class: "chemin", text: "📁 " + c.dossier.replaceAll("/", " › ") }) : null,
      ),
    );
  }

  // Arbre : { nom, chemin, enfants: Map, chansons: [] }
  function arbre(chansons) {
    const racineArbre = { nom: "", chemin: "", enfants: new Map(), chansons: [] };
    for (const c of chansons) {
      let noeud = racineArbre;
      for (const partie of (c.dossier || "").split("/").filter(Boolean)) {
        const chemin = noeud.chemin ? `${noeud.chemin}/${partie}` : partie;
        if (!noeud.enfants.has(partie)) noeud.enfants.set(partie, { nom: partie, chemin, enfants: new Map(), chansons: [] });
        noeud = noeud.enfants.get(partie);
      }
      noeud.chansons.push(c);
    }
    return racineArbre;
  }

  const total = (n) => n.chansons.length + [...n.enfants.values()].reduce((s, e) => s + total(e), 0);

  function blocDossier(noeud) {
    const details = el(
      "details",
      { class: "dossier", open: !fermes.has(noeud.chemin) },
      el("summary", {}, el("span", { class: "nom-dossier", text: "📁 " + noeud.nom }), el("span", { class: "compte", text: ` ${total(noeud)}` })),
      [...noeud.enfants.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map(blocDossier),
      noeud.chansons.length ? el("ul", { class: "liste-chansons" }, noeud.chansons.map((c) => carte(c))) : null,
    );
    details.addEventListener("toggle", () => {
      details.open ? fermes.delete(noeud.chemin) : fermes.add(noeud.chemin);
      localStorage.setItem(FERMES, JSON.stringify([...fermes]));
    });
    return details;
  }

  function afficher() {
    const filtre = sansAccents(recherche.value.trim());
    const chansons = stock.toutes();
    if (filtre) {
      const trouvees = chansons.filter((c) =>
        sansAccents(`${stock.titreDepuisAbc(c.abc)} ${stock.compositeurDepuisAbc(c.abc)} ${c.dossier || ""}`).includes(filtre),
      );
      liste.replaceChildren(
        trouvees.length
          ? el("ul", { class: "liste-chansons" }, trouvees.map((c) => carte(c, true)))
          : el("p", { class: "vide", text: "Aucune chanson trouvée." }),
      );
      return;
    }
    const a = arbre(chansons);
    liste.replaceChildren(
      ...[...a.enfants.values()].sort((x, y) => x.nom.localeCompare(y.nom, "fr")).map(blocDossier),
      a.chansons.length
        ? el("div", { class: "sans-dossier" }, el("h3", { text: "Sans dossier" }), el("ul", { class: "liste-chansons" }, a.chansons.map((c) => carte(c))))
        : null,
    );
  }
  recherche.addEventListener("input", afficher);

  const fichier = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  fichier.addEventListener("change", async () => {
    const f = fichier.files[0];
    if (!f) return;
    try {
      const { ajoutees: n, rangees: r } = stock.importer(await f.text());
      const morceaux = [];
      if (n) morceaux.push(`${n} chanson${n > 1 ? "s" : ""} ajoutée${n > 1 ? "s" : ""}`);
      if (r) morceaux.push(`${r} rangée${r > 1 ? "s" : ""} dans leur dossier`);
      message.textContent = morceaux.length ? morceaux.join(", ") + "." : "Rien de nouveau : ces chansons sont déjà là.";
      afficher();
    } catch (e) {
      message.textContent = "Import impossible : " + e.message;
    }
    fichier.value = "";
  });

  racine.replaceChildren(
    el(
      "section",
      {},
      el("div", { class: "barre" },
        el("h2", { text: "Ma bibliothèque" }),
        el("a", { href: "#/ajouter", class: "bouton principal", text: "+ Ajouter une chanson" }),
      ),
      recherche,
      liste,
      el("div", { class: "sauvegarde" },
        el("h3", { text: "Sauvegarde" }),
        el("p", { class: "aide", text: "Tes chansons sont gardées dans ce navigateur. Exporte-les de temps en temps pour ne rien perdre, ou pour les passer sur un autre appareil." }),
        el("button", {
          type: "button",
          text: "Exporter mes chansons",
          onclick: () => {
            const date = new Date().toISOString().slice(0, 10);
            telecharger(`ocarina-studio-${date}.json`, stock.exporter());
          },
        }),
        el("button", { type: "button", text: "Importer un fichier", onclick: () => fichier.click() }),
        fichier,
        message,
      ),
    ),
  );
  afficher();
}
