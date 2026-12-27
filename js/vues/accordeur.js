// Page « Accordeur » : la note jouée au micro, sa justesse, un conseil de souffle,
// une note de référence et un exercice de note tenue.
import { el, ecrire, preparerToile } from "../outils.js?v=33";
import { NOTES, DECALAGE_OCTAVE_SON } from "../notes.js?v=33";
import { solfege, lettreOctave, texteStl, doigte, dansEtendue } from "../notation.js?v=33";
import { dessinOcarina } from "../dessin.js?v=33";
import { contexteAudio } from "../lecteur.js?v=33";
import { ecouterMicro, frequenceDepuisMidi } from "../hauteur.js?v=33";

const CLE_RECORDS = "ocarina-studio.notes-tenues";
const DUREE_TENUE = 8; // secondes

export function jouerReference(midiEcrit, duree = 1.5) {
  const ctx = contexteAudio();
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.frequency.value = frequenceDepuisMidi(midiEcrit + DECALAGE_OCTAVE_SON);
  const t = ctx.currentTime;
  vol.gain.setValueAtTime(0, t);
  vol.gain.linearRampToValueAtTime(0.3, t + 0.05);
  vol.gain.setValueAtTime(0.3, t + duree - 0.2);
  vol.gain.linearRampToValueAtTime(0, t + duree);
  osc.connect(vol).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duree + 0.05);
}

function records() {
  try {
    return JSON.parse(localStorage.getItem(CLE_RECORDS) || "{}");
  } catch {
    return {};
  }
}

