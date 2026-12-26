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
    why: 'This is the sing-song of "Rain, rain, go away" and "Ring around the rosie". Children can usually sing these two notes before any others, so the ear leads and the fingers follow.',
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
    why: 'Notes next door to each other feel like stairs. Say "down, down, down" as the hand moves left, and "up" as it moves right.',
    kalimba: {
      why: 'Notes next door to each other feel like stairs. On the kalimba the bottom step is the long key in the middle, and the thumbs take turns: right, left, middle for E, D, C. Say "down, down, down".',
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
    why: "Rhythm lives in the body first. Say the words, clap them, then tap them: ta is one beat, ti-ti is two quick ones, ta-a is held for two.",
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
    why: "Thumb on C, one finger for each key. The hand can stay still, so attention is free for the tune. Prompts now show the letter without its colour.",
    xylophone: {
      t: "Five bars in a row",
      why: "The five longest bars, from purple to yellow. Hold the mallet loosely, near the end, and let it bounce. Prompts now show the letter without its colour.",
    },
    kalimba: {
      t: "Five keys in the middle",
      why: "C is the long key in the middle. D and F are to its left, E and G to its right, so the thumbs take turns all the way up. Prompts now show the letter without its colour.",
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
    why: "The first stretch out of home position, and the first jump: Twinkle leaps from C to G.",
    xylophone: {
      why: "One more bar, and the first jump: Twinkle leaps from C to G, over three bars in between.",
    },
    kalimba: {
      why: "One more key on the left, and the first jump: Twinkle leaps from C to G, both on the right thumb.",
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
    why: "The same colours and letters now sit on the five lines of real music. Your child already knows the tune, so the only new thing is where the notes live.",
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
    why: "The letters come off and the colours stay. Less help each time is what turns copying into reading.",
    xylophone: {
      why: "The two shortest bars complete the row. The longest and the shortest are both called C. The letters come off and the colours stay: less help each time is what turns copying into reading.",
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
    why: "The colours repeat because the notes do. Play both red Cs together and listen: the same note, one higher.",
    kalimba: {
      why: "The letters come round again further out. Play two Cs together and listen: the same note, one higher.",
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
    why: "Plain notation, with letters still under the notes, then without. If it gets shaky, turn a helper back on for a day. That is normal.",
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
    why: "A sharp is the black key just to the right. Two famous pieces need only two or three of them.",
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
    why: "Real piano music has a second staff for the left hand. Its clef has two dots, and they sit on either side of the F line. The keys, names and colours are old friends: only their place on the lines is new. Use the left hand on the left half of the piano.",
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
    why: "The letters come off, then the colours, just as they did for the right hand. The middle red key is middle C. In this clef it floats on its own short line above the staff.",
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
    why: "This is how piano music looks everywhere. The left hand reads the lower staff and the right hand reads the upper one, with middle C in between. Here the hands take turns to share one tune, a single key at a time.",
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
    why: "A scale is a pattern of steps, not a list of notes. Tone, tone, semitone, tone, tone, tone, semitone. Start on C and it is all coloured keys. Start on G and the same recipe needs one black key.",
    xylophone: {
      why: "A scale is a pattern of steps, not a list of notes. Tone, tone, semitone, tone, tone, tone, semitone. That is exactly the xylophone, from the longest bar to the shortest.",
    },
    kalimba: {
      why: "A scale is a pattern of steps, not a list of notes. Tone, tone, semitone, tone, tone, tone, semitone. Start on the long key in the middle and take turns, and the kalimba plays it for you.",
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
    why: "The same coloured keys sound different when home moves. A to A is minor. D to D is Dorian, which is minor with a raised sixth note.",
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
    why: "The top number of a time signature says how many counts are in a bar. The first count is the strongest. March, waltz or swing along before tapping.",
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
    why: "Every culture chooses its own steps and rhythms. Listen to recordings from each place as well: the notes are only the beginning.",
    acts: [
      ["scale", "The In scale, Japan", "in-scale", 64],
      ["song", "sakura", "staff", 1, 1],
      ["scale", "Hijaz, Middle East", "hijaz", 62],
      ["pattern", "Tresillo, Cuba", "Tresillo"],
    ],
  },
];
