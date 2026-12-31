import { icone } from "./icones.js?v=39";

// En français, l'espace avant « : ; ! ? % » et dans les guillemets ne doit pas passer à la ligne.
export const typo = (t) => String(t).replace(/« /g, "«\u00a0").replace(/ (?=[»:;!?%])/g, "\u00a0");
// Dans ces éléments, le texte sert aussi de valeur : on n'y touche pas.
const BRUTS = ["textarea", "option", "code", "pre"];

// Petits outils pour construire les pages sans HTML brut (tout le texte passe par textContent).
export function el(tag, attrs = {}, ...enfants) {
  const e = document.createElement(tag);
  const brut = BRUTS.includes(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = brut ? v : typo(v);
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "icone") continue; // posée à la fin, devant le texte
    else if (k === "dataset") Object.assign(e.dataset, v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  if (attrs.icone) e.prepend(icone(attrs.icone));
  for (const enfant of enfants.flat(Infinity)) {
    if (enfant === null || enfant === undefined || enfant === false) continue;
    e.append(enfant instanceof Node ? enfant : document.createTextNode(brut ? String(enfant) : typo(enfant)));
  }
  return e;
}

// Change le texte d'un bouton, avec son icône devant.
export function ecrire(e, texte, nomIcone) {
  e.textContent = typo(texte);
  if (nomIcone) e.prepend(icone(nomIcone));
}

// Règle une toile à sa taille affichée (nette sur les écrans Retina) et la vide.
export function preparerToile(toile) {
  const L = toile.clientWidth || 800;
  const H = toile.clientHeight || 200;
  const densite = window.devicePixelRatio || 1;
  toile.width = Math.round(L * densite);
  toile.height = Math.round(H * densite);
  const ctx = toile.getContext("2d");
  ctx.scale(densite, densite);
  return { ctx, L, H };
}

export function telecharger(nomFichier, contenu, type = "application/json") {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const a = el("a", { href: url, download: nomFichier });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Bouton qui demande une deuxième pression pour confirmer (pas de fenêtre de dialogue).
export function boutonConfirmation(texte, texteConfirmer, action, classe = "", nomIcone = "") {
  const b = el("button", { type: "button", class: classe });
  // Avec une icône, le bouton au repos ne montre qu'elle : le texte est lu par VoiceOver.
  const reposer = () => {
    ecrire(b, nomIcone ? "" : texte, nomIcone);
    if (nomIcone) b.setAttribute("aria-label", texte);
  };
  reposer();
  let arme = false;
  let delai;
  b.addEventListener("click", () => {
    if (arme) {
      clearTimeout(delai);
      action();
      return;
    }
    arme = true;
    b.textContent = texteConfirmer;
    b.removeAttribute("aria-label");
    b.classList.add("danger");
    delai = setTimeout(() => {
      arme = false;
      reposer();
      b.classList.remove("danger");
    }, 4000);
  });
  return b;
}
