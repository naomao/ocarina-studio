import { NOTES, DECALAGE_OCTAVE_SON } from "./notes.js";
import { dessinOcarina } from "./dessin.js";

const CLE = "ocarina-studio.verification-doigtes";
const etat = JSON.parse(localStorage.getItem(CLE) || "{}");

let audio;
function jouer(midiEcrit) {
  audio ??= new AudioContext();
  const freq = 440 * 2 ** ((midiEcrit + DECALAGE_OCTAVE_SON - 69) / 12);
  const osc = audio.createOscillator();
  const vol = audio.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  const t = audio.currentTime;
  vol.gain.setValueAtTime(0, t);
  vol.gain.linearRampToValueAtTime(0.3, t + 0.05);
  vol.gain.setValueAtTime(0.3, t + 1.1);
  vol.gain.linearRampToValueAtTime(0, t + 1.3);
  osc.connect(vol).connect(audio.destination);
  osc.start(t);
  osc.stop(t + 1.35);
}

function sauver() {
  localStorage.setItem(CLE, JSON.stringify(etat));
  majResume();
}

function majResume() {
  const ok = NOTES.filter((n) => etat[n.id] === "ok").length;
  const ko = NOTES.filter((n) => etat[n.id] === "ko").length;
  document.querySelector("#resume").textContent =
    `${ok} juste${ok > 1 ? "s" : ""}, ${ko} à corriger, ${NOTES.length - ok - ko} à vérifier`;
}

function carte(note) {
  const li = document.createElement("li");
  li.className = "carte";
  li.dataset.etat = etat[note.id] || "";

  const tete = document.createElement("div");
  tete.className = "tete";
  const nom = document.createElement("span");
  nom.className = "solfege";
  nom.textContent = note.solfege;
  const stl = document.createElement("span");
  stl.className = "stl";
  stl.textContent = note.stl;
  tete.append(nom, stl);

  const sous = document.createElement("div");
  sous.className = "lettre";
  sous.textContent = `${note.lettre} · ${note.id}`;

  li.append(tete, sous, dessinOcarina(note.ouverts, { titre: `Doigté ${note.solfege} ${note.id}` }));

  if (note.remarque) {
    const p = document.createElement("p");
    p.className = "remarque";
    p.textContent = note.remarque;
    li.append(p);
  }

  const actions = document.createElement("div");
  actions.className = "actions";
  const ecouter = bouton("▶ Écouter", "ecouter", () => jouer(note.midi));
  const ok = bouton("✓ Juste", "ok", () => choisir("ok"));
  const ko = bouton("✗ À corriger", "ko", () => choisir("ko"));
  actions.append(ecouter, ok, ko);
  li.append(actions);

  function choisir(valeur) {
    etat[note.id] = etat[note.id] === valeur ? "" : valeur;
    li.dataset.etat = etat[note.id];
    sauver();
  }
  return li;
}

function bouton(texte, classe, action) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = classe;
  b.textContent = texte;
  b.addEventListener("click", action);
  return b;
}

document.querySelector("#notes").append(...NOTES.map(carte));
majResume();

document.querySelector("#copier").addEventListener("click", async () => {
  const lignes = NOTES.map((n) => {
    const e = etat[n.id] === "ok" ? "juste" : etat[n.id] === "ko" ? "À CORRIGER" : "pas vérifié";
    return `${n.solfege} (${n.id}) : ${e}`;
  });
  const texte = "Vérification des doigtés\n" + lignes.join("\n");
  const msg = document.querySelector("#copie-msg");
  try {
    await navigator.clipboard.writeText(texte);
    msg.textContent = "Copié ! Colle-le dans la conversation avec Claude.";
  } catch {
    msg.textContent = "La copie automatique a échoué : sélectionne le texte ci-dessous.";
    document.querySelector("#copie-texte").textContent = texte;
  }
});
