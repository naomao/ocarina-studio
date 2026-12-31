import { el, ecrire, boutonConfirmation } from "../outils.js?v=39";
import * as stock from "../stockage.js?v=39";
import { champDossier } from "./dossier.js?v=39";
import { preparer, mesures, tempoQpm, mesure as lireMesure, meilleureTransposition } from "../partition.js?v=39";
import { solfege, lettre, chiffreStl, doigte, dansEtendue } from "../notation.js?v=39";
import { dessinOcarina } from "../dessin.js?v=39";
import { Lecteur, Metronome, INSTRUMENTS } from "../lecteur.js?v=39";
import { Karaoke, KaraokeSimple, TOLERANCE } from "../karaoke.js?v=39";
import { cellule } from "./cellules.js?v=39";
import { ouvrirPleinePage } from "./pleine-page.js?v=39";
import * as chrono from "../chrono.js?v=39";
import { barrePratique, blocNotes, blocEnregistrements } from "./pratique.js?v=39";

const STYLES = [
  { id: "combine", nom: "Portée et dessins" },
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
    return { style: "combine", instrument: 79, vitesse: 100, metronome: false, karaokeClic: true, karaokeMelodie: false, karaokeMode: "simple", ...JSON.parse(localStorage.getItem(PREF) || "{}") };
  } catch {
    return { style: "combine", instrument: 79, vitesse: 100, metronome: false };
  }
}
function sauverPreferences(p) {
  localStorage.setItem(PREF, JSON.stringify(p));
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
  // abcjs fixe la hauteur en % de la largeur du parent : on réduit ce cadre pour réduire la portée.
  const cadrePortee = el("div", { class: "cadre-portee" }, portee);
  const alerte = el("p", { class: "alerte", hidden: true });
  const infos = el("p", { class: "infos message", role: "status" });
  const infoTempo = el("span", { class: "infos" });
  let texteTempo = "";
  // Les réglages sont dans un panneau fermé : ceux qui changent l'écoute se lisent aussi sous le titre.
  function majInfoTempo() {
    const morceaux = [texteTempo];
    if (prefs.vitesse !== 100) morceaux.push(`vitesse ${prefs.vitesse} %`);
    if (caseBoucle.checked) {
      const { debut, fin } = bornesBoucle();
      morceaux.push(debut === fin ? `boucle mesure ${debut + 1}` : `boucle mesures ${debut + 1} à ${fin + 1}`);
    }
    infoTempo.textContent = morceaux.join(" · ");
  }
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
    visuel = preparer(abcAffiche, portee, { add_classes: true, visualTranspose: chanson.transposition || 0 });
    notes = mesures(visuel);
    grille.replaceChildren(
      ...notes.flatMap((m, i) => {
        const etiquettes = m.map((n) => n.etiquette).filter(Boolean);
        const mesure = el("div", { class: "mesure", dataset: { mesure: i } },
          el("span", { class: "numero", text: String(i + 1) }),
          m.map((n) => cellule(n, style === "portee" ? "combine" : style)));
        // Une partie (Couplet, Refrain…) commence : son nom sur sa propre ligne.
        return etiquettes.length ? [el("div", { class: "titre-partie", text: etiquettes.join(" · ") }), mesure] : [mesure];
      }),
    );
    finBoucle.max = debutBoucle.max = String(notes.length);
    if (+finBoucle.value > notes.length || !+finBoucle.value) finBoucle.value = String(Math.min(notes.length, 4));
    marquerBoucle();
    grille.className = `grille style-${style}`;
    const qpm = tempoQpm(visuel);
    const mes = lireMesure(visuel);
    infos.textContent = "";
    texteTempo = `Tempo ${qpm} · mesure ${mes.num}/${mes.den}`;
    majInfoTempo();
    const hors = notes.flat().filter((n) => n.type === "note" && !dansEtendue(n.midi)).length;
    alerte.hidden = !hors;
    alerte.replaceChildren();
    if (hors) {
      alerte.append(`${hors} note${hors > 1 ? "s sont" : " est"} hors de l'étendue de ton ocarina (La grave à Fa aigu) : elle${hors > 1 ? "s" : ""} apparai${hors > 1 ? "ssent" : "t"} en rouge. `);
      const t = meilleureTransposition(notes.flat().filter((n) => n.type === "note").map((n) => n.midi - (chanson.transposition || 0)));
      if (t !== (chanson.transposition || 0)) alerte.append(el("button", { type: "button", icone: "cible", text: "Adapter à mon ocarina", onclick: () => changerTon(t) }));
    }
    choixTon.value = String(chanson.transposition || 0);
    lecteur?.arreter();
    lecteur = new Lecteur(visuel, { surNote: surligner, surFin: finLecture });
    arreterKaraoke();
    requestAnimationFrame(ajusterPupitre);
  }

  function surligner(ev) {
    racine.querySelectorAll(".joue").forEach((e) => e.classList.remove("joue"));
    for (const groupe of ev.elements || []) for (const e of groupe) e.classList.add("joue");
    const cell = grille.querySelector(`[data-sc="${ev.startChar}"]`);
    if (cell) {
      cell.classList.add("joue");
    }
    suivre(grille.hidden ? ev.elements?.[0]?.[0] : cell);
  }

  // Fait défiler la page pour garder la note jouée bien visible (on ne peut pas scroller en jouant).
  function suivre(elem) {
    if (!elem?.getBoundingClientRect) return;
    const r = elem.getBoundingClientRect();
    const h = window.innerHeight;
    if (r.top < h * 0.12 || r.bottom > h * 0.8) window.scrollBy({ top: r.top - h * 0.3, behavior: "smooth" });
  }

  // En mode pupitre, on réduit la partition pour qu'elle tienne sur l'écran (si elle reste lisible).
  function ajusterPupitre() {
    cadrePortee.style.maxWidth = "";
    cadrePortee.style.margin = "";
    grille.style.zoom = "";
    if (!document.body.classList.contains("mode-pupitre")) return;
    const cibles = [portee, grille].filter((x) => !x.hidden);
    if (!cibles.length) return;
    const haut = cibles[0].getBoundingClientRect().top + window.scrollY;
    const dispo = window.innerHeight - haut - 28; // la marge du bas de la feuille
    const pleineLargeur = cadrePortee.clientWidth;
    const appliquer = (e) => {
      if (!portee.hidden) {
        cadrePortee.style.maxWidth = e < 1 ? Math.round(pleineLargeur * e) + "px" : "";
        cadrePortee.style.margin = e < 1 ? "0 auto" : "";
      }
      if (!grille.hidden) grille.style.zoom = e < 1 ? String(e) : "";
    };
    const hauteur = () => Math.max(...cibles.map((x) => x.getBoundingClientRect().bottom + window.scrollY)) - haut;
    if (hauteur() <= dispo) return;
    // On cherche la plus grande taille qui tient (la grille se réorganise quand on la réduit).
    let bas = 0.55, hautE = 1;
    appliquer(bas);
    if (hauteur() > dispo) return appliquer(1); // même réduite, trop longue : taille normale, la page défilera toute seule en jouant
    for (let k = 0; k < 7; k++) {
      const milieu = (bas + hautE) / 2;
      appliquer(milieu);
      if (hauteur() <= dispo) bas = milieu;
      else hautE = milieu;
    }
    appliquer(bas);
  }


  function finLecture() {
    racine.querySelectorAll(".joue").forEach((e) => e.classList.remove("joue"));
    ecrire(boutonJouer, "Écouter", "lecture");
    enLecture = false;
  }

  let enLecture = false;
  const boutonJouer = el("button", { type: "button", class: "principal", icone: "lecture", text: "Écouter" });
  boutonJouer.addEventListener("click", async () => {
    if (enLecture) {
      lecteur.arreter();
      finLecture();
      return;
    }
    metronome.arreter();
    arreterKaraoke();
    boutonMetro.textContent = "Métronome seul";
    enLecture = true;
    ecrire(boutonJouer, "Arrêter", "arret");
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
    ecrire(boutonMetro, "Métronome", "arret");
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
    majInfoTempo();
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
    majInfoTempo();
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
    el("label", { class: "case" }, caseBoucle, "Mesures"), debutBoucle,
    el("span", { text: "à" }), finBoucle,
    el("span", { class: "detail", text: "Coche la case, puis touche la première et la dernière mesure du passage sur la partition." }));

  // --- Karaoké : on joue, le micro écoute, les notes deviennent vertes ou rouges. ---
  // Mode simple : à ton rythme, l'appli attend chaque bonne note. Mode avancé : en rythme.
  let karaoke = null;
  const boutonKaraoke = el("button", { type: "button", class: "principal" });
  const boutonPasser = el("button", { type: "button", text: "Passer cette note", hidden: true, onclick: () => karaoke?.passer?.() });
  const caseClic = el("input", { type: "checkbox", checked: prefs.karaokeClic });
  const caseMelodie = el("input", { type: "checkbox", checked: prefs.karaokeMelodie });
  caseClic.addEventListener("change", () => { prefs.karaokeClic = caseClic.checked; sauverPreferences(prefs); });
  caseMelodie.addEventListener("change", () => { prefs.karaokeMelodie = caseMelodie.checked; sauverPreferences(prefs); });
  const optionsAvance = el("span", { class: "options-avance" },
    el("label", { class: "case" }, caseClic, " Clic du métronome"),
    el("label", { class: "case" }, caseMelodie, " Entendre la mélodie (avec des écouteurs)"));
  const explication = el("p", { class: "detail" });
  const MODES = [
    { id: "simple", nom: "Simple (à ton rythme)", aide: "Pas de tempo : joue chaque note quand tu veux, l'appli attend la bonne avant de passer à la suivante. Une note est verte si tu la trouves du premier coup." },
    { id: "avance", nom: "Avancé (en rythme)", aide: "Après une mesure de décompte, la partition défile au tempo : chaque note est verte si elle est juste au bon moment. La vitesse choisie ci-dessus est utilisée." },
  ];
  const choixMode = el("div", { class: "onglets modes-karaoke", role: "radiogroup", "aria-label": "Mode du karaoké" });
  function afficherMode() {
    choixMode.replaceChildren(...MODES.map((m) => el("button", {
      type: "button", role: "radio", class: m.id === prefs.karaokeMode ? "onglet actif" : "onglet",
      "aria-checked": m.id === prefs.karaokeMode ? "true" : "false", text: m.nom,
      onclick: () => {
        if (karaoke) arreterKaraoke();
        prefs.karaokeMode = m.id;
        sauverPreferences(prefs);
        afficherMode();
      },
    })));
    const mode = MODES.find((m) => m.id === prefs.karaokeMode) || MODES[0];
    explication.textContent = mode.aide + " Si une boucle est cochée, seul ce passage est joué.";
    optionsAvance.hidden = mode.id !== "avance";
    if (!karaoke) ecrire(boutonKaraoke, "Jouer en karaoké", "micro");
    afficherMeilleur();
  }
  const karaAttendue = el("span", { class: "kara-attendue" });
  const karaJouee = el("span", { class: "kara-jouee" });
  const karaCompte = el("span", { class: "kara-compte" });
  const karaDirect = el("div", { class: "kara-direct", hidden: true }, karaAttendue, karaJouee, karaCompte);
  const karaResultat = el("div", { class: "kara-resultat", role: "status" });
  const karaMeilleur = el("p", { class: "kara-meilleur" });
  let justesEnDirect = 0;
  let jugeesEnDirect = 0;

  const cleScore = () => (prefs.karaokeMode === "avance" ? "karaoke" : "karaokeSimple");
  function afficherMeilleur() {
    const k = chanson[cleScore()];
    if (k?.meilleur === undefined) karaMeilleur.replaceChildren();
    else ecrire(karaMeilleur, `Meilleur score en mode ${prefs.karaokeMode === "avance" ? "avancé" : "simple"} : ${k.meilleur} %`, "trophee");
  }

  function nettoyerCouleurs() {
    racine.querySelectorAll(".kara-juste, .kara-faux, .kara-erreur").forEach((e) => e.classList.remove("kara-juste", "kara-faux", "kara-erreur"));
  }

  // Éléments de la portée (SVG) d'une note, retrouvés par sa position dans le texte ABC.
  function elementsPortee(note, ev) {
    if (ev?.elements) return ev.elements.flat();
    const e = visuel.getElementFromChar?.(note.startChar);
    return e?.abselem?.elemset ? [...e.abselem.elemset] : [];
  }
  function colorer(note, classe, ev) {
    grille.querySelector(`[data-sc="${note.startChar}"]`)?.classList.add(classe);
    for (const e of elementsPortee(note, ev)) e.classList?.add(classe);
  }

  function arreterKaraoke() {
    if (!karaoke) return;
    karaoke.arreter();
    karaoke = null;
    ecrire(boutonKaraoke, "Jouer en karaoké", "micro");
    karaDirect.hidden = true;
    boutonPasser.hidden = true;
    racine.querySelectorAll(".joue").forEach((e) => e.classList.remove("joue"));
  }

  function nomNote(midi, bemols = false) {
    return `${solfege(midi, bemols)} (${chiffreStl(midi, bemols).chiffre})`;
  }

  function surEcoute(m, attendue) {
    karaAttendue.textContent = attendue ? `À jouer : ${nomNote(attendue.midi, attendue.bemols)}` : "À jouer : …";
    if (!m) {
      karaJouee.textContent = "Tu joues : –";
      karaJouee.className = "kara-jouee";
      return;
    }
    const ecrit = Math.round(m.midi) - 12;
    const juste = attendue && Math.abs(m.midi - 12 - attendue.midi) <= TOLERANCE;
    karaJouee.textContent = `Tu joues : ${nomNote(ecrit, attendue?.bemols)}${attendue ? (juste ? " ✓" : " ✗") : ""}`;
    karaJouee.className = `kara-jouee ${attendue ? (juste ? "ok" : "ko") : ""}`;
  }

  function surJugement(a) {
    jugeesEnDirect++;
    if (a.juste) justesEnDirect++;
    karaCompte.textContent = `${justesEnDirect} juste${justesEnDirect > 1 ? "s" : ""} sur ${jugeesEnDirect}`;
    const cellule = grille.querySelector(`[data-sc="${a.note.startChar}"]`);
    cellule?.classList.remove("kara-erreur", "joue");
    for (const e of elementsPortee(a.note, a.ev)) e.classList?.remove("kara-erreur", "joue");
    colorer(a.note, a.juste ? "kara-juste" : "kara-faux", a.ev);
  }

  function surFin(r, boucle) {
    karaoke = null;
    ecrire(boutonKaraoke, "Rejouer en karaoké", "micro");
    karaDirect.hidden = true;
    boutonPasser.hidden = true;
    racine.querySelectorAll(".joue").forEach((e) => e.classList.remove("joue"));
    afficherResultat(r, boucle);
  }

  boutonKaraoke.addEventListener("click", async () => {
    if (karaoke) {
      arreterKaraoke();
      karaResultat.replaceChildren(el("p", { text: "Karaoké arrêté." }));
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      karaResultat.replaceChildren(el("p", { text: "Le micro n'est pas disponible dans ce navigateur." }));
      return;
    }
    lecteur.arreter();
    finLecture();
    metronome.arreter();
    boutonMetro.textContent = "Métronome seul";
    nettoyerCouleurs();
    justesEnDirect = jugeesEnDirect = 0;
    const boucle = caseBoucle.checked ? bornesBoucle() : null;
    const toutes = notes.flatMap((m, i) => m.map((n) => ({ ...n, mesure: i })));
    const simple = prefs.karaokeMode !== "avance";
    if (simple) {
      karaoke = new KaraokeSimple(toutes, {
        surCourante(a) {
          racine.querySelectorAll(".joue").forEach((e) => e.classList.remove("joue"));
          colorer(a.note, "joue");
          const cell = grille.querySelector(`[data-sc="${a.note.startChar}"]`);
          suivre(grille.hidden ? racine.querySelector(".portee .joue") : cell);
        },
        surEcoute,
        surErreur(a) {
          colorer(a.note, "kara-erreur");
        },
        surJugement,
        surFin: (r) => surFin(r, boucle),
      });
    } else {
      karaoke = new Karaoke(visuel, toutes, { surNote: surligner, surEcoute, surJugement, surFin: (r) => surFin(r, boucle) });
    }
    ecrire(boutonKaraoke, "Arrêter le karaoké", "arret");
    boutonPasser.hidden = !simple;
    karaResultat.replaceChildren(el("p", { text: simple ? "Joue la note surlignée : l'appli t'attend." : "Prépare-toi : une mesure de décompte, puis joue !" }));
    karaDirect.hidden = false;
    karaCompte.textContent = "";
    try {
      await karaoke?.demarrer({
        qpm: Math.round((tempoQpm(visuel) * prefs.vitesse) / 100),
        mesure: lireMesure(visuel),
        clic: caseClic.checked,
        melodie: caseMelodie.checked ? { instrument: prefs.instrument } : null,
        boucle,
      });
    } catch (e) {
      console.error(e);
      arreterKaraoke();
      karaResultat.replaceChildren(el("p", { text: e.name === "NotAllowedError"
        ? "Le micro est bloqué : autorise-le pour ce site (sur iPhone : Réglages › Safari › Micro)."
        : "Impossible de démarrer le karaoké (micro, ou connexion internet pour la mélodie)." }));
    }
  });

  function afficherResultat(r, boucle) {
    const ratees = r.notes.filter((a) => !a.juste);
    const silences = ratees.filter((a) => a.silence).length;
    const mesuresRatees = [...new Set(ratees.map((a) => a.note.mesure))].sort((a, b) => a - b);
    const bravo = r.score >= 95 ? "Presque tout est juste." : r.score >= 80 ? "Très bien." : r.score >= 50 ? "Plus de la moitié, c'est en bonne voie." : "Reprends-la plus lentement, ou par petits passages.";
    const blocs = [
      el("p", { class: "kara-score" }, el("strong", { text: `${r.score} %` }),
        ` (${r.justes} note${r.justes > 1 ? "s" : ""} ${prefs.karaokeMode === "avance" ? "juste" : "trouvée"}${r.justes > 1 ? "s" : ""}${prefs.karaokeMode === "avance" ? "" : " du premier coup"} sur ${r.total}). ${bravo}`),
    ];
    if (silences >= 3 && silences >= ratees.length / 2) {
      blocs.push(el("p", { class: "detail", text: `${silences} notes n'ont pas été entendues : rapproche-toi du micro ou joue un peu plus fort.` }));
    }
    if (!boucle) {
      const cle = cleScore();
      const k = chanson[cle] || {};
      const record = k.meilleur === undefined || r.score > k.meilleur;
      chanson[cle] = { meilleur: record ? r.score : k.meilleur, dernier: r.score, date: new Date().toISOString() };
      stock.mettreAJour(chanson.id, { [cle]: chanson[cle] });
      if (record && k.meilleur !== undefined) blocs.push(el("p", { icone: "trophee", text: "Nouveau record !" }));
      afficherMeilleur();
    }
    if (mesuresRatees.length && mesuresRatees.length < notes.length) {
      const premiere = mesuresRatees[0];
      blocs.push(el("p", {},
        `À retravailler : mesure${mesuresRatees.length > 1 ? "s" : ""} ${mesuresRatees.slice(0, 8).map((m) => m + 1).join(", ")}${mesuresRatees.length > 8 ? "…" : ""}. `,
        el("button", { type: "button", icone: "boucle", text: `Travailler la mesure ${premiere + 1} en boucle`, onclick: () => {
          caseBoucle.checked = true;
          debutBoucle.value = String(premiere + 1);
          finBoucle.value = String(Math.min(notes.length, premiere + 2));
          clicBoucle = 0;
          marquerBoucle();
          ouvrirPanneau("reglages");
          zoneBoucle.scrollIntoView({ block: "center", behavior: "smooth" });
        } })));
    }
    karaResultat.replaceChildren(...blocs);
  }

  const zoneKaraoke = el("div", { class: "karaoke" },
    el("h3", { text: "Karaoké : joue et vois tes notes justes" }),
    choixMode,
    explication,
    el("div", { class: "ligne-outils" }, boutonKaraoke, boutonPasser, optionsAvance),
    karaMeilleur,
    karaDirect,
    karaResultat,
  );
  afficherMode();

  // --- Tonalité : jouer la chanson plus haut ou plus bas (pour qu'elle tienne sur l'ocarina). ---
  function texteTon(t) {
    if (t === 0) return "Tonalité d'origine";
    if (Math.abs(t) === 12) return t > 0 ? "Une octave plus aigu" : "Une octave plus grave";
    return `${t > 0 ? "+" : ""}${t} demi-ton${Math.abs(t) > 1 ? "s" : ""} (${t > 0 ? "plus aigu" : "plus grave"})`;
  }
  const choixTon = el("select", { "aria-label": "Tonalité" },
    Array.from({ length: 25 }, (_, i) => 12 - i).map((t) => el("option", { value: t, text: texteTon(t) })));
  function changerTon(t) {
    chanson.transposition = t;
    stock.mettreAJour(chanson.id, { transposition: t || undefined });
    enLecture && finLecture();
    construire();
  }
  choixTon.addEventListener("change", () => changerTon(+choixTon.value));
  const boutonAdapter = el("button", { type: "button", icone: "cible", text: "Adapter à mon ocarina", onclick: () => {
    const t = meilleureTransposition(notes.flat().filter((n) => n.type === "note").map((n) => n.midi - (chanson.transposition || 0)));
    changerTon(t);
  } });

  // --- Mode pupitre : grand affichage, écran toujours allumé. ---
  let verrouEcran = null;
  async function pupitre(actif) {
    document.body.classList.toggle("mode-pupitre", actif);
    if (actif) {
      if (panneauOuvert !== "karaoke") ouvrirPanneau(null);
      document.documentElement.requestFullscreen?.().catch(() => {});
      try {
        verrouEcran = await navigator.wakeLock?.request("screen");
      } catch {}
      window.scrollTo(0, 0);
      setTimeout(ajusterPupitre, 400); // après le passage en plein écran
    } else {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      verrouEcran?.release?.().catch(() => {});
      verrouEcran = null;
      ajusterPupitre();
    }
  }
  const boutonPupitre = el("button", { type: "button", icone: "pupitre", text: "Mode pupitre", onclick: () => pupitre(true) });
  const quitterPupitre = el("button", { type: "button", class: "quitter-pupitre", icone: "croix", text: "Quitter le pupitre", onclick: () => pupitre(false) });
  const quitterPlein = () => {
    if (!document.fullscreenElement && document.body.classList.contains("mode-pupitre")) pupitre(false);
  };
  document.addEventListener("fullscreenchange", quitterPlein);
  const auRedimensionnement = () => requestAnimationFrame(ajusterPupitre);
  window.addEventListener("resize", auRedimensionnement);
  const boutonImprimer = el("button", { type: "button", icone: "imprimer", text: "Imprimer", onclick: () => window.print() });
  let pleinePage = null;
  const boutonPleinePage = el("button", { type: "button", icone: "agrandir", text: "Pleine page", onclick: () => {
    lecteur.arreter();
    finLecture();
    metronome.arreter();
    arreterKaraoke();
    pleinePage = ouvrirPleinePage(chanson, prefs, () => {
      pleinePage = null;
      sauverPreferences(prefs);
      boutonPleinePage.focus();
    });
  } });
  const choixStyle = el("select", { class: "choix-style", "aria-label": "Affichage de la partition" },
    STYLES.map((x) => el("option", { value: x.id, text: x.nom, selected: x.id === prefs.style })));
  choixStyle.addEventListener("change", () => {
    prefs.style = choixStyle.value;
    sauverPreferences(prefs);
    enLecture && finLecture();
    construire();
  });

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

  // --- Une seule rangée de boutons au-dessus de la partition ; chacun ouvre son panneau, un à la fois. ---
  const zoneReglages = el("div", { class: "bloc reglages-ecoute" },
    el("div", { class: "groupe" },
      el("h3", { text: "Écoute" }),
      el("div", { class: "ligne-outils" }, choixVitesse, choixInstrument, boutonMetro),
      el("label", { class: "case" }, caseMetro, "Métronome pendant l'écoute")),
    el("div", { class: "groupe" }, el("h3", { text: "Répéter un passage" }), zoneBoucle),
    el("div", { class: "groupe" }, el("h3", { text: "Tonalité" }), el("div", { class: "ligne-outils" }, choixTon, boutonAdapter)),
    el("div", { class: "groupe" }, el("h3", { text: "Partition" }), el("div", { class: "ligne-outils" }, boutonPupitre, boutonImprimer)));
  const PANNEAUX = [
    { id: "karaoke", nom: "Karaoké", icone: "micro", contenu: zoneKaraoke },
    { id: "seance", nom: "Séance", icone: "chrono", contenu: pratique.element },
    { id: "reglages", nom: "Réglages", icone: "reglages", contenu: zoneReglages },
  ];
  let panneauOuvert = null;
  for (const p of PANNEAUX) {
    p.element = el("div", { class: `panneau panneau-${p.id}`, id: `panneau-${p.id}`, hidden: true }, p.contenu);
    p.bouton = el("button", {
      type: "button", icone: p.icone, text: p.nom, "aria-expanded": "false", "aria-controls": `panneau-${p.id}`,
      onclick: () => ouvrirPanneau(panneauOuvert === p.id ? null : p.id),
    });
  }
  function ouvrirPanneau(id) {
    panneauOuvert = id;
    for (const p of PANNEAUX) {
      p.element.hidden = p.id !== id;
      p.bouton.setAttribute("aria-expanded", String(p.id === id));
    }
    // La rangée reste collée en haut : on remonte pour voir le panneau qu'elle vient d'ouvrir.
    const ouvert = PANNEAUX.find((p) => p.id === id)?.element;
    const bas = commandes.getBoundingClientRect().bottom;
    if (ouvert && ouvert.getBoundingClientRect().top < bas) window.scrollBy({ top: ouvert.getBoundingClientRect().top - bas - 8 });
  }
  const commandes = el("div", { class: "commandes" }, boutonJouer, PANNEAUX.map((p) => p.bouton));

  const editeur = el("textarea", { class: "zone-abc", rows: 10, spellcheck: "false" });
  editeur.value = chanson.abc;
  const msgEdition = el("p", { class: "message", role: "status" });

  racine.replaceChildren(
    el(
      "section",
      { class: "page-chanson" },
      el("p", { class: "hors-pupitre" }, el("a", {
        href: chanson.dossier ? `#/dossier/${encodeURIComponent(chanson.dossier)}` : "#/",
        text: "← " + (chanson.dossier ? chanson.dossier.split("/").pop() : "Bibliothèque"),
      })),
      el("h2", { text: stock.titreDepuisAbc(chanson.abc) }),
      el("p", { class: "compositeur" }, el("span", { text: stock.compositeurDepuisAbc(chanson.abc) }), infoTempo),
      commandes,
      quitterPupitre,
      infos,
      PANNEAUX.map((p) => p.element),
      alerte,
      el("div", { class: "feuille" },
        el("div", { class: "tete-feuille" }, choixStyle, temoins, boutonPleinePage),
        cadrePortee, grille),
      el("div", { class: "hors-pupitre" }, blocNotes(chanson), enregistrements.element,
        el("details", { class: "bloc" }, el("summary", { text: "Ranger dans un dossier" }), rangement)),
      el("details", { class: "bloc edition hors-pupitre" },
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
  if (chrono.etat()?.chanson === chanson.id) ouvrirPanneau("seance"); // une séance tourne : on la montre

  // Nettoyage quand on quitte la page.
  return () => {
    pleinePage?.fermer();
    lecteur?.arreter();
    metronome.arreter();
    arreterKaraoke();
    if (document.body.classList.contains("mode-pupitre")) pupitre(false);
    document.removeEventListener("fullscreenchange", quitterPlein);
    window.removeEventListener("resize", auRedimensionnement);
    pratique.nettoyer();
    enregistrements.nettoyer();
  };
}

