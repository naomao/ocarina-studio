import { el } from "../outils.js?v=15";
import { NOTES } from "../notes.js?v=15";
import { dessinOcarina } from "../dessin.js?v=15";
import { contexteAudio } from "../lecteur.js?v=15";
import { ecouterMicro } from "../hauteur.js?v=15";
import { solfege } from "../notation.js?v=15";

function jouerNote(midiEcrit) {
  const ctx = contexteAudio();
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.frequency.value = 440 * 2 ** ((midiEcrit + 12 - 69) / 12);
  const t = ctx.currentTime;
  vol.gain.setValueAtTime(0, t);
  vol.gain.linearRampToValueAtTime(0.3, t + 0.05);
  vol.gain.setValueAtTime(0.3, t + 1.1);
  vol.gain.linearRampToValueAtTime(0, t + 1.3);
  osc.connect(vol).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 1.35);
}

const TOLERANCE_CENTS = 30; // juste si on est à moins de 30 cents de la note
const TENUE_MS = 500; // il faut tenir la note juste une demi-seconde

export function vueDoigtes(racine) {
  let couper = null; // arrête le micro
  let cible = null; // { note, carte, sortie, quandJuste }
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
      if (cible.sortie) cible.sortie.textContent = e.name === "NotAllowedError" ? "Micro bloqué : autorise-le pour ce site." : "Micro indisponible.";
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
      if (Math.abs(cents) >= 50) {
        sortie.textContent = `Tu joues : ${nomEcrit(m.midi)} ✗`;
      } else {
        const sens = cents > 0 ? `+${cents}` : `${cents}`;
        sortie.textContent = juste ? `${cible.note.solfege.split(" / ")[0]} · ${sens} cents ✓` : `${cible.note.solfege.split(" / ")[0]} · ${sens} cents : ${cents > 0 ? "souffle moins fort" : "souffle plus fort"}`;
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

  // --- Défi : une note au hasard ---
  const zoneDefi = el("div", { class: "defi", hidden: true });
  const defiNote = el("p", { class: "defi-note" });
  const defiSortie = el("p", { class: "verif" });
  const defiCompte = el("p", { class: "defi-compte" });
  const caseCacher = el("input", { type: "checkbox" });
  let reussis = 0;
  let precedent = null;
  zoneDefi.append(defiNote, defiSortie, defiCompte,
    el("label", { class: "case" }, caseCacher, " Cacher les doigtés (pour tester ta mémoire)"),
    el("div", { class: "actions" },
      el("button", { type: "button", text: "Note suivante", onclick: () => noteAuHasard() }),
      el("button", { type: "button", text: "Arrêter le défi", onclick: () => {
        arreter();
        zoneDefi.hidden = true;
        grille.classList.remove("caches");
        boutonDefi.hidden = false;
      } })));
  caseCacher.addEventListener("change", () => grille.classList.toggle("caches", caseCacher.checked));

  function noteAuHasard() {
    let n;
    do n = NOTES[Math.floor(Math.random() * NOTES.length)];
    while (NOTES.length > 1 && n === precedent);
    precedent = n;
    defiNote.replaceChildren("Joue : ", el("strong", { text: n.solfege }), el("span", { class: "stl", text: ` (${n.stl} · ${n.lettre})` }));
    defiCompte.textContent = reussis ? `${reussis} note${reussis > 1 ? "s" : ""} réussie${reussis > 1 ? "s" : ""}` : "";
    ecouter({ note: n, sortie: defiSortie, quandJuste: () => {
      reussis++;
      defiCompte.textContent = `${reussis} note${reussis > 1 ? "s" : ""} réussie${reussis > 1 ? "s" : ""}`;
      setTimeout(() => zoneDefi.isConnected && !zoneDefi.hidden && noteAuHasard(), 1200);
    } });
  }

  const boutonDefi = el("button", { type: "button", class: "principal", text: "🎲 Défi : jouer des notes au hasard", onclick: () => {
    reussis = 0;
    zoneDefi.hidden = false;
    boutonDefi.hidden = true;
    noteAuHasard();
  } });

  const grille = el(
    "ul",
    { class: "grille-doigtes" },
    NOTES.map((n) => {
      const sortie = el("p", { class: "verif" });
      const carte = el(
        "li",
        { class: "carte" },
        el("div", { class: "tete" }, el("span", { class: "solfege", text: n.solfege }), el("span", { class: "stl", text: n.stl })),
        el("div", { class: "lettre", text: `${n.lettre} · ${n.id}` }),
        dessinOcarina(n.ouverts, { titre: `Doigté ${n.solfege} ${n.id}` }),
        n.remarque ? el("p", { class: "remarque", text: n.remarque }) : null,
        el("div", { class: "boutons-carte" },
          el("button", { type: "button", class: "ecouter", text: "▶ Écouter", onclick: () => jouerNote(n.midi) }),
          el("button", { type: "button", class: "verifier", text: "🎤 Vérifier", onclick: () => {
            if (!zoneDefi.hidden) {
              zoneDefi.hidden = true;
              boutonDefi.hidden = false;
              grille.classList.remove("caches");
            }
            ecouter({ note: n, carte, sortie });
          } }),
        ),
        sortie,
      );
      return carte;
    }),
  );

  racine.replaceChildren(
    el(
      "section",
      {},
      el("h2", { text: "Les 21 doigtés" }),
      el("p", { class: "aide", text: "Rond noir = trou bouché, rond blanc = trou ouvert. L'accordeur affiche une octave au-dessus de la note écrite (Do grave = C5)." }),
      el("p", { class: "aide", text: "🎤 « Vérifier » écoute ton ocarina : tiens la note une demi-seconde, la carte devient verte si elle est juste." }),
      boutonDefi,
      zoneDefi,
      grille,
    ),
  );
  return arreter;
}