export function vueAccordeur(racine) {
  let arreterMicro = null;
  let lissee = null; // hauteur lissée (midi réel, avec décimales)
  let silence = 0;
  let tenue = null; // exercice en cours : { cible, debut, mesures: [{ t, cents }] }

  // --- Affichage principal ---
  const nomNote = el("div", { class: "acc-note", text: "–" });
  const detailNote = el("div", { class: "acc-detail", text: "Joue une note" });
  const aiguille = el("div", { class: "acc-aiguille" });
  const cadran = el("div", { class: "acc-cadran" },
    el("span", { class: "graduation g-50", text: "trop bas" }),
    el("span", { class: "graduation g0", text: "juste" }),
    el("span", { class: "graduation g50", text: "trop haut" }),
    el("div", { class: "acc-zone-juste" }),
    aiguille);
  const centsTexte = el("div", { class: "acc-cents", text: "" });
  const conseil = el("p", { class: "acc-conseil", text: "" });
  const zoneDessin = el("div", { class: "acc-dessin" });
  const message = el("p", { class: "message", role: "status" });

  let afficheReelle = false;
  const caseReelle = el("input", { type: "checkbox" });
  caseReelle.addEventListener("change", () => (afficheReelle = caseReelle.checked));

  const bouton = el("button", { type: "button", class: "principal grand", icone: "micro", text: "Activer le micro" });
  bouton.addEventListener("click", async () => {
    if (arreterMicro) {
      couper();
      return;
    }
    try {
      arreterMicro = await ecouterMicro(contexteAudio(), surMesure);
      ecrire(bouton, "Couper le micro", "arret");
      message.textContent = "";
    } catch (e) {
      console.error(e);
      message.textContent = "Le micro n'est pas accessible. Autorise le micro pour ce site dans les réglages du navigateur.";
    }
  });

  function couper() {
    arreterMicro?.();
    arreterMicro = null;
    ecrire(bouton, "Activer le micro", "micro");
    if (tenue) finirTenue();
  }

  let derniereNote = null;
  function surMesure(m) {
    if (!m) {
      silence++;
      if (silence > 8) {
        lissee = null;
        nomNote.textContent = "–";
        detailNote.textContent = "Joue une note";
        centsTexte.textContent = "";
        conseil.textContent = "";
        cadran.classList.remove("juste", "faux");
        aiguille.style.left = "50%";
      }
      return;
    }
    silence = 0;
    // Lissage, sauf si on change franchement de note
    lissee = lissee === null || Math.abs(m.midi - lissee) > 0.6 ? m.midi : lissee * 0.6 + m.midi * 0.4;
    const reelle = Math.round(lissee);
    const ecrite = reelle - DECALAGE_OCTAVE_SON;
    const cents = Math.round((lissee - reelle) * 100);

    const affichee = afficheReelle ? reelle : ecrite;
    nomNote.textContent = solfege(affichee);
    detailNote.textContent = dansEtendue(ecrite)
      ? `${lettreOctave(affichee)} · chiffre ${texteStl(ecrite)}${afficheReelle ? " · note réelle" : ""}`
      : `${lettreOctave(affichee)} · hors de l'étendue de l'ocarina`;
    aiguille.style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
    centsTexte.textContent = `${cents > 0 ? "+" : ""}${cents} cents`;
    const juste = Math.abs(cents) <= 10;
    cadran.classList.toggle("juste", juste);
    cadran.classList.toggle("faux", Math.abs(cents) > 20);
    conseil.textContent = juste
      ? "Juste !"
      : cents > 0
        ? "Trop haut : souffle un peu moins fort."
        : "Trop bas : souffle un peu plus fort.";
    if (ecrite !== derniereNote) {
      derniereNote = ecrite;
      const d = doigte(ecrite);
      zoneDessin.replaceChildren(...(d ? [dessinOcarina(d.ouverts, { titre: `Doigté ${d.solfege}` })] : []));
    }
    if (tenue) suivreTenue(lissee);
  }

  // --- Note de référence ---
  const choixRef = el("select", { "aria-label": "Note de référence" },
    NOTES.map((n) => el("option", { value: n.midi, text: `${n.solfege} (${n.id})`, selected: n.midi === 60 })));
  const blocReference = el("div", { class: "bloc" },
    el("h3", { text: "Note de référence" }),
    el("p", { class: "aide", text: "Le site joue la note, à la même hauteur que ton ocarina. Écoute-la, puis essaie de l'imiter." }),
    el("div", { class: "ligne-outils" }, choixRef,
      el("button", { type: "button", icone: "lecture", text: "Écouter", onclick: () => jouerReference(+choixRef.value) }),
      el("button", { type: "button", text: "Voir le doigté", onclick: () => {
        const d = doigte(+choixRef.value);
        zoneDessin.replaceChildren(dessinOcarina(d.ouverts, { titre: `Doigté ${d.solfege}` }));
        derniereNote = d.midi;
      } }),
    ),
  );

  // --- Exercice de note tenue ---
  const choixTenue = el("select", { "aria-label": "Note à tenir" },
    NOTES.map((n) => el("option", { value: n.midi, text: `${n.solfege} (${n.id})`, selected: n.midi === 67 })));
  const toile = el("canvas", { class: "acc-courbe", width: 800, height: 220 });
  const resultatTenue = el("p", { class: "acc-resultat" });
  const boutonTenue = el("button", { type: "button", class: "principal", text: `Tenir la note ${DUREE_TENUE} secondes` });
  function majRecord() {
    const r = records()[choixTenue.value];
    resultatTenue.textContent = r ? `Ton meilleur score sur cette note : ${r} %` : "";
  }
  choixTenue.addEventListener("change", majRecord);
  boutonTenue.addEventListener("click", async () => {
    if (tenue) {
      finirTenue();
      return;
    }
    if (!arreterMicro) {
      bouton.click();
      await new Promise((r) => setTimeout(r, 300));
      if (!arreterMicro) return;
    }
    tenue = { cible: +choixTenue.value + DECALAGE_OCTAVE_SON, debut: null, mesures: [] };
    ecrire(boutonTenue, "Arrêter", "arret");
    resultatTenue.textContent = "Joue la note quand tu veux : le chrono démarre dès qu'elle est entendue.";
    dessinerCourbe();
  });

  function suivreTenue(midi) {
    const maintenant = performance.now();
    const cents = (midi - tenue.cible) * 100;
    if (tenue.debut === null) {
      if (Math.abs(cents) > 150) return; // pas encore la bonne note
      tenue.debut = maintenant;
    }
    const t = (maintenant - tenue.debut) / 1000;
    tenue.mesures.push({ t, cents });
    dessinerCourbe();
    if (t >= DUREE_TENUE) finirTenue();
  }

  function finirTenue() {
    const m = tenue?.mesures || [];
    tenue = null;
    boutonTenue.textContent = `Tenir la note ${DUREE_TENUE} secondes`;
    if (m.length < 10) {
      resultatTenue.textContent = "Pas assez de son pour calculer un score. Réessaie !";
      return;
    }
    const dansZone = m.filter((x) => Math.abs(x.cents) <= 10).length;
    const score = Math.round((dansZone / m.length) * 100);
    const moyenne = Math.round(m.reduce((s, x) => s + x.cents, 0) / m.length);
    const tous = records();
    const ancien = tous[choixTenue.value] || 0;
    if (score > ancien) {
      tous[choixTenue.value] = score;
      localStorage.setItem(CLE_RECORDS, JSON.stringify(tous));
    }
    const tendance = moyenne > 8 ? " En moyenne un peu haut : souffle plus doucement." : moyenne < -8 ? " En moyenne un peu bas : souffle un peu plus fort." : "";
    resultatTenue.textContent = `Stabilité : ${score} % du temps juste (à ±10 cents).${tendance}${score > ancien ? (ancien ? " Nouveau record ! 🎉" : "") : ` Ton record : ${ancien} %.`}`;
  }

  function dessinerCourbe() {
    const { ctx, L, H } = preparerToile(toile);
    const y = (c) => H / 2 - (Math.max(-50, Math.min(50, c)) / 50) * (H / 2 - 10);
    ctx.fillStyle = "rgba(111,201,146,0.2)";
    ctx.fillRect(0, y(10), L, y(-10) - y(10));
    ctx.strokeStyle = "rgba(243,236,221,0.3)";
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    ctx.lineTo(L, H / 2);
    ctx.stroke();
    ctx.fillStyle = "#c2b9a7";
    ctx.font = "600 13px -apple-system, sans-serif";
    ctx.fillText("+50", 4, 18);
    ctx.fillText("-50", 4, H - 6);
    const m = tenue?.mesures || [];
    if (!m.length) return;
    ctx.strokeStyle = "#ffa94a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    m.forEach((p, i) => {
      const x = (p.t / DUREE_TENUE) * L;
      i ? ctx.lineTo(x, y(p.cents)) : ctx.moveTo(x, y(p.cents));
    });
    ctx.stroke();
  }

  const blocTenue = el("div", { class: "bloc" },
    el("h3", { text: "Exercice : note tenue" }),
    el("p", { class: "aide", text: `Tiens une note ${DUREE_TENUE} secondes en gardant un souffle régulier. La courbe doit rester dans la bande verte.` }),
    el("div", { class: "ligne-outils" }, choixTenue,
      el("button", { type: "button", icone: "lecture", text: "Écouter", onclick: () => jouerReference(+choixTenue.value) }),
      boutonTenue),
    toile,
    resultatTenue,
  );

  racine.replaceChildren(
    el("section", { class: "page-accordeur" },
      el("h2", { text: "Accordeur" }),
      el("div", { class: "acc-principal" },
        bouton,
        message,
        nomNote,
        detailNote,
        cadran,
        centsTexte,
        conseil,
        zoneDessin,
        el("label", { class: "case" }, caseReelle, " Afficher la note réelle (une octave au-dessus de l'écrit, comme un accordeur classique)"),
      ),
      blocReference,
      blocTenue,
    ),
  );
  majRecord();
  dessinerCourbe();

  return () => couper();
}
