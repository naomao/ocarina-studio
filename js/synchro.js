// Synchronisation entre appareils grâce à un « gist » GitHub secret (un petit fichier
// rangé dans le compte GitHub de l'utilisatrice ou de l'utilisateur). Chaque appareil
// garde une clé GitHub (jeton) qui ne donne accès qu'aux gists.
import * as stock from "./stockage.js?v=20";
import * as journal from "./journal.js?v=20";
import * as fusion from "./fusion.js?v=20";
import * as lecons from "./progres-lecons.js?v=20";
import * as statsNotes from "./stats-notes.js?v=20";
import * as souffle from "./records-souffle.js?v=20";

const CLE = "ocarina-studio.synchro";
const API = "https://api.github.com";
const DESCRIPTION = "Ocarina Studio – synchronisation (ne pas supprimer)";
const FICHIER = "ocarina-studio.json";
export const EVENEMENT_ETAT = "ocarina-synchro";

let enCours = null;
let encoreUneFois = false;
let minuterie = null;
let etatCourant = { etat: "inactif", message: "" };

export function reglages() {
  try {
    return JSON.parse(localStorage.getItem(CLE) || "null");
  } catch {
    return null;
  }
}
function ecrireReglages(r) {
  if (r) localStorage.setItem(CLE, JSON.stringify(r));
  else localStorage.removeItem(CLE);
}
export const active = () => !!reglages()?.jeton;
export const etat = () => etatCourant;

function annoncer(etat, message = "") {
  etatCourant = { etat, message };
  window.dispatchEvent(new CustomEvent(EVENEMENT_ETAT, { detail: etatCourant }));
}

async function appel(jeton, chemin, options = {}) {
  const r = await fetch(API + chemin, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${jeton}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
  });
  if (r.status === 401) throw new Error("La clé GitHub n'est plus valable. Recrée-en une dans Réglages.");
  if (r.status === 404) {
    const e = new Error("introuvable");
    e.introuvable = true;
    throw e;
  }
  if (!r.ok) throw new Error(`GitHub a répondu ${r.status}.`);
  return r.status === 204 ? null : r.json();
}

// Vérifie la clé, retrouve (ou crée) le fichier de synchro, puis synchronise.
export async function connecter(jeton) {
  jeton = jeton.trim();
  let utilisateur;
  try {
    utilisateur = await appel(jeton, "/user");
  } catch {
    throw new Error("Cette clé ne marche pas. Vérifie que tu l'as copiée en entier.");
  }
  ecrireReglages({ jeton, compte: utilisateur.login, gist: null, derniere: null });
  return synchroniser();
}

export function deconnecter() {
  ecrireReglages(null);
  annoncer("inactif");
}

async function trouverGist(jeton) {
  for (let page = 1; page <= 10; page++) {
    const liste = await appel(jeton, `/gists?per_page=100&page=${page}`);
    const g = liste.find((x) => x.description === DESCRIPTION && x.files?.[FICHIER]);
    if (g) return g.id;
    if (liste.length < 100) break;
  }
  return null;
}

async function lireGist(jeton, id) {
  const g = await appel(jeton, `/gists/${id}`);
  const f = g.files?.[FICHIER];
  if (!f) return null;
  let texte = f.content;
  if (f.truncated) texte = await (await fetch(f.raw_url, { cache: "no-store" })).text();
  return JSON.parse(texte);
}

function donneesLocales() {
  return {
    format: "ocarina-studio-synchro",
    version: 1,
    chansons: stock.listeBrute(),
    journal: journal.seances(),
    suppressions: fusion.suppressions(),
    objectif: { minutes: journal.objectifMinutes(), maj: journal.objectifDate() },
    lecons: lecons.tout(),
    statsNotes: statsNotes.tout(),
    souffle: souffle.tout(),
  };
}

