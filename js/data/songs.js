import { parseABC } from "../music/abc.js";
import { addWords } from "../music/lyrics.js";
import { LYRICS } from "./lyrics.js";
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
    "shark",
    "Baby Shark",
    "Traditional campfire song",
    2,
    "4/4",
    115,
    `G A|c c c c/c/-|c/c/ c G A|c c c c/c/-|c/c/ c
G A|c c c c/c/-|c/c/ c c c|B4|z2
G A|c c c c/c/-|c/c/ c G A|c c c c/c/-|c/c/ c
G A|c c c c/c/-|c/c/ c c c|B4|z2
G A|c c c c/c/-|c/c/ c G A|c c c c/c/-|c/c/ c
G A|c c c c/c/-|c/c/ c c c|B4`,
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
    "oldman",
    "This Old Man",
    "Traditional",
    2,
    "4/4",
    112,
    `G E G2|G E G2|A G F E|D E F E/F/
G C C/C/ C|C/D/E/F/ G2|G D D F|E D C2`,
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
  [
    "entchen",
    "Alle meine Entchen",
    "German traditional",
    1,
    "4/4",
    100,
    `C D E F|G2 G2|A A A A|G4
A A A A|G4|F F F F|E2 E2
D D D D|C4`,
  ],
  [
    "lightly",
    "Lightly Row",
    "German traditional, Hänschen klein",
    2,
    "4/4",
    108,
    `G E E2|F D D2|C D E F|G G G2
G E E2|F D D2|C E G G|C4
D D D D|D E F2|E E E E|E F G2
G E E2|F D D2|C E G G|C4`,
  ],
  [
    "rhody",
    "Go Tell Aunt Rhody",
    "Tune by Jean-Jacques Rousseau, 1752",
    2,
    "2/4",
    84,
    `E E/D/|C C|D D|F/E/ D/C/
G G/F/|E E|D/C/ D/E//E//|C2`,
  ],
  [
    "mice",
    "Three Blind Mice",
    "English round, 1609",
    2,
    "6/8",
    92,
    `E3/2 D3/2|C3|E3/2 D3/2|C3
G3/2 F F/|E3|G3/2 F F/|E5/2 G/
c c/ B/A/B/|c G/ G G/|c/c/c/ B/A/B/|c G/ G/G/G/
c c/ B/A/B/|c G/ G/G/F/|E3/2 D3/2|C3`,
  ],
  [
    "abc",
    "The Alphabet Song",
    "French melody, 1761",
    2,
    "4/4",
    92,
    `C C G G|A A G2|F F E E|D/D/D/D/ C2
G G F2|E E D2|G/G/ G F2|E E D2
C C G G|A A G2|F F E E|D D C2`,
  ],
  [
    "canon",
    "Canon, slow tune",
    "Johann Pachelbel, about 1690",
    2,
    "4/4",
    84,
    `e2 d2|c2 B2|A2 G2|A2 B2
c2 B2|A2 G2|F2 E2|F2 D2
c4`,
  ],
  [
    "canada",
    "O Canada, opening",
    "Calixa Lavallée, 1880",
    3,
    "4/4",
    84,
    `E2 G3/2 G/|C3 D|E F G A|D4
E2 ^F3/2 F/|G3 A|B B A A|G4`,
  ],
  [
    "alouette",
    "Alouette, refrain",
    "French-Canadian traditional",
    2,
    "4/4",
    112,
    `F3/2 G/ A A|G/F/G/A/ F C|F3/2 G/ A A|G/F/G/A/ F2`,
  ],
  [
    "avignon",
    "Sur le pont d'Avignon",
    "French traditional",
    3,
    "4/4",
    116,
    `c c c2|d d d2|e f g c|B c d G
c c c2|d d d2|e f g c|d B c2`,
  ],
  [
    "spider",
    "Itsy Bitsy Spider",
    "Traditional",
    3,
    "6/8",
    104,
    `G/|c c/ c d/|e3/2 e e/|d c/ d e/|c3
e3/2 e f/|g3/2 g3/2|f e/ f g/|e3
c3/2 c d/|e3/2 e3/2|d c/ d e/|c3/2 G G/
c c/ c d/|e3/2 e e/|d c/ d e/|c5/2`,
  ],
  [
    "weasel",
    "Pop Goes the Weasel",
    "English traditional",
    3,
    "6/8",
    112,
    `c c/ d d/|e/g/e/ c G/|c c/ d d/|e3/2 c G/
c c/ d d/|e/g/e/ c3/2|a3/2 d f/|e3/2 c3/2`,
  ],
  [
    "jack",
    "Jack and Jill",
    "Traditional, tune printed 1911",
    2,
    "6/8",
    92,
    `e e/ e e/|e e/ e e/|f f/ f f/|g3/2 e3/2
e e/ e e/|f f/ f f/|e d/ c B/|c3/2 c3/2`,
  ],
  [
    "pussycat",
    "Pussy Cat, Pussy Cat",
    "Traditional, tune printed 1911",
    2,
    "6/8",
    92,
    `G/c/c/ c/B/c/|d/e/c/ d3/2
A/B/c/ d/e/f/|g/g/e/ c3/2
G/c/c/ c/B/c/|d/e/c/ d3/2
A/B/c/ d/e/f/|g/g/e/ c3/2`,
  ],
  [
    "polly",
    "Polly Put the Kettle On",
    "Traditional, tune printed 1911",
    2,
    "2/4",
    96,
    `g/a/g/f/|e/c/ c|d/e/d/c/|B/G/ G
g/a/g/f/|e/c/ c/e/|A B|c2
e/c/f/d/|e/c/ c|f/A/d/c/|B/G/ G
e/c/f/d/|e/c/ c/e/|A B3/4 B//|c2`,
  ],
  [
    "oranges",
    "Oranges and Lemons",
    "English traditional",
    3,
    "3/4",
    126,
    `g e g|e c d/e/|f d g|e c g
g e g|e c d/e/|f d g|e c2`,
  ],
  [
    "dog",
    "Oh Where Has My Little Dog Gone?",
    "German melody, words by Septimus Winner, 1864",
    3,
    "3/4",
    132,
    `g|g2 e|c B c|d d B|G2 g
a2 g|f e d|g3|e e e
g2 e|c B c|d2 B|G2 g
a2 g|f e d|c3`,
  ],
  [
    "mulberry",
    "Here We Go Round the Mulberry Bush",
    "English traditional",
    3,
    "6/8",
    100,
    `c/c/c/ c e/|g e//e// c c/|d d//d// d c/|B A//A// G3/2
c/c/c/ c e/|g e//e// c c//c//|d d/ G/A/B/|c3/2 c3/2`,
  ],
  [
    "hickory",
    "Hickory Dickory Dock",
    "J. W. Elliott, 1870",
    3,
    "6/8",
    92,
    `E/F/G/ F/G/D/|E3/2 z E/|E G/ F D/|E3/2 z E/
E E/ G G/|F F/ A3/2|G/A/G/ F/E/D/|C3/2`,
  ],
  [
    "rockabye",
    "Rock-a-bye Baby",
    "Traditional",
    3,
    "6/8",
    72,
    `E3/4 G// e/ d c/|E3/4 G// c/ B3/2|F3/4 G// f/ e d/|d/c/A/ G3/2
E3/4 G// e/ d c/|E3/4 G// c/ B A/|G/c/f/ e c/|d/A/B/ c3/2`,
  ],
  [
    "lassie",
    "Did You Ever See a Lassie?",
    "Traditional",
    3,
    "3/4",
    116,
    `G/B/|d3/2 e/d/c/|B G G|A D D|B G G/B/
d3/2 e/d/c/|B G G|A D D|G2 G
A D D|B G G|A D D|B G G/B/
d3/2 e/d/c/|B G G|A D D|G2`,
  ],
  [
    "diddle",
    "Hey Diddle Diddle",
    "J. W. Elliott, 1870",
    4,
    "6/8",
    92,
    `B/B/B/ B/c/d/|A/A/A/ A/G/A/
B B/ B/c/d/|A5/2 B/
c/c/c/ c/d/e/|d B/ G/A/B/
D D/ D/E/^F/|G3`,
  ],
  [
    "humpty",
    "Humpty Dumpty",
    "J. W. Elliott, 1870",
    4,
    "6/8",
    92,
    `c f/ A c/|F/G/A/ G3/2|_B d/ G _B/|E/A/G/ F3/2
A/_B/c/ d/c/_B/|A/_B/c/ d3/2|F/F/F/ G G/|A3/2 _B _B/
c2 G/A/|F3`,
  ],
  [
    "yankee",
    "Yankee Doodle",
    "Traditional",
    3,
    "4/4",
    120,
    `c c d e|c e d G|c c d e|c2 B G
c c d e|f e d c|B G A B|c2 c2
A3/2 B/ A G|A B c2|G3/2 A/ G F|E2 G2
A3/2 B/ A G|A B c A|G c B d|c2 c2`,
  ],
  [
    "skip",
    "Skip to My Lou",
    "Traditional",
    3,
    "4/4",
    132,
    `e2 c2|e e/e/ g2|d2 B2|d d/d/ f2
e2 c2|e e/e/ g2|d e/f/ e d|c2 c2`,
  ],
  [
    "jolly",
    "For He's a Jolly Good Fellow",
    "Traditional",
    3,
    "6/8",
    116,
    `C/|E E/ E/D/E/|F3/2 E E/|D D/ D/C/D/|E3/2 C C/
E E/ E/D/E/|F3/2 A A/|G/G/G/ F D/|C5/2`,
  ],
  [
    "clementine",
    "Oh My Darling, Clementine",
    "American traditional, 1884",
    3,
    "3/4",
    104,
    `c/c/|c G e/e/|e c c/e/|g g f/e/|d2
d/e/|f f e/d/|e c c/e/|d G B/d/|c2`,
  ],
  [
    "bonnie",
    "My Bonnie Lies Over the Ocean",
    "Scottish traditional, verse",
    3,
    "3/4",
    116,
    `G|e d c|d c A|G E2|z2
G|e d c|c B c|d3|z2
G|e d c|d c A|G E2|z2
G|A d c|B A B|c3`,
  ],
  [
    "surprise",
    "The Surprise Symphony, tune",
    "Joseph Haydn, 1791",
    3,
    "4/4",
    104,
    `c c e e|g g e2|f f d d|B B G2
c c e e|g g e2|c c ^f f|g4`,
  ],
  [
    "morning",
    "Morning Mood, from Peer Gynt",
    "Edvard Grieg, 1875",
    3,
    "6/8",
    80,
    `g/e/d/ c/d/e/|g/e/d/ c/d//e//d//e//|g/e/g/ a/e/a/|g/e/d/ c3/2`,
  ],
  [
    "cancan",
    "The Can-Can",
    "Jacques Offenbach, 1858",
    4,
    "4/4",
    168,
    `C4|D F E D|G2 G2|G A E F
D2 D2|D F E D|C c B A|G F E D
C4|D F E D|G2 G2|G A E F
D2 D2|D F E D|C G D E|C4`,
  ],
  [
    "swan",
    "Swan Lake, opening",
    "Pyotr Ilyich Tchaikovsky, 1876",
    4,
    "4/4",
    88,
    `e2 A/B/c/d/|e3/2 c/ e3/2 c/|e3/2 A/ c/A/F/c/|A4
e2 A/B/c/d/|e3/2 c/ e3/2 c/|e3/2 A/ c/A/F/c/|A4`,
  ],
  [
    "king",
    "In the Hall of the Mountain King",
    "Edvard Grieg, 1875",
    5,
    "4/4",
    126,
    `A/B/c/d/ e/c/e|^d/B/d =d/^A/d|A/B/c/d/ e/c/e/a/|g/e/c/e/ g2
A/B/c/d/ e/c/e|^d/B/d =d/^A/d|A/B/c/d/ e/c/e/a/|g/e/c/e/ g2`,
  ],
  [
    "greensleeves",
    "Greensleeves",
    "English traditional, 1580",
    5,
    "3/4",
    104,
    `A|c2 d|e3/2 f/ e|d2 B|G3/2 A/ B
c2 A|A3/2 ^G/ A|B2 ^G|E2 A
c2 d|e3/2 f/ e|d2 B|G3/2 A/ B
c3/2 B/ A|^G3/2 ^F/ ^G|A3|A3
g3|g3/2 f/ e|d2 B|G3/2 A/ B
c2 A|A3/2 ^G/ A|B2 ^G|E3
g3|g3/2 f/ e|d2 B|G3/2 A/ B
c3/2 B/ A|^G3/2 ^F/ ^G|A3`,
  ],
  [
    "nicholas",
    "Jolly Old Saint Nicholas",
    "American traditional",
    1,
    "4/4",
    116,
    `e e e e|d d d2|c c c c|e4
A A A A|G G c2|d c d e|d4
e e e e|d d d2|c c c c|e4
A A A A|G G c2|d c d e|c4`,
  ],
  [
    "wish",
    "We Wish You a Merry Christmas",
    "English traditional",
    3,
    "3/4",
    132,
    `G|c c/d/c/B/|A A A|d d/e/d/c/|B G
G|e e/f/e/d/|c A G/G/|A d B|c2
G|c c c|B2 B|c B A|G2
d|e d c|g G G/G/|A d B|c2`,
  ],
  [
    "tree",
    "O Christmas Tree",
    "German traditional",
    3,
    "3/4",
    92,
    `G/|c/c/ c3/2 d/|e/e/ e3/2 e/|d/e/ f B|d c z/
G/|c/c/ c3/2 d/|e/e/ e3/2 e/|d/e/ f B|d c z/ g/
g/e/ a3/2 g/|g/f/ f3/2 f/|f/d/ g3/2 f/|f/e/ e z/ G/
c/c/ c3/2 d/|e/e/ e3/2 e/|d/e/ f B|d c`,
  ],
  [
    "wenceslas",
    "Good King Wenceslas",
    "Tune from Piae Cantiones, 1582",
    3,
    "4/4",
    120,
    `c c c d|c c G2|A G A B|c2 c2
c c c d|c c G2|A G A B|c2 c2
g f e d|e d c2|A G A B|c2 c2
G G A B|c c d2|g f e d|c2 f2|c4`,
  ],
  [
    "sleigh",
    "Jingle Bells, whole song",
    "James Lord Pierpont, 1857",
    3,
    "4/4",
    132,
    `G e d c|G3 G/G/|G e d c|A4
A f e d|B4|g g f d|e4
G e d c|G4|G e d c|A3 A
A f e d|g g g g|a g f d|c2 g2
e e e2|e e e2|e g c3/2 d/|e4
f f f3/2 f/|f e e e/e/|e d d e|d2 g2
e e e2|e e e2|e g c3/2 d/|e4
f f f3/2 f/|f e e e/e/|g g f d|c4`,
  ],
  [
    "manger",
    "Away in a Manger",
    "James R. Murray, 1887",
    3,
    "3/4",
    88,
    `g|g3/2 f/ e|e3/2 d/ c|c B A|G2
G|G3/2 A/ G|G d B|A3/2 G/ c|e2
g|g3/2 f/ e|e3/2 d/ c|c B A|G2
G|f3/2 e/ d|e d c|d A B|c2`,
  ],
  [
    "silent",
    "Silent Night",
    "Franz Xaver Gruber, 1818",
    3,
    "3/4",
    76,
    `G3/2 A/ G|E3|G3/2 A/ G|E3
d2 d|B3|c2 c|G3
A2 A|c3/2 B/ A|G3/2 A/ G|E3
A2 A|c3/2 B/ A|G3/2 A/ G|E3
d2 d|f3/2 d/ B|c3|e3
c G E|G3/2 F/ D|C3`,
  ],
  [
    "noel",
    "The First Noel",
    "English carol, printed 1833",
    4,
    "3/4",
    92,
    `E/D/|C3/2 D/ E/F/|G2 A/B/|c B A|G2
A/B/|c B A|G A B|c G F|E2
E/D/|C3/2 D/ E/F/|G2 A/B/|c B A|G2
A/B/|c B A|G A B|c G F|E2
E/D/|C3/2 D/ E/F/|G2 c/B/|A2 A|G3
c B A|G A B|c G F|E2`,
  ],
  [
    "angels",
    "Angels We Have Heard on High",
    "French traditional",
    4,
    "4/4",
    104,
    `e e e g|g3/2 f/ e2|e d e g|e3/2 d/ c2
e e e g|g3/2 f/ e2|e d e g|e3/2 d/ c2
g2 a/g/f/e/|f2 g/f/e/d/|e2 f/e/d/c/|d3/2 G/ G2|c d e f|e2 d2
g2 a/g/f/e/|f2 g/f/e/d/|e2 f/e/d/c/|d3/2 G/ G2|c d e f|e2 d2|c4`,
  ],
  [
    "deck",
    "Deck the Halls",
    "Welsh melody, 1700s",
    5,
    "4/4",
    126,
    `g3/2 f/ e d|c d e c|d/e/f/d/ e3/2 d/|c B c2
g3/2 f/ e d|c d e c|d/e/f/d/ e3/2 d/|c B c2
d3/2 e/ f d|e3/2 f/ g d|e/^f/ g a/b/ c'|b a g2
g3/2 =f/ e d|c d e c|a/a/a/a/ g3/2 f/|e d c2`,
  ],
  [
    "faithful",
    "O Come, All Ye Faithful",
    "John Francis Wade, 1751",
    4,
    "4/4",
    104,
    `c|c2 G c|d2 G2|e d e f|e2 d
c|c2 B A|B c d e|B2 A3/2 G/|G4
g2 f e|f2 e2|d e c d|B3/2 A/ G
c|c B c d|c2 G e|e d e f|e2 d
e|f e d c|B2 c f|e2 d3/2 c/|c3`,
  ],
  [
    "joy",
    "Joy to the World",
    "Lowell Mason, 1839",
    4,
    "4/4",
    112,
    `c'2 b3/2 a/|g3 f|e2 d2|c3 g
a3 a|b3 b|c'3 c'
c' b a g|g3/2 f/ e c'|c' b a g|g3/2 f/ e e
e e e e/f/|g3 f/e/|d d d d/e/|f3 e/d/
c c'2 a|g3/2 f/ e f|e2 d2|c4`,
  ],
  [
    "syne",
    "Auld Lang Syne",
    "Scottish traditional, words by Robert Burns",
    4,
    "4/4",
    92,
    `G|c3/2 c/ c e|d3/2 c/ d e|c3/2 c/ e g|a3
a|g3/2 e/ e c|d3/2 c/ d e|c3/2 A/ A G|c3
a|g3/2 e/ e c|d3/2 c/ d a|g3/2 e/ e g|a3
a|g3/2 e/ e c|d3/2 c/ d e|c3/2 A/ A G|c3`,
  ],
].map(([id, title, credit, lv, m, bpm, abc]) => {
  const song = parseABC(`T:${title}\nC:${credit}\nM:${m}\nL:1/4\nK:C\n${abc}`);
  if (LYRICS[id]) song.notes = addWords(song.notes, LYRICS[id]);
  return { ...song, id, lv, bpm };
});

