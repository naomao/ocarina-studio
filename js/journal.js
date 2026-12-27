// Journal d'entraînement : les séances, gardées dans le navigateur (localStorage).
import { horodater } from "./fusion.js?v=33";
// Une séance = { id, debut (date ISO), duree (secondes), chanson (id ou ""), ressenti ("facile" | "moyen" | "dur" | "") }

const CLE = "ocarina-studio.journal";
const CLE_OBJECTIF = "ocarina-studio.objectif";

export const RESSENTIS = [
  { id: "facile", nom: "Facile", emoji: "😊" },
  { id: "moyen", nom: "Moyen", emoji: "🙂" },
  { id: "dur", nom: "Dur", emoji: "😣" },
];

export function seances() {
  try {
    const liste = JSON.parse(localStorage.getItem(CLE) || "[]");
    return Array.isArray(liste) ? liste : [];
  } catch {
    return [];
  }
}

function ecrire(liste) {
  horodater(seances(), liste, "seances");
  localStorage.setItem(CLE, JSON.stringify(liste));
}

// Pour la synchronisation : remplace toutes les séances telles quelles.
export function remplacerTout(liste) {
  localStorage.setItem(CLE, JSON.stringify(liste));
}

export function ajouterSeance({ debut, duree, chanson = "", ressenti = "" }) {
  const liste = seances();
  const s = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    debut: new Date(debut).toISOString(),
    duree: Math.max(0, Math.round(duree)),
    chanson,
    ressenti,
  };
  liste.push(s);
  ecrire(liste);
  return s;
}

export function modifierSeance(id, champs) {
  const liste = seances();
  const s = liste.find((x) => x.id === id);
  if (s) {
    Object.assign(s, champs);
    ecrire(liste);
  }
}

export function supprimerSeance(id) {
  ecrire(seances().filter((s) => s.id !== id));
}

// Fusionne les séances d'une sauvegarde (sans doublons, grâce à l'identifiant).
export function importerSeances(autres) {
  if (!Array.isArray(autres)) return 0;
  const liste = seances();
  const ids = new Set(liste.map((s) => s.id));
  let n = 0;
  for (const s of autres) {
    if (!s || typeof s.id !== "string" || ids.has(s.id) || !s.debut) continue;
    liste.push({ id: s.id, debut: s.debut, duree: +s.duree || 0, chanson: s.chanson || "", ressenti: s.ressenti || "" });
    ids.add(s.id);
    n++;
  }
  ecrire(liste);
  return n;
}

export function objectifMinutes() {
  return +localStorage.getItem(CLE_OBJECTIF) || 60;
}
export function changerObjectif(minutes) {
  localStorage.setItem(CLE_OBJECTIF, String(minutes));
  localStorage.setItem(CLE_OBJECTIF + "-maj", new Date().toISOString());
  window.dispatchEvent(new Event("ocarina-modifie"));
}
export function objectifDate() {
  return localStorage.getItem(CLE_OBJECTIF + "-maj") || "";
}
export function remplacerObjectif(minutes, date) {
  localStorage.setItem(CLE_OBJECTIF, String(minutes));
  localStorage.setItem(CLE_OBJECTIF + "-maj", date);
}

// --- Dates (heure locale) ---

export function jourCle(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function debutSemaine(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // lundi
  return d;
}

// --- Statistiques ---

export function minutesSemaine(liste = seances(), date = new Date()) {
  const debut = debutSemaine(date).getTime();
  const fin = debut + 7 * 86400000;
  return liste.filter((s) => {
    const t = new Date(s.debut).getTime();
    return t >= debut && t < fin;
  }).reduce((total, s) => total + s.duree, 0) / 60;
}

// Nombre de jours d'affilée avec au moins une séance, en comptant aujourd'hui ou, si rien
// n'est encore fait aujourd'hui, jusqu'à hier (la série n'est pas perdue avant la fin du jour).
export function serie(liste = seances(), maintenant = new Date()) {
  const jours = new Set(liste.map((s) => jourCle(s.debut)));
  const d = new Date(maintenant);
  if (!jours.has(jourCle(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (jours.has(jourCle(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

// Minutes jouées chacun des 7 derniers jours (le plus ancien en premier).
export function septDerniersJours(liste = seances(), maintenant = new Date()) {
  const parJour = new Map();
  for (const s of liste) parJour.set(jourCle(s.debut), (parJour.get(jourCle(s.debut)) || 0) + s.duree / 60);
  const res = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(maintenant);
    d.setDate(d.getDate() - i);
    res.push({ date: d, minutes: parJour.get(jourCle(d)) || 0 });
  }
  return res;
}

// Pour chaque chanson : nombre de séances, temps total, première et dernière fois.
export function parChanson(liste = seances()) {
  const m = new Map();
  for (const s of liste) {
    if (!s.chanson) continue;
    const r = m.get(s.chanson) || { chanson: s.chanson, nombre: 0, duree: 0, premiere: s.debut, derniere: s.debut };
    r.nombre++;
    r.duree += s.duree;
    if (s.debut < r.premiere) r.premiere = s.debut;
    if (s.debut > r.derniere) r.derniere = s.debut;
    m.set(s.chanson, r);
  }
  return [...m.values()].sort((a, b) => b.duree - a.duree);
}

// --- Affichage ---

export function texteDuree(secondes) {
  const min = Math.round(secondes / 60);
  if (min < 1) return secondes > 0 ? "moins d'1 min" : "0 min";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const reste = min % 60;
  return reste ? `${h} h ${String(reste).padStart(2, "0")}` : `${h} h`;
}

export function texteChrono(secondes) {
  const s = Math.floor(secondes);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return (h ? `${h}:${String(m).padStart(2, "0")}` : String(m)) + ":" + String(sec).padStart(2, "0");
}

const FORMAT_JOUR = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const FORMAT_DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export function texteJour(date) {
  const cle = jourCle(date);
  const auj = new Date();
  if (cle === jourCle(auj)) return "Aujourd'hui";
  auj.setDate(auj.getDate() - 1);
  if (cle === jourCle(auj)) return "Hier";
  const t = FORMAT_JOUR.format(new Date(date));
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function texteDate(date) {
  return FORMAT_DATE.format(new Date(date));
}
