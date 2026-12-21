// Niveau de difficulté d'une chanson (1 à 5), calculé à partir de la partition, et notions
// qu'elle fait travailler (pour recommander la chanson suivante).
import { preparer, mesures, tempoQpm, mesure as lireMesure } from "./partition.js?v=20";
import { solfege } from "./notation.js?v=20";
import * as stock from "./stockage.js?v=20";

const CLE_CACHE = "ocarina-studio.difficulte";
const VERSION_CALCUL = 2;
let cache = null;

function lireCache() {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(CLE_CACHE) || "{}");
    if (cache.v !== VERSION_CALCUL) cache = { v: VERSION_CALCUL };
  } catch {
    cache = { v: VERSION_CALCUL };
  }
  return cache;
}

function hachage(texte) {
  let h = 2166136261;
  for (let i = 0; i < texte.length; i++) h = Math.imul(h ^ texte.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

const borne = (x) => Math.max(0, Math.min(1, x));

// Analyse d'une partition : { score, niveau, notions: [{ id, nom }] }
export function analyser(abc) {
  const c = lireCache();
  const cle = hachage(abc);
  if (c[cle]) return c[cle];
  let resultat;
  try {
    resultat = calculer(abc);
  } catch (e) {
    console.error(e);
    resultat = { score: 0, niveau: 1, notions: [] };
  }
  c[cle] = resultat;
  try {
    localStorage.setItem(CLE_CACHE, JSON.stringify(c));
  } catch {}
  return resultat;
}

function calculer(abc) {
  const visuel = preparer(abc.replace(/^[TCSNZH]:.*(\r?\n|$)/gm, ""));
  const toutes = mesures(visuel).flat();
  const notes = toutes.filter((n) => n.type === "note" && !n.lie);
  const n = notes.length || 1;
  const midis = notes.map((x) => x.midi);
  const min = Math.min(...midis);
  const max = Math.max(...midis);
  const qpm = tempoQpm(visuel);
  const mes = lireMesure(visuel);
  const notions = new Map();
  const ajouter = (id, nom) => notions.set(id, nom);

  // Hauteurs
  const aigues = notes.filter((x) => x.midi >= 74).length; // Ré aigu et plus
  const graves = notes.filter((x) => x.midi <= 59).length; // La, Si♭, Si graves (sous-trous, souffle doux)
  const chromatiques = notes.filter((x) => [1, 3, 6, 8].includes(x.midi % 12) || (x.midi % 12 === 10 && !x.bemols)).length;
  for (const x of notes) {
    if (x.midi >= 74) ajouter(`note-${x.midi}`, `${solfege(x.midi, x.bemols)} aigu`);
    if (x.midi <= 59) ajouter(`note-${x.midi}`, `${solfege(x.midi, x.bemols)} grave`);
    if ([1, 3, 6, 8, 10].includes(x.midi % 12)) ajouter(`note-${x.midi % 12}`, solfege(x.midi, x.bemols));
  }

  // Sauts
  let sauts = 0;
  for (let i = 1; i < notes.length; i++) if (Math.abs(notes[i].midi - notes[i - 1].midi) >= 7) sauts++;
  if (sauts / n > 0.08) ajouter("sauts", "grands sauts");

  // Rythme (durées en fraction de ronde : 0.25 = noire)
  const durees = toutes.filter((x) => x.type === "note").map((x) => x.duree);
  const courtes = durees.filter((d) => d < 0.25 - 1e-6).length;
  const doubles = durees.some((d) => d < 0.125 - 1e-6);
  const pointees = durees.some((d) => [0.375, 0.1875].some((v) => Math.abs(d - v) < 1e-3));
  const triolets = durees.some((d) => Math.abs(d * 3 - Math.round(d * 3)) < 1e-3 && Math.abs(d * 8 - Math.round(d * 8)) > 1e-3);
  if (courtes) ajouter("croches", "croches");
  if (doubles) ajouter("doubles", "doubles croches");
  if (pointees) ajouter("pointees", "notes pointées");
  if (triolets) ajouter("triolets", "triolets");
  if (mes.num === 3 && mes.den === 4) ajouter("3-4", "mesure à 3 temps");
  if (mes.den === 8) ajouter("compose", `mesure en ${mes.num}/${mes.den}`);

  // Vitesse : notes jouées par seconde au tempo écrit
  const noires = durees.reduce((t, d) => t + d, 0) / 0.25 || 1;
  const parSeconde = (notes.length / noires) * (qpm / 60);
  if (parSeconde > 3) ajouter("rapide", "tempo rapide");

  let score = 0;
  score += borne((max - min - 5) / 12) * 2; // étendue
  score += borne((aigues / n) * 4) * 1.5 + (max >= 76 ? 0.5 : 0); // aigus
  score += borne((graves / n) * 5) * 1.5; // graves
  score += borne((chromatiques / n) * 5) * 1.5; // altérations
  score += borne((courtes / Math.max(1, durees.length)) * 2) + (doubles ? 0.5 : 0) + (pointees ? 0.3 : 0) + (triolets ? 0.4 : 0); // rythme
  score += borne((parSeconde - 1.5) / 3) * 2; // vitesse
  score += borne((notes.length - 20) / 100); // longueur
  score += borne((sauts / n) * 5); // sauts

  const niveau = score < 2 ? 1 : score < 3.5 ? 2 : score < 5 ? 3 : score < 6.5 ? 4 : 5;
  return { score: Math.round(score * 100) / 100, niveau, notions: [...notions].map(([id, nom]) => ({ id, nom })) };
}

// Niveau affiché : celui choisi à la main s'il existe, sinon le niveau calculé.
export function niveau(chanson) {
  return chanson.niveauPerso || analyser(chanson.abc).niveau;
}

export function etoiles(n) {
  return "★".repeat(n) + "☆".repeat(5 - n);
}

// Propose la chanson suivante : pas encore maîtrisée, d'un niveau égal ou juste au-dessus
// de ce qu'on maîtrise, et qui apporte une ou deux notions nouvelles.
export function recommandation(depuis = null) {
  const chansons = stock.toutes();
  const maitrisees = chansons.filter((c) => c.statut === "maitrisee");
  const connues = new Set(maitrisees.flatMap((c) => analyser(c.abc).notions.map((x) => x.id)));
  const reference = depuis ? niveau(depuis) : Math.max(1, ...maitrisees.map(niveau));
  const candidates = chansons
    // On propose une chanson nouvelle : ni maîtrisée, ni déjà en cours.
    .filter((c) => c.statut !== "maitrisee" && c.statut !== "en-cours" && (!depuis || c.id !== depuis.id))
    .map((c) => {
      const a = analyser(c.abc);
      const nouvelles = a.notions.filter((x) => !connues.has(x.id));
      const nv = niveau(c);
      const ecart = nv - reference;
      // Plus c'est bas, mieux c'est.
      let cout = Math.abs(ecart - 0.5) * 2 + Math.abs(nouvelles.length - 1.5);
      if (ecart < 0) cout += 1.5;
      if (ecart > 1) cout += 3 * (ecart - 1);
      return { chanson: c, niveau: nv, nouvelles, cout };
    })
    .sort((a, b) => a.cout - b.cout || a.niveau - b.niveau);
  return candidates[0] || null;
}
