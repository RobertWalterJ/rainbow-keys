import { WHITES } from "../music/pitch.js";

// The learning path. Each stage adds one new idea and keeps using the old ones.
// An entry named after a toy replaces words that only suit the piano.
const n = (s) => [...s].map((c) => WHITES["CDEFGABcdefgabq".indexOf(c)]);
export const STAGES = [
  {
    id: "s1",
    t: "Two friendly notes",
    sub: "G and E",
    set: n("EG"),
    why: "Two notes make the falling call of Rain, rain, go away, and many playground chants are built on the same pair. Your ear may know them before your fingers do. Sing each note's name as you press it: that ties the sound to the key.",
    acts: [
      ["find", "Find the colour", "colour"],
      ["echo", "Copy me", 2],
      ["song", "rain", "blocks", 1, 1],
    ],
  },
  {
    id: "s2",
    t: "Three steps down",
    sub: "E, D, C",
    set: n("CDE"),
    why: "Notes that sit side by side move by step, like stairs. Sing down, down, down as your hand moves left, and up as it moves right. Hearing which way a tune is going is the first skill of reading music.",
    kalimba: {
      why: "Notes that follow each other in the scale move by step, like stairs. On the kalimba the bottom stair is the long key in the middle, and your thumbs take turns: right, left, middle for E, D, C. Sing down, down, down as you go.",
    },
    acts: [
      ["find", "Find the colour", "colour"],
      ["echo", "Copy me", 3],
      ["song", "buns", "blocks", 1, 1],
    ],
  },
  {
    id: "s3",
    t: "Long and short",
    sub: "Rhythm words",
    set: n("CDE"),
    why: "Rhythm is the pattern of long and short sounds over a steady beat. Say it, then clap it, then tap it. Ta lasts one beat, ti-ti is two quick sounds in one beat, and ta-a is held for two.",
    acts: [
      ["rhythm", "Tap the rhythm", 1],
      ["rhythm", "Trickier rhythms", 2],
      ["song", "clair", "blocks", 1, 1],
    ],
  },
  {
    id: "s4",
    t: "A home for five fingers",
    sub: "C to G",
    set: n("CDEFG"),
    why: "Put your thumb on C and rest one finger on each key up to G. Your hand no longer has to travel, so your attention can go to the tune. The cards now show letters without colours, because letters are what written music is named by.",
    xylophone: {
      t: "Five bars in a row",
      why: "These are the five longest bars, from purple to yellow. Hold the mallet loosely near its end and let it bounce off, so that the bar is free to ring. The cards now show letters without colours.",
    },
    kalimba: {
      t: "Five keys in the middle",
      why: "C is the long key in the middle. D and F lie to its left, and E and G to its right, so your thumbs take turns all the way up. The cards now show letters without colours.",
    },
    acts: [
      ["find", "Find the letter", "letter"],
      ["echo", "Copy me", 3],
      ["song", "mary", "blocks", 1, 1],
      ["song", "ode", "blocks", 1, 1],
    ],
  },
  {
    id: "s5",
    t: "Reach for A",
    sub: "C to A",
    set: n("CDEFGA"),
    why: "A lies one key beyond your five fingers, so your hand must open to reach it. You also meet your first leap: Twinkle jumps from C up to G. When a tune skips over keys like this, musicians say it leaps.",
    xylophone: {
      why: "You add one more bar and meet your first leap: Twinkle jumps from C up to G, over the three bars in between. When a tune skips over notes like this, musicians say it leaps.",
    },
    kalimba: {
      why: "You add one more key on the left and meet your first leap: Twinkle jumps from C up to G, both with the right thumb. When a tune skips over notes like this, musicians say it leaps.",
    },
    acts: [
      ["find", "Find the letter", "letter"],
      ["echo", "Copy me", 4],
      ["song", "twinkle", "stars", 1, 1],
      ["song", "london", "blocks", 1, 1],
    ],
  },
  {
    id: "s6",
    t: "Notes climb the ladder",
    sub: "Real notation, in colour",
    set: n("CDEFG"),
    why: "This is a staff: five lines, and the spaces between them. The higher a note sits, the higher it sounds. You already know these tunes, keys and colours, so there is only one new thing to learn: where each note lives.",
    acts: [
      ["find", "Read the note", "cstaff"],
      ["song", "mary", "staff", 1, 1],
      ["song", "twinkle", "staff", 1, 1],
    ],
  },
  {
    id: "s7",
    t: "Letters step back",
    sub: "C to high C",
    set: n("CDEFGABc"),
    why: "The letters go and the colours stay. If you hesitate, find a note you are sure of and count the steps from there. That is what practised readers do, only faster.",
    xylophone: {
      why: "The two shortest bars complete the row, and both its ends are called C. On the page the letters go and the colours stay. If you hesitate, find a note you are sure of and count the steps from there.",
    },
    acts: [
      ["find", "Read the note", "cstaff"],
      ["song", "baa", "staff", 1, 0],
      ["song", "row", "staff", 1, 0],
    ],
  },
  {
    id: "s8",
    t: "The second octave",
    sub: "High C to high C",
    set: n("GABcdefgabq"),
    why: "Play the red C in the middle, then the red C at the end. The second one shakes exactly twice as fast, and our ears hear the two as the same note, higher up. That distance is an octave, and it is why the colours start again.",
    kalimba: {
      why: "Play a C, then the next C further out. The second one shakes exactly twice as fast, and our ears hear the two as the same note, higher up. That distance is an octave, and it is why the letters start again.",
    },
    acts: [
      ["find", "Read the note", "cstaff"],
      ["song", "jacques", "staff", 1, 1],
      ["song", "birthday", "staff", 1, 0],
    ],
  },
  {
    id: "s9",
    t: "Colours step back",
    sub: "Black notes on the page",
    set: n("CDEFGAB"),
    why: "This is music as it is usually printed. The letters help for one more song, and then they go too. If it feels shaky, turn a helper back on for a day or two. That is part of learning to read, not a step back.",
    acts: [
      ["find", "Read the note", "staff"],
      ["song", "ode", "staff", 0, 1],
      ["song", "twinkle", "staff", 0, 0],
      ["song", "lullaby", "staff", 0, 0],
    ],
  },
  {
    id: "s10",
    t: "The black keys",
    sub: "Sharps and flats",
    set: [66, 68, 70, 61, 63],
    why: "The black keys fill the gaps between the coloured ones. A sharp (♯) means the very next key to the right, and a flat (♭) means the very next key to the left. Two famous pieces here need only two or three of them.",
    acts: [
      ["find", "Find the black key", "letter"],
      ["song", "minuet", "staff", 1, 1],
      ["song", "elise", "staff", 1, 1],
    ],
  },
  {
    id: "s15",
    t: "The left hand's clef",
    sub: "Bass clef, C to G",
    set: n("CDEFG"),
    why: "Low notes would need many extra lines under the staff, so they have a staff of their own. Its sign is the bass clef, and the two dots sit on either side of the line for F. Play these on the left half of the piano, with your left hand.",
    acts: [
      ["find", "Read the left hand", "cbstaff"],
      ["song", "buns", "staff", 1, 1, "bass"],
      ["song", "mary", "staff", 1, 1, "bass"],
    ],
  },
  {
    id: "s16",
    t: "Left hand, less help",
    sub: "Bass clef up to middle C",
    set: n("CDEFGABc"),
    why: "The same steps as before: first the letters go, then the colours. The middle red key is middle C. In this clef it sits just above the staff, on a short line of its own called a ledger line.",
    acts: [
      ["find", "Read the left hand", "cbstaff"],
      ["song", "ode", "staff", 1, 0, "bass"],
      ["find", "Without colours", "bstaff"],
      ["song", "twinkle", "staff", 0, 0, "bass"],
    ],
  },
  {
    id: "s17",
    t: "Two staves, two hands",
    sub: "The grand staff",
    set: n("FGABcdefg"),
    why: "Piano music joins two staves with a brace. The right hand reads the upper one and the left hand reads the lower one, with middle C between them. Here your hands take turns to share one tune, one key at a time.",
    acts: [
      ["find", "Which hand?", "cgstaff"],
      ["song", "farm", "staff", 1, 1, "grand"],
      ["song", "birthday", "staff", 1, 0, "grand"],
    ],
  },
  {
    id: "s11",
    t: "The major recipe",
    sub: "Tone, tone, semitone",
    set: n("CDEFGABc"),
    why: "A scale is a pattern of steps, not a list of notes. A semitone is the distance to the very next key, and a tone is two semitones. The major scale goes tone, tone, semitone, tone, tone, tone, semitone. From C that is every coloured key. From G it needs one black key.",
    xylophone: {
      why: "A scale is a pattern of steps, not a list of notes. A tone is a big step and a semitone is half of one. The major scale goes tone, tone, semitone, tone, tone, tone, semitone, and that is your xylophone, from the longest bar to the shortest.",
    },
    kalimba: {
      why: "A scale is a pattern of steps, not a list of notes. A tone is a big step and a semitone is half of one. The major scale goes tone, tone, semitone, tone, tone, tone, semitone. Start on the long key in the middle, take turns, and the kalimba plays it for you.",
    },
    acts: [
      ["scale", "Walk up from C", "major", 60],
      ["ear", "Small step or big step?", "steps"],
      ["scale", "The same recipe from G", "major", 67],
      ["song", "saints", "staff", 1, 1],
    ],
  },
  {
    id: "s12",
    t: "Minor and Dorian",
    sub: "Changing the mood",
    set: n("ABcdefga"),
    why: "Keep the same coloured keys and change which one is home. From A to A you hear minor. From D to D you hear Dorian, which is minor with its sixth note raised. The notes have not changed, only the place where the tune comes to rest.",
    acts: [
      ["scale", "Walk up from A", "minor", 69],
      ["ear", "Major or minor?", "mood"],
      ["song", "gentlemen", "staff", 1, 1],
      ["scale", "The Dorian mode", "dorian", 62],
      ["song", "scarborough", "staff", 1, 1],
    ],
  },
  {
    id: "s13",
    t: "Feel the beat",
    sub: "Twos, threes and sixes",
    set: n("CDEFG"),
    why: "A time signature is the pair of numbers at the start of a piece. The top one says how many counts are in each bar. The first count of the bar is the strongest: step on it, sway to it, and only then tap.",
    acts: [
      ["beat", "March in 4", 4, 4],
      ["beat", "Waltz in 3", 3, 4],
      ["beat", "Swing in 6", 6, 8],
      ["ear", "Twos or threes?", "meter"],
    ],
  },
  {
    id: "s14",
    t: "Music around the world",
    sub: "New scales, new rhythms",
    set: n("EFABce"),
    why: "People everywhere have built their own scales and rhythms. What you play here is a first sketch, because the way a tune is bent, decorated and timed matters as much as its notes. Look for recordings by players from each place.",
    acts: [
      ["scale", "The In scale, Japan", "in-scale", 64],
      ["song", "sakura", "staff", 1, 1],
      ["scale", "Hijaz, Middle East", "hijaz", 62],
      ["pattern", "Tresillo, Cuba", "Tresillo"],
    ],
  },
];
