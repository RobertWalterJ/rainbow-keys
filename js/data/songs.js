import { parseABC } from "../music/abc.js";
import { WHITES } from "../music/pitch.js";

// Public-domain and traditional melodies, in ABC. Each line of notes is one phrase.
// lv = level 1 to 5. Tunes are placed so most use only the coloured keys.
export const SONGS = [
  [
    "rain",
    "Rain, Rain, Go Away",
    "Traditional",
    1,
    "4/4",
    84,
    `G E G/G/ E|G/G/ E/E/ G/G/ E
G/G/ E/E/ G/G/ E|G E G/G/ E`,
  ],
  [
    "buns",
    "Hot Cross Buns",
    "Traditional",
    1,
    "4/4",
    88,
    `E D C2|E D C2
C/C/C/C/ D/D/D/D/|E D C2`,
  ],
  [
    "clair",
    "Au clair de la lune",
    "French traditional, first part",
    1,
    "4/4",
    92,
    `C C C D|E2 D2|C E D D|C4
C C C D|E2 D2|C E D D|C4`,
  ],
  [
    "mary",
    "Mary Had a Little Lamb",
    "Traditional",
    2,
    "4/4",
    96,
    `E D C D|E E E2|D D D2|E G G2
E D C D|E E E E|D D E D|C4`,
  ],
  [
    "ode",
    "Ode to Joy, main tune",
    "Ludwig van Beethoven, 1824",
    2,
    "4/4",
    96,
    `E E F G|G F E D|C C D E|E3/2 D/ D2
E E F G|G F E D|C C D E|D3/2 C/ C2`,
  ],
  [
    "saints",
    "When the Saints Go Marching In",
    "Traditional spiritual",
    2,
    "4/4",
    112,
    `z C E F|G4|z C E F|G4
z C E F|G2 E2|C2 E2|D4
z E E D|C3 C|E2 G G|F4
z2 E F|G2 E2|C2 D2|C4`,
  ],
  [
    "jingle",
    "Jingle Bells, chorus",
    "James Lord Pierpont, 1857",
    2,
    "4/4",
    120,
    `E E E2|E E E2|E G C3/2 D/|E4
F F F3/2 F/|F E E E/E/|E D D E|D2 G2
E E E2|E E E2|E G C3/2 D/|E4
F F F3/2 F/|F E E E/E/|G G F D|C4`,
  ],
  [
    "twinkle",
    "Twinkle, Twinkle, Little Star",
    "French melody, 1761",
    2,
    "4/4",
    92,
    `C C G G|A A G2|F F E E|D D C2
G G F F|E E D2|G G F F|E E D2
C C G G|A A G2|F F E E|D D C2`,
  ],
  [
    "london",
    "London Bridge",
    "Traditional",
    2,
    "4/4",
    104,
    `G3/2 A/ G F|E F G2|D E F2|E F G2
G3/2 A/ G F|E F G2|D2 G2|E C3`,
  ],
  [
    "largo",
    "Largo, from the New World",
    "Antonín Dvořák, 1893",
    3,
    "4/4",
    66,
    `E3/2 G/ G2|E3/2 D/ C2|D E G3/2 E/|D4
E3/2 G/ G2|E3/2 D/ C2|D E D3/2 C/|C4`,
  ],
  [
    "baa",
    "Baa, Baa, Black Sheep",
    "Traditional",
    3,
    "4/4",
    92,
    `C C G G|A/B/c/A/ G2|F F E E|D D C2
G G/G/ F F|E E/E/ D2|G G/G/ F/F/F/F/|E E/E/ D2
C C G G|A/B/c/A/ G2|F F E E|D D C2`,
  ],
  [
    "row",
    "Row, Row, Row Your Boat",
    "Traditional round",
    3,
    "6/8",
    108,
    `C3/2 C3/2|C D/ E3/2|E D/ E F/|G3
c/c/c/ G/G/G/|E/E/E/ C/C/C/|G F/ E D/|C3`,
  ],
  [
    "farm",
    "Old MacDonald, verse",
    "Traditional",
    3,
    "4/4",
    108,
    `c c c G|A A G2|e e d d|c3 G
c c c G|A A G2|e e d d|c4`,
  ],
  [
    "bingo",
    "Bingo",
    "Traditional",
    3,
    "4/4",
    84,
    `G/|c/c/G/G/ A/A/G/G/|c/c/d/d/ e c
e e f/f/ f|d d e/e/ e|c c d/d/ d/c/|B/G/A/B/ c c`,
  ],
  [
    "dell",
    "The Farmer in the Dell",
    "Traditional",
    3,
    "6/8",
    108,
    `G/|c c/ c c/|c3/2 z d/|e e/ e e/|e3/2 z3/2
g3/2 g a/|g e/ c d/|e e/ d d/|c3/2`,
  ],
  [
    "jacques",
    "Frère Jacques",
    "French traditional round",
    3,
    "4/4",
    104,
    `c d e c|c d e c|e f g2|e f g2
g/a/g/f/ e c|g/a/g/f/ e c|c G c2|c G c2`,
  ],
  [
    "birthday",
    "Happy Birthday",
    "Mildred and Patty Hill, 1893",
    3,
    "3/4",
    96,
    `G/G/|A G c|B2
G/G/|A G d|c2
G/G/|g e c|B A
f/f/|e c d|c2`,
  ],
  [
    "lullaby",
    "Lullaby",
    "Johannes Brahms, 1868",
    4,
    "3/4",
    80,
    `E/E/|G2 E/E/|G2 E/G/|c B A|A G
D/E/|F D D/E/|F2 D/F/|B/A/ G B|c2
C/C/|c2 A/F/|G2 E/C/|F G A|G2
C/C/|c2 A/F/|G2 E/C/|F E D|C2`,
  ],
  [
    "grace",
    "Amazing Grace",
    "New Britain, 1829",
    4,
    "3/4",
    84,
    `G|c2 e/c/|e2 d|c2 A|G2
G|c2 e/c/|e2 d|g3|g2
e|g2 e/c/|e2 d|c2 A|G2
G|c2 e/c/|e2 d|c3|c2`,
  ],
  [
    "ode2",
    "Ode to Joy, whole tune",
    "Ludwig van Beethoven, 1824",
    4,
    "4/4",
    108,
    `e e f g|g f e d|c c d e|e3/2 d/ d2
e e f g|g f e d|c c d e|d3/2 c/ c2
d d e c|d e/f/ e c|d e/f/ e d|c d G2
e e f g|g f e d|c c d e|d3/2 c/ c2`,
  ],
  [
    "scarborough",
    "Scarborough Fair",
    "English traditional, in the Dorian mode",
    4,
    "3/4",
    104,
    `D2 D|A2 A|E3/2 F/ E|D3
z A c|d2 c|A B G|A3
z2 d|d2 d|c2 A|A G F|E C2
D2 A|G2 F|E D C|D3`,
  ],
  [
    "gentlemen",
    "God Rest Ye Merry, Gentlemen",
    "English carol, in a minor key",
    4,
    "4/4",
    112,
    `A|A e e d|c B A G|A B c d|e3
A|A e e d|c B A G|A B c d|e3
e|f d e f|g a e d|c A B c|d2
c d|e2 f e|e d c B|A2 c/B/ A|d2
c d|e f g a|e d c B|A3`,
  ],
  [
    "sakura",
    "Sakura",
    "Japanese traditional, in the In scale",
    4,
    "4/4",
    76,
    `a a b2|a a b2|a b c' b|a b/a/ f2
e c e f|e e/c/ B2|a b c' b|a b/a/ f2
e c e f|e e/c/ B2|a a b2|a a b2
e f b/a/ f|e4`,
  ],
  [
    "minuet",
    "Minuet in G",
    "Christian Petzold, about 1725",
    5,
    "3/4",
    100,
    `d G/A/B/c/|d G G|e c/d/e/^f/|g G G
c d/c/B/A/|B c/B/A/G/|^F G/A/B/G/|A3
d G/A/B/c/|d G G|e c/d/e/^f/|g G G
c d/c/B/A/|B c/B/A/G/|A B/A/G/^F/|G3`,
  ],
  [
    "elise",
    "Für Elise, opening",
    "Ludwig van Beethoven, 1810",
    5,
    "3/8",
    60,
    `e//^d//|e//^d//e//B//=d//c//|A/ z//C//E//A//|B/ z//E//^G//B//|c/ z//E//e//^d//
e//^d//e//B//=d//c//|A/ z//C//E//A//|B/ z//E//c//B//|A`,
  ],
].map(([id, title, credit, lv, m, bpm, abc]) => ({
  ...parseABC(`T:${title}\nC:${credit}\nM:${m}\nL:1/4\nK:C\n${abc}`),
  id,
  lv,
  bpm,
}));

// The same tunes on the toy itself, from its manual: which coloured key starts each one, counting from the left.
export const ON_TOY = { mary: 1, twinkle: 2, london: 3, bingo: 4, ode: 5, jacques: 7, row: 9, dell: 11 };
export const toyKey = (id) => WHITES[ON_TOY[id] - 1];
