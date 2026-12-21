// Chronomètre de séance. Il continue de tourner si on change de page ou si on ferme l'onglet :
// son état est gardé dans le navigateur. Un seul chronomètre à la fois.
// État : { chanson, cumul (secondes déjà comptées), depuis (horodatage ms si en marche, sinon null), debut (ISO) }

const CLE = "ocarina-studio.chrono";

export function etat() {
  try {
    return JSON.parse(localStorage.getItem(CLE) || "null");
  } catch {
    return null;
  }
}

function ecrire(e) {
  if (e) localStorage.setItem(CLE, JSON.stringify(e));
  else localStorage.removeItem(CLE);
}

export function secondes(e = etat()) {
  if (!e) return 0;
  return e.cumul + (e.depuis ? (Date.now() - e.depuis) / 1000 : 0);
}

export function demarrer(chanson) {
  const e = { chanson, cumul: 0, depuis: Date.now(), debut: new Date().toISOString() };
  ecrire(e);
  return e;
}

export function pause() {
  const e = etat();
  if (e?.depuis) {
    e.cumul = secondes(e);
    e.depuis = null;
    ecrire(e);
  }
  return e;
}

export function reprendre() {
  const e = etat();
  if (e && !e.depuis) {
    e.depuis = Date.now();
    ecrire(e);
  }
  return e;
}

// Arrête le chronomètre et renvoie { chanson, debut, duree } (ou null s'il n'y en avait pas).
export function terminer() {
  const e = etat();
  ecrire(null);
  return e ? { chanson: e.chanson, debut: e.debut, duree: secondes(e) } : null;
}

// Corrige le temps compté (par exemple si on a oublié de lancer ou d'arrêter le chronomètre).
export function corriger(secondesVoulues) {
  const e = etat();
  if (!e) return null;
  e.cumul = Math.max(0, secondesVoulues);
  if (e.depuis) e.depuis = Date.now();
  ecrire(e);
  return e;
}
