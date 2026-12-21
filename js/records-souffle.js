// Records de la section Souffle (synchronisés : on garde toujours le meilleur).
// { expiration: secondes, tenues: { midi: secondes }, langue: { tempo: pourcentage } }
const CLE = "ocarina-studio.souffle";

export function tout() {
  try {
    const r = JSON.parse(localStorage.getItem(CLE) || "{}") || {};
    return { expiration: r.expiration || 0, tenues: r.tenues || {}, langue: r.langue || {} };
  } catch {
    return { expiration: 0, tenues: {}, langue: {} };
  }
}
export function remplacerTout(r) {
  localStorage.setItem(CLE, JSON.stringify(r));
}

// Enregistre si c'est un record ; renvoie l'ancien record.
export function proposer(chemin, valeur) {
  const r = tout();
  let ancien;
  if (chemin.length === 1) {
    ancien = r[chemin[0]] || 0;
    if (valeur > ancien) r[chemin[0]] = valeur;
  } else {
    ancien = r[chemin[0]][chemin[1]] || 0;
    if (valeur > ancien) r[chemin[0]][chemin[1]] = valeur;
  }
  if (valeur > ancien) {
    remplacerTout(r);
    window.dispatchEvent(new Event("ocarina-modifie"));
  }
  return ancien;
}

export function fusionner(a, b) {
  const r = { expiration: Math.max(a?.expiration || 0, b?.expiration || 0), tenues: { ...(a?.tenues || {}) }, langue: { ...(a?.langue || {}) } };
  for (const k of ["tenues", "langue"]) for (const [cle, v] of Object.entries(b?.[k] || {})) r[k][cle] = Math.max(r[k][cle] || 0, v);
  return r;
}
