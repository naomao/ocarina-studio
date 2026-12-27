// Glisser-déposer d'une chanson vers un dossier, à la souris comme au doigt.
// Souris : on clique, on bouge un peu, ça part. Doigt : appui long (0,4 s) puis on glisse,
// pour que le défilement normal de la page continue de marcher.
// Les cibles sont les éléments qui portent data-cible="Chemin/Du/Dossier" ("" = sans dossier).

const SEUIL_SOURIS = 6; // pixels à parcourir avant que le glisser commence
const APPUI_LONG = 400; // ms

export function rendreGlissable(element, { etiquette, auDepot }) {
  let depart = null; // { x, y, id du pointeur, type }
  let minuteur = null;
  let fantome = null;
  let cible = null;
  let glisse = false;
  let finGlisser = 0;
  let defilement = 0; // vitesse, quand on approche du haut ou du bas de l'écran

  element.classList.add("glissable");
  element.addEventListener("dragstart", (e) => e.preventDefault()); // pas le glisser natif du navigateur

  element.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    depart = { x: e.clientX, y: e.clientY, id: e.pointerId, type: e.pointerType };
    glisse = false;
    if (e.pointerType !== "mouse") {
      minuteur = setTimeout(() => commencer(e.clientX, e.clientY), APPUI_LONG);
    }
  });

  element.addEventListener("pointermove", (e) => {
    if (!depart || e.pointerId !== depart.id) return;
    const dist = Math.hypot(e.clientX - depart.x, e.clientY - depart.y);
    if (!glisse) {
      if (depart.type === "mouse" && dist > SEUIL_SOURIS) commencer(e.clientX, e.clientY);
      else if (depart.type !== "mouse" && dist > 10) annuler(); // le doigt fait défiler la page
      return;
    }
    suivre(e.clientX, e.clientY);
  });

  element.addEventListener("pointerup", (e) => {
    if (!depart || e.pointerId !== depart.id) return;
    if (glisse) {
      const choisie = cible;
      terminer();
      if (choisie) auDepot(choisie.dataset.cible);
    } else annuler();
  });
  element.addEventListener("pointercancel", () => {
    if (glisse) terminer();
    else annuler();
  });

  // Après un glisser, le clic qui suit ne doit pas ouvrir la chanson.
  element.addEventListener(
    "click",
    (e) => {
      if (Date.now() - finGlisser < 500) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );

  // Pendant le glisser au doigt, la page ne doit pas défiler.
  element.addEventListener(
    "touchmove",
    (e) => {
      if (glisse) e.preventDefault();
    },
    { passive: false },
  );

  function commencer(x, y) {
    clearTimeout(minuteur);
    if (!depart) return;
    glisse = true;
    try {
      element.setPointerCapture(depart.id);
    } catch {}
    document.body.classList.add("en-glisser");
    element.classList.add("source-glisser");
    fantome = document.createElement("div");
    fantome.className = "fantome-glisser";
    fantome.textContent = etiquette;
    document.body.append(fantome);
    if (navigator.vibrate) navigator.vibrate(15);
    suivre(x, y);
    requestAnimationFrame(defiler);
  }

  function defiler() {
    if (!glisse) return;
    if (defilement) window.scrollBy(0, defilement);
    requestAnimationFrame(defiler);
  }

  function suivre(x, y) {
    const bord = 90;
    defilement = y < bord ? -(bord - y) / 6 : y > window.innerHeight - bord ? (y - window.innerHeight + bord) / 6 : 0;
    fantome.style.transform = `translate(${x + 12}px, ${y + 12}px)`;
    const sous = document.elementFromPoint(x, y);
    const nouvelle = sous ? sous.closest("[data-cible]") : null;
    if (nouvelle !== cible) {
      cible?.classList.remove("cible-survolee");
      cible = nouvelle;
      cible?.classList.add("cible-survolee");
    }
  }

  function annuler() {
    clearTimeout(minuteur);
    depart = null;
  }

  function terminer() {
    clearTimeout(minuteur);
    cible?.classList.remove("cible-survolee");
    cible = null;
    fantome?.remove();
    fantome = null;
    glisse = false;
    depart = null;
    finGlisser = Date.now();
    element.classList.remove("source-glisser");
    document.body.classList.remove("en-glisser");
  }
}
