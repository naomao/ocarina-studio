// Lit une partition abcjs et la transforme en mesures de notes simples.
const ABCJS = window.ABCJS;

// Rend l'ABC (en portée si `cible` est donné, sinon hors écran) et prépare les hauteurs MIDI.
export function preparer(abc, cible = null, options = {}) {
  const conteneur = cible || document.createElement("div");
  const [visuel] = ABCJS.renderAbc(conteneur, abc, {
    responsive: "resize",
    add_classes: true,
    paddingtop: 0,
    paddingbottom: 0,
    ...options,
  });
  visuel.setUpAudio(); // ajoute midiPitches à chaque note
  // visualTranspose change les noms des notes mais pas midiPitches : on retient le décalage.
  visuel.transposition = options.visualTranspose || 0;
  return visuel;
}

export function tempoQpm(visuel) {
  const t = visuel.metaText.tempo;
  if (t && t.bpm) {
    const duree = (t.duration || [0.25]).reduce((a, b) => a + b, 0);
    return Math.round(t.bpm * (duree / 0.25));
  }
  return 100;
}

export function mesure(visuel) {
  const m = visuel.getMeter();
  if (m && m.value && m.value[0]) return { num: +m.value[0].num, den: +m.value[0].den };
  return { num: 4, den: 4 };
}

function armureBemols(visuel) {
  const portee = visuel.lines.find((l) => l.staff)?.staff[0];
  return !!portee?.key?.accidentals?.some((a) => a.acc === "flat");
}

// Renvoie [[{ type: "note"|"silence", midi, duree, startChar, bemols, lie }]] (une liste par mesure).
export function mesures(visuel) {
  const bemolsArmure = armureBemols(visuel);
  const resultat = [[]];
  let precedent = null;
  for (const ligne of visuel.lines) {
    if (!ligne.staff) continue;
    const voix = ligne.staff[0].voices[0];
    for (const el of voix) {
      if (el.el_type === "bar") {
        if (resultat[resultat.length - 1].length) resultat.push([]);
        continue;
      }
      if (el.el_type !== "note") continue;
      const duree = el.duration || 0;
      if (!duree) continue;
      const courante = resultat[resultat.length - 1];
      // Texte écrit au-dessus de la note ("^Refrain") : début d'une partie.
      const etiquette = (el.chord || []).filter((c) => c.position === "above").map((c) => c.name).join(" ") || undefined;
      if (el.rest) {
        if (el.rest.type !== "spacer") courante.push({ type: "silence", duree, startChar: el.startChar, etiquette });
        continue;
      }
      const hauteurs = el.midiPitches || [];
      const lie = !hauteurs.length && precedent;
      const midi = hauteurs.length ? hauteurs[hauteurs.length - 1].pitch + (visuel.transposition || 0) : precedent?.midi;
      if (midi === undefined) continue;
      const alteration = el.pitches?.[el.pitches.length - 1]?.accidental;
      const bemols = alteration === "flat" || (alteration !== "sharp" && bemolsArmure);
      const note = { type: "note", midi, duree, startChar: el.startChar, bemols, lie: !!lie, etiquette };
      courante.push(note);
      precedent = note;
    }
  }
  return resultat.filter((m) => m.length);
}

// Cherche le décalage (en demi-tons) qui fait tenir la chanson dans l'étendue de l'ocarina,
// en préférant peu de dièses/bémols et un petit décalage. notes : hauteurs MIDI écrites.
const GAMME_FA = new Set([5, 7, 9, 10, 0, 2, 4]);
export function meilleureTransposition(notes, min = 57, max = 77) {
  if (!notes.length) return 0;
  let meilleur = null;
  for (let t = -12; t <= 12; t++) {
    const hors = notes.filter((m) => m + t < min || m + t > max).length;
    const alterees = notes.filter((m) => !GAMME_FA.has((((m + t) % 12) + 12) % 12)).length;
    const cout = hors * 100 + alterees + Math.abs(t) * 0.3 + (t % 12 === 0 ? 0 : 2);
    if (!meilleur || cout < meilleur.cout) meilleur = { t, cout, hors };
  }
  return meilleur.t;
}
