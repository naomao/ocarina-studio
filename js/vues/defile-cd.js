// Les CD de la bibliothèque : un disque par dossier, qui défile au doigt, au clavier ou avec les flèches.
// Au milieu, le disque est sorti et posé à plat ; sur les côtés, chacun reste dans son boîtier.
import { el } from "../outils.js?v=39";

// Nom de l'image et couleurs des deux lueurs du fond.
const DISQUES = {
  niveaux: ["oklch(0.5 0.07 160)", "oklch(0.48 0.08 185)"],
  eclipse: ["oklch(0.62 0.18 45)", "oklch(0.42 0.12 35)"],
  liquide: ["oklch(0.52 0.09 170)", "oklch(0.62 0.15 55)"],
  braise: ["oklch(0.68 0.15 75)", "oklch(0.5 0.08 180)"],
  foret: ["oklch(0.55 0.1 150)", "oklch(0.6 0.12 85)"],
  orbites: ["oklch(0.52 0.13 40)", "oklch(0.48 0.07 175)"],
  cretes: ["oklch(0.6 0.13 55)", "oklch(0.55 0.09 125)"],
  spirale: ["oklch(0.55 0.19 33)", "oklch(0.42 0.12 40)"],
};
// Quelques dossiers ont un disque dessiné pour eux.
const RESERVES = [
  { motif: /ocarina/i, image: "ocarina", lueurs: ["oklch(0.6 0.17 45)", "oklch(0.52 0.08 175)"] },
  { motif: /^musique$/i, image: "dore", lueurs: ["oklch(0.62 0.11 80)", "oklch(0.45 0.07 125)"] },
  { motif: /^réactions?$/i, image: "halo", lueurs: ["oklch(0.58 0.17 5)", "oklch(0.55 0.09 180)"] },
  { motif: /^films?$/i, image: "lave", lueurs: ["oklch(0.52 0.15 258)", "oklch(0.55 0.15 42)"] },
];
const SANS_DOSSIER = ["oklch(0.55 0.03 170)", "oklch(0.55 0.05 60)"];

// Chaque dossier garde le même disque d'une visite à l'autre (choisi d'après son nom).
function attribuer(categories) {
  const noms = Object.keys(DISQUES);
  const pris = new Set();
  const choix = new Map();
  const parNom = categories.filter((c) => c.chemin).sort((a, b) => a.chemin.localeCompare(b.chemin, "fr"));
  for (const r of RESERVES) {
    const c = parNom.find((x) => r.motif.test(x.nom));
    if (c) choix.set(c, r.image);
  }
  for (const c of parNom) {
    if (choix.has(c)) continue;
    let h = 0;
    for (const ch of c.nom) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    if (pris.size >= noms.length) pris.clear();
    while (pris.has(noms[h % noms.length])) h++;
    choix.set(c, noms[h % noms.length]);
    pris.add(noms[h % noms.length]);
  }
  return categories.map((c) => choix.get(c) || "irise");
}

const calme = window.matchMedia("(prefers-reduced-motion: reduce)");
const doux = (x) => x * x * (3 - 2 * x);

