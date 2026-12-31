// Parcours guidé : liste des leçons, et page d'une leçon (notes à vérifier + exercices au micro).
import { el, ecrire } from "../outils.js?v=39";
import { LECONS, trouverLecon } from "../lecons.js?v=39";
import * as progres from "../progres-lecons.js?v=39";
import { NOTES, DECALAGE_OCTAVE_SON } from "../notes.js?v=39";
import { dessinOcarina } from "../dessin.js?v=39";
import { creerVerificateur } from "../verif.js?v=39";
import { preparer, mesures, tempoQpm } from "../partition.js?v=39";
import { cellule, etiquetteStl, motOctave, texteNote } from "./cellules.js?v=39";
import { Lecteur, contexteAudio } from "../lecteur.js?v=39";
import { KaraokeSimple, TOLERANCE } from "../karaoke.js?v=39";
import { ecouterMicro } from "../hauteur.js?v=39";
import { exerciceVibrato } from "./vibrato.js?v=39";
import { faitAujourdhui } from "../records-souffle.js?v=39";

function barre(faites, total) {
  const pc = total ? Math.round((100 * faites) / total) : 0;
  return el("div", { class: "barre-progres", role: "progressbar", "aria-valuenow": pc, "aria-valuemin": 0, "aria-valuemax": 100 },
    el("span", { style: `width:${pc}%` }));
}

const avancee = (faites, total) => `${faites} étape${faites > 1 ? "s" : ""} sur ${total}`;

function raccourci(href, titre, detail) {
  return el("li", {}, el("a", { href, class: "ligne-lecon" },
    el("span", { class: "titre" }, titre, el("span", { class: "detail", text: detail }))));
}

export function vueLecons(racine) {
  const suite = progres.prochaineLecon();
  const etat = suite && progres.avancement(suite, progres.de(suite.id));
  racine.replaceChildren(el("section", { class: "page-lecons" },
    el("h2", { text: "Leçons" }),
    // La leçon à faire en grand, puis tout le parcours en liste.
    suite
      ? el("div", { class: "a-suivre" },
        el("p", { class: "nom-lecon", role: "heading", "aria-level": 3, text: suite.titre }),
        el("p", { class: "avancee", text: `leçon ${LECONS.indexOf(suite) + 1}, ${etat.faites ? avancee(etat.faites, etat.total) : `${etat.total} étapes`}` }),
        el("a", { href: `#/lecons/${suite.id}`, class: "bouton principal", icone: "lecture", text: etat.faites ? "Continuer" : "Commencer" }))
      : el("p", { class: "conseil", text: "Tu as terminé toutes les leçons. Tu connais maintenant toutes les notes de ton ocarina." }),
    el("div", { class: "colonnes-lecons" },
      el("div", {},
        el("h3", { text: "Avant de jouer" }),
        el("ul", {},
          raccourci("#/echauffement", "Échauffement", faitAujourdhui() ? "✓ Fait aujourd'hui" : "5 minutes : souffle, note longue, doigts et langue."),
          raccourci("#/souffle", "Souffle", "Respiration, notes longues et coups de langue."),
          raccourci("#/entrainement", "Entraînement ciblé", "Les notes et les passages que tu rates le plus."))),
      el("div", {},
        el("h3", { text: "Le parcours" }),
        el("ol", {}, LECONS.map((l, i) => {
          const p = progres.de(l.id);
          const { faites, total } = progres.avancement(l, p);
          return el("li", {}, el("a", { href: `#/lecons/${l.id}`, class: "ligne-lecon" },
            el("span", { class: "avancee numero-lecon", text: String(i + 1) }),
            el("span", { class: "titre", text: l.titre }),
            p.terminee ? el("span", { class: "avancee fini", text: "terminée" }) : faites ? el("span", { class: "avancee", text: `${faites} / ${total}` }) : null));
        })))),
  ));
}

