import { WHITES } from "../music/pitch.js";

// The learning path. Each stage adds one new idea and keeps using the old ones.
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
    why: "The same colours and letters now sit on the five lines of real music. He already knows the tune, so the only new thing is where the notes live.",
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
    why: "Plain notation, with letters still inside the notes, then without. If it gets shaky, turn a helper back on for a day. That is normal.",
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
];
