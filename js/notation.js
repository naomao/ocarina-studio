// Conversions d'une hauteur MIDI (note écrite) vers les différentes notations.
import { NOTES } from "./notes.js?v=31";

const SOLFEGE = ["Do", "Do♯", "Ré", "Ré♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
const SOLFEGE_BEMOLS = ["Do", "Ré♭", "Ré", "Mi♭", "Mi", "Fa", "Sol♭", "Sol", "La♭", "La", "Si♭", "Si"];
const LETTRES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const LETTRES_BEMOLS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

// Chiffres STL : notation chiffrée en Fa (1 = Fa … 7 = Mi), ♯ / ♭ / ♮ devant le chiffre hors gamme de Fa.
const STL = ["5", "♯5", "6", "♯6", "7", "1", "♯1", "2", "♯2", "3", "4", "♮4"];
const STL_BEMOLS = ["5", "♭6", "6", "♭7", "7", "1", "♭2", "2", "♭3", "3", "4", "♮4"];

export const MIDI_MIN = 57; // La grave (A3)
export const MIDI_MAX = 77; // Fa aigu (F5)

const pc = (midi) => ((midi % 12) + 12) % 12;

export function solfege(midi, bemols = false) {
  return (bemols ? SOLFEGE_BEMOLS : SOLFEGE)[pc(midi)];
}

export function lettre(midi, bemols = false) {
  return (bemols ? LETTRES_BEMOLS : LETTRES)[pc(midi)];
}

export function lettreOctave(midi, bemols = false) {
  return lettre(midi, bemols) + (Math.floor(midi / 12) - 1);
}

// Renvoie { chiffre, octave } : octave -1 = point dessous, +1 = point dessus.
export function chiffreStl(midi, bemols = false) {
  return {
    chiffre: (bemols ? STL_BEMOLS : STL)[pc(midi)],
    octave: Math.floor((midi - 65) / 12),
  };
}

export function texteStl(midi, bemols = false) {
  const { chiffre, octave } = chiffreStl(midi, bemols);
  const point = octave < 0 ? "\u0323" : "\u0307";
  return chiffre + point.repeat(Math.abs(octave));
}

export function doigte(midi) {
  return NOTES.find((n) => n.midi === midi) || null;
}

export function dansEtendue(midi) {
  return midi >= MIDI_MIN && midi <= MIDI_MAX;
}
