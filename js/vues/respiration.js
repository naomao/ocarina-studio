// Respiration guidée (sans ocarina) : une bulle qui grandit et rétrécit. Sert à Souffle et à l'échauffement.
import { el, ecrire } from "../outils.js?v=39";

// Renvoie les éléments à poser dans la page. prendre(arret) coupe l'exercice en cours ailleurs.
export function creerRespiration({ prendre }) {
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
    if (minuteResp) return stopResp();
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
          infoResp.textContent = "C'est fini. Tu peux refaire cet exercice chaque jour avant de jouer : 2 minutes suffisent.";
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

  return [el("div", { class: "commandes" }, choixRythme, boutonResp), bulle, infoResp];
}
