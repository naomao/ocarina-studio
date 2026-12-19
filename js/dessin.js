// Dessin SVG d'un ocarina 12 trous, vue de dessus (même disposition que les tablatures habituelles).
const POSITIONS = {
  LI: [42, 52, 9], LM: [68, 45, 9], LR: [94, 41, 9], LP: [120, 39, 9],
  LS: [74, 66, 5],
  RS: [154, 43, 5],
  RI: [142, 72, 9], RM: [166, 63, 9], RR: [190, 55, 9], RP: [214, 47, 9],
  LT: [64, 116, 10], RT: [142, 112, 10],
};

const CORPS =
  "M18,58 C16,30 60,20 118,19 C170,18 236,14 238,34 C240,52 182,72 150,84 " +
  "C134,90 124,96 120,108 C116,124 112,134 102,134 C92,134 90,122 88,110 " +
  "C86,100 80,96 66,94 C36,92 20,82 18,58 Z";

const NS = "http://www.w3.org/2000/svg";

export function dessinOcarina(ouverts, { titre = "" } = {}) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 250 140");
  svg.setAttribute("class", "ocarina");
  svg.setAttribute("role", "img");
  if (titre) svg.setAttribute("aria-label", titre);

  const corps = document.createElementNS(NS, "path");
  corps.setAttribute("d", CORPS);
  corps.setAttribute("class", "corps");
  svg.appendChild(corps);

  const libres = new Set(ouverts);
  for (const [trou, [x, y, r]] of Object.entries(POSITIONS)) {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", x);
    c.setAttribute("cy", y);
    c.setAttribute("r", r);
    c.setAttribute("class", libres.has(trou) ? "trou ouvert" : "trou bouche");
    c.dataset.trou = trou;
    svg.appendChild(c);
  }
  return svg;
}
