// Progrès dans les leçons : notes vérifiées, meilleurs scores des exercices, leçons terminées.
// Chaque leçon porte sa date de modification (« maj ») pour la synchro entre appareils.
import { LECONS } from "./lecons.js?v=18";

const CLE = "ocarina-studio.lecons";
export const REUSSITE = 80; // score minimum pour réussir un exercice

export function tout() {
  try {
    return JSON.parse(localStorage.getItem(CLE) || "{}") || {};
  } catch {
    return {};
  }
}
export function remplacerTout(p) {
  localStorage.setItem(CLE, JSON.stringify(p));
}

export function de(id) {
  const p = tout()[id] || {};
  return { notes: p.notes || {}, exercices: p.exercices || {}, terminee: p.terminee || null, maj: p.maj || "" };
}

function ecrire(id, p) {
  const t = tout();
  t[id] = { ...p, maj: new Date().toISOString() };
  remplacerTout(t);
  window.dispatchEvent(new Event("ocarina-modifie"));
}

function verifierFin(lecon, p) {
  if (!p.terminee && estComplete(lecon, p)) p.terminee = new Date().toISOString();
}

export function estComplete(lecon, p = de(lecon.id)) {
  return lecon.notes.every((m) => p.notes[m]) && lecon.exercices.every((e) => (p.exercices[e.id] ?? -1) >= REUSSITE);
}

export function noteVerifiee(lecon, midi) {
  const p = de(lecon.id);
  if (p.notes[midi]) return p;
  p.notes[midi] = true;
  verifierFin(lecon, p);
  ecrire(lecon.id, p);
  return p;
}

export function scoreExercice(lecon, exId, score) {
  const p = de(lecon.id);
  if ((p.exercices[exId] ?? -1) >= score) return p;
  p.exercices[exId] = score;
  verifierFin(lecon, p);
  ecrire(lecon.id, p);
  return p;
}

// Nombre d'étapes faites / total, pour la barre de progression.
export function avancement(lecon, p = de(lecon.id)) {
  const total = lecon.notes.length + lecon.exercices.length;
  const faites = lecon.notes.filter((m) => p.notes[m]).length + lecon.exercices.filter((e) => (p.exercices[e.id] ?? -1) >= REUSSITE).length;
  return { faites, total };
}

export function prochaineLecon() {
  return LECONS.find((l) => !de(l.id).terminee) || null;
}

// Fusion pour la synchro : les progrès ne font que s'ajouter, on garde donc le meilleur des deux.
export function fusionner(local, distant) {
  const r = { ...local };
  for (const [id, d] of Object.entries(distant || {})) {
    const l = r[id];
    if (!l) {
      r[id] = d;
      continue;
    }
    const exercices = { ...l.exercices };
    for (const [e, s] of Object.entries(d.exercices || {})) exercices[e] = Math.max(exercices[e] ?? -1, s);
    const termines = [l.terminee, d.terminee].filter(Boolean).sort();
    r[id] = {
      notes: { ...l.notes, ...d.notes },
      exercices,
      terminee: termines[0] || null,
      maj: (l.maj || "") > (d.maj || "") ? l.maj : d.maj,
    };
  }
  return r;
}
