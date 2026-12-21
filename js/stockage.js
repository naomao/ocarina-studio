// Bibliothèque de chansons, gardée dans le navigateur (localStorage).
import { CHANSONS_DE_DEPART } from "./chansons-domaine-public.js?v=27";
import { horodater } from "./fusion.js?v=27";

const CLE = "ocarina-studio.chansons";
const FORMAT = "ocarina-studio";

function lire() {
  const brut = localStorage.getItem(CLE);
  if (brut === null) {
    // Pas de date « maj » : les chansons de départ ne doivent pas écraser celles d'un autre appareil.
    const depart = CHANSONS_DE_DEPART.map((c) => ({ ...c, ajoutee: new Date().toISOString() }));
    remplacerTout(depart);
    localStorage.setItem(CLE_GRAINES, JSON.stringify(CHANSONS_DE_DEPART.map((c) => c.id)));
    return depart;
  }
  try {
    return nouvellesGraines(ranger(JSON.parse(brut)));
  } catch {
    return [];
  }
}

// Quand de nouvelles chansons de départ arrivent avec une mise à jour du site, on les ajoute
// une seule fois (si on en supprime une, elle ne revient pas).
const CLE_GRAINES = "ocarina-studio.graines";
const PREMIERES_GRAINES = ["frere-jacques", "we-wish-you-a-merry-christmas", "twinkle-twinkle-little-star"];
function nouvellesGraines(chansons) {
  let offertes;
  try {
    offertes = JSON.parse(localStorage.getItem(CLE_GRAINES) || "null");
  } catch {}
  if (!Array.isArray(offertes)) offertes = PREMIERES_GRAINES;
  const nouvelles = CHANSONS_DE_DEPART.filter((g) => !offertes.includes(g.id));
  if (!nouvelles.length) {
    if (!localStorage.getItem(CLE_GRAINES)) localStorage.setItem(CLE_GRAINES, JSON.stringify(offertes));
    return chansons;
  }
  const ids = new Set(chansons.map((c) => c.id));
  const abcs = new Set(chansons.map((c) => c.abc.trim()));
  const maintenant = new Date().toISOString();
  for (const g of nouvelles) if (!ids.has(g.id) && !abcs.has(g.abc.trim())) chansons.push({ ...g, ajoutee: maintenant });
  localStorage.setItem(CLE_GRAINES, JSON.stringify([...offertes, ...nouvelles.map((g) => g.id)]));
  remplacerTout(chansons); // sans date « maj » : identiques sur tous les appareils
  return chansons;
}

// Range dans leur dossier les chansons de départ enregistrées avant l'arrivée des dossiers.
function ranger(chansons) {
  let change = false;
  for (const c of chansons) {
    if ("dossier" in c) continue;
    c.dossier = CHANSONS_DE_DEPART.find((d) => d.id === c.id)?.dossier || "";
    change = true;
  }
  if (change) remplacerTout(chansons);
  return chansons;
}

// "Zelda / Majora's Mask" -> "Zelda/Majora's Mask" (le / sépare les sous-dossiers).
export function nettoyerDossier(texte) {
  return (texte || "")
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean)
    .join("/");
}

export function dossiers() {
  const tous = new Set();
  for (const c of lire()) {
    const parties = (c.dossier || "").split("/").filter(Boolean);
    parties.forEach((_, i) => tous.add(parties.slice(0, i + 1).join("/")));
  }
  return [...tous].sort((a, b) => a.localeCompare(b, "fr"));
}

export function deplacer(id, dossier) {
  const chansons = lire();
  const c = chansons.find((x) => x.id === id);
  if (c) {
    c.dossier = nettoyerDossier(dossier);
    ecrire(chansons);
  }
}

function ecrire(chansons) {
  let anciennes = [];
  try {
    anciennes = JSON.parse(localStorage.getItem(CLE) || "[]");
  } catch {}
  horodater(anciennes, chansons, "chansons");
  localStorage.setItem(CLE, JSON.stringify(chansons));
}