/** Songs for Christmas and New Year, easiest first. They have their own part of the song list. */
export const CAROLS = [
  "jingle",
  "nicholas",
  "wish",
  "tree",
  "wenceslas",
  "sleigh",
  "manger",
  "silent",
  "gentlemen",
  "noel",
  "angels",
  "faithful",
  "joy",
  "syne",
  "deck",
];

/** Nursery rhymes and singing games. */
export const NURSERY = [
  ..."rain buns shark clair mary twinkle abc london baa row farm bingo dell oldman jacques".split(" "),
  ..."birthday jack pussycat polly oranges dog mulberry hickory rockabye lassie diddle humpty entchen lightly rhody mice alouette avignon spider weasel yankee skip jolly clementine".split(
    " ",
  ),
];

/** Pieces from concerts and ballets. */
export const CLASSICS = [
  ..."ode ode2 largo lullaby minuet elise canon surprise morning cancan swan king".split(" "),
];

/** Other names that people may search for. */
export const ALSO_CALLED = {
  jacques: "Are You Sleeping, Brother John",
  abc: "ABC Song",
  spider: "Incy Wincy Spider",
  lightly: "Hanschen klein",
  jolly: "The Bear Went Over the Mountain",
  clair: "By the Light of the Moon",
  farm: "E I E I O",
  buns: "One a penny, two a penny",
  twinkle: "Ah vous dirai-je, maman",
  king: "Peer Gynt",
};

// The same tunes on the toy itself, from its manual: which coloured key starts each one, counting from the left.
export const ON_TOY = { mary: 1, twinkle: 2, london: 3, bingo: 4, ode: 5, jacques: 7, row: 9, dell: 11 };
export const toyKey = (id) => WHITES[ON_TOY[id] - 1];
