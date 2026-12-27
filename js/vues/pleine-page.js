// La partition seule sur une page blanche, comme un PDF : portée ou dessins, page par page.
import { el, ecrire } from "../outils.js?v=33";
import * as stock from "../stockage.js?v=33";
import { preparer, mesures, tempoQpm, mesure as lireMesure } from "../partition.js?v=33";
import { Lecteur } from "../lecteur.js?v=33";
import { cellule } from "./cellules.js?v=33";

// Les retours à la ligne de l'ABC sont retirés : abcjs coupe les lignes selon la largeur de l'écran.
function abcContinu(abc) {
  const sortie = [];
  for (const l of abc.replace(/^[TCSNZH]:.*(\r?\n|$)/gm, "").split(/\r?\n/)) {
    if (!l.trim()) continue;
    const musique = !/^([A-Za-z]:|%)/.test(l);
    const suite = musique && sortie.length && sortie[sortie.length - 1].musique;
    if (suite) sortie[sortie.length - 1].texte += " " + l.replace(/\\\s*$/, "");
    else sortie.push({ musique, texte: l.replace(/\\\s*$/, "") });
  }
  return sortie.map((l) => l.texte).join("\n");
}

function rendre(chanson, cible, large) {
  const visuel = preparer(abcContinu(chanson.abc), cible, {
    visualTranspose: chanson.transposition || 0,
    staffwidth: large ? 760 : 360,
    paddingleft: 4,
    paddingright: 4,
    wrap: { minSpacing: 1.2, maxSpacing: 2.6, preferredMeasuresPerLine: large ? 4 : 2 },
  });
  return { visuel, notes: mesures(visuel) };
}

function grilleDessins(notes) {
  return notes.flatMap((m, i) => {
    const etiquettes = m.map((n) => n.etiquette).filter(Boolean);
    const mesure = el("div", { class: "mesure" }, el("span", { class: "numero", text: String(i + 1) }), m.map((n) => cellule(n, "combine")));
    return etiquettes.length ? [el("div", { class: "titre-partie", text: etiquettes.join(" · ") }), mesure] : [mesure];
  });
}

const titres = (chanson) => [
  el("h2", { text: stock.titreDepuisAbc(chanson.abc) }),
  el("p", { class: "compositeur", text: stock.compositeurDepuisAbc(chanson.abc) }),
];

