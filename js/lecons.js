// Parcours guidé : nos propres leçons, de la première note à toute l'étendue de l'ocarina.
// Exercices en ABC (tonalité de Fa, comme les chiffres STL : 1 = Fa). Mélodies du domaine public.
// Types d'exercice : "melodie" (karaoké simple ; sansDessin = doigtés cachés au départ),
// "tenue" (tenir une note bien stable) ou "vibrato" (faire onduler une note en rythme).

const entete = (titre, abc, tempo = 80, mesure = "4/4") =>
  `X:1\nT:${titre}\nM:${mesure}\nL:1/4\nQ:1/4=${tempo}\nK:F\n${abc}`;

export const LECONS = [
  {
    id: "l1-premiers-sons",
    titre: "Premiers sons : Fa, Sol, La",
    intro: [
      "Tiens l'ocarina à deux mains, l'embouchure vers toi : la main gauche du côté de l'embouchure, la main droite de l'autre côté, les pouces dessous. Bouche les trous avec la pulpe des doigts (le gras du bout du doigt), pas avec le bout.",
      "Souffle doucement et régulièrement, sans gonfler les joues, un peu comme pour faire de la buée sur une vitre. Un souffle trop fort fait monter la note, un souffle trop faible la fait baisser.",
      "Les deux petits trous (les sous-trous) restent ouverts pour presque toutes les notes. On commence au milieu de l'ocarina, là où c'est le plus facile : Fa, Sol et La se jouent en levant un à un les doigts de la main droite.",
    ],
    notes: [65, 67, 69],
    exercices: [
      { id: "fa-sol", titre: "Fa et Sol", type: "melodie", abc: entete("Fa et Sol", "F2 G2 | F2 G2 | G2 F2 | F4 |]") },
      { id: "monter", titre: "Monter et descendre", type: "melodie", abc: entete("Monter et descendre", "F G A2 | A G F2 | F A G F | G4 |]") },
      { id: "tenue-sol", titre: "Tenir un Sol bien stable", type: "tenue", midi: 67, secondes: 4 },
      { id: "marie", titre: "Une petite mélodie", type: "melodie", abc: entete("Une petite mélodie", "A G F G | A A A2 | G G G2 | A G F2 |]", 90) },
    ],
  },
  {
    id: "l2-sib-do",
    titre: "Si♭ et Do : la main gauche entre en jeu",
    intro: [
      "Pour Si♭ (chiffre 4) et Do (chiffre 5), on lève maintenant aussi des doigts de la main gauche. Garde les pouces bien posés dessous : ce sont eux qui tiennent l'ocarina.",
      "Avec ces cinq notes (Fa Sol La Si♭ Do, chiffres 1 à 5), tu peux déjà jouer de vraies mélodies !",
      "Astuce : quand tu passes d'une note à l'autre, bouge tous les doigts en même temps, d'un coup, pour éviter les petites notes parasites entre les deux.",
    ],
    notes: [70, 72],
    exercices: [
      { id: "gamme-5", titre: "Les cinq notes", type: "melodie", abc: entete("Les cinq notes", "F G A B | c4 | c B A G | F4 |]") },
      { id: "sauts", titre: "Petits sauts", type: "melodie", abc: entete("Petits sauts", "F A c2 | c A F2 | G B c2 | A4 |]") },
      { id: "clair-lune", titre: "Au clair de la lune", type: "melodie", abc: entete("Au clair de la lune", "F F F G | A2 G2 | F A G G | F4 | F F F G | A2 G2 | F A G G | F4 |]", 100) },
      { id: "ode-joie", titre: "L'Ode à la joie (Beethoven)", type: "melodie", abc: entete("L'Ode à la joie", "A A B c | c B A G | F F G A | A3/2 G/ G2 | A A B c | c B A G | F F G A | G3/2 F/ F2 |]", 100) },
    ],
  },
  {
    id: "l3-graves",
    titre: "Les graves : Mi, Ré, Do",
    intro: [
      "Plus on descend, plus il faut boucher les trous parfaitement : le moindre petit trou mal fermé fait couiner la note. Vérifie tes doigts un par un si le son n'est pas net.",
      "Les notes graves demandent un souffle plus doux et plus lent. Si la note « saute » vers le haut, souffle moins fort.",
      "Pour le Do grave, tous les grands trous sont bouchés : seuls les deux sous-trous restent ouverts.",
    ],
    notes: [64, 62, 60],
    exercices: [
      { id: "descente", titre: "Descendre doucement", type: "melodie", abc: entete("Descendre doucement", "F E D2 | D E F2 | F E D C | C4 |]", 70) },
      { id: "tenue-do", titre: "Tenir le Do grave", type: "tenue", midi: 60, secondes: 4 },
      { id: "gamme-do", titre: "La gamme de Do à La", type: "melodie", abc: entete("La gamme de Do à La", "C D E F | G A G F | E D C2 | C4 |]") },
      { id: "twinkle", titre: "Ah ! vous dirai-je, maman", type: "melodie", abc: entete("Ah ! vous dirai-je, maman", "C C G G | A A G2 | F F E E | D D C2 | G G F F | E E D2 | G G F F | E E D2 | C C G G | A A G2 | F F E E | D D C2 |]", 100) },
    ],
  },
  {
    id: "l4-aigus",
    titre: "Les aigus : Ré, Mi, Fa (les pouces)",
    intro: [
      "Pour monter au-dessus du Do, on ouvre les trous des pouces : le pouce gauche pour Ré, puis les deux pouces pour Mi. Pour le Fa aigu, tous les trous sont ouverts !",
      "Comme les pouces se lèvent, tiens l'ocarina avec les auriculaires et le bas des paumes, sans serrer.",
      "Les aigus demandent un souffle plus rapide et un peu plus fort, mais toujours régulier. Si la note sort trop basse, souffle un peu plus.",
    ],
    notes: [74, 76, 77],
    exercices: [
      { id: "pouce", titre: "Lever le pouce gauche", type: "melodie", abc: entete("Lever le pouce gauche", "c d c2 | c d e2 | e d c2 | c4 |]", 70) },
      { id: "tout-ouvert", titre: "Jusqu'au Fa aigu", type: "melodie", abc: entete("Jusqu'au Fa aigu", "c d e f | f e d c | A c f2 | f4 |]", 70) },
      { id: "tenue-re", titre: "Tenir le Ré aigu", type: "tenue", midi: 74, secondes: 4 },
      { id: "frere-jacques", titre: "Frère Jacques", type: "melodie", abc: entete("Frère Jacques", "F G A F | F G A F | A B c2 | A B c2 | c/d/c/B/ A F | c/d/c/B/ A F | F C F2 | F C F2 |]", 100) },
    ],
  },
  {
    id: "l5-sous-trous",
    titre: "Tout en bas : La, Si♭, Si (les sous-trous)",
    intro: [
      "Les trois notes les plus graves se jouent en bouchant aussi les sous-trous : tout bouché pour le La grave, seul le sous-trou droit ouvert pour Si♭, seul le sous-trou gauche ouvert pour Si.",
      "Ces notes sont fragiles : souffle très doucement, presque un murmure. Sur ton ocarina, le Si grave a besoin d'un souffle encore plus doux, sinon il monte au Do.",
      "Pour boucher un sous-trou, pose simplement le côté du doigt voisin dessus, sans lever le doigt de son grand trou.",
    ],
    notes: [57, 58, 59],
    exercices: [
      { id: "tenue-la", titre: "Tenir le La grave", type: "tenue", midi: 57, secondes: 3 },
      { id: "fond", titre: "Descendre au fond", type: "melodie", abc: entete("Descendre au fond", "C B, A,2 | A, B, C2 | D C B, A, | A,4 |]", 60) },
      { id: "la-mineur", titre: "La gamme de La mineur", type: "melodie", abc: entete("La gamme de La mineur", "A, =B, C D | E F G A | A G F E | D C =B, A, |]", 70) },
    ],
  },
  {
    id: "l6-alterations",
    titre: "Les dièses et les bémols",
    intro: [
      "Entre certaines notes, il existe une note intermédiaire : par exemple Fa♯ entre Fa et Sol. Sur l'ocarina, on l'obtient avec un doigté « croisé » (un doigt levé, un autre posé).",
      "Ouvre la page Doigtés pour voir chacune de ces notes, puis vérifie-les ici une par une.",
      "Avec ces notes, tu as presque toute l'étendue de ton ocarina, du La grave au Fa aigu : il ne manque que le Si, à la leçon 8.",
    ],
    notes: [66, 68, 61, 63, 73, 75],
    exercices: [
      { id: "fa-diese", titre: "Fa♯ et Sol♯", type: "melodie", abc: entete("Fa dièse et Sol dièse", "F ^F G ^G | A4 | A ^G G ^F | F4 |]", 70) },
      { id: "do-diese", titre: "Do♯ et Mi♭ graves", type: "melodie", abc: entete("Do dièse et Mi bémol", "C ^C D _E | E4 | E _E D ^C | C4 |]", 70) },
      { id: "aigus-alteres", titre: "Do♯ et Mi♭ aigus", type: "melodie", abc: entete("Do dièse et Mi bémol aigus", "c ^c d _e | e4 | e _e d ^c | c4 |]", 70) },
    ],
  },
  {
    id: "l7-souffle",
    titre: "Souffle et coups de langue",
    intro: [
      "Le souffle, c'est la base de la justesse à l'ocarina : un souffle régulier donne une note stable. Respire par le ventre (il se gonfle quand tu inspires), les épaules restent basses.",
      "Pour séparer deux notes pareilles, on donne un petit coup de langue, comme si on disait « tu » ou « du » dans l'ocarina. C'est plus net que de couper le souffle.",
      "Les notes longues sont le meilleur exercice de souffle : tiens une note le plus stable possible, sans qu'elle monte ou baisse à la fin.",
    ],
    notes: [],
    exercices: [
      { id: "langue", titre: "Notes répétées (coup de langue)", type: "melodie", abc: entete("Notes répétées", "F F F F | G G G G | A A A A | G4 |]", 90) },
      { id: "tenue-fa", titre: "Note longue : Fa pendant 6 secondes", type: "tenue", midi: 65, secondes: 6 },
      { id: "tenue-do-aigu", titre: "Note longue : Do pendant 6 secondes", type: "tenue", midi: 72, secondes: 6 },
      { id: "langue-sauts", titre: "Coups de langue et sauts", type: "melodie", abc: entete("Coups de langue et sauts", "c c A A | F F A A | c c d d | c4 |]", 90) },
    ],
  },
  {
    id: "l8-doigts",
    titre: "Gymnastique des doigts",
    intro: [
      "Ici, on part d'une note et on y revient sans cesse, en allant chaque fois un peu plus loin. Tes doigts retiennent ainsi le chemin entre les notes, et tu n'as plus besoin d'y penser dans les chansons.",
      "Quand plusieurs doigts bougent, ils se lèvent et se posent exactement ensemble. Si tu entends une petite note parasite entre les deux, ralentis.",
      "Une note s'ajoute : le Si, entre Si♭ et Do. C'est le doigté du Si♭, avec l'annulaire droit levé en plus.",
    ],
    notes: [71],
    exercices: [
      { id: "pivot-do", titre: "Main droite, en partant du Do", type: "melodie", abc: entete("Main droite depuis Do", "C D C E | C F C G | C F C E | C D C2 |]", 70) },
      { id: "pivot-sol", titre: "Main droite, en partant du Sol", type: "melodie", abc: entete("Main droite depuis Sol", "G F G E | G D G C | G D G E | G F G2 |]", 70) },
      { id: "pivot-gauche", titre: "Main gauche, en partant du Sol", type: "melodie", abc: entete("Main gauche depuis Sol", "G A G B | G c G B | G A G c | G4 |]", 70) },
      { id: "si", titre: "Le Si entre La et Do", type: "melodie", abc: entete("Le Si", "c =B c A | A =B c2 | G A =B c | c4 |]", 70) },
      { id: "pivot-pouces", titre: "Les pouces, en partant du Do", type: "melodie", abc: entete("Les pouces", "c d c e | c f c e | c d c2 | c4 |]", 70) },
      { id: "sans-dessin", titre: "Sans regarder les doigtés", type: "melodie", sansDessin: true, abc: entete("Sans les doigtés", "C E D F | E G F A | G c A G | F4 |]", 70) },
      { id: "chromatique", titre: "Toutes les notes, de Do à Do", type: "melodie", abc: entete("De Do à Do", "C ^C D _E | E F ^F G | ^G A _B =B | c4 |]", 60) },
    ],
  },
  {
    id: "l9-vibrato",
    titre: "Le vibrato",
    intro: [
      "Le vibrato, c'est une note longue qui ondule doucement, comme une voix qui chante. Il se fait avec le souffle : les doigts et l'ocarina ne bougent pas.",
      "Sans ocarina, souffle dans ta main en faisant « hou-hou-hou » sans couper l'air entre les « hou » : tu sens des petites vagues. Ce sont ces vagues qu'on met dans la note.",
      "Commence par la note bien droite. Si elle tremble déjà toute seule, reviens aux notes longues de la leçon 7 : le vibrato vient plus facilement sur un son stable.",
    ],
    notes: [],
    exercices: [
      { id: "droite", titre: "D'abord une note bien droite", type: "tenue", midi: 69, secondes: 6 },
      { id: "ondes-lentes", titre: "Une vague par seconde", type: "vibrato", midi: 69, ondes: 6, periode: 1000 },
      { id: "ondes-moyennes", titre: "Un peu plus vite", type: "vibrato", midi: 67, ondes: 8, periode: 750 },
      { id: "ondes-rapides", titre: "Deux vagues par seconde", type: "vibrato", midi: 72, ondes: 10, periode: 500 },
    ],
  },
];

export const trouverLecon = (id) => LECONS.find((l) => l.id === id) || null;
