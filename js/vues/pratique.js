// Blocs « pratique » de la page d'une chanson : statut, chronomètre de séance, notes perso,
// enregistrements.
import { el, ecrire, boutonConfirmation } from "../outils.js?v=34";
import * as stock from "../stockage.js?v=34";
import * as journal from "../journal.js?v=34";
import * as chrono from "../chrono.js?v=34";
import * as enr from "../enregistrements.js?v=34";
import { icone } from "../icones.js?v=34";
import * as diff from "../difficulte.js?v=34";

// Statut + chronomètre + résumé des séances. Renvoie { element, nettoyer }.
export function barrePratique(chanson) {
  const resume = el("p", { class: "resume-pratique" });
  const zoneChrono = el("div", { class: "chrono" });
  const message = el("span", { class: "message", role: "status" });
  let minuteur = null;

  function majResume() {
    const stats = journal.parChanson().find((r) => r.chanson === chanson.id);
    resume.textContent = stats
      ? `Travaillée ${stats.nombre} fois · ${journal.texteDuree(stats.duree)} au total · dernière fois : ${journal.texteJour(stats.derniere).toLowerCase()}`
      : "Pas encore travaillée avec le chronomètre.";
  }

  const zoneNiveau = el("div", { class: "niveau" });
  const zoneConseil = el("div", { class: "conseil", hidden: true });

  function majNiveau() {
    const a = diff.analyser(chanson.abc);
    const choix = el("select", { "aria-label": "Niveau de difficulté" },
      el("option", { value: "", text: `Auto (${a.niveau})`, selected: !chanson.niveauPerso }),
      [1, 2, 3, 4, 5].map((n) => el("option", { value: n, text: String(n), selected: chanson.niveauPerso === n })));
    choix.addEventListener("change", () => {
      chanson.niveauPerso = choix.value ? +choix.value : undefined;
      stock.mettreAJour(chanson.id, { niveauPerso: chanson.niveauPerso });
      majNiveau();
    });
    zoneNiveau.replaceChildren(
      el("span", { class: "etoiles", title: `Niveau ${diff.niveau(chanson)} sur 5`, text: diff.etoiles(diff.niveau(chanson)) }),
      el("label", { class: "case" }, "Niveau ", choix),
      ...(a.notions.length ? [el("span", { class: "detail", text: `Travaille : ${a.notions.map((x) => x.nom).join(", ")}` })] : []),
    );
  }

  function majConseil() {
    if (stock.statut(chanson).id !== "maitrisee") {
      zoneConseil.hidden = true;
      return;
    }
    const r = diff.recommandation(chanson);
    zoneConseil.hidden = !r;
    if (!r) return;
    zoneConseil.replaceChildren(
      icone("cible"),
      "Chanson suivante conseillée : ",
      el("a", { href: `#/chanson/${encodeURIComponent(r.chanson.id)}`, text: stock.titreDepuisAbc(r.chanson.abc) }),
      el("span", { class: "etoiles", text: ` ${diff.etoiles(r.niveau)}` }),
      ...(r.nouvelles.length ? [el("span", { class: "detail", text: ` · nouveau pour toi : ${r.nouvelles.slice(0, 3).map((x) => x.nom).join(", ")}` })] : []),
    );
  }

  const statuts = el("div", { class: "statuts", role: "radiogroup", "aria-label": "Statut" });
  function majStatuts() {
    const actuel = stock.statut(chanson).id;
    statuts.replaceChildren(
      ...stock.STATUTS.map((s) =>
        el("button", {
          type: "button",
          role: "radio",
          "aria-checked": s.id === actuel ? "true" : "false",
          class: `statut statut-${s.id}${s.id === actuel ? " actif" : ""}`,
          text: s.nom,
          onclick: () => {
            chanson.statut = s.id;
            stock.mettreAJour(chanson.id, { statut: s.id });
            majStatuts();
            majConseil();
            message.textContent = s.id === "maitrisee" ? "Bravo ! 🎉" : "";
          },
        }),
      ),
    );
  }

  function demanderRessenti(fin) {
    clearInterval(minuteur);
    if (fin.duree < 10) {
      message.textContent = "Séance trop courte, pas enregistrée.";
      majChrono();
      return;
    }
    // La durée reste modifiable (chrono oublié en marche, ou lancé en retard).
    const minutesInitiales = Math.max(1, Math.round(fin.duree / 60));
    const champMinutes = el("input", { type: "number", min: 1, max: 600, value: minutesInitiales, class: "minutes", "aria-label": "Durée en minutes" });
    const dureeFinale = () => (+champMinutes.value === minutesInitiales || !(+champMinutes.value > 0) ? fin.duree : +champMinutes.value * 60);
    zoneChrono.replaceChildren(
      el("span", { class: "question" }, "Durée : ", champMinutes, " min (modifiable). Comment c'était ?"),
      ...journal.RESSENTIS.map((r) =>
        el("button", {
          type: "button",
          text: `${r.emoji} ${r.nom}`,
          onclick: () => {
            journal.ajouterSeance({ ...fin, duree: dureeFinale(), ressenti: r.id });
            if (stock.statut(chanson).id === "decouvrir") {
              chanson.statut = "en-cours";
              stock.mettreAJour(chanson.id, { statut: "en-cours" });
              majStatuts();
            }
            message.textContent = "Séance enregistrée dans ton journal.";
            majResume();
            majChrono();
          },
        }),
      ),
      el("button", {
        type: "button",
        class: "discret",
        text: "Ne pas enregistrer",
        onclick: () => {
          message.textContent = "Séance non enregistrée.";
          majChrono();
        },
      }),
    );
  }

  function majChrono() {
    clearInterval(minuteur);
    const e = chrono.etat();
    if (!e) {
      zoneChrono.replaceChildren(
        el("button", {
          type: "button",
          class: "principal",
          icone: "chrono", text: "Commencer une séance",
          onclick: () => {
            chrono.demarrer(chanson.id);
            message.textContent = "";
            majChrono();
          },
        }),
      );
      return;
    }
    if (e.chanson !== chanson.id) {
      const autre = stock.trouver(e.chanson);
      const titre = autre ? stock.titreDepuisAbc(autre.abc) : "une autre chanson";
      zoneChrono.replaceChildren(
        el("span", { class: "question" }, "Séance en cours sur ",
          el("a", { href: `#/chanson/${encodeURIComponent(e.chanson)}`, text: titre }),
          ` (${journal.texteChrono(chrono.secondes(e))}).`),
        el("button", {
          type: "button",
          text: "La terminer et passer à celle-ci",
          onclick: () => {
            const fin = chrono.terminer();
            if (fin && fin.duree >= 10) journal.ajouterSeance(fin);
            chrono.demarrer(chanson.id);
            majChrono();
          },
        }),
      );
      return;
    }
    const temps = el("span", { class: "temps", text: journal.texteChrono(chrono.secondes(e)) });
    zoneChrono.replaceChildren(
      temps,
      el("button", {
        type: "button",
        text: e.depuis ? "Pause" : "Reprendre",
        onclick: () => {
          e.depuis ? chrono.pause() : chrono.reprendre();
          majChrono();
        },
      }),
      el("button", {
        type: "button",
        class: "principal",
        text: "Terminer la séance",
        onclick: () => demanderRessenti(chrono.terminer()),
      }),
      el("button", { type: "button", class: "discret", icone: "crayon", text: "Corriger le temps", onclick: () => corrigerTemps() }),
    );
    zoneChrono.classList.toggle("en-pause", !e.depuis);
    if (e.depuis) minuteur = setInterval(() => (temps.textContent = journal.texteChrono(chrono.secondes())), 1000);
  }

  // Remplace le temps du chrono en cours par un nombre de minutes choisi.
  function corrigerTemps() {
    clearInterval(minuteur);
    const champ = el("input", { type: "number", min: 0, max: 600, value: Math.round(chrono.secondes() / 60), class: "minutes", "aria-label": "Minutes" });
    zoneChrono.replaceChildren(
      el("span", { class: "question" }, "Temps de la séance : ", champ, " min"),
      el("button", { type: "button", class: "principal", text: "OK", onclick: () => {
        chrono.corriger((+champ.value || 0) * 60);
        message.textContent = "Temps corrigé, le chrono continue à partir de là.";
        majChrono();
      } }),
      el("button", { type: "button", class: "discret", text: "Annuler", onclick: majChrono }),
    );
    champ.focus();
    champ.select();
  }

  majStatuts();
  majResume();
  majChrono();
  majNiveau();
  majConseil();
  return {
    element: el("div", { class: "pratique" }, el("div", { class: "ligne" }, statuts, zoneChrono), zoneNiveau, resume, message, zoneConseil),
    nettoyer: () => clearInterval(minuteur),
  };
}

