// Le bac à CD des chansons en cours : les boîtiers sont rangés l'un derrière l'autre, le titre sur le bandeau du haut.
// On tire celui de devant vers le bas pour voir le suivant, vers le haut pour revenir ; le bac tourne en rond.
import { el } from "../outils.js?v=35";

// Nom de l'image et couleurs des deux lueurs du fond (elles teintent aussi le bandeau).
const POCHETTES = {
  lune: ["oklch(0.55 0.13 45)", "oklch(0.5 0.06 175)"],
  corail: ["oklch(0.6 0.16 35)", "oklch(0.5 0.08 210)"],
  orbe: ["oklch(0.55 0.13 45)", "oklch(0.5 0.07 185)"],
  lagon: ["oklch(0.5 0.09 220)", "oklch(0.6 0.08 85)"],
  aurore: ["oklch(0.6 0.16 45)", "oklch(0.5 0.14 260)"],
  filaments: ["oklch(0.5 0.11 245)", "oklch(0.55 0.13 45)"],
  mercure: ["oklch(0.5 0.03 230)", "oklch(0.55 0.12 50)"],
  nuages: ["oklch(0.52 0.1 245)", "oklch(0.65 0.1 65)"],
  braises: ["oklch(0.57 0.17 40)", "oklch(0.4 0.08 30)"],
  fleurs: ["oklch(0.5 0.02 170)", "oklch(0.45 0.05 160)"],
  nacre: ["oklch(0.52 0.06 300)", "oklch(0.5 0.06 200)"],
  eclats: ["oklch(0.6 0.17 38)", "oklch(0.6 0.07 170)"],
};
const CLE = "ocarina-studio.pochettes";

// Une chanson garde sa pochette tant qu'elle est en cours. La première fois, on la choisit
// d'après son identifiant, parmi celles qui ne servent pas encore.
function attribuer(ids) {
  const noms = Object.keys(POCHETTES);
  let anciennes = {};
  try {
    anciennes = JSON.parse(localStorage.getItem(CLE)) || {};
  } catch { /* rien de gardé */ }
  const choix = {};
  const usages = Object.fromEntries(noms.map((n) => [n, 0]));
  for (const id of ids) {
    if (!POCHETTES[anciennes[id]]) continue;
    choix[id] = anciennes[id];
    usages[anciennes[id]]++;
  }
  for (const id of [...ids].sort()) {
    if (choix[id]) continue;
    let h = 0;
    for (const ch of id) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    const moins = Math.min(...Object.values(usages));
    while (usages[noms[h % noms.length]] > moins) h++;
    choix[id] = noms[h % noms.length];
    usages[choix[id]]++;
  }
  try {
    localStorage.setItem(CLE, JSON.stringify(choix));
  } catch { /* mémoire pleine : le choix sera refait pareil */ }
  return choix;
}

const calme = window.matchMedia("(prefers-reduced-motion: reduce)");
const borner = (x, min, max) => Math.max(min, Math.min(max, x));
const TIRER = 190; // pixels à parcourir pour passer un boîtier
const DERRIERE = 3; // boîtiers visibles derrière celui de devant
const MARGE = 16; // pixels libres en haut, où le boîtier du fond apparaît en fondu