export function vueLecon(racine, id) {
  const lecon = trouverLecon(id);
  if (!lecon) {
    racine.replaceChildren(el("p", {}, "Leçon introuvable. ", el("a", { href: "#/lecons", text: "Retour aux leçons" })));
    return () => {};
  }
  const index = LECONS.indexOf(lecon);
  const suivante = LECONS[index + 1];
  const verif = creerVerificateur();
  let arretActif = null; // arrête l'exercice en cours (micro ou écoute)
  function arreterTout() {
    verif.arreter();
    arretActif?.();
    arretActif = null;
  }

  const etat = el("div", { class: "etat-lecon" });
  function majEtat() {
    const p = progres.de(lecon.id);
    const { faites, total } = progres.avancement(lecon, p);
    etat.replaceChildren(
      barre(faites, total),
      el("p", { class: "detail", text: p.terminee ? "✓ Leçon terminée" : avancee(faites, total) }),
    );
    finLecon.hidden = !p.terminee;
  }
  const finLecon = el("div", { class: "fin-lecon conseil", hidden: true },
    el("p", { text: `Leçon terminée.${suivante ? ` La suite : ${suivante.titre}.` : ""}` }),
    suivante ? el("a", { href: `#/lecons/${suivante.id}`, class: "bouton principal", text: "Leçon suivante" })
      : el("a", { href: "#/", class: "bouton principal", text: "Retour à mes chansons" }));

  // --- Les nouvelles notes ---
  const cartesNotes = lecon.notes.map((midi) => {
    const n = NOTES.find((x) => x.midi === midi);
    const sortie = el("p", { class: "verif" });
    const ok = !!progres.de(lecon.id).notes[midi];
    const carte = el("li", { class: `carte${ok ? " reussie" : ""}` },
      el("div", { class: "tete" }, el("span", { class: "solfege" }, n.solfege, motOctave(n.midi) ? el("span", { class: "octave", text: motOctave(n.midi) }) : null), etiquetteStl(n)),
      el("div", { class: "lettre", text: `${n.lettre} · ${n.id}` }),
      dessinOcarina(n.ouverts, { titre: `Doigté ${n.solfege}` }),
      n.remarque ? el("p", { class: "remarque", text: n.remarque }) : null,
      el("div", { class: "boutons-carte" },
        el("button", { type: "button", class: "ecouter", icone: "lecture", text: "Écouter", onclick: () => jouerSon(midi) }),
        el("button", { type: "button", class: "verifier", icone: "micro", text: "Vérifier", onclick: () => {
          arretActif?.();
          arretActif = null;
          verif.ecouter({ note: n, carte, sortie, quandJuste: () => {
            progres.noteVerifiee(lecon, midi);
            majEtat();
          } });
        } })),
      sortie);
    if (ok) sortie.textContent = "✓ Déjà vérifiée";
    return carte;
  });

  const exercices = lecon.exercices.map((ex) => {
    const options = {
      prendre,
      scoreInitial: progres.de(lecon.id).exercices[ex.id],
      surScore(score) {
        const p = progres.scoreExercice(lecon, ex.id, score);
        majEtat();
        return p.exercices[ex.id];
      },
    };
    return creerExercice(ex, options);
  });

  // Un seul exercice actif à la fois (le micro et le son sont partagés).
  function prendre(arret) {
    arreterTout();
    arretActif = arret;
  }

  racine.replaceChildren(el("section", { class: "page-lecon" },
    el("p", {}, el("a", { href: "#/lecons", text: "← Leçons" })),
    el("h2", { text: `Leçon ${index + 1} · ${lecon.titre}` }),
    etat,
    el("div", { class: "intro-lecon" }, lecon.intro.map((t) => el("p", { text: t }))),
    lecon.notes.length ? [
      el("h3", { text: lecon.notes.length > 1 ? "Les nouvelles notes" : "La nouvelle note" }),
      el("p", { class: "aide", text: "Regarde le doigté, écoute la note, puis clique sur « Vérifier » et tiens-la une demi-seconde." }),
      el("ul", { class: "grille-doigtes" }, cartesNotes),
    ] : null,
    el("h3", { text: "Exercices" }),
    el("div", { class: "exercices" }, exercices.map((e) => e.element)),
    finLecon,
  ));
  majEtat();
  return arreterTout;
}

