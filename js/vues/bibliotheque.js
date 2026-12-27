import { el, telecharger } from "../outils.js?v=33";
import * as stock from "../stockage.js?v=33";
import { rendreGlissable } from "../glisser.js?v=33";
import * as journal from "../journal.js?v=33";
import { dessinOcarina } from "../dessin.js?v=33";
import * as diff from "../difficulte.js?v=33";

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

  function carte(c, avecDossier = false) {
    const titre = stock.titreDepuisAbc(c.abc);
    const lien = el(
      "a",
      { href: `#/chanson/${encodeURIComponent(c.id)}`, class: "carte-chanson" },
      el("span", { class: "titre" }, titre, c.statut && c.statut !== "decouvrir" ? el("span", { class: `badge statut-${c.statut}`, text: stock.statut(c).nom }) : null),
      el("span", { class: "compositeur", text: stock.compositeurDepuisAbc(c.abc) }),
      el("span", { class: "etoiles", title: `Niveau ${diff.niveau(c)} sur 5`, text: diff.etoiles(diff.niveau(c)) }),
      avecDossier && c.dossier ? el("span", { class: "chemin", text: c.dossier.replaceAll("/", " › ") }) : null,
    );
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

  // Couleur stable par nom de dossier (angle de teinte OKLCH), comme des émaux de céramique.
  const TEINTES = [230, 160, 45, 80, 195, 20, 125, 255];
  function teinte(nom) {
    let h = 0;
    for (const ch of nom) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return TEINTES[h % TEINTES.length];
  }

  function ocarinaDecor() {
    const dessin = dessinOcarina([]);
    dessin.removeAttribute("role");
    dessin.setAttribute("aria-hidden", "true");
    return dessin;
  }

  function caseDossier(nom, cheminComplet, nb) {
    return el(
      "li",
      {},
      el(
        "a",
        { href: lienDossier(cheminComplet), class: "case-dossier", style: `--teinte:${teinte(nom)}`, "data-cible": cheminComplet },
        ocarinaDecor(),
        el("span", { class: "nom", text: nom }),
        el("span", { class: "compte", text: `${nb} chanson${nb > 1 ? "s" : ""}` }),
      ),
    );
  }

  function filAriane() {
    const parties = chemin ? chemin.split("/") : [];
    return el(
      "div",
      { class: "fil", role: "navigation", "aria-label": "Dossiers" },
      el("a", { href: "#/", text: "Toutes", "data-cible": "" }),
      parties.map((p, i) => [
        el("span", { class: "sep", text: " › " }),
        i === parties.length - 1
          ? el("span", { class: "ici", text: p })
          : el("a", { href: lienDossier(parties.slice(0, i + 1).join("/")), text: p, "data-cible": parties.slice(0, i + 1).join("/") }),
      ]),
    );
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
          ? el("ul", { class: "liste-chansons" }, trier(trouvees).map((c) => carte(c, true)))
          : el("p", { class: "vide", text: "Aucune chanson trouvée." }),
      );
      return;
    }
    // Sous-dossiers directs du dossier courant, et chansons rangées ici.
    const prefixe = chemin ? chemin + "/" : "";
    const sousDossiers = new Map();
    const ici = [];
    for (const c of chansons) {
      const d = c.dossier || "";
      if (d === chemin) ici.push(c);
      else if (!chemin || d.startsWith(prefixe)) {
        const nom = d.slice(prefixe.length).split("/")[0];
        sousDossiers.set(nom, (sousDossiers.get(nom) || 0) + 1);
      }
    }
    const blocs = [];
    if (sousDossiers.size) {
      blocs.push(
        el("ul", { class: "grille-dossiers" },
          [...sousDossiers.entries()].sort((a, b) => a[0].localeCompare(b[0], "fr")).map(([nom, nb]) => caseDossier(nom, prefixe + nom, nb))),
      );
    }
    if (ici.length) {
      if (sousDossiers.size) blocs.push(el("h3", { class: "sous-titre", text: chemin ? "Dans ce dossier" : "Sans dossier", "data-cible": chemin }));
      blocs.push(el("ul", { class: "liste-chansons" }, trier(ici).map((c) => carte(c))));
    }
    if (!blocs.length) blocs.push(el("p", { class: "vide", text: "Ce dossier est vide." }));
    else if (ici.length && (sousDossiers.size || chemin)) {
      blocs.push(el("p", { class: "astuce", text: "Astuce : fais glisser une chanson sur une case de dossier (ou sur le chemin en haut) pour l'y ranger. Sur iPhone, appuie longtemps sur la chanson avant de la glisser." }));
    }
    liste.replaceChildren(...blocs);
  }
  recherche.addEventListener("input", afficher);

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
      chemin ? filAriane() : null,
      el("div", { class: "barre" },
        el("h2", { text: chemin ? chemin.split("/").pop() : "Ma bibliothèque" }),
        el("a", { href: "#/ajouter", class: "bouton principal", icone: "plus", text: "Ajouter une chanson" }),
      ),
      (() => {
        const n = stock.doublons().reduce((t, g) => t + g.length - 1, 0);
        return n && !chemin
          ? el("p", { class: "encart" }, `Tu as ${n} chanson${n > 1 ? "s" : ""} en double. `, el("a", { href: "#/doublons", text: "Voir et nettoyer" }))
          : null;
      })(),
      el("div", { class: "barre-recherche" }, recherche, tri),
      liste,
      el("div", { class: "sauvegarde" },
        el("h3", { text: "Sauvegarde" }),
        el("p", { class: "aide", text: "Tes chansons et ton journal sont gardés dans ce navigateur. Exporte-les de temps en temps pour ne rien perdre, ou pour les passer sur un autre appareil (les enregistrements audio restent sur l'appareil)." }),
        el("button", {
          type: "button",
          text: "Exporter chansons et journal",
          onclick: () => {
            const date = new Date().toISOString().slice(0, 10);
            telecharger(`ocarina-studio-${date}.json`, stock.exporter(journal.seances()));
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