// chansons : [{ id, titre, etat }] ; surChoix(index) quand un autre boîtier passe devant ; surOuvrir(index) quand on touche celui de devant.
export function bacCd(chansons, { depart = 0, surChoix, surOuvrir }) {
  const n = chansons.length;
  const pochettes = attribuer(chansons.map((c) => c.id));
  const modulo = (i) => ((i % n) + n) % n;
  let position = depart; // continue de monter ou de descendre : seul le reste par n compte
  let cible = depart;
  let courant = depart;
  let image = 0; // animation en cours
  let suivreFocus = false; // au clavier, le focus passe au nouveau boîtier de devant
  let taille = null;

  const boites = chansons.map((c, i) => {
    const nom = pochettes[c.id];
    const bouton = el("button", {
      type: "button", class: "boite-bac",
      onclick: () => {
        if (i === courant) return surOuvrir(i);
        const ecart = modulo(i - courant);
        allerA(Math.round(cible) + (ecart > n / 2 && ecart > DERRIERE ? ecart - n : ecart));
      },
    },
      el("span", { class: "bande", style: `background-image: url(images/pochettes/${nom}-bande.webp)` }),
      el("img", { src: `images/pochettes/${nom}.webp`, alt: "", width: 640, height: 640, draggable: "false" }),
      el("span", { class: "boitier" }),
      el("span", { class: `titre-bac${c.titre.length > 19 ? " long" : ""}` }, el("span", { text: c.titre }), el("small", { text: c.etat })),
      el("span", { class: "reflet" }));
    bouton.style.setProperty("--teinte-1", POCHETTES[nom][0]);
    bouton.style.setProperty("--teinte-2", POCHETTES[nom][1]);
    return bouton;
  });
  const element = el("div", { class: "bac-cd", role: "group", "aria-label": "Mes chansons en cours, en CD" }, boites);

  function mesurer() {
    const L = element.clientWidth;
    const H = element.clientHeight;
    if (!L || !H) return;
    const pas = borner(H * 0.1, 38, 64);
    const bandeau = pas - 5;
    const rangs = Math.min(n - 1, DERRIERE);
    const etroit = L < 600; // sur téléphone, le bas du boîtier de devant peut dépasser un peu
    const largeur = Math.min(L * 0.76, ((H - DERRIERE * pas - bandeau - MARGE * 2) / 0.925) * (etroit ? 1.15 : 1), 400);
    const hauteur = bandeau + largeur * 0.925;
    taille = { pas, haut: Math.max(MARGE, (H - hauteur - rangs * pas) / 2) + rangs * pas, chute: H * 0.72 };
    element.style.setProperty("--largeur", `${largeur.toFixed(1)}px`);
    element.style.setProperty("--bandeau", `${bandeau.toFixed(1)}px`);
    element.classList.toggle("petit", largeur < 215); // le titre prend toute la place
    placer();
  }

  function placer() {
    if (!taille) return;
    boites.forEach((b, i) => {
      const d = modulo(i - position); // 0 : devant ; 1, 2, 3 : derrière ; entre n-1 et n : en train de tomber
      let rang = d;
      let tombe = 0;
      let opacite = 1;
      if (n > 1 && d > n - 1) {
        const t = n - d;
        if (t < 0.85) {
          rang = 0;
          tombe = t;
          opacite = 1 - Math.max(0, (t - 0.5) / 0.35);
        } else opacite = (t - 0.85) / 0.15; // revient au fond du bac
      }
      opacite *= borner(DERRIERE + 1 - rang, 0, 1);
      b.style.visibility = opacite > 0.01 ? "" : "hidden";
      b.style.opacity = opacite.toFixed(3);
      b.style.zIndex = String(tombe ? 200 : 100 - Math.round(rang * 10));
      const y = taille.haut - rang * taille.pas + tombe * tombe * taille.chute + tombe * 60;
      b.style.transform = `translate(-50%, ${y.toFixed(1)}px) perspective(1000px) scale(${(1 - rang * 0.045).toFixed(4)}) rotateX(${(-tombe * 42).toFixed(2)}deg)`;
    });
    const i = modulo(Math.round(position));
    if (i !== courant) {
      courant = i;
      marquer();
      if (suivreFocus) boites[i].focus({ preventScroll: true });
      suivreFocus = false;
      surChoix(i);
    }
  }

  function marquer() {
    boites.forEach((b, i) => {
      if (i === courant) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
      b.setAttribute("aria-label", `${chansons[i].titre}, ${chansons[i].etat}${i === courant ? ", ouvrir" : ""}`);
    });
    const [un, deux] = POCHETTES[pochettes[chansons[courant].id]];
    document.documentElement.style.setProperty("--lueur-1", un);
    document.documentElement.style.setProperty("--lueur-2", deux);
  }

  function arreter() {
    cancelAnimationFrame(image);
    image = 0;
  }
  function allerA(p) {
    cible = p;
    arreter();
    if (calme.matches) {
      position = cible;
      placer();
      return;
    }
    let avant = performance.now();
    const avancer = (temps) => {
      const dt = borner(temps - avant, 0, 50);
      avant = temps;
      position += (cible - position) * (1 - Math.exp(-dt / 95));
      if (Math.abs(cible - position) < 0.003) position = cible;
      placer();
      image = position === cible ? 0 : requestAnimationFrame(avancer);
    };
    image = requestAnimationFrame(avancer);
  }

  // Le doigt (ou la souris) déplace directement les boîtiers : pas de défilement natif, qui se bloquait parfois sur iPhone.
  let geste = null;
  let glisse = false; // vrai juste après un glissement : le clic qui suit n'ouvre rien
  function fin(e) {
    if (!geste || e.pointerId !== geste.id) return;
    const { origine, vitesse, bouge, temps } = geste;
    geste = null;
    if (!bouge) {
      if (position !== Math.round(position)) allerA(Math.round(position));
      return;
    }
    const elan = e.type === "pointercancel" || e.timeStamp - temps > 80 ? 0 : vitesse * 170;
    allerA(borner(Math.round(position + elan), Math.floor(origine) - 2, Math.ceil(origine) + 2));
    setTimeout(() => (glisse = false), 0);
  }
  if (n > 1) {
    element.addEventListener("pointerdown", (e) => {
      if (geste || e.button > 0) return;
      glisse = false;
      arreter(); // attrape le bac au vol
      geste = { id: e.pointerId, y: e.clientY, x: e.clientX, dernier: e.clientY, temps: e.timeStamp, origine: position, vitesse: 0, bouge: false };
    });
    element.addEventListener("pointermove", (e) => {
      if (!geste || e.pointerId !== geste.id) return;
      if (!geste.bouge) {
        if (Math.hypot(e.clientY - geste.y, e.clientX - geste.x) < 7) return;
        geste.bouge = true;
        glisse = true;
        geste.y = e.clientY;
        element.setPointerCapture(e.pointerId);
      }
      const dt = e.timeStamp - geste.temps;
      if (dt > 0) geste.vitesse = 0.6 * ((e.clientY - geste.dernier) / TIRER / dt) + 0.4 * geste.vitesse;
      geste.dernier = e.clientY;
      geste.temps = e.timeStamp;
      position = geste.origine + (e.clientY - geste.y) / TIRER;
      placer();
    });
    element.addEventListener("pointerup", fin);
    element.addEventListener("pointercancel", fin);
    element.addEventListener("click", (e) => {
      if (!glisse) return;
      glisse = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    element.addEventListener("keydown", (e) => {
      const sens = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!sens) return;
      e.preventDefault();
      suivreFocus = e.target.classList.contains("boite-bac");
      avancerDe(sens);
    });
  }

  // Molette et pavé tactile du Mac.
  let repos = 0;
  if (n > 1) {
    element.addEventListener("wheel", (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      arreter();
      position += borner(e.deltaMode ? e.deltaY * 30 : e.deltaY, -90, 90) / 260;
      cible = position;
      placer();
      clearTimeout(repos);
      repos = setTimeout(() => allerA(Math.round(position)), 110);
    }, { passive: false });
  }

  function avancerDe(sens) {
    allerA(Math.round(cible) + sens);
  }

  const veille = new ResizeObserver(mesurer);
  veille.observe(element);
  marquer();

  return { element, avancerDe, nettoyer: () => {
    veille.disconnect();
    clearTimeout(repos);
    arreter();
  } };
}
