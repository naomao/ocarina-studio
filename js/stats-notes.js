// Statistiques des notes jouées au karaoké (chansons et leçons) : quelles notes et quels
// passages (note → note suivante) sont souvent ratés. Sert à l'entraînement ciblé.
// Chaque appareil a sa propre colonne de chiffres, pour que la synchro additionne sans compter deux fois.

const CLE = "ocarina-studio.stats-notes";
const CLE_APPAREIL = "ocarina-studio.appareil";

function appareil() {
  let id = localStorage.getItem(CLE_APPAREIL);
  if (!id) {
    id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    localStorage.setItem(CLE_APPAREIL, id);
  }
  return id;
}

export function tout() {
  try {
    return JSON.parse(localStorage.getItem(CLE) || "{}") || {};
  } catch {
    return {};
  }
}
export function remplacerTout(t) {
  localStorage.setItem(CLE, JSON.stringify(t));
}

// resultats : liste dans l'ordre de jeu, [{ midi, juste }]
export function enregistrer(resultats) {
  if (!resultats.length) return;
  const t = tout();
  const id = appareil();
  const a = t[id] || { notes: {}, passages: {}, total: 0 };
  resultats.forEach((r, i) => {
    const n = (a.notes[r.midi] ||= [0, 0]); // [essais, ratées]
    n[0]++;
    if (!r.juste) n[1]++;
    const prec = resultats[i - 1];
    if (prec && prec.midi !== r.midi) {
      const p = (a.passages[`${prec.midi}>${r.midi}`] ||= [0, 0]);
      p[0]++;
      if (!r.juste) p[1]++;
    }
    a.total++;
  });
  t[id] = a;
  remplacerTout(t);
  window.dispatchEvent(new Event("ocarina-modifie"));
}

// Additionne les chiffres de tous les appareils.
export function cumul() {
  const notes = {};
  const passages = {};
  for (const a of Object.values(tout())) {
    for (const [k, [e, r]] of Object.entries(a.notes || {})) {
      const x = (notes[k] ||= [0, 0]);
      x[0] += e;
      x[1] += r;
    }
    for (const [k, [e, r]] of Object.entries(a.passages || {})) {
      const x = (passages[k] ||= [0, 0]);
      x[0] += e;
      x[1] += r;
    }
  }
  return { notes, passages };
}

// Les plus fragiles d'abord. Taux lissé pour ne pas s'affoler sur une seule erreur.
function classer(table, minimum) {
  return Object.entries(table)
    .filter(([, [essais]]) => essais >= minimum)
    .map(([cle, [essais, ratees]]) => ({ cle, essais, ratees, taux: ratees / essais, poids: (ratees + 0.5) / (essais + 2) }))
    .filter((x) => x.ratees > 0)
    .sort((a, b) => b.poids - a.poids);
}

export function notesFragiles(n = 3) {
  return classer(cumul().notes, 3).slice(0, n).map((x) => ({ ...x, midi: +x.cle }));
}

export function passagesFragiles(n = 3) {
  return classer(cumul().passages, 2).slice(0, n).map((x) => {
    const [de, vers] = x.cle.split(">").map(Number);
    return { ...x, de, vers };
  });
}

// Synchro : pour chaque appareil, on garde la version qui a le plus de notes jouées.
export function fusionner(local, distant) {
  const r = { ...local };
  for (const [id, a] of Object.entries(distant || {})) if (!r[id] || (a.total || 0) > (r[id].total || 0)) r[id] = a;
  return r;
}
