// Chansons de départ, toutes du domaine public (le dépôt est public : pas d'œuvres protégées ici).
export const CHANSONS_DE_DEPART = [
  {
    id: "frere-jacques",
    dossier: "Traditionnel",
    abc: `X:1
T:Frère Jacques
C:Traditionnel
M:4/4
L:1/4
Q:1/4=116
K:F
F G A F | F G A F | A B c2 | A B c2 |
c/d/c/B/ A F | c/d/c/B/ A F | F C F2 | F C F2 |]`,
  },
  {
    id: "we-wish-you-a-merry-christmas",
    dossier: "Chants de Noël",
    abc: `X:1
T:We Wish You a Merry Christmas
C:Traditionnel
M:3/4
L:1/4
Q:1/4=110
K:G
D | G G/2A/2 G/2F/2 | E E E | A A/2B/2 A/2G/2 | F D D |
B B/2c/2 B/2A/2 | G E D/2D/2 | E A F | G2 D |
G G G | F2 F | G F E | D2 A |
B A G | d D D/2D/2 | E A F | G2 |]`,
  },
  {
    id: "twinkle-twinkle-little-star",
    dossier: "Traditionnel",
    abc: `X:1
T:Ah ! vous dirai-je, maman (Twinkle, Twinkle)
C:Traditionnel
M:4/4
L:1/4
Q:1/4=100
K:C
C C G G | A A G2 | F F E E | D D C2 |
G G F F | E E D2 | G G F F | E E D2 |
C C G G | A A G2 | F F E E | D D C2 |]`,
  },
  {
    id: "vive-le-vent",
    dossier: "Chants de Noël",
    abc: `X:1
T:Vive le vent (Jingle Bells)
C:James Lord Pierpont (1857)
M:4/4
L:1/4
Q:1/4=120
K:F
C A G F | C3 C/C/ | C A G F | D4 | D B A G | E4 | c c B G | A4 |
C A G F | C4 | C A G F | D3 D | D B A G | c c c c | d c B G | F2 c2 |
A A A2 | A A A2 | A c F3/2 G/ | A4 | B B B3/2 B/ | B A A A/A/ | A G G A | G2 c2 |
A A A2 | A A A2 | A c F3/2 G/ | A4 | B B B3/2 B/ | B A A A/A/ | c c B G | F4 |]`,
  },
  {
    id: "douce-nuit",
    dossier: "Chants de Noël",
    abc: `X:1
T:Douce nuit (Silent Night)
C:Franz Xaver Gruber (1818)
M:6/8
L:1/8
Q:3/8=50
K:C
G3 A G2 | E6 | G3 A G2 | E6 | d4 d2 | B6 | c4 c2 | G6 |
A4 A2 | c3 B A2 | G3 A G2 | E6 | A4 A2 | c3 B A2 | G3 A G2 | E6 |
d4 d2 | f3 d B2 | c6 | e6 | c3 G E2 | G3 F D2 | C6- | C6 |]`,
  },
  {
    id: "deck-the-halls",
    dossier: "Chants de Noël",
    abc: `X:1
T:Deck the Halls
C:Traditionnel gallois
M:4/4
L:1/4
Q:1/4=110
K:F
c3/2 B/ A G | F G A F | G/A/B/G/ A3/2 G/ | F E F2 |
c3/2 B/ A G | F G A F | G/A/B/G/ A3/2 G/ | F E F2 |
G3/2 A/ B G | A3/2 B/ c G | A/B/ c d/e/ f | e d c2 |
c3/2 B/ A G | F G A F | d/d/d/d/ c3/2 B/ | A G F2 |]`,
  },
  {
    id: "les-anges-dans-nos-campagnes",
    dossier: "Chants de Noël",
    abc: `X:1
T:Les anges dans nos campagnes
C:Traditionnel français
M:4/4
L:1/4
Q:1/4=100
K:F
A A A c | c3/2 B/ A2 | A G A c | A3/2 G/ F2 |
A A A c | c3/2 B/ A2 | A G A c | A3/2 G/ F2 |
c3/2 d/ c/B/ A/B/ | c3/2 B/ A/G/ F/G/ | A3/2 B/ A/G/ F/E/ | D2 C2 | F G A B | A2 G2 |
c3/2 d/ c/B/ A/B/ | c3/2 B/ A/G/ F/G/ | A3/2 B/ A/G/ F/E/ | D2 C2 | F G A B | G2 F2 |]`,
  },
  {
    id: "au-clair-de-la-lune",
    dossier: "Traditionnel",
    abc: `X:1
T:Au clair de la lune
C:Traditionnel français
M:4/4
L:1/4
Q:1/4=100
K:F
F F F G | A2 G2 | F A G G | F4 | F F F G | A2 G2 | F A G G | F4 |
G G G G | D2 D2 | G F E D | C4 | F F F G | A2 G2 | F A G G | F4 |]`,
  },
  {
    id: "rame-rame-rameurs",
    dossier: "Traditionnel",
    abc: `X:1
T:Rame, rame, rameurs (Row, Row, Row Your Boat)
C:Traditionnel
M:6/8
L:1/8
Q:3/8=60
K:F
F3 F3 | F2 G A3 | A2 G A2 B | c6 | f f f c c c | A A A F F F | c2 B A2 G | F6 |]`,
  },
  {
    id: "joyeux-anniversaire",
    dossier: "Traditionnel",
    abc: `X:1
T:Joyeux anniversaire (Happy Birthday)
C:Mildred et Patty Hill
M:3/4
L:1/8
Q:1/4=100
K:F
C3/2C/ | D2 C2 F2 | E4 C3/2C/ | D2 C2 G2 | F4 C3/2C/ | c2 A2 F2 | E2 D2 B3/2B/ | A2 F2 G2 | F4 |]`,
  },
  {
    id: "amazing-grace",
    dossier: "Traditionnel",
    abc: `X:1
T:Amazing Grace
C:Traditionnel américain
M:3/4
L:1/4
Q:1/4=80
K:F
C | F2 A/F/ | A2 G | F2 D | C2 C | F2 A/F/ | A2 G/A/ | c3- | c2 A |
c3/2 A/ A/F/ | A2 G | F2 D | C2 C | F2 A/F/ | A2 G | F3- | F2 |]`,
  },
  {
    id: "greensleeves",
    dossier: "Traditionnel",
    abc: `X:1
T:Greensleeves
C:Traditionnel anglais
M:6/8
L:1/8
Q:3/8=60
K:Dm
D | F2 G A>B A | G2 E C>D E | F2 D D>^C D | E2 ^C A,2 D | F2 G A>B A | G2 E C>D E | F>E D ^C>=B, ^C | D3 D2 ||
c3 c>B A | G2 E C>D E | F2 D D>^C D | E2 ^C A,3 | c3 c>B A | G2 E C>D E | F>E D ^C>=B, ^C | D3 D2 |]`,
  },
  {
    id: "ode-a-la-joie",
    dossier: "Classique",
    abc: `X:1
T:L'Ode à la joie
C:Ludwig van Beethoven
M:4/4
L:1/4
Q:1/4=100
K:F
A A B c | c B A G | F F G A | A3/2 G/ G2 | A A B c | c B A G | F F G A | G3/2 F/ F2 |
G G A F | G A/B/ A F | G A/B/ A G | F G C2 | A A B c | c B A G | F F G A | G3/2 F/ F2 |]`,
  },
  {
    id: "nananere",
    dossier: "Réactions",
    abc: `X:1
T:Nananère
C:Comptine de cour de récré
M:4/4
L:1/4
Q:1/4=120
K:C
G G E A | G2 E2 |]`,
  },
  {
    id: "womp-womp",
    dossier: "Réactions",
    abc: `X:1
T:Womp womp (trombone triste)
C:Effet sonore
M:4/4
L:1/8
Q:1/4=90
K:C
G2 ^F2 =F2 E2- | E8 |]`,
  },
  {
    id: "ta-da",
    dossier: "Réactions",
    abc: `X:1
T:Ta-da !
C:Effet sonore
M:4/4
L:1/8
Q:1/4=120
K:C
C E G c4 z |]`,
  },
  {
    id: "dun-dun-duuun",
    dossier: "Réactions",
    abc: `X:1
T:Dun dun duuun (suspense)
C:Effet sonore
M:4/4
L:1/8
Q:1/4=100
K:C
D2 z D2 z z2 | _B,8 |]`,
  },
  {
    id: "shave-and-a-haircut",
    dossier: "Réactions",
    abc: `X:1
T:Pom pom pom-pom pom… pom pom (Shave and a haircut)
C:Traditionnel (1899)
M:4/4
L:1/8
Q:1/4=120
K:C
c2 G G A2 G2 | z2 B2 c2 z2 |]`,
  },
];
