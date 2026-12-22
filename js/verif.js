// Vérifier qu'une note est jouée juste : le micro écoute, il faut tenir la note une demi-seconde.
import { NOTES } from "./notes.js?v=32";
import { contexteAudio } from "./lecteur.js?v=32";
import { ecouterMicro } from "./hauteur.js?v=32";
import { solfege } from "./notation.js?v=32";

const TOLERANCE_CENTS = 30; // juste si on est à moins de 30 cents de la note
const TENUE_MS = 500; // il faut tenir la note juste une demi-seconde

// cible : { note (de NOTES), carte (élément à colorer), sortie (texte en direct), quandJuste() }
export function creerVerificateur() {
  let couper = null;
  let cible = null;
  let tenue = 0;
  let dernier = null;

  function nomEcrit(midiSon) {
    const ecrit = Math.round(midiSon) - 12;
    const n = NOTES.find((x) => x.midi === ecrit);
    return n ? n.solfege.split(" / ")[0] : solfege(ecrit);
  }

  async function ecouter(nouvelle) {
    if (cible) {
      cible.carte?.classList.remove("verifie");
      if (cible.sortie && !cible.reussi) cible.sortie.textContent = "";
    }
    cible = nouvelle;
    tenue = 0;
    dernier = null;
    cible.carte?.classList.add("verifie");
    cible.carte?.classList.remove("reussie");
    if (cible.sortie) cible.sortie.textContent = "Joue la note…";
    if (couper) return;
    try {
      couper = await ecouterMicro(contexteAudio(), surMesure);
    } catch (e) {
      if (cible?.sortie) cible.sortie.textContent = e.name === "NotAllowedError" ? "Micro bloqué : autorise-le pour ce site." : "Micro indisponible.";
      cible = null;
    }
  }

  function arreter() {
    couper?.();
    couper = null;
    if (cible) {
      cible.carte?.classList.remove("verifie");
      if (cible.sortie && !cible.reussi) cible.sortie.textContent = "";
    }
    cible = null;
  }

  function surMesure(m, volume, t) {
    if (!cible || cible.reussi) return;
    const dt = dernier === null ? 30 : Math.min(100, t - dernier);
    dernier = t;
    const sortie = cible.sortie;
    if (!m) {
      tenue = 0;
      if (sortie) {
        sortie.textContent = "Joue la note…";
        sortie.className = "verif";
      }
      return;
    }
    const attendu = cible.note.midi + 12;
    const cents = Math.round((m.midi - attendu) * 100);
    const juste = Math.abs(cents) <= TOLERANCE_CENTS;
    if (sortie) {
      const nom = cible.note.solfege.split(" / ")[0];
      if (Math.abs(cents) >= 50) {
        sortie.textContent = `Tu joues : ${nomEcrit(m.midi)} ✗`;
      } else {
        const sens = cents > 0 ? `+${cents}` : `${cents}`;
        sortie.textContent = juste ? `${nom} · ${sens} cents ✓` : `${nom} · ${sens} cents : ${cents > 0 ? "souffle moins fort" : "souffle plus fort"}`;
      }
      sortie.className = `verif ${juste ? "ok" : "ko"}`;
    }
    tenue = juste ? tenue + dt : 0;
    if (tenue >= TENUE_MS) {
      cible.reussi = true;
      cible.carte?.classList.add("reussie");
      if (sortie) sortie.textContent = "✓ Juste ! Bravo";
      cible.quandJuste?.();
    }
  }

  return { ecouter, arreter };
}
