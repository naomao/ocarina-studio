import { el, telecharger } from "../outils.js";
import * as stock from "../stockage.js";

export function vueBibliotheque(racine) {
  const liste = el("ul", { class: "liste-chansons" });
  const recherche = el("input", {
    type: "search",
    placeholder: "Rechercher une chanson…",
    class: "recherche",
    "aria-label": "Rechercher une chanson",
  });
  const message = el("p", { class: "message", role: "status" });

  function afficher() {
    const filtre = recherche.value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    const chansons = stock.toutes().filter((c) =>
      (stock.titreDepuisAbc(c.abc) + " " + stock.compositeurDepuisAbc(c.abc))
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .includes(filtre),
    );
    liste.replaceChildren(
      ...chansons.map((c) =>
        el(
          "li",
          {},
          el(
            "a",
            { href: `#/chanson/${encodeURIComponent(c.id)}`, class: "carte-chanson" },
            el("span", { class: "titre", text: stock.titreDepuisAbc(c.abc) }),
            el("span", { class: "compositeur", text: stock.compositeurDepuisAbc(c.abc) }),
          ),
        ),
      ),
    );
    if (!chansons.length) liste.append(el("li", { class: "vide", text: "Aucune chanson trouvée." }));
  }
  recherche.addEventListener("input", afficher);

  const fichier = el("input", { type: "file", accept: ".json,application/json", hidden: true });
  fichier.addEventListener("change", async () => {
    const f = fichier.files[0];
    if (!f) return;
    try {
      const n = stock.importer(await f.text());
      message.textContent = n ? `${n} chanson${n > 1 ? "s" : ""} ajoutée${n > 1 ? "s" : ""}.` : "Rien de nouveau : ces chansons sont déjà là.";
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
