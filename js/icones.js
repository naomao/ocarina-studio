// Petites icônes au trait, dessinées pour le site : même épaisseur que le texte, même couleur que lui.
// Chaque icône est un tracé dans un carré de 24 ; « plein » = forme remplie (lecture, arrêt, enregistrer).
const NS = "http://www.w3.org/2000/svg";

const TRACES = {
  lecture: { plein: true, d: "M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5a.8.8 0 0 0-1.2.7z" },
  arret: { plein: true, d: "M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" },
  enregistrer: { plein: true, d: "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z" },
  micro: { d: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" },
  cible: { d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h.01" },
  boucle: { d: "M17 3l3.5 3.5L17 10M20 6.5H8A4.5 4.5 0 0 0 3.5 11v1M7 21l-3.5-3.5L7 14M4 17.5h12a4.5 4.5 0 0 0 4.5-4.5v-1" },
  trophee: { d: "M7.5 4h9v6a4.5 4.5 0 0 1-9 0zM7.5 6H4v1.5A3.5 3.5 0 0 0 7.5 11M16.5 6H20v1.5A3.5 3.5 0 0 1 16.5 11M12 14.5V20M8.5 20h7" },
  chrono: { d: "M12 6a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 10v3.5l2 1.5M9.5 3h5" },
  crayon: { d: "M4 20l1-4.5L16 4.5a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19zM14 6.5l3.5 3.5" },
  croix: { d: "M6 6l12 12M18 6L6 18" },
  poubelle: { d: "M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5" },
  plus: { d: "M12 5v14M5 12h14" },
  pupitre: { d: "M4 4.5h16l-1.5 9h-13zM12 13.5V20M8 20.5l4-3 4 3" },
  imprimer: { d: "M7 8V3.5h10V8M7 17H4V9.5A1.5 1.5 0 0 1 5.5 8h13A1.5 1.5 0 0 1 20 9.5V17h-3M7 14h10v6.5H7z" },
  de: { d: "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8.5 8.5h.01M12 12h.01M15.5 15.5h.01M15.5 8.5h.01M8.5 15.5h.01" },
  texte: { d: "M6 3.5h8l4 4v13H6zM9 11h6M9 14h6M9 17h4" },
  actualiser: { d: "M20 12a8 8 0 1 1-2.5-5.8M20 3.5V8h-4.5" },
  souffle: { d: "M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2.2 2.2 0 1 1-2.2 2.2" },
  note: { d: "M9 17.5V5l10-2v12.5M6.5 15a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM16.5 13a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" },
  coche: { d: "M5 12.5l4.5 4.5L19 7.5" },
  main: { d: "M8 12V6a1.5 1.5 0 0 1 3 0v5V4.5a1.5 1.5 0 0 1 3 0V11 6a1.5 1.5 0 0 1 3 0v8.5a6.5 6.5 0 0 1-6.5 6.5c-3 0-4.5-1.5-6-4l-2-3.5a1.5 1.5 0 0 1 2.5-1.5l2 2" },
  debut: { d: "M5 5v14M20 12H9M13 8l-4 4 4 4" },
  biblio: { d: "M5 4v16M9 4v16M13 4.5l5.5 15M5 4h4M5 20h4" },
  lecon: { d: "M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2zM12 6.5v14" },
  accordeur: { d: "M3.5 17a8.5 8.5 0 0 1 17 0M12 17l3.5-6M12 17h.01M3.5 20.5h17" },
  menu: { d: "M4 7h16M4 12h16M4 17h16" },
  reglages: { d: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" },
  loupe: { d: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.3 15.3L20 20" },
  gauche: { d: "M14.5 5.5L8 12l6.5 6.5" },
  droite: { d: "M9.5 5.5L16 12l-6.5 6.5" },
  agrandir: { d: "M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" },
  alerte: { d: "M12 4l9 16H3zM12 10v4.5M12 17.2h.01" },
};

export function icone(nom) {
  const t = TRACES[nom];
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", t.plein ? "icone pleine" : "icone");
  svg.setAttribute("aria-hidden", "true");
  const trace = document.createElementNS(NS, "path");
  trace.setAttribute("d", t.d);
  svg.append(trace);
  return svg;
}