// Notes perso, enregistrées pendant la frappe.
export function blocNotes(chanson) {
  const zone = el("textarea", {
    class: "notes-perso",
    rows: 4,
    placeholder: "Par exemple : respirer après la mesure 4, attention au Si♭…",
  });
  zone.value = chanson.notesPerso || "";
  const etat = el("span", { class: "message", role: "status" });
  let delai;
  zone.addEventListener("input", () => {
    clearTimeout(delai);
    delai = setTimeout(() => {
      stock.mettreAJour(chanson.id, { notesPerso: zone.value });
      etat.textContent = "Enregistré.";
      setTimeout(() => (etat.textContent = ""), 1500);
    }, 500);
  });
  return el("details", { class: "bloc", open: !!chanson.notesPerso }, el("summary", { text: "Mes notes" }), zone, etat);
}

// Enregistrements au micro, avec réécoute. Renvoie { element, nettoyer }.
export function blocEnregistrements(chanson) {
  const liste = el("ul", { class: "enregistrements" });
  const message = el("p", { class: "message", role: "status" });
  const bouton = el("button", { type: "button", class: "enregistrer", icone: "enregistrer", text: "Enregistrer" });
  const urls = [];
  let encours = null;
  let minuteur = null;

  async function afficher() {
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    let items = [];
    try {
      items = await enr.enregistrementsDe(chanson.id);
    } catch (e) {
      console.error(e);
      message.textContent = "Impossible de lire les enregistrements sur cet appareil.";
    }
    if (!items.length) {
      liste.replaceChildren(el("li", { class: "vide", text: "Aucun enregistrement pour l'instant." }));
      return;
    }
    liste.replaceChildren(
      ...items.map((it) => {
        const url = URL.createObjectURL(it.audio);
        urls.push(url);
        const quand = new Date(it.date);
        return el("li", {},
          el("span", { class: "quand", text: `${journal.texteJour(quand)} à ${quand.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · ${journal.texteChrono(it.duree)}` }),
          el("audio", { controls: true, preload: "metadata", src: url }),
          boutonConfirmation("Supprimer", "Confirmer", async () => {
            await enr.supprimer(it.id);
            afficher();
          }, "discret"),
        );
      }),
    );
  }

  bouton.addEventListener("click", async () => {
    if (encours) {
      clearInterval(minuteur);
      bouton.disabled = true;
      await encours.arreter();
      encours = null;
      bouton.disabled = false;
      ecrire(bouton, "Enregistrer", "enregistrer");
      bouton.classList.remove("actif");
      message.textContent = "Enregistrement gardé.";
      afficher();
      return;
    }
    try {
      encours = await enr.demarrer(chanson.id);
    } catch (e) {
      console.error(e);
      message.textContent = "Le micro n'est pas accessible. Autorise le micro pour ce site dans les réglages du navigateur.";
      return;
    }
    message.textContent = "";
    bouton.classList.add("actif");
    const maj = () => (ecrire(bouton, `Arrêter (${journal.texteChrono((Date.now() - encours.debut) / 1000)})`, "arret"));
    maj();
    minuteur = setInterval(maj, 500);
  });

  if (!enr.microDisponible()) {
    bouton.disabled = true;
    message.textContent = "Ce navigateur ne permet pas d'enregistrer.";
  }
  afficher();
  return {
    element: el("details", { class: "bloc" },
      el("summary", { text: "Mes enregistrements" }),
      el("p", { class: "aide", text: "Enregistre-toi pour réécouter et comparer tes progrès. Les enregistrements restent sur cet appareil (ils ne sont pas dans le fichier de sauvegarde)." }),
      bouton, message, liste),
    nettoyer: () => {
      clearInterval(minuteur);
      encours?.annuler();
      urls.forEach((u) => URL.revokeObjectURL(u));
    },
  };
}
