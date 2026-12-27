import { el } from "../outils.js?v=35";
import { etiquetteStl, motOctave, stlSansPoints } from "./cellules.js?v=35";
import { NOTES } from "../notes.js?v=35";
import { dessinOcarina } from "../dessin.js?v=35";
import { contexteAudio } from "../lecteur.js?v=35";
import { creerVerificateur } from "../verif.js?v=35";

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

export function vueDoigtes(racine) {
  const { ecouter, arreter } = creerVerificateur();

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
    defiNote.replaceChildren("Joue : ", el("strong", { text: n.solfege + (motOctave(n.midi) ? " " + motOctave(n.midi) : "") }), el("span", { class: "stl", text: ` (${stlSansPoints(n)} · ${n.lettre})` }));
    defiCompte.textContent = reussis ? `${reussis} note${reussis > 1 ? "s" : ""} réussie${reussis > 1 ? "s" : ""}` : "";
    ecouter({ note: n, sortie: defiSortie, quandJuste: () => {
      reussis++;
      defiCompte.textContent = `${reussis} note${reussis > 1 ? "s" : ""} réussie${reussis > 1 ? "s" : ""}`;
      setTimeout(() => zoneDefi.isConnected && !zoneDefi.hidden && noteAuHasard(), 1200);
    } });
  }

  const boutonDefi = el("button", { type: "button", class: "principal", icone: "de", text: "Défi : jouer des notes au hasard", onclick: () => {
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
        el("div", { class: "tete" }, el("span", { class: "solfege" }, n.solfege, motOctave(n.midi) ? el("span", { class: "octave", text: motOctave(n.midi) }) : null), etiquetteStl(n)),
        el("div", { class: "lettre", text: `${n.lettre} · ${n.id}` }),
        dessinOcarina(n.ouverts, { titre: `Doigté ${n.solfege} ${n.id}` }),
        n.remarque ? el("p", { class: "remarque", text: n.remarque }) : null,
        el("div", { class: "boutons-carte" },
          el("button", { type: "button", class: "ecouter", icone: "lecture", text: "Écouter", onclick: () => jouerNote(n.midi) }),
          el("button", { type: "button", class: "verifier", icone: "micro", text: "Vérifier", onclick: () => {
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
      el("p", { class: "aide", text: "« Vérifier » écoute ton ocarina : tiens la note une demi-seconde, la carte devient verte si elle est juste." }),
      boutonDefi,
      zoneDefi,
      grille,
    ),
  );
  return arreter;
}
