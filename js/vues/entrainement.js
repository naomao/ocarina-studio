// Entraînement ciblé : des exercices fabriqués à partir des notes et passages que tu rates le plus.
import { el } from "../outils.js?v=34";
import { etiquetteStl, motOctave, texteNote } from "./cellules.js?v=34";
import * as stats from "../stats-notes.js?v=34";
import * as stock from "../stockage.js?v=34";
import { NOTES } from "../notes.js?v=34";
import { dessinOcarina } from "../dessin.js?v=34";
import { creerVerificateur } from "../verif.js?v=34";
import { preparer, mesures } from "../partition.js?v=34";
import { exerciceMelodie, exerciceTenue, jouerSon } from "./lecons.js?v=34";

const PAS = ["C", "^C", "D", "_E", "E", "F", "^F", "G", "^G", "A", "_B", "B"];
// Si♭ et Mi♭ plutôt que La♯ et Ré♯ (comme sur les partitions en Fa).
const nomCourt = (midi) => {
  const parties = NOTES.find((n) => n.midi === midi)?.solfege.split(" / ") || ["?"];
  return [3, 10].includes(midi % 12) && parties[1] ? parties[1] : parties[0];
};
const nomComplet = (midi) => {
  const n = NOTES.find((x) => x.midi === midi);
  return n ? texteNote(n, nomCourt(midi)) : "?";
};

// Écrit une suite de mesures en ABC (tonalité de Do, altérations écrites à chaque fois).
// mesuresMidi : [[{ midi, duree (en noires) }]]
function versAbc(titre, mesuresMidi, tempo = 72) {
  const corps = mesuresMidi.map((m) => {
    const alterees = new Set(); // lettres altérées plus tôt dans la mesure
    return m.map(({ midi, duree }) => {
      const pas = PAS[midi % 12];
      const lettre = pas.replace(/[\^_]/, "");
      const octave = Math.floor(midi / 12) - 5; // 0 = octave du Do grave (C4)
      let texte = octave >= 1 ? lettre.toLowerCase() + "'".repeat(octave - 1) : lettre + ",".repeat(-octave);
      if (pas.length > 1) {
        texte = pas[0] + texte;
        alterees.add(lettre + octave);
      } else if (alterees.has(lettre + octave)) {
        texte = "=" + texte;
        alterees.delete(lettre + octave);
      }
      return texte + (duree === 1 ? "" : duree);
    }).join(" ");
  }).join(" | ");
  return `X:1\nT:${titre}\nM:4/4\nL:1/4\nQ:1/4=${tempo}\nK:C\n${corps} |]`;
}

const melange = (liste) => liste.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

// Quand il n'y a pas encore de statistiques : les notes délicates des chansons en cours
// (aiguës, très graves ou altérées).
function notesDelicates() {
  const chansons = stock.toutes();
  const choisies = chansons.filter((c) => c.statut === "en-cours");
  const source = choisies.length ? choisies : chansons;
  const compte = new Map();
  const zone = document.createElement("div");
  for (const c of source) {
    try {
      const v = preparer(c.abc, zone);
      for (const m of mesures(v)) for (const n of m) {
        if (n.type !== "note" || n.lie) continue;
        const delicate = n.midi >= 74 || n.midi <= 59 || PAS[n.midi % 12].length > 1;
        if (delicate && NOTES.some((x) => x.midi === n.midi)) compte.set(n.midi, (compte.get(n.midi) || 0) + 1);
      }
    } catch {}
  }
  return [...compte.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([midi]) => midi);
}

