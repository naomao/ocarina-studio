// Outils pour synchroniser plusieurs appareils : chaque chanson ou séance porte la date de
// sa dernière modification (« maj »), et chaque suppression laisse une trace datée.
// Ainsi, en fusionnant deux copies, on garde toujours la version la plus récente.

const CLE_SUPPR = "ocarina-studio.suppressions";
export const EVENEMENT = "ocarina-modifie";

export function suppressions() {
  try {
    const s = JSON.parse(localStorage.getItem(CLE_SUPPR) || "{}");
    return { chansons: s.chansons || {}, seances: s.seances || {} };
  } catch {
    return { chansons: {}, seances: {} };
  }
}

export function ecrireSuppressions(s) {
  localStorage.setItem(CLE_SUPPR, JSON.stringify(s));
}

const sansMaj = (o) => {
  const { maj, ...reste } = o;
  return JSON.stringify(reste);
};

// Compare l'ancienne et la nouvelle liste : date les éléments modifiés ou ajoutés,
// note les éléments supprimés. `genre` = "chansons" ou "seances".
export function horodater(ancienne, nouvelle, genre) {
  const maintenant = new Date().toISOString();
  const avant = new Map(ancienne.map((o) => [o.id, o]));
  let change = false;
  for (const o of nouvelle) {
    const a = avant.get(o.id);
    if (!a || sansMaj(a) !== sansMaj(o)) {
      o.maj = maintenant;
      change = true;
    }
    avant.delete(o.id);
  }
  if (avant.size) {
    const s = suppressions();
    for (const id of avant.keys()) s[genre][id] = maintenant;
    ecrireSuppressions(s);
    change = true;
  }
  if (change && typeof window !== "undefined") window.dispatchEvent(new Event(EVENEMENT));
}

// La plus récente gagne. À égalité (par exemple deux copies jamais modifiées depuis
// l'arrivée de la synchro), on garde la plus complète, de la même façon sur les deux appareils.
function plusRecente(a, b) {
  const ma = a.maj || "", mb = b.maj || "";
  if (ma !== mb) return ma > mb;
  const ja = JSON.stringify(a), jb = JSON.stringify(b);
  return ja.length !== jb.length ? ja.length > jb.length : ja > jb;
}

// Fusionne deux listes { id, maj? } en tenant compte des suppressions des deux côtés.
export function fusionnerListes(locale, distante, supprLocales, supprDistantes) {
  const suppr = { ...supprLocales };
  for (const [id, d] of Object.entries(supprDistantes || {})) if (!suppr[id] || d > suppr[id]) suppr[id] = d;
  const parId = new Map();
  for (const o of locale) parId.set(o.id, o);
  for (const o of distante || []) {
    if (!o || typeof o.id !== "string") continue;
    const l = parId.get(o.id);
    if (!l || plusRecente(o, l)) parId.set(o.id, o);
  }
  const liste = [...parId.values()].filter((o) => !suppr[o.id] || (o.maj || "") > suppr[o.id]);
  return { liste, suppr };
}