export function ouvrirPleinePage(chanson, prefs, surFermeture) {
  let vue = prefs.pleinePage === "dessins" ? "dessins" : "portee";
  let visuel, lecteur;
  let enLecture = false;
  let pages = [0];
  let verrou = null;
  let ferme = false;

  const portee = el("div", { class: "portee" });
  const grille = el("div", { class: "grille style-combine" });
  const feuille = el("div", { class: "feuille" }, titres(chanson), portee, grille);
  const zone = el("div", { class: "zone-page", tabindex: "0", role: "region", "aria-label": "Partition" }, feuille);

  const choix = [["portee", "Portée"], ["dessins", "Dessins"]].map(([id, nom]) =>
    el("button", { type: "button", class: "onglet", text: nom, onclick: () => changerVue(id) }));
  const boutonFermer = el("button", { type: "button", class: "discret rond", icone: "croix", "aria-label": "Fermer la pleine page", onclick: () => fermer() });
  const boutonJouer = el("button", { type: "button", class: "principal", icone: "lecture", text: "Écouter", onclick: ecouter });
  const compteur = el("span", { class: "compteur-pages", role: "status" });
  const avant = el("button", { type: "button", class: "rond", icone: "gauche", "aria-label": "Page précédente", onclick: () => allerPage(page() - 1) });
  const apres = el("button", { type: "button", class: "rond", icone: "droite", "aria-label": "Page suivante", onclick: () => allerPage(page() + 1) });
  const boutonPdf = el("button", { type: "button", icone: "imprimer", text: "PDF", "aria-label": "Imprimer ou enregistrer en PDF", onclick: () => {
    preparerImpression();
    window.print();
  } });
  const message = el("p", { class: "message", role: "status" });
  const impression = el("div", { class: "impression feuille", "aria-hidden": "true" });
  const cadre = el("div", { class: "pleine-page", role: "dialog", "aria-modal": "true", "aria-label": `Partition de ${stock.titreDepuisAbc(chanson.abc)}` },
    el("div", { class: "haut-page" }, el("div", { class: "onglets" }, choix), boutonPdf, boutonFermer),
    zone,
    message,
    el("div", { class: "bas-page" }, boutonJouer, el("div", { class: "pages" }, avant, compteur, apres)),
    impression);

  function construire() {
    arreter();
    portee.hidden = grille.hidden = false;
    const rendu = rendre(chanson, portee, zone.clientWidth > 640);
    visuel = rendu.visuel;
    grille.replaceChildren(...grilleDessins(rendu.notes));
    lecteur = new Lecteur(visuel, { surNote: surligner, surFin: arreter });
    montrer();
  }

  function montrer() {
    portee.hidden = vue !== "portee";
    grille.hidden = vue !== "dessins";
    choix.forEach((b, i) => {
      const actif = (i === 0) === (vue === "portee");
      b.classList.toggle("actif", actif);
      b.setAttribute("aria-pressed", String(actif));
    });
    paginer();
  }

  function changerVue(id) {
    prefs.pleinePage = vue = id;
    zone.scrollTop = 0;
    montrer();
  }

  // Haut et bas de chaque ligne de musique, dans la feuille.
  function lignes() {
    const origine = feuille.getBoundingClientRect().top;
    const blocs = vue === "portee" ? portee.querySelectorAll(".abcjs-staff-wrapper") : grille.children;
    const trouvees = [];
    for (const b of blocs) {
      const r = b.getBoundingClientRect();
      const haut = r.top - origine;
      const derniere = trouvees[trouvees.length - 1];
      if (derniere && Math.abs(derniere.haut - haut) < 4) derniere.bas = Math.max(derniere.bas, r.bottom - origine);
      else trouvees.push({ haut, bas: r.bottom - origine });
    }
    return trouvees;
  }

  // Une page = autant de lignes entières que l'écran peut en montrer.
  function paginer() {
    feuille.style.minHeight = "";
    const H = zone.clientHeight;
    pages = [0];
    let debut = 0;
    for (const l of lignes()) {
      if (l.bas - debut > H && l.haut > debut + 40) {
        debut = Math.max(0, l.haut - 12);
        pages.push(debut);
      }
    }
    feuille.style.minHeight = `${pages[pages.length - 1] + H}px`; // la dernière page peut monter jusqu'en haut
    compter();
  }

  function page() {
    let i = pages.length - 1;
    while (i > 0 && pages[i] > zone.scrollTop + 60) i--;
    return i;
  }
  function allerPage(i) {
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    zone.scrollTo({ top: pages[Math.max(0, Math.min(pages.length - 1, i))], behavior: calme ? "instant" : "smooth" });
  }
  function compter() {
    const i = page();
    compteur.textContent = `${i + 1} / ${pages.length}`;
    compteur.setAttribute("aria-label", `Page ${i + 1} sur ${pages.length}`);
    avant.disabled = i === 0;
    apres.disabled = i === pages.length - 1;
  }
  zone.addEventListener("scroll", compter, { passive: true });

  function effacer() {
    feuille.querySelectorAll(".joue").forEach((e) => e.classList.remove("joue"));
  }
  function surligner(ev) {
    effacer();
    for (const e of (ev.elements || []).flat()) e.classList.add("joue");
    const cellule = grille.querySelector(`[data-sc="${ev.startChar}"]`);
    cellule?.classList.add("joue");
    // La page se tourne toute seule quand la note jouée n'est plus visible.
    const note = vue === "portee" ? ev.elements?.[0]?.[0] : cellule;
    if (!note) return;
    const r = note.getBoundingClientRect();
    const z = zone.getBoundingClientRect();
    if (r.top >= z.top && r.bottom <= z.bottom) return;
    const y = r.top - feuille.getBoundingClientRect().top;
    allerPage(pages.findLastIndex((p) => p <= y));
  }

  function arreter() {
    lecteur?.arreter();
    enLecture = false;
    effacer();
    ecrire(boutonJouer, "Écouter", "lecture");
  }
  async function ecouter() {
    if (enLecture) return arreter();
    enLecture = true;
    message.textContent = "";
    ecrire(boutonJouer, "Arrêter", "arret");
    boutonJouer.disabled = true;
    try {
      await lecteur.jouer({
        qpm: Math.round((tempoQpm(visuel) * prefs.vitesse) / 100),
        instrument: prefs.instrument,
        metronome: prefs.metronome,
        mesure: lireMesure(visuel),
      });
      if (ferme) lecteur.arreter();
    } catch (e) {
      console.error(e);
      arreter();
      message.textContent = "Impossible de lancer l'écoute (connexion internet nécessaire pour charger le son).";
    } finally {
      boutonJouer.disabled = false;
    }
  }

  // Sur le papier, la largeur est celle d'une feuille A4, pas celle du téléphone.
  function preparerImpression() {
    const papier = el("div", { class: "portee" });
    impression.replaceChildren(...titres(chanson), papier);
    const { notes } = rendre(chanson, papier, true);
    if (vue === "dessins") papier.replaceWith(el("div", { class: "grille style-combine" }, grilleDessins(notes)));
  }

  const auClavier = (e) => {
    if (e.key === "Escape") fermer();
    else if (e.key === "ArrowRight" || e.key === "PageDown") allerPage(page() + 1);
    else if (e.key === "ArrowLeft" || e.key === "PageUp") allerPage(page() - 1);
    else return;
    e.preventDefault();
  };
  let largeur = 0;
  const veille = new ResizeObserver(() => {
    if (!zone.clientWidth) return;
    if (zone.clientWidth !== largeur) {
      largeur = zone.clientWidth;
      construire();
    } else paginer();
  });

  const reste = document.querySelectorAll("body > .entete, body > main");
  function fermer() {
    if (ferme) return;
    ferme = true;
    arreter();
    veille.disconnect();
    document.removeEventListener("keydown", auClavier);
    verrou?.release?.().catch(() => {});
    reste.forEach((e) => (e.inert = false));
    document.body.classList.remove("en-pleine-page");
    cadre.remove();
    surFermeture?.();
  }

  document.body.append(cadre);
  document.body.classList.add("en-pleine-page");
  reste.forEach((e) => (e.inert = true));
  document.addEventListener("keydown", auClavier);
  veille.observe(zone);
  document.fonts?.ready.then(() => !ferme && paginer());
  zone.focus({ preventScroll: true });
  navigator.wakeLock?.request("screen").then((v) => (ferme ? v.release() : (verrou = v)), () => {}); // écran allumé
  return { fermer };
}
