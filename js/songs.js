// Public-domain and traditional melodies, in ABC. Each line of notes is one phrase.
// lv = level 1 to 5. Tunes are placed so most use only the coloured keys.
const SONGS = [
['rain','Rain, Rain, Go Away','Traditional',1,'4/4',84,`G E G/G/ E|G/G/ E/E/ G/G/ E
G/G/ E/E/ G/G/ E|G E G/G/ E`],
['buns','Hot Cross Buns','Traditional',1,'4/4',88,`E D C2|E D C2
C/C/C/C/ D/D/D/D/|E D C2`],
['clair','Au clair de la lune','French traditional, first part',1,'4/4',92,`C C C D|E2 D2|C E D D|C4
C C C D|E2 D2|C E D D|C4`],
['mary','Mary Had a Little Lamb','Traditional',2,'4/4',96,`E D C D|E E E2|D D D2|E G G2
E D C D|E E E E|D D E D|C4`],
['ode','Ode to Joy, main tune','Ludwig van Beethoven, 1824',2,'4/4',96,`E E F G|G F E D|C C D E|E3/2 D/ D2
E E F G|G F E D|C C D E|D3/2 C/ C2`],
['saints','When the Saints Go Marching In','Traditional spiritual',2,'4/4',112,`z C E F|G4|z C E F|G4
z C E F|G2 E2|C2 E2|D4
z E E D|C3 C|E2 G G|F4
z2 E F|G2 E2|C2 D2|C4`],
['jingle','Jingle Bells, chorus','James Lord Pierpont, 1857',2,'4/4',120,`E E E2|E E E2|E G C3/2 D/|E4
F F F3/2 F/|F E E E/E/|E D D E|D2 G2
E E E2|E E E2|E G C3/2 D/|E4
F F F3/2 F/|F E E E/E/|G G F D|C4`],
['twinkle','Twinkle, Twinkle, Little Star','French melody, 1761',2,'4/4',92,`C C G G|A A G2|F F E E|D D C2
G G F F|E E D2|G G F F|E E D2
C C G G|A A G2|F F E E|D D C2`],
['london','London Bridge','Traditional',2,'4/4',104,`G3/2 A/ G F|E F G2|D E F2|E F G2
G3/2 A/ G F|E F G2|D2 G2|E C3`],
['largo','Largo, from the New World','Antonín Dvořák, 1893',3,'4/4',66,`E3/2 G/ G2|E3/2 D/ C2|D E G3/2 E/|D4
E3/2 G/ G2|E3/2 D/ C2|D E D3/2 C/|C4`],
['baa','Baa, Baa, Black Sheep','Traditional',3,'4/4',92,`C C G G|A/B/c/A/ G2|F F E E|D D C2
G G/G/ F F|E E/E/ D2|G G/G/ F/F/F/F/|E E/E/ D2
C C G G|A/B/c/A/ G2|F F E E|D D C2`],
['row','Row, Row, Row Your Boat','Traditional round',3,'6/8',108,`C3/2 C3/2|C D/ E3/2|E D/ E F/|G3
c/c/c/ G/G/G/|E/E/E/ C/C/C/|G F/ E D/|C3`],
['farm','Old MacDonald, verse','Traditional',3,'4/4',108,`c c c G|A A G2|e e d d|c3 G
c c c G|A A G2|e e d d|c4`],
['bingo','Bingo','Traditional',3,'4/4',84,`G/|c/c/G/G/ A/A/G/G/|c/c/d/d/ e c
e e f/f/ f|d d e/e/ e|c c d/d/ d/c/|B/G/A/B/ c c`],
['dell','The Farmer in the Dell','Traditional',3,'6/8',108,`G/|c c/ c c/|c3/2 z d/|e e/ e e/|e3/2 z3/2
g3/2 g a/|g e/ c d/|e e/ d d/|c3/2`],
['jacques','Frère Jacques','French traditional round',3,'4/4',104,`c d e c|c d e c|e f g2|e f g2
g/a/g/f/ e c|g/a/g/f/ e c|c G c2|c G c2`],
['birthday','Happy Birthday','Mildred and Patty Hill, 1893',3,'3/4',96,`G/G/|A G c|B2
G/G/|A G d|c2
G/G/|g e c|B A
f/f/|e c d|c2`],
['lullaby','Lullaby','Johannes Brahms, 1868',4,'3/4',80,`E/E/|G2 E/E/|G2 E/G/|c B A|A G
D/E/|F D D/E/|F2 D/F/|B/A/ G B|c2
C/C/|c2 A/F/|G2 E/C/|F G A|G2
C/C/|c2 A/F/|G2 E/C/|F E D|C2`],
['grace','Amazing Grace','New Britain, 1829',4,'3/4',84,`G|c2 e/c/|e2 d|c2 A|G2
G|c2 e/c/|e2 d|g3|g2
e|g2 e/c/|e2 d|c2 A|G2
G|c2 e/c/|e2 d|c3|c2`],
['ode2','Ode to Joy, whole tune','Ludwig van Beethoven, 1824',4,'4/4',108,`e e f g|g f e d|c c d e|e3/2 d/ d2
e e f g|g f e d|c c d e|d3/2 c/ c2
d d e c|d e/f/ e c|d e/f/ e d|c d G2
e e f g|g f e d|c c d e|d3/2 c/ c2`],
['minuet','Minuet in G','Christian Petzold, about 1725',5,'3/4',100,`d G/A/B/c/|d G G|e c/d/e/^f/|g G G
c d/c/B/A/|B c/B/A/G/|^F G/A/B/G/|A3
d G/A/B/c/|d G G|e c/d/e/^f/|g G G
c d/c/B/A/|B c/B/A/G/|A B/A/G/^F/|G3`],
['elise','Für Elise, opening','Ludwig van Beethoven, 1810',5,'3/8',60,`e//^d//|e//^d//e//B//=d//c//|A/ z//C//E//A//|B/ z//E//^G//B//|c/ z//E//e//^d//
e//^d//e//B//=d//c//|A/ z//C//E//A//|B/ z//E//c//B//|A`],
].map(([id, title, credit, lv, m, bpm, abc]) => ({ ...parseABC(`T:${title}\nC:${credit}\nM:${m}\nL:1/4\nK:C\n${abc}`), id, lv, bpm }));