// categories : [{ nom, chemin, chansons }] ; surChoix(index) est appelé une fois le défilement fini, si le CD du milieu a changé.
export function defileCd(categories, { depart = 0, surChoix }) {
  const images = attribuer(categories);
  let courant = depart; // le CD le plus proche du milieu, pendant le défilement
  let choisi = depart; // le dernier annoncé par surChoix
  let pas = 150;
  let mesures = {};

  const places = categories.map((c, i) => {
    const n = c.chansons.length;
    const disque = el("img", { class: "disque", src: `images/cd/${images[i]}.webp`, alt: "", width: 720, height: 720, draggable: "false" });
    const objet = el("span", { class: "objet" }, el("span", { class: "boitier" }), disque, el("span", { class: "reflet" }));
    const bouton = el("button", {
      type: "button", class: "cd", "data-cible": c.chemin,
      "aria-label": `${c.nom}, ${n} chanson${n > 1 ? "s" : ""}`,
      onclick: () => allerA(i),
    }, objet);
    return { place: el("li", { class: "place" }, bouton), bouton, objet, disque, verre: [objet.firstChild, objet.lastChild] };
  });
  const piste = el("ul", { class: "piste" }, places.map((p) => p.place));
  const precedent = el("button", { type: "button", class: "fleche avant", icone: "gauche", "aria-label": "CD précédent", onclick: () => allerA(courant - 1) });
  const suivant = el("button", { type: "button", class: "fleche apres", icone: "droite", "aria-label": "CD suivant", onclick: () => allerA(courant + 1) });
  const element = el("div", { class: "defile-cd", role: "group", "aria-label": "Mes dossiers, en CD" }, piste, precedent, suivant);

  function allerA(i, douceur = true) {
    const cible = Math.max(0, Math.min(categories.length - 1, i));
    piste.scrollTo({ left: cible * pas, behavior: douceur && !calme.matches ? "smooth" : "instant" });
  }

  element.addEventListener("keydown", (e) => {
    const sens = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!sens) return;
    e.preventDefault();
    const i = Math.max(0, Math.min(categories.length - 1, courant + sens));
    allerA(i);
    if (e.target.classList.contains("cd")) places[i].bouton.focus({ preventScroll: true });
  });

  let largeur = 0;
  function mesurer() {
    if (!piste.clientWidth || piste.clientWidth === largeur) return;
    largeur = piste.clientWidth;
    const s = getComputedStyle(element);
    const nombre = (nom) => parseFloat(s.getPropertyValue(nom));
    mesures = { disque: nombre("--disque"), boite: nombre("--boite"), ecart: nombre("--ecart"), suite: nombre("--suite") };
    pas = nombre("--pas");
    allerA(courant, false);
    placer();
  }

  function placer() {
    const { disque, boite, ecart, suite } = mesures;
    const position = piste.scrollLeft / pas;
    places.forEach((p, i) => {
      const d = i - position;
      const a = Math.abs(d);
      const loin = a > 5;
      p.place.style.visibility = loin ? "hidden" : "";
      if (loin) return;
      const sens = Math.sign(d);
      const e = doux(Math.min(a, 1)); // 0 : à plat au milieu, 1 : rangé dans son boîtier
      const x = sens * (e * ecart + Math.max(0, a - 1) * suite) - d * pas;
      p.place.style.zIndex = String(100 - Math.round(a * 10));
      p.objet.style.transform = `translateX(${x.toFixed(1)}px) perspective(1100px) rotateZ(${(-7 * e).toFixed(2)}deg) rotateY(${(-sens * 48 * e).toFixed(2)}deg) scale(${(1 - a * 0.06).toFixed(3)})`;
      p.objet.style.filter = a > 0.02 ? `brightness(${(1 - a * 0.12).toFixed(2)})` : "";
      const echelle = 1 + e * ((boite * 0.88) / disque - 1);
      p.disque.style.transform = `translate(-50%, -50%) translateX(${(e * boite * 0.038).toFixed(1)}px) scale(${echelle.toFixed(3)}) rotate(${calme.matches ? 0 : (d * 80).toFixed(1)}deg)`;
      for (const v of p.verre) v.style.opacity = e.toFixed(2);
    });
    const i = Math.max(0, Math.min(categories.length - 1, Math.round(position)));
    if (i !== courant) {
      courant = i;
      marquer();
    }
  }

  function marquer() {
    places.forEach((p, i) => (i === courant ? p.bouton.setAttribute("aria-current", "true") : p.bouton.removeAttribute("aria-current")));
    precedent.disabled = courant === 0;
    suivant.disabled = courant === categories.length - 1;
    const [un, deux] = DISQUES[images[courant]] || RESERVES.find((r) => r.image === images[courant])?.lueurs || SANS_DOSSIER;
    document.documentElement.style.setProperty("--lueur-1", un);
    document.documentElement.style.setProperty("--lueur-2", deux);
  }

  // Safari arrête parfois l'élan entre deux CD, surtout si la page change pendant le défilement.
  // On attend donc la fin pour changer la liste, et on recentre le CD s'il n'est pas au milieu.
  const REPOS = 140; // ms sans mouvement
  let doigt = false;
  let essais = 0;
  let minuteur = 0;
  function attendreRepos() {
    clearTimeout(minuteur);
    minuteur = setTimeout(auRepos, REPOS);
  }
  function auRepos() {
    if (doigt || !element.isConnected) return;
    if (Math.abs(piste.scrollLeft - courant * pas) > 1.5 && essais < 3) {
      essais++;
      allerA(courant, essais === 1); // en douceur, puis d'un coup si Safari n'a pas suivi
      attendreRepos();
      return;
    }
    essais = 0;
    placer();
    if (courant === choisi) return;
    choisi = courant;
    surChoix(courant);
  }
  piste.addEventListener("touchstart", () => {
    doigt = true;
    essais = 0;
  }, { passive: true });
  for (const fin of ["touchend", "touchcancel"]) {
    piste.addEventListener(fin, (e) => {
      doigt = e.touches.length > 0;
      attendreRepos();
    }, { passive: true });
  }

  let prevu = 0;
  piste.addEventListener("scroll", () => {
    attendreRepos();
    prevu ||= requestAnimationFrame(() => {
      prevu = 0;
      placer();
    });
  }, { passive: true });
  const veille = new ResizeObserver(mesurer);
  veille.observe(piste);
  marquer();

  return { element, nettoyer: () => {
    veille.disconnect();
    clearTimeout(minuteur);
  } };
}