// Pour la synchronisation : remplace toute la liste telle quelle (déjà fusionnée et datée).
export function remplacerTout(chansons) {
  localStorage.setItem(CLE, JSON.stringify(chansons));
}
export function listeBrute() {
  return lire();
}

export function titreDepuisAbc(abc) {
  const m = abc.match(/^T:\s*(.+)$/m);
  return m ? m[1].trim() : "Sans titre";
}

export function compositeurDepuisAbc(abc) {
  const m = abc.match(/^C:\s*(.+)$/m);
  return m ? m[1].trim() : "";
}

function slug(texte) {
  return (
    texte
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "chanson"
  );
}

export function toutes() {
  return lire().sort((a, b) => titreDepuisAbc(a.abc).localeCompare(titreDepuisAbc(b.abc), "fr"));
}

export function trouver(id) {
  return lire().find((c) => c.id === id) || null;
}

export function ajouter(abc, dossier = "") {
  const chansons = lire();
  let id = slug(titreDepuisAbc(abc));
  if (chansons.some((c) => c.id === id)) id += "-" + Date.now().toString(36);
  chansons.push({ id, abc, dossier: nettoyerDossier(dossier), ajoutee: new Date().toISOString() });
  ecrire(chansons);
  return id;
}

export function modifier(id, abc) {
  const chansons = lire();
  const c = chansons.find((x) => x.id === id);
  if (c) {
    c.abc = abc;
    c.modifiee = new Date().toISOString();
    ecrire(chansons);
  }
}

// Met à jour des champs d'une chanson (statut, notes perso…).
export function mettreAJour(id, champs) {
  const chansons = lire();
  const c = chansons.find((x) => x.id === id);
  if (c) {
    Object.assign(c, champs);
    ecrire(chansons);
  }
  return c;
}

export const STATUTS = [
  { id: "decouvrir", nom: "À découvrir" },
  { id: "en-cours", nom: "En cours" },
  { id: "maitrisee", nom: "Maîtrisée" },
];
export function statut(chanson) {
  return STATUTS.find((s) => s.id === chanson.statut) || STATUTS[0];
}

