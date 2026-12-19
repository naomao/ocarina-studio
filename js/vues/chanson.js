import { el, boutonConfirmation } from "../outils.js?v=13";
import * as stock from "../stockage.js?v=13";
import { champDossier } from "./dossier.js?v=13";
import { preparer, mesures, tempoQpm, mesure as lireMesure } from "../partition.js?v=13";
import { solfege, lettre, chiffreStl, doigte, dansEtendue } from "../notation.js?v=13";
import { dessinOcarina } from "../dessin.js?v=13";
import { Lecteur, Metronome, INSTRUMENTS } from "../lecteur.js?v=13";
import { barrePratique, blocNotes, blocEnregistrements } from "./pratique.js?v=13";

const STYLES = [
  { id: "combine", nom: "Tout" },
  { id: "portee", nom: "Portée" },
  { id: "ocarina", nom: "Ocarina" },
  { id: "lettres", nom: "Lettres" },
  { id: "solfege", nom: "Solfège" },
  { id: "stl", nom: "Chiffres STL" },
];
const VITESSES = [40, 50, 60, 75, 90, 100, 125];
const PREF = "ocarina-studio.preferences";

function preferences() {
  try {
    return { style: "combine", instrument: 79, vitesse: 100, metronome: false, ...JSON.parse(localStorage.getItem(PREF) || "{}") };
  } catch {
    return { style: "combine", instrument: 79, vitesse: 100, metronome: false };
  }
}
function sauverPreferences(p) {
  localStorage.setItem(PREF, JSON.stringify(p));
}

// Chiffre STL avec ses marques de durée : soulignés (croches), tirets (notes longues), point (pointée).
function celluleStl(note) {
  const temps = note.duree / 0.25;
  const chiffre = note.type === "silence" ? { chiffre: "0", octave: 0 } : chiffreStl(note.midi, note.bemols);
  const span = el("span", { class: "chiffre" });
  span.append(el("span", { class: "point-dessus", text: chiffre.octave > 0 ? "•".repeat(chiffre.octave) : "" }));
  span.append(el("span", { class: "valeur", text: chiffre.chiffre }));
  span.append(el("span", { class: "point-dessous", text: chiffre.octave < 0 ? "•".repeat(-chiffre.octave) : "" }));
  let soulignes = 0;
  let suite = "";
  if (temps >= 1) {
    const entiers = Math.floor(temps + 1e-6);
    suite = " –".repeat(entiers - 1);
    if (temps - entiers >= 0.49) suite += " ·";
  } else {
    soulignes = temps > 0.4 ? 1 : 2;
    if ([0.75, 0.375].some((v) => Math.abs(temps - v) < 0.01)) suite = " ·";
  }
  span.classList.add(`souligne-${soulignes}`);
  return el("span", { class: "stl-note" }, span, suite ? el("span", { class: "duree", text: suite }) : null);
}

function cellule(note, style) {
  const largeur = Math.max(0.5, note.duree / 0.25);
  const attrs = { class: "note", style: `flex-grow:${largeur}`, dataset: { sc: note.startChar } };
  if (note.type === "silence") {
    return el("div", { ...attrs, class: "note silence" },
      style === "stl" || style === "combine" ? celluleStl(note) : el("span", { class: "nom", text: "–" }),
    );
  }
  const hors = !dansEtendue(note.midi);
  if (hors) attrs.class += " hors-etendue";
  if (note.lie) attrs.class += " lie";
  const d = doigte(note.midi);
  const dessin = () => (d ? dessinOcarina(d.ouverts) : el("span", { class: "hors", text: "hors étendue" }));
  switch (style) {
    case "ocarina":
      return el("div", attrs, dessin(), el("span", { class: "nom petit", text: lettre(note.midi, note.bemols) }));
    case "lettres":
      return el("div", attrs, el("span", { class: "nom", text: lettre(note.midi, note.bemols) }));
    case "solfege":
      return el("div", attrs, el("span", { class: "nom", text: solfege(note.midi, note.bemols) }));
    case "stl":
      return el("div", attrs, celluleStl(note));
    default:
      return el("div", attrs, dessin(), el("span", { class: "nom petit", text: solfege(note.midi, note.bemols) }), celluleStl(note));
  }
}