export function jouerSon(midiEcrit, duree = 1.2) {
  const ctx = contexteAudio();
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.frequency.value = 440 * 2 ** ((midiEcrit + DECALAGE_OCTAVE_SON - 69) / 12);
  const t = ctx.currentTime;
  vol.gain.setValueAtTime(0, t);
  vol.gain.linearRampToValueAtTime(0.3, t + 0.05);
  vol.gain.setValueAtTime(0.3, t + duree - 0.2);
  vol.gain.linearRampToValueAtTime(0, t + duree);
  osc.connect(vol).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duree + 0.05);
}

export function creerExercice(ex, options) {
  return (ex.type === "tenue" ? exerciceTenue : ex.type === "vibrato" ? exerciceVibrato : exerciceMelodie)(ex, options);
}

export function enTeteExercice(ex, score) {
  const badge = el("span", { class: "badge-ex" });
  const maj = (s) => {
    badge.textContent = s === undefined ? "" : s >= progres.REUSSITE ? `✓ ${s} %` : `${s} %`;
    badge.className = `badge-ex${s >= progres.REUSSITE ? " ok" : ""}`;
  };
  maj(score);
  return { titre: el("h4", {}, ex.titre, " ", badge), maj };
}

// Exercice mélodie : on écoute, puis on joue à son rythme (karaoké simple).
// surScore(score) enregistre le score et renvoie le meilleur score (pour le badge).
export function exerciceMelodie(ex, { prendre, scoreInitial, surScore }) {
  const { titre, maj } = enTeteExercice(ex, scoreInitial);
  const portee = el("div", { class: "portee" });
  const grille = el("div", { class: "grille" });
  const direct = el("p", { class: "kara-direct" });
  const resultat = el("p", { class: "kara-resultat", role: "status" });
  const element = el("div", { class: "exercice" }, titre, el("div", { class: "feuille" }, portee, grille), direct, resultat);
  const abcAffiche = ex.abc.replace(/^[TCSNZH]:.*(\r?\n|$)/gm, "");
  const visuel = preparer(abcAffiche, portee, { add_classes: true, staffwidth: 520 });
  const parMesure = mesures(visuel);
  function remplirGrille(style) {
    grille.className = `grille style-${style}`;
    grille.replaceChildren(...parMesure.map((m, i) => el("div", { class: "mesure", dataset: { mesure: i } }, m.map((n) => cellule(n, style)))));
  }
  remplirGrille(ex.sansDessin ? "solfege" : "combine");
  const boutonDessins = ex.sansDessin ? el("button", { type: "button", text: "Voir les doigtés", "aria-pressed": "false", onclick: () => {
    stop();
    const montrer = grille.classList.contains("style-solfege");
    remplirGrille(montrer ? "combine" : "solfege");
    nettoyer("kara-juste", "kara-faux", "kara-erreur");
    boutonDessins.textContent = montrer ? "Cacher les doigtés" : "Voir les doigtés";
    boutonDessins.setAttribute("aria-pressed", String(montrer));
  } }) : null;
  const toutes = parMesure.flatMap((m, i) => m.map((n) => ({ ...n, mesure: i })));
  let karaoke = null;
  let lecteur = null;

  const elementsPortee = (note) => {
    const e = visuel.getElementFromChar?.(note.startChar);
    return e?.abselem?.elemset ? [...e.abselem.elemset] : [];
  };
  const colorer = (note, classe) => {
    grille.querySelector(`[data-sc="${note.startChar}"]`)?.classList.add(classe);
    for (const e of elementsPortee(note)) e.classList?.add(classe);
  };
  const nettoyer = (...classes) => element.querySelectorAll(classes.map((c) => "." + c).join(",")).forEach((e) => e.classList.remove(...classes));

  const boutonEcouter = el("button", { type: "button", icone: "lecture", text: "Écouter" });
  const boutonJouer = el("button", { type: "button", class: "principal", icone: "micro", text: "Jouer" });
  const boutonPasser = el("button", { type: "button", text: "Passer cette note", hidden: true, onclick: () => karaoke?.passer() });

  function stop() {
    karaoke?.arreter();
    karaoke = null;
    lecteur?.arreter();
    lecteur = null;
    ecrire(boutonJouer, "Jouer", "micro");
    ecrire(boutonEcouter, "Écouter", "lecture");
    boutonPasser.hidden = true;
    nettoyer("joue");
  }

  boutonEcouter.addEventListener("click", async () => {
    if (lecteur) return stop();
    prendre(stop);
    lecteur = new Lecteur(visuel, {
      surNote: (ev) => {
        nettoyer("joue");
        for (const g of ev.elements || []) for (const e of g) e.classList.add("joue");
        grille.querySelector(`[data-sc="${ev.startChar}"]`)?.classList.add("joue");
      },
      surFin: stop,
    });
    ecrire(boutonEcouter, "Arrêter", "arret");
    try {
      await lecteur.jouer({ qpm: tempoQpm(visuel), instrument: 79, metronome: false, mesure: { num: 4, den: 4 } });
    } catch {
      resultat.textContent = "Impossible de lancer l'écoute (connexion internet nécessaire pour charger le son).";
      stop();
    }
  });

  boutonJouer.addEventListener("click", async () => {
    if (karaoke) return stop();
    prendre(stop);
    nettoyer("kara-juste", "kara-faux", "kara-erreur");
    let justes = 0;
    let jugees = 0;
    karaoke = new KaraokeSimple(toutes, {
      surCourante(a) {
        nettoyer("joue");
        colorer(a.note, "joue");
      },
      surEcoute(m, note) {
        if (!m) return (direct.textContent = "Joue la note surlignée…");
        const juste = Math.abs(m.midi - DECALAGE_OCTAVE_SON - note.midi) <= TOLERANCE;
        direct.textContent = juste ? "✓ C'est la bonne note" : "✗ Ce n'est pas encore la bonne note";
        direct.className = `kara-direct ${juste ? "ok" : "ko"}`;
      },
      surErreur(a) {
        colorer(a.note, "kara-erreur");
      },
      surJugement(a) {
        jugees++;
        if (a.juste) justes++;
        const c = grille.querySelector(`[data-sc="${a.note.startChar}"]`);
        c?.classList.remove("kara-erreur", "joue");
        for (const e of elementsPortee(a.note)) e.classList?.remove("kara-erreur", "joue");
        colorer(a.note, a.juste ? "kara-juste" : "kara-faux");
      },
      surFin(r) {
        stop();
        direct.textContent = "";
        const reussi = r.score >= progres.REUSSITE;
        resultat.textContent = `${r.score} % (${r.justes} sur ${r.total} du premier coup). ${reussi ? "Exercice réussi." : `Il faut ${progres.REUSSITE} % pour le réussir.`}`;
        maj(surScore(r.score));
      },
    });
    ecrire(boutonJouer, "Arrêter", "arret");
    boutonPasser.hidden = false;
    resultat.textContent = "";
    direct.textContent = "Joue la note surlignée, à ton rythme.";
    try {
      await karaoke.demarrer();
    } catch (e) {
      stop();
      resultat.textContent = e.name === "NotAllowedError" ? "Le micro est bloqué : autorise-le pour ce site." : "Impossible d'utiliser le micro.";
    }
  });

  element.insertBefore(el("div", { class: "commandes" }, boutonEcouter, boutonJouer, boutonPasser, boutonDessins), direct);
  return { element };
}