// Nombre approximatif de notes d'une partition (pour repérer la version la plus longue).
export function nombreDeNotes(abc) {
  const corps = abc.split(/\r?\n/).filter((l) => !/^[A-Za-z]:/.test(l) && !l.startsWith("%")).join(" ");
  return (corps.replace(/"[^"]*"|![^!]*!|\[[A-Za-z]:[^\]]*\]/g, "").match(/[A-Ga-g]/g) || []).length;
}

function cleDoublon(c) {
  const titre = titreDepuisAbc(c.abc).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  return `${(c.dossier || "").toLowerCase()}|${titre}`;
}

// Groupes de chansons qui ont le même titre dans le même dossier. Dans chaque groupe,
// la première est celle qu'on propose de garder : celle avec un statut ou des notes perso,
// sinon la plus longue.
export function doublons() {
  const groupes = new Map();
  for (const c of lire()) {
    const k = cleDoublon(c);
    if (!groupes.has(k)) groupes.set(k, []);
    groupes.get(k).push(c);
  }
  const score = (c) => (c.statut && c.statut !== "decouvrir" ? 1e6 : 0) + (c.notesPerso ? 1e5 : 0) + nombreDeNotes(c.abc);
  return [...groupes.values()]
    .filter((g) => g.length > 1)
    .map((g) => g.sort((a, b) => score(b) - score(a)))
    .sort((a, b) => titreDepuisAbc(a[0].abc).localeCompare(titreDepuisAbc(b[0].abc), "fr"));
}

// Garde une chanson et supprime les autres ; le statut et les notes perso des chansons
// supprimées sont repris s'il en manque sur celle qu'on garde.
export function garderSeulement(garderId, autresIds) {
  const chansons = lire();
  const garde = chansons.find((c) => c.id === garderId);
  if (!garde) return;
  for (const c of chansons.filter((x) => autresIds.includes(x.id))) {
    if (c.statut && (!garde.statut || garde.statut === "decouvrir")) garde.statut = c.statut;
    if (c.notesPerso && !garde.notesPerso) garde.notesPerso = c.notesPerso;
  }
  ecrire(chansons.filter((c) => !autresIds.includes(c.id)));
}

export function supprimer(id) {
  ecrire(lire().filter((c) => c.id !== id));
}

// Sépare un texte ABC contenant plusieurs morceaux (plusieurs lignes X:).
export function separerMorceaux(texte) {
  const morceaux = texte.split(/^(?=X:)/m).map((m) => m.trim()).filter((m) => /^X:/m.test(m) || /^[A-Za-z]:/m.test(m));
  return morceaux.length ? morceaux : [texte.trim()];
}

// Complète un ABC sans en-têtes pour qu'abcjs puisse le lire.
export function completerAbc(abc, titre = "") {
  let texte = abc.trim();
  if (!/^K:/m.test(texte)) texte = "K:C\n" + texte;
  if (!/^T:/m.test(texte)) texte = `T:${titre || "Sans titre"}\n` + texte;
  if (!/^X:/m.test(texte)) texte = "X:1\n" + texte;
  return texte;
}

export function exporter(journal = []) {
  return JSON.stringify({ format: FORMAT, version: 2, exporte: new Date().toISOString(), chansons: lire(), journal }, null, 2);
}

// Ajoute les chansons d'un fichier exporté. Une chanson déjà présente (même ABC) n'est pas
// dupliquée, mais elle est rangée dans le dossier du fichier si elle n'en avait pas.
export function importer(texte) {
  const donnees = JSON.parse(texte);
  if (donnees.format !== FORMAT || !Array.isArray(donnees.chansons)) {
    throw new Error("Ce fichier ne vient pas d'Ocarina Studio.");
  }
  const chansons = lire();
  const dejaLa = new Map(chansons.map((c) => [c.abc.trim(), c]));
  let ajoutees = 0;
  let rangees = 0;
  let remplacees = 0;
  for (const c of donnees.chansons) {
    if (typeof c.abc !== "string") continue;
    const existante = dejaLa.get(c.abc.trim());
    if (existante) {
      if (!existante.dossier && c.dossier) {
        existante.dossier = nettoyerDossier(c.dossier);
        rangees++;
      }
      // Une sauvegarde rapporte aussi le statut et les notes perso, s'ils manquent ici.
      for (const k of ["statut", "notesPerso"]) if (c[k] && !existante[k]) existante[k] = c[k];
      continue;
    }
    // Une chanson marquée « remplace » met à jour celle qui a le même identifiant
    // (par exemple la version longue qui prend la place de la version courte).
    const memeId = c.remplace && typeof c.id === "string" ? chansons.find((x) => x.id === slug(c.id)) : null;
    if (memeId) {
      dejaLa.delete(memeId.abc.trim());
      memeId.abc = c.abc;
      for (const k of ["statut", "notesPerso"]) if (c[k] && !memeId[k]) memeId[k] = c[k];
      if (!memeId.dossier && c.dossier) memeId.dossier = nettoyerDossier(c.dossier);
      dejaLa.set(c.abc.trim(), memeId);
      remplacees++;
      continue;
    }
    let id = typeof c.id === "string" && c.id ? slug(c.id) : slug(titreDepuisAbc(c.abc));
    if (chansons.some((x) => x.id === id)) id += "-" + Date.now().toString(36) + ajoutees;
    const nouvelle = { id, abc: c.abc, dossier: nettoyerDossier(c.dossier), ajoutee: c.ajoutee || new Date().toISOString() };
    if (c.statut) nouvelle.statut = c.statut;
    if (c.notesPerso) nouvelle.notesPerso = c.notesPerso;
    chansons.push(nouvelle);
    dejaLa.set(c.abc.trim(), nouvelle);
    ajoutees++;
  }
  ecrire(chansons);
  return { ajoutees, rangees, remplacees };
}
