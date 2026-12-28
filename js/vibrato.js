// Analyse du vibrato : compte les vagues d'une note longue et vérifie qu'elles sont régulières.

const HAUTEUR_MIN = 4; // en cents : en dessous, c'est le tremblement normal d'une note droite

// points : [{ t: millisecondes, c: hauteur en cents }]. periode : durée voulue d'une vague (ms).
// Renvoie { vagues, regulieres, largeur (cents), periodeMoyenne (ms) }.
export function analyserVibrato(points, periode) {
  const vide = { vagues: 0, regulieres: 0, largeur: 0, periodeMoyenne: 0 };
  if (points.length < 10) return vide;
  const moyenneAutour = (t, demi) => {
    let s = 0;
    let n = 0;
    for (const p of points) if (Math.abs(p.t - t) <= demi) (s += p.c), n++;
    return s / n;
  };
  // Petit lissage, puis on retire la dérive lente (la note qui monte ou descend dans son ensemble).
  const courbe = points.map((p) => ({ t: p.t, y: moyenneAutour(p.t, 30) - moyenneAutour(p.t, periode / 2) }));
  const tries = courbe.map((p) => Math.abs(p.y)).sort((a, b) => a - b);
  const hauteur = tries[Math.floor(tries.length * 0.9)];
  if (hauteur < HAUTEUR_MIN) return vide;
  // Une vague = passer nettement en haut, puis nettement en bas.
  const seuil = Math.max(HAUTEUR_MIN * 0.6, hauteur * 0.4);
  const montees = [];
  let enHaut = false;
  let precedent = courbe[0];
  let zero = courbe[0].t;
  for (const p of courbe) {
    if (precedent.y <= 0 && p.y > 0) zero = p.t;
    if (!enHaut && p.y > seuil) {
      enHaut = true;
      montees.push(zero);
    } else if (enHaut && p.y < -seuil) enHaut = false;
    precedent = p;
  }
  const ecarts = montees.slice(1).map((t, i) => t - montees[i]);
  return {
    vagues: montees.length,
    regulieres: ecarts.filter((e) => Math.abs(e - periode) <= periode * 0.35).length,
    largeur: Math.round(hauteur * 2),
    periodeMoyenne: ecarts.length ? ecarts.reduce((s, e) => s + e, 0) / ecarts.length : 0,
  };
}