export function vueChanson(racine, id) {
  const chanson = stock.trouver(id);
  if (!chanson) {
    racine.replaceChildren(el("p", {}, "Chanson introuvable. ", el("a", { href: "#/", text: "Retour à la bibliothèque" })));
    return () => {};
  }
  const prefs = preferences();
  const portee = el("div", { class: "portee" });
  const grille = el("div", { class: "grille" });
  const alerte = el("p", { class: "alerte", hidden: true });
  const infos = el("p", { class: "infos" });
  const temoins = el("span", { class: "temoins", "aria-hidden": "true" });

  let visuel;
  let notes = [];
  let lecteur;
  const metronome = new Metronome((t, n) => {
    temoins.replaceChildren(...Array.from({ length: n }, (_, i) => el("span", { class: i === t ? "temoin actif" : "temoin" })));
  });

  function construire() {
    const style = prefs.style;
    portee.hidden = !(style === "portee" || style === "combine");
    grille.hidden = style === "portee";
    // Le titre est déjà en haut de la page : on ne le répète pas sur la portée.
    const abcAffiche = chanson.abc.replace(/^[TCSNZH]:.*(\r?\n|$)/gm, "");
    visuel = preparer(abcAffiche, portee, { add_classes: true });
    notes = mesures(visuel);
    grille.replaceChildren(
      ...notes.map((m, i) =>
        el("div", { class: "mesure", dataset: { mesure: i } },
          el("span", { class: "numero", text: String(i + 1) }),
          m.map((n) => cellule(n, style === "portee" ? "combine" : style)))),
    );
    finBoucle.max = debutBoucle.max = String(notes.length);
    if (+finBoucle.value > notes.length || !+finBoucle.value) finBoucle.value = String(Math.min(notes.length, 4));
    marquerBoucle();
    grille.className = `grille style-${style}`;
    const qpm = tempoQpm(visuel);
    const mes = lireMesure(visuel);
    infos.textContent = `Tempo ${qpm} · mesure ${mes.num}/${mes.den}`;
    const hors = notes.flat().filter((n) => n.type === "note" && !dansEtendue(n.midi)).length;
    alerte.hidden = !hors;
    alerte.textContent = hors
      ? `${hors} note${hors > 1 ? "s sont" : " est"} hors de l'étendue de ton ocarina (La grave à Fa aigu) : elle${hors > 1 ? "s" : ""} apparai${hors > 1 ? "ssent" : "t"} en rouge.`
      : "";
    lecteur?.arreter();
    lecteur = new Lecteur(visuel, { surNote: surligner, surFin: finLecture });
  }

  function surligner(ev) {
    racine.querySelectorAll(".joue").forEach((e) => e.classList.remove("joue"));
    for (const groupe of ev.elements || []) for (const e of groupe) e.classList.add("joue");
    const cell = grille.querySelector(`[data-sc="${ev.startChar}"]`);
    if (cell) {
      cell.classList.add("joue");
      if (!grille.hidden) cell.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  function finLecture() {
    racine.querySelectorAll(".joue").forEach((e) => e.classList.remove("joue"));
    boutonJouer.textContent = "▶ Écouter";
    enLecture = false;
  }

  let enLecture = false;
  const boutonJouer = el("button", { type: "button", class: "principal", text: "▶ Écouter" });
  boutonJouer.addEventListener("click", async () => {
    if (enLecture) {
      lecteur.arreter();
      finLecture();
      return;
    }
    metronome.arreter();
    boutonMetro.textContent = "Métronome seul";
    enLecture = true;
    boutonJouer.textContent = "■ Arrêter";
    boutonJouer.disabled = true;
    try {
      await lecteur.jouer({
        qpm: Math.round((tempoQpm(visuel) * prefs.vitesse) / 100),
        instrument: prefs.instrument,
        metronome: prefs.metronome,
        mesure: lireMesure(visuel),
        boucle: caseBoucle.checked ? bornesBoucle() : null,
      });
    } catch (e) {
      console.error(e);
      infos.textContent = "Impossible de lancer l'écoute (connexion internet nécessaire pour charger le son).";
      finLecture();
    } finally {
      boutonJouer.disabled = false;
    }
  });

  const boutonMetro = el("button", { type: "button", text: "Métronome seul" });
  boutonMetro.addEventListener("click", () => {
    if (metronome.actif) {
      metronome.arreter();
      boutonMetro.textContent = "Métronome seul";
      return;
    }
    lecteur.arreter();
    finLecture();
    metronome.demarrer({ qpm: Math.round((tempoQpm(visuel) * prefs.vitesse) / 100), mesure: lireMesure(visuel) });
    boutonMetro.textContent = "■ Métronome";
  });

  const choixInstrument = el("select", { "aria-label": "Instrument" },
    INSTRUMENTS.map((i) => el("option", { value: i.id, text: i.nom, selected: i.id === prefs.instrument })));
  choixInstrument.addEventListener("change", () => {
    prefs.instrument = +choixInstrument.value;
    sauverPreferences(prefs);
  });
  const choixVitesse = el("select", { "aria-label": "Vitesse" },
    VITESSES.map((v) => el("option", { value: v, text: `Vitesse ${v} %`, selected: v === prefs.vitesse })));
  choixVitesse.addEventListener("change", () => {
    prefs.vitesse = +choixVitesse.value;
    sauverPreferences(prefs);
    if (metronome.actif) metronome.demarrer({ qpm: Math.round((tempoQpm(visuel) * prefs.vitesse) / 100), mesure: lireMesure(visuel) });
  });
  const caseMetro = el("input", { type: "checkbox", checked: prefs.metronome });
  caseMetro.addEventListener("change", () => {
    prefs.metronome = caseMetro.checked;
    sauverPreferences(prefs);
  });

  // Boucle sur un passage : de la mesure A à la mesure B (on peut aussi cliquer sur les mesures).
  const caseBoucle = el("input", { type: "checkbox" });
  const debutBoucle = el("input", { type: "number", min: 1, value: 1, class: "num-mesure", "aria-label": "Première mesure de la boucle" });
  const finBoucle = el("input", { type: "number", min: 1, value: 4, class: "num-mesure", "aria-label": "Dernière mesure de la boucle" });
  let clicBoucle = 0;
  function bornesBoucle() {
    let a = Math.max(1, Math.min(notes.length, +debutBoucle.value || 1));
    let b = Math.max(1, Math.min(notes.length, +finBoucle.value || a));
    if (b < a) [a, b] = [b, a];
    return { debut: a - 1, fin: b - 1 };
  }
  function marquerBoucle() {
    const { debut, fin } = bornesBoucle();
    grille.classList.toggle("avec-boucle", caseBoucle.checked);
    grille.querySelectorAll(".mesure").forEach((m) => {
      const i = +m.dataset.mesure;
      m.classList.toggle("dans-boucle", caseBoucle.checked && i >= debut && i <= fin);
    });
  }
  function boucleChangee() {
    marquerBoucle();
    if (enLecture) {
      lecteur.arreter();
      finLecture();
    }
  }
  caseBoucle.addEventListener("change", () => {
    clicBoucle = 0;
    boucleChangee();
  });
  debutBoucle.addEventListener("change", boucleChangee);
  finBoucle.addEventListener("change", boucleChangee);
  grille.addEventListener("click", (e) => {
    if (!caseBoucle.checked) return;
    const m = e.target.closest(".mesure");
    if (!m) return;
    const i = +m.dataset.mesure + 1;
    if (clicBoucle === 0) {
      debutBoucle.value = finBoucle.value = String(i);
    } else {
      finBoucle.value = String(i);
    }
    clicBoucle = 1 - clicBoucle;
    boucleChangee();
  });
  const zoneBoucle = el("div", { class: "boucle" },
    el("label", { class: "case" }, caseBoucle, " 🔁 Boucle de la mesure "), debutBoucle,
    el("span", { text: " à " }), finBoucle,
    el("span", { class: "detail", text: "Astuce : coche la boucle, puis clique sur la première et la dernière mesure du passage." }));

  const onglets = el("div", { class: "onglets", role: "tablist" },
    STYLES.map((s) =>
      el("button", {
        type: "button",
        role: "tab",
        class: s.id === prefs.style ? "onglet actif" : "onglet",
        "aria-selected": s.id === prefs.style ? "true" : "false",
        text: s.nom,
        onclick: (e) => {
          prefs.style = s.id;
          sauverPreferences(prefs);
          onglets.querySelectorAll(".onglet").forEach((b) => {
            b.classList.toggle("actif", b === e.currentTarget);
            b.setAttribute("aria-selected", b === e.currentTarget ? "true" : "false");
          });
          enLecture && finLecture();
          construire();
        },
      }),
    ));

  const champ = champDossier(chanson.dossier || "");
  const msgDossier = el("span", { class: "message", role: "status" });
  const rangement = el("div", { class: "rangement" },
    champ,
    el("button", {
      type: "button",
      text: "Ranger",
      onclick: () => {
        stock.deplacer(chanson.id, champ.querySelector("input").value);
        chanson.dossier = stock.trouver(chanson.id).dossier;
        champ.querySelector("input").value = chanson.dossier;
        msgDossier.textContent = chanson.dossier ? `Rangée dans ${chanson.dossier.replaceAll("/", " › ")}.` : "Sortie de son dossier.";
      },
    }),
    msgDossier,
  );

  const pratique = barrePratique(chanson);
  const enregistrements = blocEnregistrements(chanson);

  const editeur = el("textarea", { class: "zone-abc", rows: 10, spellcheck: "false" });
  editeur.value = chanson.abc;
  const msgEdition = el("p", { class: "message", role: "status" });

  racine.replaceChildren(
    el(
      "section",
      { class: "page-chanson" },
      el("p", {}, el("a", {
        href: chanson.dossier ? `#/dossier/${encodeURIComponent(chanson.dossier)}` : "#/",
        text: "← " + (chanson.dossier ? chanson.dossier.split("/").pop() : "Bibliothèque"),
      })),
      el("h2", { text: stock.titreDepuisAbc(chanson.abc) }),
      el("p", { class: "compositeur", text: stock.compositeurDepuisAbc(chanson.abc) }),
      pratique.element,
      rangement,
      el("div", { class: "commandes" },
        boutonJouer,
        choixInstrument,
        choixVitesse,
        el("label", { class: "case" }, caseMetro, " Métronome pendant l'écoute"),
        boutonMetro,
        temoins,
      ),
      zoneBoucle,
      infos,
      onglets,
      alerte,
      portee,
      grille,
      blocNotes(chanson),
      enregistrements.element,
      el("details", { class: "edition" },
        el("summary", { text: "Modifier la partition (ABC)" }),
        editeur,
        el("div", { class: "actions" },
          el("button", {
            type: "button",
            text: "Enregistrer les modifications",
            onclick: () => {
              chanson.abc = stock.completerAbc(editeur.value);
              stock.modifier(chanson.id, chanson.abc);
              racine.querySelector("h2").textContent = stock.titreDepuisAbc(chanson.abc);
              msgEdition.textContent = "Enregistré.";
              construire();
            },
          }),
          boutonConfirmation("Supprimer la chanson", "Confirmer la suppression", () => {
            stock.supprimer(chanson.id);
            location.hash = "#/";
          }),
        ),
        msgEdition,
      ),
    ),
  );
  construire();

  // Nettoyage quand on quitte la page.
  return () => {
    lecteur?.arreter();
    metronome.arreter();
    pratique.nettoyer();
    enregistrements.nettoyer();
  };
}

