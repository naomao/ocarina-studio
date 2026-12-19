// Table des 21 notes de l'ocarina STL 12 trous en Do (notes écrites, La grave → Fa aigu).
// Source : page « Complete Fingering Charts » du livret STL « The Art of Ocarina ».
//
// Trous (vue de dessus, embouchure vers soi) :
//   LI, LM, LR, LP = index, majeur, annulaire, auriculaire de la main gauche
//   LS = petit sous-trou gauche (près du majeur gauche)
//   RI, RM, RR, RP = index, majeur, annulaire, auriculaire de la main droite
//   RS = petit sous-trou droit (près du majeur droit)
//   LT, RT = pouces gauche et droit (dessous)
//
// `ouverts` liste les trous OUVERTS ; tous les autres sont bouchés.
// `midi` = hauteur écrite. L'ocarina sonne une octave au-dessus (Do grave écrit = C5 à l'accordeur).

export const TROUS = ["LI", "LM", "LR", "LP", "LS", "RI", "RM", "RR", "RP", "RS", "LT", "RT"];

const B = "\u0323"; // point sous le chiffre : octave en dessous
const H = "\u0307"; // point au-dessus : octave au-dessus

export const NOTES = [
  { id: "A3",  midi: 57, lettre: "A",  solfege: "La",        stl: "3" + B,        ouverts: [] },
  { id: "A#3", midi: 58, lettre: "A# / Bb", solfege: "La♯ / Si♭", stl: "4" + B, ouverts: ["RS"] },
  { id: "B3",  midi: 59, lettre: "B",  solfege: "Si",        stl: "♮4" + B,       ouverts: ["LS", "RP"],
    remarque: "Sur le livret, ce dessin est identique à celui du Do♯ grave. À vérifier à l'accordeur." },
  { id: "C4",  midi: 60, lettre: "C",  solfege: "Do",        stl: "5" + B,        ouverts: ["LS", "RS"] },
  { id: "C#4", midi: 61, lettre: "C# / Db", solfege: "Do♯ / Ré♭", stl: "♯5" + B, ouverts: ["LS", "RP"],
    remarque: "Sur le livret, ce dessin est identique à celui du Si grave. À vérifier à l'accordeur." },
  { id: "D4",  midi: 62, lettre: "D",  solfege: "Ré",        stl: "6" + B,        ouverts: ["LS", "RS", "RP"] },
  { id: "D#4", midi: 63, lettre: "D# / Eb", solfege: "Ré♯ / Mi♭", stl: "♯6" + B, ouverts: ["LS", "RR", "RP"] },
  { id: "E4",  midi: 64, lettre: "E",  solfege: "Mi",        stl: "7" + B,        ouverts: ["LS", "RS", "RR", "RP"] },
  { id: "F4",  midi: 65, lettre: "F",  solfege: "Fa",        stl: "1",            ouverts: ["LS", "RS", "RM", "RR", "RP"] },
  { id: "F#4", midi: 66, lettre: "F# / Gb", solfege: "Fa♯ / Sol♭", stl: "♯1",    ouverts: ["LS", "RS", "RI", "RM", "RP"] },
  { id: "G4",  midi: 67, lettre: "G",  solfege: "Sol",       stl: "2",            ouverts: ["LS", "RS", "RI", "RM", "RR", "RP"] },
  { id: "G#4", midi: 68, lettre: "G# / Ab", solfege: "Sol♯ / La♭", stl: "♯2",    ouverts: ["LR", "LS", "RS", "RI", "RM", "RP"] },
  { id: "A4",  midi: 69, lettre: "A",  solfege: "La",        stl: "3",            ouverts: ["LR", "LS", "RS", "RI", "RM", "RR", "RP"] },
  { id: "A#4", midi: 70, lettre: "A# / Bb", solfege: "La♯ / Si♭", stl: "4",      ouverts: ["LM", "LR", "LS", "RS", "RI", "RM", "RP"] },
  { id: "B4",  midi: 71, lettre: "B",  solfege: "Si",        stl: "♮4",           ouverts: ["LM", "LR", "LS", "RS", "RI", "RM", "RR", "RP"] },
  { id: "C5",  midi: 72, lettre: "C",  solfege: "Do",        stl: "5",            ouverts: ["LI", "LM", "LR", "LS", "RS", "RI", "RM", "RR", "RP"] },
  { id: "C#5", midi: 73, lettre: "C# / Db", solfege: "Do♯ / Ré♭", stl: "♯5",    ouverts: ["LI", "LM", "LR", "LS", "RS", "RI", "RM", "RP", "LT"] },
  { id: "D5",  midi: 74, lettre: "D",  solfege: "Ré",        stl: "6",            ouverts: ["LI", "LM", "LR", "LS", "RS", "RI", "RM", "RR", "RP", "LT"] },
  { id: "D#5", midi: 75, lettre: "D# / Eb", solfege: "Ré♯ / Mi♭", stl: "♯6",    ouverts: ["LI", "LM", "LR", "LS", "RS", "RI", "RM", "RP", "LT", "RT"] },
  { id: "E5",  midi: 76, lettre: "E",  solfege: "Mi",        stl: "7",            ouverts: ["LI", "LM", "LR", "LS", "RS", "RI", "RM", "RR", "RP", "LT", "RT"] },
  { id: "F5",  midi: 77, lettre: "F",  solfege: "Fa",        stl: "1" + H,        ouverts: [...TROUS] },
];

export const DECALAGE_OCTAVE_SON = 12; // l'ocarina sonne une octave au-dessus de l'écrit