// Exercice note tenue : tenir une note juste pendant quelques secondes, sans s'arrêter.
export function exerciceTenue(ex, { prendre, scoreInitial, surScore }) {
  const { titre, maj } = enTeteExercice(ex, scoreInitial);
  const n = NOTES.find((x) => x.midi === ex.midi);
  const jauge = el("span", { style: "width:0%" });
  const barreTenue = el("div", { class: "barre-progres tenue" }, jauge);
  const direct = el("p", { class: "verif" });
  const resultat = el("p", { class: "kara-resultat", role: "status" });
  const bouton = el("button", { type: "button", class: "principal", icone: "micro", text: "Commencer" });
  let couper = null;
  let tenue = 0;
  let horsDepuis = 0;
  let dernier = null;
  let fini = false;

  function stop() {
    couper?.();
    couper = null;
    ecrire(bouton, "Commencer", "micro");
  }

  bouton.addEventListener("click", async () => {
    if (couper) return stop();
    prendre(stop);
    tenue = horsDepuis = 0;
    dernier = null;
    fini = false;
    jauge.style.width = "0%";
    resultat.textContent = "";
    ecrire(bouton, "Arrêter", "arret");
    direct.textContent = `Joue ${n.solfege.split(" / ")[0]} et tiens-la…`;
    try {
      couper = await ecouterMicro(contexteAudio(), (m, volume, t) => {
        if (fini) return;
        const dt = dernier === null ? 30 : Math.min(100, t - dernier);
        dernier = t;
        const cents = m ? Math.round((m.midi - (ex.midi + DECALAGE_OCTAVE_SON)) * 100) : null;
        const juste = cents !== null && Math.abs(cents) <= 30;
        if (juste) {
          tenue += dt;
          horsDepuis = 0;
        } else {
          horsDepuis += dt;
          if (horsDepuis > 250) tenue = 0; // une petite coupure est pardonnée
        }
        jauge.style.width = `${Math.min(100, (100 * tenue) / (ex.secondes * 1000))}%`;
        if (cents === null) direct.textContent = tenue ? "Continue…" : `Joue ${n.solfege.split(" / ")[0]} et tiens-la…`;
        else if (Math.abs(cents) >= 50) direct.textContent = "Ce n'est pas la bonne note : regarde le doigté.";
        else direct.textContent = `${(tenue / 1000).toFixed(1).replace(".", ",")} s sur ${ex.secondes} s · ${cents > 0 ? "+" : ""}${cents} cents${juste ? " ✓" : cents > 0 ? " : souffle moins fort" : " : souffle plus fort"}`;
        direct.className = `verif ${juste ? "ok" : cents === null ? "" : "ko"}`;
        if (tenue >= ex.secondes * 1000) {
          fini = true;
          stop();
          direct.textContent = "";
          resultat.textContent = `Réussi : ${ex.secondes} secondes bien stables.`;
          maj(surScore(100));
        }
      });
    } catch (e) {
      stop();
      resultat.textContent = e.name === "NotAllowedError" ? "Le micro est bloqué : autorise-le pour ce site." : "Impossible d'utiliser le micro.";
    }
  });

  const element = el("div", { class: "exercice tenue" }, titre,
    el("div", { class: "tenue-corps" },
      dessinOcarina(n.ouverts, { titre: `Doigté ${n.solfege}` }),
      el("div", {},
        el("p", { text: `Tiens ${texteNote(n, n.solfege.split(" / ")[0])} pendant ${ex.secondes} secondes, le plus stable possible. Respire avant de commencer.` }),
        el("div", { class: "commandes" }, el("button", { type: "button", icone: "lecture", text: "Écouter", onclick: () => jouerSon(ex.midi, 2) }), bouton),
        barreTenue, direct, resultat)));
  return { element };
}
