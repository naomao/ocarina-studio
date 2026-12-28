// Records de la section Souffle (synchronisés : on garde toujours le meilleur).
// { expiration: secondes, tenues: { midi: secondes }, langue: { tempo: pourcentage }, echauffements: { "2026-12-28": 1 } }
const CLE = "ocarina-studio.souffle";

export function tout() {
  try {
    const r = JSON.parse(localStorage.getItem(CLE) || "{}") || {};
    return { expiration: r.expiration || 0, tenues: r.tenues || {}, langue: r.langue || {}, echauffements: r.echauffements || {} };
  } catch {
    return { expiration: 0, tenues: {}, langue: {}, echauffements: {} };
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
  const r = { expiration: Math.max(a?.expiration || 0, b?.expiration || 0), tenues: { ...(a?.tenues || {}) }, langue: { ...(a?.langue || {}) }, echauffements: { ...(a?.echauffements || {}) } };
  for (const k of ["tenues", "langue", "echauffements"]) for (const [cle, v] of Object.entries(b?.[k] || {})) r[k][cle] = Math.max(r[k][cle] || 0, v);
  return r;
}

// Jours d'échauffement, à l'heure de l'appareil.
export const cleJour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const faitAujourdhui = () => !!tout().echauffements[cleJour()];
