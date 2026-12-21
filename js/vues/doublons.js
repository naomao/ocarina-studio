// Page « Doublons » : chansons qui ont le même titre dans le même dossier.
import { el } from "../outils.js?v=21";
import * as stock from "../stockage.js?v=21";
import * as journal from "../journal.js?v=21";

// Supprime les autres chansons du groupe, et rattache leurs séances à celle qu'on garde.
function garder(garde, groupe) {
  const autres = groupe.filter((c) => c.id !== garde.id).map((c) => c.id);
  for (const s of journal.seances()) if (autres.includes(s.chanson)) journal.modifierSeance(s.id, { chanson: garde.id });
  stock.garderSeulement(garde.id, autres);
}

function apercu(abc) {
  const corps = abc.split(/\r?\n/).filter((l) => !/^[A-Za-z]:/.test(l) && !l.startsWith("%")).join(" ").replace(/\s+/g, " ").trim();
  return corps.length > 60 ? corps.slice(0, 60) + "…" : corps;
}

export function vueDoublons(racine) {
  const message = el("p", { class: "message", role: "status" });

  function afficher() {
    const groupes = stock.doublons();
    const contenu = [];
    if (!groupes.length) {
      contenu.push(el("p", { class: "vide", text: "Aucun doublon : chaque chanson n'est là qu'une fois. 🎉" }));
    } else {
      contenu.push(
        el("p", { class: "aide", text: "Ces chansons ont le même titre dans le même dossier. Pour chacune, la version proposée en premier est la plus longue (ou celle où tu as déjà mis un statut ou des notes). Tes séances, ton statut et tes notes sont gardés." }),
        el("button", {
          type: "button",
          class: "principal",
          text: `Tout nettoyer : garder la version proposée (${groupes.length} chanson${groupes.length > 1 ? "s" : ""})`,
          onclick: () => {
            let n = 0;
            for (const g of groupes) {
              garder(g[0], g);
              n += g.length - 1;
            }
            message.textContent = `${n} doublon${n > 1 ? "s" : ""} supprimé${n > 1 ? "s" : ""}.`;
            afficher();
          },
        }),
      );
      for (const g of groupes) {
        contenu.push(
          el("div", { class: "groupe-doublons" },
            el("h3", {}, stock.titreDepuisAbc(g[0].abc), g[0].dossier ? el("span", { class: "detail", text: ` · ${g[0].dossier.replaceAll("/", " › ")}` }) : null),
            el("ul", {},
              g.map((c, i) =>
                el("li", { class: i === 0 ? "proposee" : "" },
                  el("div", { class: "infos-version" },
                    el("strong", { text: `${stock.nombreDeNotes(c.abc)} notes${i === 0 ? " · proposée" : ""}` }),
                    c.statut && c.statut !== "decouvrir" ? el("span", { class: `badge statut-${c.statut}`, text: stock.statut(c).nom }) : null,
                    el("code", { text: apercu(c.abc) }),
                  ),
                  el("a", { href: `#/chanson/${encodeURIComponent(c.id)}`, text: "Ouvrir" }),
                  el("button", {
                    type: "button",
                    text: "Garder celle-ci",
                    onclick: () => {
                      garder(c, g);
                      message.textContent = `« ${stock.titreDepuisAbc(c.abc)} » : une seule version gardée.`;
                      afficher();
                    },
                  }),
                ),
              ),
            ),
          ),
        );
      }
    }
    racine.replaceChildren(
      el("section", { class: "page-doublons" },
        el("p", {}, el("a", { href: "#/", text: "← Bibliothèque" })),
        el("h2", { text: "Chansons en double" }),
        message,
        ...contenu,
      ),
    );
  }
  afficher();
}