// The same tunes on the toy itself, from its manual: which coloured key starts each one, counting from the left.
const ON_TOY = { mary: 1, twinkle: 2, london: 3, bingo: 4, ode: 5, jacques: 7, row: 9, dell: 11 };
const toyKey = id => ON_TOY[id] && LOW + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24][ON_TOY[id] - 1];

// The learning path. Each stage adds one new idea and keeps using the old ones.
const n = s => [...s].map(c => 'CDEFGABcdefgabq'.indexOf(c)).map(i => LOW + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24][i]);
const STAGES = [
{ id: 's1', t: 'Two friendly notes', sub: 'G and E', set: n('EG'), why: 'This is the sing-song of "Rain, rain, go away" and "Ring around the rosie". Children can usually sing these two notes before any others, so the ear leads and the fingers follow.',
  acts: [['find', 'Find the colour', 'colour'], ['echo', 'Copy me', 2], ['song', 'rain', 'blocks', 1, 1]] },
{ id: 's2', t: 'Three steps down', sub: 'E, D, C', set: n('CDE'), why: 'Notes next door to each other feel like stairs. Say "down, down, down" as the hand moves left, and "up" as it moves right.',
  acts: [['find', 'Find the colour', 'colour'], ['echo', 'Copy me', 3], ['song', 'buns', 'blocks', 1, 1]] },
{ id: 's3', t: 'Long and short', sub: 'Rhythm words', set: n('CDE'), why: 'Rhythm lives in the body first. Say the words, clap them, then tap them: ta is one beat, ti-ti is two quick ones, ta-a is held for two.',
  acts: [['rhythm', 'Tap the rhythm', 1], ['rhythm', 'Trickier rhythms', 2], ['song', 'clair', 'blocks', 1, 1]] },
{ id: 's4', t: 'A home for five fingers', sub: 'C to G', set: n('CDEFG'), why: 'Thumb on C, one finger for each key. The hand can stay still, so attention is free for the tune. Prompts now show the letter without its colour.',
  acts: [['find', 'Find the letter', 'letter'], ['echo', 'Copy me', 3], ['song', 'mary', 'blocks', 1, 1], ['song', 'ode', 'blocks', 1, 1]] },
{ id: 's5', t: 'Reach for A', sub: 'C to A', set: n('CDEFGA'), why: 'The first stretch out of home position, and the first jump: Twinkle leaps from C to G.',
  acts: [['find', 'Find the letter', 'letter'], ['echo', 'Copy me', 4], ['song', 'twinkle', 'stars', 1, 1], ['song', 'london', 'blocks', 1, 1]] },
{ id: 's6', t: 'Notes climb the ladder', sub: 'Real notation, in colour', set: n('CDEFG'), why: 'The same colours and letters now sit on the five lines of real music. He already knows the tune, so the only new thing is where the notes live.',
  acts: [['find', 'Read the note', 'cstaff'], ['song', 'mary', 'staff', 1, 1], ['song', 'twinkle', 'staff', 1, 1]] },
{ id: 's7', t: 'Letters step back', sub: 'C to high C', set: n('CDEFGABc'), why: 'The letters come off and the colours stay. Less help each time is what turns copying into reading.',
  acts: [['find', 'Read the note', 'cstaff'], ['song', 'baa', 'staff', 1, 0], ['song', 'row', 'staff', 1, 0]] },
{ id: 's8', t: 'The second octave', sub: 'High C to high C', set: n('GABcdefgabq'), why: 'The colours repeat because the notes do. Play both red Cs together and listen: the same note, one higher.',
  acts: [['find', 'Read the note', 'cstaff'], ['song', 'jacques', 'staff', 1, 1], ['song', 'birthday', 'staff', 1, 0]] },
{ id: 's9', t: 'Colours step back', sub: 'Black notes on the page', set: n('CDEFGAB'), why: 'Plain notation, with letters still inside the notes, then without. If it gets shaky, turn a helper back on for a day. That is normal.',
  acts: [['find', 'Read the note', 'staff'], ['song', 'ode', 'staff', 0, 1], ['song', 'twinkle', 'staff', 0, 0], ['song', 'lullaby', 'staff', 0, 0]] },
{ id: 's10', t: 'The black keys', sub: 'Sharps and flats', set: [66, 68, 70, 61, 63], why: 'A sharp is the black key just to the right. Two famous pieces need only two or three of them.',
  acts: [['find', 'Find the black key', 'letter'], ['song', 'minuet', 'staff', 1, 1], ['song', 'elise', 'staff', 1, 1]] },
];
