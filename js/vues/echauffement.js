// Échauffement de 5 minutes : cinq étapes minutées, qui changent un peu chaque jour.
import { el } from "../outils.js?v=38";
import { trouverLecon } from "../lecons.js?v=38";
import * as records from "../records-souffle.js?v=38";
import { creerExercice } from "./lecons.js?v=38";
import { creerRespiration } from "./respiration.js?v=38";

const melodie = (id, titre, notes) => ({ id, titre, type: "melodie", abc: `X:1\nT:${titre}\nM:4/4\nL:1/4\nQ:1/4=80\nK:F\n${notes}` });

const NOTES_LONGUES = [67, 65, 69, 72, 64, 62, 60];
const DOIGTS = [["pivot-do", "pivot-gauche"], ["pivot-sol", "si"], ["pivot-do", "pivot-pouces"], ["pivot-gauche", "sans-dessin"]];
const LANGUES = [
  melodie("langue-1", "Deux par deux", "F F G G | A A G G | F F A A | F4 |]"),
  melodie("langue-2", "Trois puis une", "A A A G | G G G F | F F F G | A4 |]"),
  melodie("langue-3", "Quatre par quatre", "c c c c | A A A A | F F F F | F4 |]"),
];
const GAMMES = [
  melodie("gamme-1", "Monter et redescendre", "F G A B | c d e f | f e d c | B A G F |]"),
  melodie("gamme-2", "Deux pas en avant, un pas en arrière", "F A G B | A c B d | c B A G | F4 |]"),
];

function etapesDuJour() {
  const auj = new Date();
  const jour = Math.floor(Date.UTC(auj.getFullYear(), auj.getMonth(), auj.getDate()) / 86400000);
  const du = (liste) => liste[jour % liste.length];
  const doigts = trouverLecon("l8-doigts").exercices;
  return [
    { titre: "Respirer", duree: 60, respiration: true },
    { titre: "Une note longue", duree: 60, exercices: [{ id: "tenue", titre: "Bien stable", type: "tenue", midi: du(NOTES_LONGUES), secondes: 6 }] },
    { titre: "Les doigts", duree: 90, exercices: du(DOIGTS).map((id) => doigts.find((e) => e.id === id)) },
    { titre: "La langue", duree: 40, exercices: [du(LANGUES)] },
    { titre: "Une gamme", duree: 50, exercices: [du(GAMMES)] },
  ];
}

// Les sept jours de la semaine en cours, avec ceux où l'échauffement a été fait.
function semaine() {
  const faits = records.tout().echauffements;
  const auj = new Date();
  const lundi = auj.getDate() - ((auj.getDay() + 6) % 7);
  return el("ol", { class: "semaine-echauffement" }, ["L", "M", "M", "J", "V", "S", "D"].map((lettre, i) => {
    const d = new Date(auj.getFullYear(), auj.getMonth(), lundi + i);
    const fait = !!faits[records.cleJour(d)];
    return el("li", {
      class: `${fait ? "fait" : ""}${records.cleJour(d) === records.cleJour(auj) ? " jour" : ""}`,
      text: lettre,
      "aria-label": `${d.toLocaleDateString("fr-FR", { weekday: "long" })}${fait ? " : fait" : ""}`,
    });
  }));
}

const texteReste = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function vueEchauffement(racine) {
  const etapes = etapesDuJour();
  let arretActif = null;
  let minuteur = null;
  function toutArreter() {
    clearInterval(minuteur);
    arretActif?.();
    arretActif = null;
  }
  function prendre(arret) {
    arretActif?.();
    arretActif = arret;
  }
  const page = (...contenu) => racine.replaceChildren(el("section", { class: "page-echauffement" },
    el("p", {}, el("a", { href: "#/lecons", text: "← Leçons" })),
    el("h2", { text: "Échauffement" }), ...contenu));

  function accueil() {
    page(
      semaine(),
      el("ol", {}, etapes.map((e) => el("li", { text: `${e.titre} · ${texteReste(e.duree)}` }))),
      el("button", { type: "button", class: "principal", icone: "lecture", text: "Commencer", onclick: () => montrer(0) }));
  }

  function montrer(i) {
    toutArreter();
    if (i >= etapes.length) {
      records.proposer(["echauffements", records.cleJour()], 1);
      page(
        el("p", { class: "conseil", text: "Échauffement terminé, tu peux jouer !" }),
        semaine(),
        el("a", { href: "#/en-cours", class: "bouton principal", text: "Mes chansons en cours" }));
      window.scrollTo(0, 0);
      return;
    }
    const e = etapes[i];
    const fin = Date.now() + e.duree * 1000;
    const reste = el("p", { class: "grand-chrono", role: "timer", text: texteReste(e.duree) });
    const derniere = i === etapes.length - 1;
    const suivant = el("button", { type: "button", text: derniere ? "Terminer" : "Étape suivante", onclick: () => montrer(i + 1) });
    // À zéro, rien ne se coupe : on finit sa phrase, et le bouton ressort.
    minuteur = setInterval(() => {
      const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
      reste.textContent = texteReste(s);
      if (s) return;
      suivant.classList.add("principal");
      clearInterval(minuteur);
    }, 250);
    const options = { prendre, scoreInitial: undefined, surScore: (s) => s };
    page(
      el("div", { class: "tete-echauffement" },
        el("h3", { text: `${i + 1} sur ${etapes.length} · ${e.titre}` }), reste, suivant),
      el("div", { class: "exercices" }, e.respiration
        ? el("div", { class: "exercice" }, creerRespiration({ prendre }))
        : e.exercices.map((ex) => creerExercice(ex, options).element)));
    window.scrollTo(0, 0);
  }

  accueil();
  return toutArreter;
}
