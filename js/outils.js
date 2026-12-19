// Petits outils pour construire les pages sans HTML brut (tout le texte passe par textContent).
export function el(tag, attrs = {}, ...enfants) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "dataset") Object.assign(e.dataset, v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const enfant of enfants.flat(Infinity)) {
    if (enfant === null || enfant === undefined || enfant === false) continue;
    e.append(enfant instanceof Node ? enfant : document.createTextNode(String(enfant)));
  }
  return e;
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
export function boutonConfirmation(texte, texteConfirmer, action, classe = "") {
  const b = el("button", { type: "button", class: classe, text: texte });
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
    b.classList.add("danger");
    delai = setTimeout(() => {
      arme = false;
      b.textContent = texte;
      b.classList.remove("danger");
    }, 4000);
  });
  return b;
}
