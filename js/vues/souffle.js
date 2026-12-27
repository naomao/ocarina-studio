// Section Souffle : respiration guidée, souffle le plus long, note longue, coups de langue en rythme.
import { el, ecrire, preparerToile } from "../outils.js?v=34";
import { texteNote } from "./cellules.js?v=34";
import { NOTES, DECALAGE_OCTAVE_SON } from "../notes.js?v=34";
import { contexteAudio, Metronome } from "../lecteur.js?v=34";
import { ecouterMicro } from "../hauteur.js?v=34";
import * as records from "../records-souffle.js?v=34";
import { jouerSon } from "./lecons.js?v=34";

const LATENCE_MS = 90;
const texteSec = (s) => `${s.toFixed(1).replace(".", ",")} s`;
const nomNote = (midi) => {
  const n = NOTES.find((x) => x.midi === midi);
  return n ? texteNote(n, n.solfege.split(" / ")[0]) : "?";
};
const choixNote = (defaut) => el("select", { "aria-label": "Note" },
  NOTES.map((n) => el("option", { value: n.midi, text: texteNote(n), selected: n.midi === defaut })));
const erreurMicro = (e) => (e?.name === "NotAllowedError" ? "Le micro est bloqué : autorise-le pour ce site." : "Impossible d'utiliser le micro.");

// Mesure le bruit ambiant pendant ~0,7 s pour savoir à partir de quand on entend un souffle.
async function ouvrirMicroAvecSeuil(surMesure, options) {
  const bruit = [];
  const bruitAigus = [];
  let pret = false;
  let seuil = 0.02;
  let seuilAigus = 0.005;
  const couper = await ecouterMicro(contexteAudio(), (m, volume, t, aigus) => {
    if (!pret) {
      bruit.push(volume);
      bruitAigus.push(aigus);
      return;
    }
    surMesure(m, volume, t, seuil, aigus, seuilAigus);
  }, options);
  await new Promise((r) => setTimeout(r, 700));
  const haut = (l) => l.sort((a, b) => a - b)[Math.floor(l.length * 0.9)] || 0.001;
  seuil = Math.max(0.012, haut(bruit) * 4);
  seuilAigus = Math.max(0.0015, haut(bruitAigus) * 2.5);
  pret = true;
  return couper;
}