export function vueEntrainement(racine) {
  const verif = creerVerificateur();
  let arretActif = null;
  function arreterTout() {
    verif.arreter();
    arretActif?.();
    arretActif = null;
  }
  function prendre(arret) {
    arreterTout();
    arretActif = arret;
  }

  function construire() {
    arreterTout();
    const fragiles = stats.notesFragiles(3);
    const passages = stats.passagesFragiles(3);
    const avecStats = fragiles.length > 0 || passages.length > 0;
    let notes = fragiles.map((f) => f.midi);
    if (!avecStats) notes = notesDelicates();
    // On complète avec les notes des passages difficiles.
    for (const p of passages) for (const m of [p.de, p.vers]) if (notes.length < 4 && !notes.includes(m)) notes.push(m);

    const blocs = [];
    if (avecStats) {
      blocs.push(el("div", { class: "intro-lecon" },
        fragiles.length ? el("p", {}, "Tes notes les plus fragiles : ",
          fragiles.map((f, i) => [i ? ", " : "", el("strong", { text: nomComplet(f.midi) }), ` (${Math.round(f.taux * 100)} % ratées sur ${f.essais})`])) : null,
        passages.length ? el("p", {}, "Tes passages les plus difficiles : ",
          passages.map((p, i) => [i ? ", " : "", el("strong", { text: `${nomCourt(p.de)} → ${nomCourt(p.vers)}` }), ` (${p.ratees} raté${p.ratees > 1 ? "s" : ""} sur ${p.essais})`])) : null,
        el("p", { class: "detail", text: "Ces chiffres viennent de tes karaokés (chansons et leçons). Plus tu joues, plus l'entraînement est précis." })));
    } else {
      blocs.push(el("div", { class: "intro-lecon" },
        el("p", { text: "Je n'ai pas encore assez de karaokés pour savoir quelles notes te posent problème. Joue quelques chansons en karaoké ou fais les leçons, et l'entraînement s'adaptera tout seul." }),
        notes.length ? el("p", { text: `En attendant, voici un entraînement sur les notes délicates de tes chansons ${stock.toutes().some((c) => c.statut === "en-cours") ? "en cours" : ""} : ${notes.map(nomComplet).join(", ")}.` }) : null));
    }
    if (!notes.length) {
      racine.replaceChildren(el("h2", { text: "Entraînement ciblé" }), ...blocs);
      return;
    }

    // 1. Vérifier chaque note fragile.
    const cartes = notes.map((midi) => {
      const n = NOTES.find((x) => x.midi === midi);
      const sortie = el("p", { class: "verif" });
      const carte = el("li", { class: "carte" },
        el("div", { class: "tete" }, el("span", { class: "solfege" }, n.solfege, motOctave(n.midi) ? el("span", { class: "octave", text: motOctave(n.midi) }) : null), etiquetteStl(n)),
        dessinOcarina(n.ouverts, { titre: `Doigté ${n.solfege}` }),
        n.remarque ? el("p", { class: "remarque", text: n.remarque }) : null,
        el("div", { class: "boutons-carte" },
          el("button", { type: "button", class: "ecouter", icone: "lecture", text: "Écouter", onclick: () => jouerSon(midi) }),
          el("button", { type: "button", class: "verifier", icone: "micro", text: "Vérifier", onclick: () => {
            arretActif?.();
            arretActif = null;
            verif.ecouter({ note: n, carte, sortie });
          } })),
        sortie);
      return carte;
    });
    blocs.push(el("h3", { text: "1. Vérifie ces notes" }),
      el("p", { class: "aide", text: "Regarde bien le doigté, puis tiens chaque note une demi-seconde." }),
      el("ul", { class: "grille-doigtes" }, cartes));

    // 2. Exercices fabriqués sur mesure.
    const exercices = [];
    for (const p of passages) {
      exercices.push({ id: `p-${p.de}-${p.vers}`, type: "melodie", titre: `Passage ${nomCourt(p.de)} → ${nomCourt(p.vers)}`,
        abc: versAbc(`${nomCourt(p.de)} et ${nomCourt(p.vers)}`, [
          [{ midi: p.de, duree: 2 }, { midi: p.vers, duree: 2 }],
          [{ midi: p.de, duree: 1 }, { midi: p.vers, duree: 1 }, { midi: p.de, duree: 1 }, { midi: p.vers, duree: 1 }],
          [{ midi: p.vers, duree: 1 }, { midi: p.de, duree: 1 }, { midi: p.vers, duree: 2 }],
          [{ midi: p.de, duree: 1 }, { midi: p.vers, duree: 1 }, { midi: p.de, duree: 2 }],
        ]) });
    }
    if (notes.length >= 2) {
      // Les notes fragiles dans le désordre, entourées de notes faciles (Fa, Sol, La).
      const suite = melange([...notes, ...notes, 65, 67, 69]).slice(0, 8);
      const tri = [...notes].sort((a, b) => a - b);
      exercices.push({ id: "melange", type: "melodie", titre: "Tes notes fragiles dans le désordre",
        abc: versAbc("Dans le désordre", [
          suite.slice(0, 4).map((midi) => ({ midi, duree: 1 })),
          suite.slice(4, 8).map((midi) => ({ midi, duree: 1 })),
          tri.slice(0, 4).map((midi) => ({ midi, duree: 1 })),
        ].map((m) => fixerMesure(m))) });
    } else {
      const m = notes[0];
      const voisine = m >= 72 ? m - 2 : m + 2;
      exercices.push({ id: "aller-retour", type: "melodie", titre: `Aller-retour vers ${nomCourt(m)}`,
        abc: versAbc("Aller-retour", [
          [{ midi: voisine, duree: 1 }, { midi: m, duree: 1 }, { midi: voisine, duree: 1 }, { midi: m, duree: 1 }],
          [{ midi: m, duree: 2 }, { midi: voisine, duree: 2 }],
          [{ midi: m, duree: 4 }],
        ]) });
    }
    exercices.push({ id: "tenue", type: "tenue", titre: `Tenir ${nomCourt(notes[0])} bien stable`, midi: notes[0], secondes: 4 });

    const options = () => ({ prendre, scoreInitial: undefined, surScore: (s) => s });
    blocs.push(el("h3", { text: "2. Exercices sur mesure" }),
      el("p", { class: "aide", text: "Joue à ton rythme : l'appli attend chaque bonne note." }),
      el("div", { class: "exercices" }, exercices.map((ex) => (ex.type === "tenue" ? exerciceTenue(ex, options()) : exerciceMelodie(ex, options())).element)));

    racine.replaceChildren(
      el("h2", { text: "Entraînement ciblé" }),
      ...blocs,
      el("p", { class: "actions" }, el("button", { type: "button", icone: "actualiser", text: "Nouvelle séance", onclick: construire })),
    );
  }

  construire();
  return arreterTout;
}

// Une mesure de 4 temps : complète avec la dernière note si besoin.
function fixerMesure(m) {
  const total = m.reduce((s, n) => s + n.duree, 0);
  if (total < 4 && m.length) m[m.length - 1] = { ...m[m.length - 1], duree: m[m.length - 1].duree + (4 - total) };
  return m;
}