// Fusionne les données du gist avec celles de cet appareil, puis renvoie le tout au gist.
async function faireSynchro() {
  const r = reglages();
  if (!r?.jeton) return { change: false };
  annoncer("en-cours");
  let gist = r.gist;
  let distant = null;
  if (gist) {
    try {
      distant = await lireGist(r.jeton, gist);
    } catch (e) {
      if (!e.introuvable) throw e;
      gist = null;
    }
  }
  if (!gist) {
    gist = await trouverGist(r.jeton);
    if (gist) distant = await lireGist(r.jeton, gist);
  }

  const local = donneesLocales();
  let change = false;
  if (distant) {
    const ch = fusion.fusionnerListes(local.chansons, distant.chansons, local.suppressions.chansons, distant.suppressions?.chansons);
    const se = fusion.fusionnerListes(local.journal, distant.journal, local.suppressions.seances, distant.suppressions?.seances);
    const avant = JSON.stringify([local.chansons, local.journal, local.suppressions, local.objectif, local.lecons, local.statsNotes, local.souffle]);
    local.souffle = souffle.fusionner(local.souffle, distant.souffle);
    local.lecons = lecons.fusionner(local.lecons, distant.lecons);
    local.statsNotes = statsNotes.fusionner(local.statsNotes, distant.statsNotes);
    local.chansons = ch.liste;
    local.journal = se.liste;
    local.suppressions = { chansons: ch.suppr, seances: se.suppr };
    if (distant.objectif && (distant.objectif.maj || "") > (local.objectif.maj || "")) local.objectif = distant.objectif;
    change = JSON.stringify([local.chansons, local.journal, local.suppressions, local.objectif, local.lecons, local.statsNotes, local.souffle]) !== avant;
    if (change) {
      stock.remplacerTout(local.chansons);
      journal.remplacerTout(local.journal);
      fusion.ecrireSuppressions(local.suppressions);
      lecons.remplacerTout(local.lecons);
      statsNotes.remplacerTout(local.statsNotes);
      souffle.remplacerTout(local.souffle);
      if (local.objectif.maj) journal.remplacerObjectif(local.objectif.minutes, local.objectif.maj);
    }
  }

  const contenu = JSON.stringify({ ...local, envoye: new Date().toISOString() });
  const memeQueDistant = distant && JSON.stringify({ ...local, envoye: distant.envoye }) === JSON.stringify(distant);
  if (!gist) {
    const g = await appel(r.jeton, "/gists", {
      method: "POST",
      body: JSON.stringify({ description: DESCRIPTION, public: false, files: { [FICHIER]: { content: contenu } } }),
    });
    gist = g.id;
  } else if (!memeQueDistant) {
    await appel(r.jeton, `/gists/${gist}`, { method: "PATCH", body: JSON.stringify({ files: { [FICHIER]: { content: contenu } } }) });
  }
  ecrireReglages({ ...reglages(), gist, derniere: new Date().toISOString() });
  return { change };
}

// Lance une synchro (une seule à la fois ; si on en redemande une pendant, elle sera refaite).
export function synchroniser() {
  if (!active()) return Promise.resolve({ change: false });
  if (enCours) {
    encoreUneFois = true;
    return enCours;
  }
  enCours = (async () => {
    let change = false;
    try {
      do {
        encoreUneFois = false;
        change = (await faireSynchro()).change || change;
      } while (encoreUneFois);
      annoncer("ok");
      if (change) window.dispatchEvent(new Event("ocarina-recu"));
      return { change };
    } catch (e) {
      annoncer("erreur", navigator.onLine === false ? "Pas de connexion : ce sera synchronisé plus tard." : e.message);
      throw e;
    } finally {
      enCours = null;
    }
  })();
  return enCours;
}

// Synchro automatique : à l'ouverture, au retour dans l'appli, et quelques secondes
// après chaque modification.
export function demarrerAuto() {
  const plusTard = (ms) => {
    clearTimeout(minuterie);
    minuterie = setTimeout(() => synchroniser().catch(() => {}), ms);
  };
  window.addEventListener(fusion.EVENEMENT, () => active() && plusTard(3000));
  document.addEventListener("visibilitychange", () => {
    if (!active()) return;
    if (document.visibilityState === "visible") plusTard(100);
    else if (minuterie) plusTard(0);
  });
  window.addEventListener("online", () => active() && plusTard(500));
  if (active()) plusTard(300);
}