export function vueSouffle(racine) {
  let arretActif = null;
  function prendre(arret) {
    arretActif?.();
    arretActif = arret;
  }

  // --- 1. Respiration guidée (sans ocarina) ---
  const RYTHMES = [
    { id: "4-2-6", nom: "Débutant : inspire 4 s, retiens 2 s, souffle 6 s", phases: [4, 2, 6] },
    { id: "4-2-8", nom: "Moyen : inspire 4 s, retiens 2 s, souffle 8 s", phases: [4, 2, 8] },
    { id: "4-4-12", nom: "Avancé : inspire 4 s, retiens 4 s, souffle 12 s", phases: [4, 4, 12] },
  ];
  const choixRythme = el("select", { "aria-label": "Rythme de respiration" }, RYTHMES.map((r) => el("option", { value: r.id, text: r.nom })));
  const bulle = el("div", { class: "bulle-souffle" }, el("span", { class: "phase" }), el("span", { class: "compte" }));
  const infoResp = el("p", { class: "detail" });
  const boutonResp = el("button", { type: "button", class: "principal", icone: "lecture", text: "Commencer (5 respirations)" });
  let minuteResp = null;
  function stopResp() {
    clearTimeout(minuteResp);
    minuteResp = null;
    bulle.className = "bulle-souffle";
    bulle.querySelector(".phase").textContent = "";
    bulle.querySelector(".compte").textContent = "";
    ecrire(boutonResp, "Commencer (5 respirations)", "lecture");
  }
  boutonResp.addEventListener("click", () => {
    if (minuteResp) return stopResp(), (arretActif = null);
    prendre(stopResp);
    const [ins, ret, exp] = RYTHMES.find((r) => r.id === choixRythme.value).phases;
    const etapes = [];
    for (let c = 1; c <= 5; c++) {
      etapes.push({ nom: "Inspire par le nez…", classe: "inspire", duree: ins, cycle: c });
      etapes.push({ nom: "Retiens…", classe: "retiens", duree: ret, cycle: c });
      etapes.push({ nom: "Souffle doucement « sss »…", classe: "expire", duree: exp, cycle: c });
    }
    let i = 0;
    let reste = 0;
    ecrire(boutonResp, "Arrêter", "arret");
    const tic = () => {
      if (reste <= 0) {
        if (i >= etapes.length) {
          stopResp();
          arretActif = null;
          infoResp.textContent = "Bravo ! Tu peux refaire cet exercice chaque jour avant de jouer : 2 minutes suffisent.";
          return;
        }
        const e = etapes[i++];
        reste = e.duree;
        bulle.style.setProperty("--duree", `${e.duree}s`);
        bulle.className = `bulle-souffle ${e.classe}`;
        bulle.querySelector(".phase").textContent = e.nom;
        infoResp.textContent = `Respiration ${e.cycle} sur 5`;
      }
      bulle.querySelector(".compte").textContent = String(reste);
      reste--;
      minuteResp = setTimeout(tic, 1000);
    };
    tic();
  });

  // --- 2. Le souffle le plus long (« sss » au micro) ---
  const affSss = el("p", { class: "grand-chrono", text: "0,0 s" });
  const infoSss = el("p", { class: "verif" });
  const recordSss = el("p", { class: "detail" });
  const boutonSss = el("button", { type: "button", class: "principal", icone: "micro", text: "Commencer" });
  const majRecordSss = () => {
    const r = records.tout().expiration;
    ecrire(recordSss, r ? `Ton record : ${texteSec(r)}` : "", r ? "trophee" : "");
  };
  let couperSss = null;
  let finirSss = null; // termine la mesure (bouton « J'ai fini » ou fin du souffle)
  const jaugeSss = el("span", { style: "width:0%" });
  const barreSss = el("div", { class: "barre-progres volume-sss", hidden: true }, jaugeSss);
  function stopSss() {
    couperSss?.();
    couperSss = null;
    finirSss = null;
    barreSss.hidden = true;
    ecrire(boutonSss, "Commencer", "micro");
  }
  boutonSss.addEventListener("click", async () => {
    if (finirSss) return finirSss();
    if (couperSss) return stopSss(), (arretActif = null);
    prendre(stopSss);
    ecrire(boutonSss, "Arrêter", "arret");
    infoSss.textContent = "Silence une seconde : je mesure le bruit de la pièce…";
    infoSss.className = "verif";
    affSss.textContent = "0,0 s";
    let debut = null;
    let dernierSon = 0;
    const terminer = () => {
      const duree = debut === null ? 0 : (dernierSon - debut) / 1000;
      stopSss();
      arretActif = null;
      if (duree < 1) {
        infoSss.textContent = "Trop court pour compter : réessaie en soufflant « sss » près du micro.";
        return;
      }
      affSss.textContent = texteSec(duree);
      const ancien = records.proposer(["expiration"], duree);
      infoSss.textContent = duree > ancien && ancien ? "Nouveau record ! 🎉" : duree > ancien ? "Bien joué ! C'est ton premier record." : "Bien ! Essaie de souffler encore plus lentement.";
      infoSss.className = "verif ok";
      majRecordSss();
    };
    try {
      couperSss = await ouvrirMicroAvecSeuil((m, volume, t, seuil, aigus, seuilAigus) => {
        // Au départ il faut un vrai « sss » ; ensuite un souffle plus faible suffit à continuer.
        const limite = debut === null ? seuilAigus * 1.5 : seuilAigus * 0.8;
        jaugeSss.style.width = `${Math.min(100, (100 * aigus) / (seuilAigus * 8))}%`;
        if (aigus > limite) {
          if (debut === null) {
            debut = t;
            finirSss = terminer;
            ecrire(boutonSss, "J'ai fini", "main");
          }
          dernierSon = t;
          affSss.textContent = texteSec((t - debut) / 1000);
          infoSss.textContent = "Continue, le plus régulier possible… (clique sur « J'ai fini » quand tu n'as plus d'air)";
        } else if (debut !== null && t - dernierSon > 1500) {
          terminer();
        }
      }, { intervalle: 0 });
      if (couperSss) {
        barreSss.hidden = false;
        infoSss.textContent = "Inspire profondément, puis souffle « sssss » le plus longtemps possible.";
      }
    } catch (e) {
      stopSss();
      infoSss.textContent = erreurMicro(e);
    }
  });
  majRecordSss();

  // --- 3. Note longue la plus stable possible ---
  const noteLongue = choixNote(67);
  const toile = el("canvas", { class: "acc-courbe", width: 800, height: 200 });
  const affLongue = el("p", { class: "grand-chrono", text: "0,0 s" });
  const infoLongue = el("p", { class: "verif" });
  const recordLongue = el("p", { class: "detail" });
  const boutonLongue = el("button", { type: "button", class: "principal", icone: "micro", text: "Commencer" });
  const majRecordLongue = () => {
    const r = records.tout().tenues[noteLongue.value];
    ecrire(recordLongue, r ? `Ton record sur ${nomNote(+noteLongue.value)} : ${texteSec(r)}` : "", r ? "trophee" : "");
  };
  noteLongue.addEventListener("change", majRecordLongue);
  let couperLongue = null;
  let points = [];
  function dessiner() {
    const { ctx, L, H } = preparerToile(toile);
    const y = (c) => H / 2 - (Math.max(-50, Math.min(50, c)) / 50) * (H / 2 - 10);
    ctx.fillStyle = "rgba(111,201,146,0.2)";
    ctx.fillRect(0, y(15), L, y(-15) - y(15));
    ctx.strokeStyle = "rgba(243,236,221,0.3)";
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(L, H / 2); ctx.stroke();
    if (!points.length) return;
    const duree = Math.max(10, points[points.length - 1].t + 1);
    ctx.strokeStyle = "#ffa94a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo((p.t / duree) * L, y(p.c)) : ctx.moveTo((p.t / duree) * L, y(p.c))));
    ctx.stroke();
  }
  function stopLongue() {
    couperLongue?.();
    couperLongue = null;
    ecrire(boutonLongue, "Commencer", "micro");
  }
  boutonLongue.addEventListener("click", async () => {
    if (couperLongue) return stopLongue(), (arretActif = null);
    prendre(stopLongue);
    const cible = +noteLongue.value + DECALAGE_OCTAVE_SON;
    points = [];
    dessiner();
    affLongue.textContent = "0,0 s";
    ecrire(boutonLongue, "Arrêter", "arret");
    infoLongue.className = "verif";
    infoLongue.textContent = `Inspire, puis joue ${nomNote(+noteLongue.value)} et tiens-la le plus longtemps possible.`;
    let debut = null;
    let derniereJuste = 0;
    const finir = () => {
      const juste = points.filter((p) => Math.abs(p.c) <= 15);
      const duree = juste.length ? (derniereJuste - debut) / 1000 : 0;
      stopLongue();
      arretActif = null;
      if (duree < 1) {
        infoLongue.textContent = "Trop court pour compter : réessaie !";
        return;
      }
      const stabilite = Math.round((100 * juste.length) / points.length);
      const ancien = records.proposer(["tenues", noteLongue.value], duree);
      affLongue.textContent = texteSec(duree);
      const moyenne = points.reduce((s, p) => s + p.c, 0) / points.length;
      const conseil = moyenne > 10 ? " Tu étais souvent un peu haut : souffle plus doucement." : moyenne < -10 ? " Tu étais souvent un peu bas : souffle un peu plus." : "";
      infoLongue.textContent = `${texteSec(duree)}, juste ${stabilite} % du temps.${duree > ancien && ancien ? " Nouveau record ! 🎉" : ""}${conseil}`;
      infoLongue.className = "verif ok";
      majRecordLongue();
    };
    try {
      couperLongue = await ecouterMicro(contexteAudio(), (m, volume, t) => {
        const c = m ? (m.midi - cible) * 100 : null;
        const proche = c !== null && Math.abs(c) <= 60;
        if (debut === null) {
          if (!proche) return;
          debut = t;
        }
        if (proche) {
          points.push({ t: (t - debut) / 1000, c });
          if (Math.abs(c) <= 15) derniereJuste = t;
          affLongue.textContent = texteSec((t - debut) / 1000);
          dessiner();
        }
        // On s'arrête quand la note est perdue depuis plus d'une demi-seconde.
        if (t - Math.max(derniereJuste, debut) > 500) finir();
      });
    } catch (e) {
      stopLongue();
      infoLongue.textContent = erreurMicro(e);
    }
  });
  majRecordLongue();

  // --- 4. Coups de langue en rythme ---
  const noteLangue = choixNote(65);
  const choixTempo = el("select", { "aria-label": "Tempo" }, [60, 80, 100].map((t) => el("option", { value: t, text: `Tempo ${t}`, selected: t === 60 })));
  const temps = el("div", { class: "temps-langue" });
  const infoLangue = el("p", { class: "verif" });
  const recordLangue = el("p", { class: "detail" });
  const boutonLangue = el("button", { type: "button", class: "principal", icone: "micro", text: "Commencer" });
  const NB = 8;
  const majRecordLangue = () => {
    const r = records.tout().langue[choixTempo.value];
    ecrire(recordLangue, r ? `Ton record à ${choixTempo.value} : ${r} %` : "", r ? "trophee" : "");
  };
  choixTempo.addEventListener("change", majRecordLangue);
  let stopLangueFn = null;
  function stopLangue() {
    stopLangueFn?.();
    stopLangueFn = null;
    ecrire(boutonLangue, "Commencer", "micro");
  }
  boutonLangue.addEventListener("click", async () => {
    if (stopLangueFn) return stopLangue(), (arretActif = null);
    prendre(stopLangue);
    const tempo = +choixTempo.value;
    const cible = +noteLangue.value + DECALAGE_OCTAVE_SON;
    const beat = 60000 / tempo;
    const cases = Array.from({ length: NB }, () => el("span", { class: "temps" }));
    temps.replaceChildren(...cases);
    ecrire(boutonLangue, "Arrêter", "arret");
    infoLangue.className = "verif";
    infoLangue.textContent = "Écoute les 4 clics de départ, puis joue une note courte sur chaque clic (« tu, tu, tu… »).";
    const attaques = [];
    let bas = true;
    let pic = 0;
    let couper = null;
    const metro = new Metronome(() => {});
    let fin = null;
    stopLangueFn = () => {
      couper?.();
      metro.arreter();
      clearTimeout(fin);
    };
    try {
      couper = await ouvrirMicroAvecSeuil((m, volume, t, seuil) => {
        // Une attaque : le son remonte après un petit silence, sur la bonne note.
        pic = Math.max(pic * 0.97, volume);
        if (volume < Math.max(seuil, pic * 0.45)) bas = true;
        else if (bas && volume > seuil * 1.5 && m && Math.abs(m.midi - cible) <= 1) {
          bas = false;
          attaques.push(t - LATENCE_MS);
        }
      }, { intervalle: 0 });
    } catch (e) {
      stopLangue();
      infoLangue.textContent = erreurMicro(e);
      return;
    }
    if (!stopLangueFn) return couper?.();
    metro.demarrer({ qpm: tempo, mesure: { num: 4, den: 4 } });
    const debut = performance.now() + 100 + 4 * beat; // après 4 clics de départ
    fin = setTimeout(() => {
      stopLangue();
      arretActif = null;
      let reussis = 0;
      let ecarts = [];
      for (let k = 0; k < NB; k++) {
        const attendu = debut + k * beat;
        const a = attaques.reduce((best, x) => (Math.abs(x - attendu) < Math.abs(best - attendu) ? x : best), Infinity);
        const ok = Math.abs(a - attendu) <= 150;
        cases[k].classList.add(ok ? "ok" : "ko");
        cases[k].textContent = ok ? "✓" : "✗";
        if (ok) {
          reussis++;
          ecarts.push(a - attendu);
        }
      }
      const score = Math.round((100 * reussis) / NB);
      const moyenne = ecarts.length ? ecarts.reduce((s, x) => s + x, 0) / ecarts.length : 0;
      const tendance = ecarts.length >= 3 && moyenne > 60 ? " Tu as tendance à être un peu en retard." : ecarts.length >= 3 && moyenne < -60 ? " Tu as tendance à être un peu en avance." : "";
      const ancien = records.proposer(["langue", String(tempo)], score);
      infoLangue.textContent = `${reussis} coups de langue sur ${NB} bien en rythme (${score} %).${tendance}${score > ancien && ancien ? " Nouveau record ! 🎉" : ""}`;
      infoLangue.className = `verif ${score >= 75 ? "ok" : ""}`;
      majRecordLangue();
    }, 100 + (4 + NB) * beat + 400);
  });
  majRecordLangue();

  const bloc = (titre, texte, ...contenu) => el("div", { class: "exercice" }, el("h4", { text: titre }), el("p", { class: "aide", text: texte }), ...contenu);
  racine.replaceChildren(
    el("p", {}, el("a", { href: "#/lecons", text: "← Leçons" })),
    el("h2", { text: "Souffle" }),
    el("div", { class: "intro-lecon" },
      el("p", { text: "À l'ocarina, c'est le souffle qui règle la justesse : trop fort, la note monte ; trop faible, elle baisse. Un souffle calme et régulier, c'est la clé d'un beau son." }),
      el("p", { text: "Respire par le ventre (il se gonfle quand tu inspires), garde les épaules basses et détendues. Quelques minutes de ces exercices avant de jouer font une vraie différence." })),
    el("div", { class: "exercices" },
      bloc("1. Respiration guidée (sans ocarina)", "Suis la bulle : elle grandit quand tu inspires et rétrécit quand tu souffles. Souffle lentement entre tes dents, sur un « sss » régulier.",
        el("div", { class: "commandes" }, choixRythme, boutonResp), bulle, infoResp),
      bloc("2. Le souffle le plus long", "Sans ocarina : après une grande inspiration, souffle « sssss » près du micro, le plus longtemps et le plus régulièrement possible.",
        el("div", { class: "commandes" }, boutonSss), barreSss, affSss, infoSss, recordSss),
      bloc("3. Note longue", "Tiens une note le plus longtemps possible en restant juste (dans la bande verte). C'est l'exercice préféré des joueurs d'instruments à vent !",
        el("div", { class: "commandes" }, noteLongue, el("button", { type: "button", icone: "lecture", text: "Écouter", onclick: () => jouerSon(+noteLongue.value, 1.5) }), boutonLongue),
        toile, affLongue, infoLongue, recordLongue),
      bloc("4. Coups de langue en rythme", "Joue une note courte sur chaque clic du métronome en donnant un coup de langue (« tu »), sans couper ton souffle entre les notes.",
        el("div", { class: "commandes" }, noteLangue, choixTempo, boutonLangue), temps, infoLangue, recordLangue),
    ),
  );
  dessiner(); // une fois la page affichée, pour connaître la taille de la toile
  return () => {
    arretActif?.();
    arretActif = null;
  };
}
