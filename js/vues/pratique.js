// Blocs « pratique » de la page d'une chanson : statut, chronomètre de séance, notes perso,
// enregistrements.
import { el, boutonConfirmation } from "../outils.js?v=8";
import * as stock from "../stockage.js?v=8";
import * as journal from "../journal.js?v=8";
import * as chrono from "../chrono.js?v=8";
import * as enr from "../enregistrements.js?v=8";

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
    zoneChrono.replaceChildren(
      el("span", { class: "question", text: `${journal.texteDuree(fin.duree)}. Comment c'était ?` }),
      ...journal.RESSENTIS.map((r) =>
        el("button", {
          type: "button",
          text: `${r.emoji} ${r.nom}`,
          onclick: () => {
            journal.ajouterSeance({ ...fin, ressenti: r.id });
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
          text: "⏱ Commencer une séance",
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
    );
    zoneChrono.classList.toggle("en-pause", !e.depuis);
    if (e.depuis) minuteur = setInterval(() => (temps.textContent = journal.texteChrono(chrono.secondes())), 1000);
  }

  majStatuts();
  majResume();
  majChrono();
  return {
    element: el("div", { class: "pratique" }, el("div", { class: "ligne" }, statuts, zoneChrono), resume, message),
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
  const bouton = el("button", { type: "button", class: "enregistrer", text: "● Enregistrer" });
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
      bouton.textContent = "● Enregistrer";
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
    const maj = () => (bouton.textContent = `■ Arrêter (${journal.texteChrono((Date.now() - encours.debut) / 1000)})`);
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
