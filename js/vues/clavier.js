// Écrire une partition sans ABC : on choisit une durée, puis on tape les notes sur un
// clavier de doigtés d'ocarina (ou on les joue au micro). L'ABC est fabriqué tout seul.
import { el, ecrire } from "../outils.js?v=33";
import { etiquetteStl, motOctave } from "./cellules.js?v=33";
import { NOTES, DECALAGE_OCTAVE_SON } from "../notes.js?v=33";
import { dessinOcarina } from "../dessin.js?v=33";
import { preparer } from "../partition.js?v=33";
import { Lecteur, Metronome, contexteAudio } from "../lecteur.js?v=33";
import { ecouterMicro } from "../hauteur.js?v=33";
import { jouerSon } from "./lecons.js?v=33";

const CLE_BROUILLON = "ocarina-studio.brouillon";
const PAS = ["C", "^C", "D", "_E", "E", "F", "^F", "G", "^G", "A", "_B", "B"];
// Durées en doubles croches (L:1/16).
// Dessin : tête pleine ou vide, hampe, crochets, point.
const DUREES = [
  { id: 2, nom: "Croche", plein: true, hampe: true, crochets: 1 },
  { id: 4, nom: "Noire", plein: true, hampe: true },
  { id: 6, nom: "Noire pointée", plein: true, hampe: true, point: true },
  { id: 8, nom: "Blanche", hampe: true },
  { id: 12, nom: "Blanche pointée", hampe: true, point: true },
  { id: 16, nom: "Ronde" },
  { id: 1, nom: "Double croche", plein: true, hampe: true, crochets: 2 },
];
const NS = "http://www.w3.org/2000/svg";
function dessinDuree(d) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 30 34");
  svg.setAttribute("class", "icone-duree");
  svg.setAttribute("aria-hidden", "true");
  const ajout = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    svg.append(e);
  };
  ajout("ellipse", { cx: 10, cy: 27, rx: 6, ry: 4.3, transform: "rotate(-20 10 27)", fill: d.plein ? "currentColor" : "none", stroke: "currentColor", "stroke-width": 2 });
  if (d.hampe) ajout("line", { x1: 15.4, y1: 26, x2: 15.4, y2: 3, stroke: "currentColor", "stroke-width": 2 });
  for (let i = 0; i < (d.crochets || 0); i++) ajout("path", { d: `M15.4 ${3 + i * 6} q7 4 6 11`, fill: "none", stroke: "currentColor", "stroke-width": 2 });
  if (d.point) ajout("circle", { cx: 22, cy: 27, r: 2.2, fill: "currentColor" });
  return svg;
}

const MESURES = { "4/4": 16, "3/4": 12, "2/4": 8, "6/8": 12 };
const nomNote = (midi) => {
  const n = NOTES.find((x) => x.midi === midi);
  if (!n) return "?";
  const p = n.solfege.split(" / ");
  return [3, 10].includes(midi % 12) && p[1] ? p[1] : p[0];
};

function texteHauteur(midi, alterees) {
  const pas = PAS[midi % 12];
  const lettre = pas.replace(/[\^_]/, "");
  const octave = Math.floor(midi / 12) - 5;
  let t = octave >= 1 ? lettre.toLowerCase() + "'".repeat(octave - 1) : lettre + ",".repeat(-octave);
  const cle = lettre + octave;
  if (pas.length > 1) {
    t = pas[0] + t;
    alterees.add(cle);
  } else if (alterees.has(cle)) {
    t = "=" + t;
    alterees.delete(cle);
  }
  return t;
}

