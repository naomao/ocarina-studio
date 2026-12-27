// Page « Journal » : séances, progrès de la semaine, série de jours, chansons les plus travaillées.
import { el, boutonConfirmation } from "../outils.js?v=34";
import * as stock from "../stockage.js?v=34";
import * as journal from "../journal.js?v=34";
import * as chrono from "../chrono.js?v=34";
import { icone } from "../icones.js?v=34";
import * as diff from "../difficulte.js?v=34";

const OBJECTIFS = [15, 30, 60, 90, 120, 180, 240, 300];

export function vueJournal(racine) {
  let minuteur = null;

  function titreDe(id) {
    const c = stock.trouver(id);
    return c ? stock.titreDepuisAbc(c.abc) : "Chanson supprimée";
  }
  function lienChanson(id) {
    return id && stock.trouver(id)
      ? el("a", { href: `#/chanson/${encodeURIComponent(id)}`, text: titreDe(id) })
      : el("span", { text: id ? titreDe(id) : "Entraînement libre" });
  }

  function enCours() {
    const e = chrono.etat();
    if (!e) return null;
    const temps = el("strong", { text: journal.texteChrono(chrono.secondes(e)) });
    if (e.depuis) minuteur = setInterval(() => (temps.textContent = journal.texteChrono(chrono.secondes())), 1000);
    return el("p", { class: "encart" },
      icone("chrono"), `Séance en cours${e.depuis ? "" : " (en pause)"} : `, lienChanson(e.chanson), " · ", temps,
      " · ", el("a", { href: `#/chanson/${encodeURIComponent(e.chanson)}`, text: "la terminer" }));
  }

  function cartes(liste) {
    const objectif = journal.objectifMinutes();
    const semaine = journal.minutesSemaine(liste);
    const choix = el("select", { "aria-label": "Objectif de la semaine" },
      OBJECTIFS.map((m) => el("option", { value: m, text: journal.texteDuree(m * 60), selected: m === objectif })));
    choix.addEventListener("change", () => {
      journal.changerObjectif(+choix.value);
      afficher();
    });
    const pourcent = Math.min(100, Math.round((semaine / objectif) * 100));
    const serie = journal.serie(liste);
    const total = liste.reduce((t, s) => t + s.duree, 0);
    const maitrisees = stock.toutes().filter((c) => c.statut === "maitrisee").length;
    return el("div", { class: "cartes-stats" },
      el("div", { class: "stat large" },
        el("span", { class: "etiquette", text: "Cette semaine" }),
        el("span", { class: "valeur", text: journal.texteDuree(semaine * 60) }),
        el("div", { class: "barre-progres", role: "progressbar", "aria-valuenow": pourcent, "aria-valuemin": 0, "aria-valuemax": 100 },
          el("span", { style: `width:${pourcent}%` })),
        el("span", { class: "detail" }, pourcent >= 100 ? "Objectif atteint ! Objectif : " : `${pourcent} % de l'objectif : `, choix),
      ),
      el("div", { class: "stat" },
        el("span", { class: "etiquette", text: "Série" }),
        el("span", { class: "valeur", text: `${serie} jour${serie > 1 ? "s" : ""}` }),
        el("span", { class: "detail", text: serie ? "d'affilée" : "Joue aujourd'hui pour la lancer" }),
      ),
      el("div", { class: "stat" },
        el("span", { class: "etiquette", text: "Au total" }),
        el("span", { class: "valeur", text: journal.texteDuree(total) }),
        el("span", { class: "detail", text: `${liste.length} séance${liste.length > 1 ? "s" : ""}` }),
      ),
      el("div", { class: "stat" },
        el("span", { class: "etiquette", text: "Maîtrisées" }),
        el("span", { class: "valeur", text: String(maitrisees) }),
        el("span", { class: "detail", text: `chanson${maitrisees > 1 ? "s" : ""}` }),
      ),
    );
  }

  function semaineGraphique(liste) {
    const jours = journal.septDerniersJours(liste);
    const max = Math.max(15, ...jours.map((j) => j.minutes));
    return el("div", { class: "graphique-jours", role: "img", "aria-label": "Minutes jouées ces 7 derniers jours" },
      jours.map((j) =>
        el("div", { class: "jour" },
          el("span", { class: "minutes", text: j.minutes ? `${Math.round(j.minutes)}` : "" }),
          el("div", { class: "colonne" }, el("span", { style: `height:${(j.minutes / max) * 100}%` })),
          el("span", { class: "nom", text: j.date.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "") }),
        ),
      ));
  }

  function conseil() {
    const r = diff.recommandation();
    if (!r) return null;
    return el("p", { class: "conseil" },
      icone("cible"), "Chanson conseillée pour la suite : ",
      el("a", { href: `#/chanson/${encodeURIComponent(r.chanson.id)}`, text: stock.titreDepuisAbc(r.chanson.abc) }),
      el("span", { class: "etoiles", text: ` ${diff.etoiles(r.niveau)}` }),
      r.nouvelles.length ? el("span", { class: "detail", text: ` · nouveau pour toi : ${r.nouvelles.slice(0, 3).map((x) => x.nom).join(", ")}` }) : null,
    );
  }

  function formulaireManuel() {
    const chansons = stock.toutes();
    const choixChanson = el("select", { "aria-label": "Chanson" },
      el("option", { value: "", text: "Entraînement libre (gammes, exercices…)" }),
      chansons.map((c) => el("option", { value: c.id, text: stock.titreDepuisAbc(c.abc) })));
    const date = el("input", { type: "date", value: journal.jourCle(new Date()), "aria-label": "Date" });
    const minutes = el("input", { type: "number", min: 1, max: 600, value: 15, "aria-label": "Minutes", class: "minutes" });
    const ressenti = el("select", { "aria-label": "Ressenti" },
      el("option", { value: "", text: "Ressenti ?" }),
      journal.RESSENTIS.map((r) => el("option", { value: r.id, text: `${r.emoji} ${r.nom}` })));
    const msg = el("span", { class: "message", role: "status" });
    return el("details", { class: "bloc" },
      el("summary", { text: "Ajouter une séance à la main" }),
      el("p", { class: "aide", text: "Pour une séance jouée sans le chronomètre." }),
      el("div", { class: "formulaire-seance" },
        choixChanson, date, el("label", { class: "case" }, minutes, " min"), ressenti,
        el("button", {
          type: "button",
          class: "principal",
          text: "Ajouter",
          onclick: () => {
            const m = +minutes.value;
            if (!date.value || !(m > 0)) {
              msg.textContent = "Indique une date et une durée.";
              return;
            }
            const [a, mo, j] = date.value.split("-").map(Number);
            const debut = new Date(a, mo - 1, j, 12, 0, 0);
            journal.ajouterSeance({ debut, duree: m * 60, chanson: choixChanson.value, ressenti: ressenti.value });
            afficher();
          },
        }),
        msg,
      ),
    );
  }

  function plusTravaillees(liste) {
    const lignes = journal.parChanson(liste);
    if (!lignes.length) return null;
    return el("section", {},
      el("h3", { text: "Chansons les plus travaillées" }),
      el("ul", { class: "liste-travail" },
        lignes.map((r) => {
          const c = stock.trouver(r.chanson);
          return el("li", {},
            el("div", {}, lienChanson(r.chanson), c ? el("span", { class: `badge statut-${stock.statut(c).id}`, text: stock.statut(c).nom }) : null),
            el("span", { class: "detail", text: `${r.nombre} séance${r.nombre > 1 ? "s" : ""} · ${journal.texteDuree(r.duree)} · depuis le ${journal.texteDate(r.premiere)}` }),
          );
        })),
    );
  }

  function historique(liste) {
    if (!liste.length) return el("p", { class: "vide", text: "Aucune séance pour l'instant. Ouvre une chanson et appuie sur « Commencer une séance »." });
    const parJour = new Map();
    for (const s of [...liste].sort((a, b) => b.debut.localeCompare(a.debut))) {
      const k = journal.jourCle(s.debut);
      if (!parJour.has(k)) parJour.set(k, []);
      parJour.get(k).push(s);
    }
    return el("section", {},
      el("h3", { text: "Historique" }),
      [...parJour.values()].map((seances) =>
        el("div", { class: "jour-historique" },
          el("h4", {}, journal.texteJour(seances[0].debut),
            el("span", { class: "detail", text: ` · ${journal.texteDuree(seances.reduce((t, s) => t + s.duree, 0))}` })),
          el("ul", { class: "seances" },
            seances.map((s) => {
              const r = journal.RESSENTIS.find((x) => x.id === s.ressenti);
              const ligne = el("li", {},
                el("span", { class: "titre-seance" }, lienChanson(s.chanson)),
                el("span", { class: "detail", text: journal.texteDuree(s.duree) }),
                el("span", { class: "ressenti", title: r?.nom || "", text: r ? r.emoji : "" }),
                el("button", { type: "button", class: "discret petit", title: "Modifier la séance", "aria-label": "Modifier la séance", icone: "crayon", onclick: () => modifier(s, ligne) }),
                boutonConfirmation("Supprimer la séance", "Supprimer ?", () => {
                  journal.supprimerSeance(s.id);
                  afficher();
                }, "discret petit", "croix"),
              );
              return ligne;
            })),
        ),
      ),
    );
  }

  // Modifier une séance enregistrée : durée et jour.
  function modifier(s, ligne) {
    const minutes = el("input", { type: "number", min: 1, max: 600, value: Math.max(1, Math.round(s.duree / 60)), class: "minutes", "aria-label": "Minutes" });
    const date = el("input", { type: "date", value: journal.jourCle(s.debut), "aria-label": "Date" });
    ligne.replaceChildren(
      el("span", { class: "titre-seance" }, lienChanson(s.chanson)),
      date,
      el("label", { class: "case" }, minutes, " min"),
      el("button", { type: "button", class: "principal petit", text: "Enregistrer", onclick: () => {
        const champs = {};
        const m = +minutes.value;
        if (m > 0 && m !== Math.max(1, Math.round(s.duree / 60))) champs.duree = m * 60;
        if (date.value && date.value !== journal.jourCle(s.debut)) {
          const ancien = new Date(s.debut);
          const [a, mo, j] = date.value.split("-").map(Number);
          champs.debut = new Date(a, mo - 1, j, ancien.getHours(), ancien.getMinutes()).toISOString();
        }
        if (Object.keys(champs).length) journal.modifierSeance(s.id, champs);
        afficher();
      } }),
      el("button", { type: "button", class: "discret petit", text: "Annuler", onclick: afficher }),
    );
  }

  function afficher() {
    clearInterval(minuteur);
    const liste = journal.seances();
    racine.replaceChildren(
      el("section", { class: "page-journal" },
        el("h2", { text: "Mon journal" }),
        enCours(),
        cartes(liste),
        conseil(),
        semaineGraphique(liste),
        formulaireManuel(),
        plusTravaillees(liste),
        historique(liste),
      ),
    );
  }

  afficher();
  return () => clearInterval(minuteur);
}