// notes : [{ midi | null (silence), duree (en doubles croches) }]
export function versAbc({ titre, mesure, tempo, notes }, suivi = []) {
  // suivi[k] = indice (dans notes) de la k-ième note ou silence écrit dans l'ABC.
  const parMesure = MESURES[mesure] || 16;
  const lignes = []; // une entrée par mesure : { texte, partie }
  let mesureCourante = [];
  let place = parMesure;
  let alterees = new Set();
  let partieEnAttente = null; // nom de partie à écrire au-dessus de la prochaine note
  let debutPartie = false; // la mesure en cours commence une nouvelle partie
  const finMesure = () => {
    lignes.push({ texte: mesureCourante.join(" "), partie: debutPartie });
    mesureCourante = [];
    place = parMesure;
    alterees = new Set();
    debutPartie = false;
  };
  for (const [indice, n] of notes.entries()) {
    if (n.partie !== undefined) {
      partieEnAttente = n.partie.replace(/["\n]/g, "").trim() || "Partie";
      if (place === parMesure) debutPartie = true;
      continue;
    }
    let reste = n.duree;
    while (reste > 0) {
      const ici = Math.min(reste, place);
      const lie = n.midi !== null && reste > ici;
      const hauteur = n.midi === null ? "z" : texteHauteur(n.midi, alterees);
      const etiquette = partieEnAttente ? `"^${partieEnAttente}"` : "";
      partieEnAttente = null;
      suivi.push(indice);
      mesureCourante.push(etiquette + hauteur + (ici === 1 ? "" : ici) + (lie ? "-" : ""));
      reste -= ici;
      place -= ici;
      if (place === 0) finMesure();
    }
  }
  if (mesureCourante.length) finMesure();
  // 4 mesures par ligne ; chaque partie commence sur une nouvelle ligne, après une double barre.
  let corps = "";
  let surLigne = 0;
  lignes.forEach((m, i) => {
    if (i > 0) {
      if (m.partie) {
        corps += " ||\n";
        surLigne = 0;
      } else if (surLigne === 4) {
        corps += " |\n";
        surLigne = 0;
      } else corps += " | ";
    }
    corps += m.texte;
    surLigne++;
  });
  if (corps) corps += " |]";
  const noire = mesure === "6/8" ? "3/8" : "1/4";
  return `X:1\nT:${titre || "Sans titre"}\nM:${mesure}\nL:1/16\nQ:${noire}=${tempo}\nK:C\n${corps || "z16 |]"}`;
}

// Arrondit une durée jouée (en ms) à une durée de note, en doubles croches.
const DUREES_POSSIBLES = [1, 2, 3, 4, 6, 8, 12, 16];
export function arrondirDuree(ms, tempo, mesure) {
  const unite = 60000 / tempo / (mesure === "6/8" ? 6 : 4); // durée d'une double croche
  const u = ms / unite;
  if (u > 16) return Math.max(16, Math.round(u / 4) * 4);
  let meilleure = 1;
  for (const d of DUREES_POSSIBLES) if (Math.abs(Math.log(u / d)) < Math.abs(Math.log(u / meilleure))) meilleure = d;
  return meilleure;
}

export function editeurClavier({ titre, dossier }) {
  let etat = { mesure: "4/4", tempo: 90, notes: [] };
  try {
    etat = { ...etat, ...JSON.parse(localStorage.getItem(CLE_BROUILLON) || "{}") };
  } catch {}
  let duree = 4;
  let lecteur = null;
  let couperMicro = null;

  const sauver = () => localStorage.setItem(CLE_BROUILLON, JSON.stringify(etat));
  const choixMesure = el("select", { "aria-label": "Mesure" }, Object.keys(MESURES).map((m) => el("option", { value: m, text: `Mesure ${m}`, selected: m === etat.mesure })));
  choixMesure.addEventListener("change", () => { etat.mesure = choixMesure.value; sauver(); majApercu(); });
  const champTempo = el("input", { type: "number", min: 30, max: 240, value: etat.tempo, class: "num-mesure", "aria-label": "Tempo" });
  champTempo.addEventListener("change", () => { etat.tempo = Math.max(30, Math.min(240, +champTempo.value || 90)); sauver(); });

  const boutonsDuree = el("div", { class: "durees", role: "radiogroup", "aria-label": "Durée" });
  function majDurees() {
    boutonsDuree.replaceChildren(...DUREES.map((d) => el("button", {
      type: "button", role: "radio", "aria-checked": d.id === duree ? "true" : "false",
      class: `duree-btn${d.id === duree ? " actif" : ""}`, title: d.nom,
      onclick: () => {
        duree = d.id;
        majDurees();
        // Une note est sélectionnée : elle prend cette durée.
        const n = etat.notes[selection];
        if (selection !== null && n && n.partie === undefined) {
          n.duree = d.id;
          sauver();
          majApercu();
        }
      },
    }, dessinDuree(d), el("span", { class: "nom", text: d.nom }))));
  }

  // selection : indice de la note choisie (les nouvelles notes s'écrivent juste après),
  // -1 = tout au début, null = à la fin.
  let selection = null;
  function inserer(objet) {
    if (selection === null) etat.notes.push(objet);
    else {
      selection = Math.min(selection, etat.notes.length - 1);
      etat.notes.splice(selection + 1, 0, objet);
      selection++;
    }
    sauver();
    majApercu();
    return objet;
  }
  function ajouter(midi) {
    return inserer({ midi, duree });
  }
  function choisir(i) {
    selection = selection === i ? null : i;
    majApercu();
  }
  function supprimerChoisie() {
    if (selection === null || selection < 0) return;
    etat.notes.splice(selection, 1);
    selection = selection - 1;
    if (!etat.notes.length) selection = null;
    sauver();
    majApercu();
  }

  const clavier = el("div", { class: "clavier-ocarina" },
    NOTES.map((n) => el("button", { type: "button", class: "touche", title: `${n.solfege} (${n.id})`, onclick: () => {
      jouerSon(n.midi, 0.5);
      ajouter(n.midi);
    } }, dessinOcarina(n.ouverts), el("span", { class: "nom", text: nomNote(n.midi) }), motOctave(n.midi) ? el("span", { class: "octave", text: motOctave(n.midi) }) : null, etiquetteStl(n))),
    el("button", { type: "button", class: "touche silence", title: "Silence", onclick: () => ajouter(null) }, el("span", { class: "nom", text: "Silence" }), el("span", { class: "stl", text: "0" })));

  // Parties (Couplet, Refrain…) : un repère glissé entre les notes.
  const champPartie = el("input", { type: "text", placeholder: "Nom de la partie (ex. Refrain)", class: "champ-partie", "aria-label": "Nom de la partie" });
  const boutonPartie = el("button", { type: "button", icone: "plus", text: "Commencer une partie", onclick: () => {
    const nom = champPartie.value.trim() || `Partie ${etat.notes.filter((n) => n.partie !== undefined).length + 1}`;
    champPartie.value = "";
    inserer({ partie: nom });
  } });

  const apercu = el("div", { class: "portee apercu" });
  const liste = el("div", { class: "notes-saisies" });
  const message = el("p", { class: "message", role: "status" });
  const barreSelection = el("div", { class: "barre-selection" });
  function majApercu() {
    if (selection !== null && selection >= etat.notes.length) selection = null;
    const texteNote = (n) => n.partie !== undefined ? `▸ ${n.partie}` : `${n.midi === null ? "Silence" : nomNote(n.midi)} · ${DUREES.find((d) => d.id === n.duree)?.nom.toLowerCase() || ""}`;
    liste.replaceChildren(...etat.notes.map((n, i) => el("span", {
      class: `${n.partie !== undefined ? "puce puce-partie" : "puce"} modifiable${i === selection ? " choisie" : ""}`,
      title: "Clique pour la sélectionner",
      onclick: (e) => {
        if (e.target.closest(".suppr")) return;
        choisir(i);
      },
    }, texteNote(n),
      i === etat.notes.length - 1 && selection === null ? el("button", { type: "button", class: "suppr", "aria-label": "Effacer la dernière note", icone: "croix", onclick: () => { etat.notes.pop(); sauver(); majApercu(); } }) : null)));
    // Barre d'outils de la note sélectionnée.
    if (selection === null) barreSelection.replaceChildren(el("p", { class: "aide", text: "Astuce : clique sur une note (ici ou sur la portée) pour la supprimer, changer sa durée ou ajouter des notes juste après." }));
    else if (selection < 0) barreSelection.replaceChildren(
      el("span", { text: "Les nouvelles notes s'ajoutent au tout début." }),
      el("button", { type: "button", icone: "croix", text: "Écrire à la fin", onclick: () => { selection = null; majApercu(); } }));
    else {
      const n = etat.notes[selection];
      barreSelection.replaceChildren(
        el("strong", { text: `Sélection : ${texteNote(n)}` }),
        el("button", { type: "button", icone: "poubelle", text: "Supprimer", onclick: supprimerChoisie }),
        el("button", { type: "button", icone: "debut", text: "Écrire avant", onclick: () => { selection--; majApercu(); } }),
        el("button", { type: "button", icone: "croix", text: "Écrire à la fin", onclick: () => { selection = null; majApercu(); } }),
        el("span", { class: "detail", text: n.partie !== undefined ? "Les notes que tu tapes s'ajoutent juste après." : "Clique une durée en haut pour la changer. Les notes que tu tapes s'ajoutent juste après." }));
    }
    if (!etat.notes.some((n) => n.partie === undefined)) {
      apercu.replaceChildren(el("p", { class: "aide", text: "Choisis une durée, puis clique sur les doigtés pour écrire ta mélodie." }));
      return;
    }
    const suivi = [];
    const visuel = preparer(versAbc({ titre: titre(), mesure: etat.mesure, tempo: etat.tempo, notes: etat.notes }, suivi), apercu, {
      add_classes: true,
      clickListener: (abcelem) => {
        const k = elementsNotes(visuel).indexOf(abcelem);
        if (k >= 0 && suivi[k] !== undefined) choisir(suivi[k]);
      },
    });
    // Surligne la note choisie sur la portée (une note peut être coupée en deux par la barre de mesure).
    if (selection !== null && selection >= 0) {
      elementsNotes(visuel).forEach((x, k) => {
        if (suivi[k] === selection) for (const e of x.abselem?.elemset || []) e.classList?.add("choisie");
      });
    }
  }
  // Les notes et silences de la portée, dans l'ordre d'écriture.
  const elementsNotes = (visuel) => visuel.lines.filter((l) => l.staff).flatMap((l) => l.staff[0].voices[0].filter((x) => x.el_type === "note" && x.duration > 0));
  const abc = () => versAbc({ titre: titre(), mesure: etat.mesure, tempo: etat.tempo, notes: etat.notes });

  const boutonEcouter = el("button", { type: "button", icone: "lecture", text: "Écouter" });
  boutonEcouter.addEventListener("click", async () => {
    if (lecteur) {
      lecteur.arreter();
      lecteur = null;
      ecrire(boutonEcouter, "Écouter", "lecture");
      return;
    }
    if (!etat.notes.some((n) => n.partie === undefined)) return;
    const visuel = preparer(abc(), apercu, { add_classes: true });
    lecteur = new Lecteur(visuel, {
      surNote: (ev) => {
        apercu.querySelectorAll(".joue").forEach((e) => e.classList.remove("joue"));
        for (const g of ev.elements || []) for (const e of g) e.classList.add("joue");
      },
      surFin: () => {
        lecteur?.arreter();
        lecteur = null;
        ecrire(boutonEcouter, "Écouter", "lecture");
        apercu.querySelectorAll(".joue").forEach((e) => e.classList.remove("joue"));
      },
    });
    ecrire(boutonEcouter, "Arrêter", "arret");
    try {
      await lecteur.jouer({ qpm: etat.tempo, instrument: 79, metronome: false, mesure: { num: 4, den: 4 } });
    } catch {
      message.textContent = "Impossible de lancer l'écoute (connexion internet nécessaire pour charger le son).";
    }
  });

  // Dicter au micro : chaque note tenue un quart de seconde est ajoutée avec la durée choisie.
  const boutonMicro = el("button", { type: "button", icone: "micro", text: "Dicter au micro" });
  const infoMicro = el("span", { class: "verif" });
  function stopMicro() {
    finirRythme?.();
    finirRythme = null;
    pulsation.arreter();
    temoins.replaceChildren();
    couperMicro?.();
    couperMicro = null;
    ecrire(boutonMicro, "Dicter au micro", "micro");
    infoMicro.textContent = "";
  }
  // Option : la dictée mesure le rythme joué (au tempo choisi, avec un métronome visuel).
  const caseRythme = el("input", { type: "checkbox" });
  caseRythme.checked = etat.rythme !== false;
  caseRythme.addEventListener("change", () => { etat.rythme = caseRythme.checked; sauver(); });
  const temoins = el("span", { class: "temoins", "aria-hidden": "true" });
  // Métronome muet : un clic sonore serait entendu par le micro.
  const pulsation = new Metronome((t, n) => {
    temoins.replaceChildren(...Array.from({ length: n }, (_, i) => el("span", { class: i === t ? "temoin actif" : "temoin" })));
  });
  pulsation.clic = () => {};
  let finirRythme = null;

  boutonMicro.addEventListener("click", async () => {
    if (couperMicro) return stopMicro();
    let candidate = null;
    let depuis = 0;
    let derniereAjoutee = null;
    let pic = 0;
    const rythme = caseRythme.checked;
    let enCours = null; // note en train de sonner : { note, debut }
    let finSon = null; // moment où le son s'est arrêté
    const arrondi = (ms) => arrondirDuree(ms, etat.tempo, etat.mesure);
    // Ferme la note précédente : sa durée va de son début à la fin du son (ou au début de la suivante).
    const fermer = (maintenant) => {
      if (!enCours) return;
      const fin = finSon ?? maintenant;
      enCours.note.duree = arrondi(fin - enCours.debut);
      const pause = maintenant - fin;
      enCours = null;
      if (finSon !== null && arrondi(pause) >= 2 && pause > 150) return arrondi(pause);
      return 0;
    };
    finirRythme = () => {
      if (rythme && enCours) {
        fermer(performance.now());
        sauver();
        majApercu();
      }
      enCours = null;
    };
    try {
      couperMicro = await ecouterMicro(contexteAudio(), (m, volume, t) => {
        if (!m) pic = 0;
        const midi = m ? Math.round(m.midi) - DECALAGE_OCTAVE_SON : null;
        const connue = midi !== null && NOTES.some((n) => n.midi === midi) && Math.abs(m.midi - Math.round(m.midi)) < 0.35;
        if (!connue) {
          if (enCours && finSon === null) finSon = t;
          candidate = null;
          derniereAjoutee = null; // un silence permet de rejouer la même note
          infoMicro.textContent = "J'écoute…";
          return;
        }
        // Coup de langue (le volume retombe) : on pourra rejouer la même note.
        if (volume < pic * 0.5) {
          derniereAjoutee = null;
          candidate = null;
          pic = volume;
        }
        pic = Math.max(pic * 0.995, volume);
        if (midi !== candidate) {
          candidate = midi;
          depuis = t;
        }
        infoMicro.textContent = `J'entends ${nomNote(midi)}`;
        if (t - depuis >= 250 && midi !== derniereAjoutee) {
          derniereAjoutee = midi;
          if (rythme) {
            const silence = fermer(depuis);
            if (silence) inserer({ midi: null, duree: silence });
            enCours = { note: ajouter(midi), debut: depuis };
            finSon = null;
          } else ajouter(midi);
        }
      }, { intervalle: 0 });
      ecrire(boutonMicro, "Arrêter la dictée", "arret");
      if (rythme) {
        pulsation.demarrer({ qpm: etat.tempo, mesure: { num: +etat.mesure.split("/")[0], den: +etat.mesure.split("/")[1] } });
        infoMicro.textContent = `J'écoute… joue en suivant les points (tempo ${etat.tempo}). Les durées seront mesurées.`;
      } else infoMicro.textContent = "J'écoute… joue tes notes une par une (avec la durée choisie).";
    } catch (e) {
      infoMicro.textContent = e?.name === "NotAllowedError" ? "Le micro est bloqué." : "Micro indisponible.";
    }
  });

  majDurees();
  majApercu();
  const element = el("div", { class: "editeur-clavier" },
    el("div", { class: "commandes" }, choixMesure, el("label", {}, "Tempo ", champTempo)),
    el("h4", { text: "1. Durée" }), boutonsDuree,
    el("h4", { text: "2. Notes" }), clavier,
    el("div", { class: "commandes" }, boutonMicro,
      el("label", { class: "case" }, caseRythme, " Noter mon rythme (au tempo choisi)"), temoins, infoMicro),
    el("div", { class: "commandes parties" }, champPartie, boutonPartie),
    el("h4", { text: "Ta mélodie" }), liste, barreSelection, apercu,
    el("div", { class: "commandes" }, boutonEcouter,
      el("button", { type: "button", text: "Tout effacer", onclick: () => { etat.notes = []; selection = null; sauver(); majApercu(); } })),
    message);

  return {
    element,
    abc,
    vide: () => !etat.notes.some((n) => n.partie === undefined),
    viderBrouillon: () => { etat.notes = []; sauver(); },
    arreter: () => { lecteur?.arreter(); lecteur = null; stopMicro(); },
  };
}
