/**
 * Scales, modes, intervals, chords, time signatures and rhythm patterns, as plain data.
 *
 * A scale is a list of steps counted in semitones (one key to the very next key, black or white).
 * 1 is a semitone, 2 is a tone, 3 is a tone and a half. The steps of a full scale add up to 12.
 * Quarter-tone scales use halves: 1.5 is three quarters of a tone.
 */
import { nameOf } from "./pitch.js";

/** What one step is called. */
export const STEP_NAMES = { 1: "Semitone", 1.5: "¾ tone", 2: "Tone", 3: "Tone and a half", 4: "Two tones" };
export const STEP_SHORT = { 1: "S", 1.5: "¾T", 2: "T", 3: "T+S", 4: "2T" };

/**
 * root: where the example starts, as a MIDI number, chosen to sit well on the piano.
 * home: true when `root` uses only white keys.
 * down: steps going down, only when they differ from going up (listed from the top note).
 * quarter: true when the scale needs notes that no piano key can play.
 */
export const SCALES = [
  {
    id: "major",
    group: "Start here",
    name: "Major",
    also: "Ionian mode",
    steps: [2, 2, 1, 2, 2, 2, 1],
    root: 60,
    feel: "Bright and settled",
    about:
      "The scale behind most of the songs in this app. Its steps are tone, tone, semitone, tone, tone, tone, semitone. Keep that pattern and you can start on any key.",
    songs: ["twinkle", "ode"],
  },
  {
    id: "minor",
    group: "Start here",
    name: "Natural minor",
    also: "Aeolian mode",
    steps: [2, 1, 2, 2, 1, 2, 2],
    root: 69,
    feel: "Darker and more serious",
    about:
      "The white keys from A to A. These are the notes of C major, but the tune now comes to rest on A, and that changes how all of them feel.",
    songs: ["gentlemen"],
  },
  {
    id: "harmonic-minor",
    group: "Start here",
    name: "Harmonic minor",
    steps: [2, 1, 2, 2, 1, 3, 1],
    root: 69,
    feel: "Minor, with a strong pull back home",
    about:
      "Natural minor with its seventh note raised by a semitone. That note now leans strongly towards home, and the wide step just below it gives the scale its colour.",
    songs: ["elise"],
  },
  {
    id: "melodic-minor",
    group: "Start here",
    name: "Melodic minor",
    steps: [2, 1, 2, 2, 2, 2, 1],
    down: [2, 2, 1, 2, 2, 1, 2],
    root: 69,
    feel: "Smooth going up, sad coming down",
    about:
      "Two scales in one. On the way up, the sixth and seventh notes are raised to climb smoothly home. On the way down, they return to natural minor.",
  },
  {
    id: "chromatic",
    group: "Start here",
    name: "Chromatic",
    steps: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    root: 60,
    feel: "Creeping, like a cartoon tiptoe",
    about:
      "Every key in order, black and white. All twelve steps are semitones, so no note stands out as home.",
  },

  {
    id: "dorian",
    group: "The other modes",
    name: "Dorian",
    steps: [2, 1, 2, 2, 2, 1, 2],
    root: 62,
    feel: "Minor, but hopeful",
    about:
      "The white keys from D to D: natural minor with a raised sixth note, which lets in a little light. You can hear it in much English, Scottish and Irish folk music.",
    songs: ["scarborough"],
  },
  {
    id: "phrygian",
    group: "The other modes",
    name: "Phrygian",
    steps: [1, 2, 2, 2, 1, 2, 2],
    root: 64,
    feel: "Tense and shadowy",
    about:
      "The white keys from E to E. It is natural minor with a lowered second note, so the very first step is a tight semitone.",
  },
  {
    id: "lydian",
    group: "The other modes",
    name: "Lydian",
    steps: [2, 2, 2, 1, 2, 2, 1],
    root: 65,
    feel: "Floating and full of wonder",
    about:
      "The white keys from F to F: major with a raised fourth note. That one note takes away the pull downwards, and film composers often use it for flying and magic.",
  },
  {
    id: "mixolydian",
    group: "The other modes",
    name: "Mixolydian",
    steps: [2, 2, 1, 2, 2, 1, 2],
    root: 67,
    feel: "Major, but relaxed",
    about:
      "The white keys from G to G: major with a lowered seventh note, so the pull back home is weaker. Common in Celtic tunes, blues and rock.",
  },
  {
    id: "locrian",
    group: "The other modes",
    name: "Locrian",
    steps: [1, 2, 2, 1, 2, 2, 2],
    root: 71,
    feel: "Unsettled, never quite home",
    about:
      "The white keys from B to B. Its fifth note is lowered, so even the home chord sounds restless. Composers rarely build a whole piece on it.",
  },

  {
    id: "major-pentatonic",
    group: "Five and six notes",
    name: "Major pentatonic",
    also: "the Gong mode, in Chinese music",
    steps: [2, 2, 3, 2, 3],
    root: 60,
    feel: "Open and friendly",
    about:
      "Five notes with no semitones between them, so no two of them clash. It turns up in folk music in many parts of the world, and it is the best place to start making up tunes with a child.",
    songs: ["grace"],
  },
  {
    id: "minor-pentatonic",
    group: "Five and six notes",
    name: "Minor pentatonic",
    steps: [3, 2, 2, 3, 2],
    root: 69,
    feel: "Earthy and strong",
    about:
      "The same five notes as C major pentatonic, starting from A. The base of a lot of blues and rock playing.",
  },
  {
    id: "blues",
    group: "Five and six notes",
    name: "Blues",
    steps: [3, 2, 1, 1, 3, 2],
    root: 69,
    feel: "Bent and soulful",
    about:
      "Minor pentatonic with one extra note, the blue note. It grew out of African American music, where singers and players slide between the notes. A piano can only suggest that.",
  },
  {
    id: "whole-tone",
    group: "Five and six notes",
    name: "Whole tone",
    steps: [2, 2, 2, 2, 2, 2],
    root: 60,
    feel: "Dreamy, with no floor",
    about: "Only tones, no semitones, so no note feels like home. Claude Debussy used it often.",
  },

  {
    id: "hijaz",
    group: "Around the world",
    place: "Middle East, North Africa, Spain",
    name: "Hijaz and Phrygian dominant",
    steps: [1, 3, 1, 2, 1, 2, 2],
    root: 62,
    feel: "Dramatic, with one wide leap",
    about:
      "The first four notes are the sound of the Arabic Hijaz family. Similar shapes appear in flamenco and in Jewish klezmer music, where it is called Freygish.",
  },
  {
    id: "rast",
    group: "Around the world",
    place: "Arab world, Turkey",
    name: "Rast",
    steps: [2, 1.5, 1.5, 2, 2, 1.5, 1.5],
    root: 60,
    quarter: true,
    feel: "Proud and open",
    about:
      "Two of its notes fall between piano keys, about a quarter tone away. A piano cannot play it, but the app can. The exact tuning varies by region and player.",
  },
  {
    id: "bayati",
    group: "Around the world",
    place: "Arab world, Turkey",
    name: "Bayati",
    steps: [1.5, 1.5, 2, 2, 1, 2, 2],
    root: 62,
    quarter: true,
    feel: "Warm and close to the heart",
    about:
      "Its second note sits between two piano keys. One of the most widely used families in Arabic singing.",
  },
  {
    id: "bhairav",
    group: "Around the world",
    place: "North India",
    name: "Bhairav, or double harmonic",
    steps: [1, 3, 1, 2, 1, 3, 1],
    root: 60,
    feel: "Calm and solemn",
    about:
      "The notes of the morning raga Bhairav. The same pattern is called double harmonic major in Western books.",
  },
  {
    id: "kafi",
    group: "Around the world",
    place: "North India",
    name: "Kafi",
    steps: [2, 1, 2, 2, 2, 1, 2],
    root: 62,
    feel: "Tender and playful",
    about: "One of the ten parent scales, or thaats, of North Indian music. It has the same steps as Dorian.",
  },
  {
    id: "kalyan",
    group: "Around the world",
    place: "North India",
    name: "Kalyan",
    steps: [2, 2, 2, 1, 2, 2, 1],
    root: 65,
    feel: "Peaceful, for the evening",
    about: "The parent scale of the evening raga Yaman. It has the same steps as Lydian.",
  },
  {
    id: "hirajoshi",
    group: "Around the world",
    place: "Japan",
    name: "Hirajoshi",
    steps: [2, 1, 4, 1, 4],
    root: 69,
    feel: "Still and thoughtful",
    about:
      "A tuning of the koto, a long Japanese zither. Books disagree on which note comes first. This is one common version.",
  },
  {
    id: "in-scale",
    group: "Around the world",
    place: "Japan",
    name: "Miyako-bushi, or In",
    steps: [1, 4, 2, 1, 4],
    root: 64,
    feel: "Quiet and wistful",
    about: "Heard in koto and shamisen music, and in the song Sakura.",
    songs: ["sakura"],
  },
  {
    id: "ryukyu",
    group: "Around the world",
    place: "Okinawa, Japan",
    name: "Ryukyu",
    steps: [4, 1, 2, 4, 1],
    root: 60,
    feel: "Sunny, like the islands",
    about: "The sound of Okinawan songs with the sanshin, a three-stringed lute.",
  },
  {
    id: "tizita",
    group: "Around the world",
    place: "Ethiopia",
    name: "Tizita",
    steps: [2, 2, 3, 2, 3],
    root: 60,
    feel: "Longing and memory",
    about:
      "One of the main modes, or qenet, of Ethiopian music. This is its major form, with the same steps as major pentatonic. Tizita is also a kind of song about memory.",
  },
  {
    id: "ambassel",
    group: "Around the world",
    place: "Ethiopia",
    name: "Ambassel",
    steps: [1, 4, 2, 1, 4],
    root: 64,
    feel: "Grave and storytelling",
    about:
      "Another Ethiopian qenet. On paper it matches the Japanese In scale, yet the music sounds nothing alike.",
  },
  {
    id: "hungarian-minor",
    group: "Around the world",
    place: "Central and Eastern Europe",
    name: "Hungarian minor",
    steps: [2, 1, 3, 1, 1, 3, 1],
    root: 69,
    feel: "Fiery and restless",
    about:
      "Harmonic minor with a raised fourth note, giving two wide steps. Linked with Romani bands and used by Franz Liszt.",
  },
  {
    id: "ukrainian-dorian",
    group: "Around the world",
    place: "Ukraine, Romania, Jewish music",
    name: "Ukrainian Dorian",
    steps: [2, 1, 3, 1, 2, 1, 2],
    root: 62,
    feel: "Yearning, ready to dance",
    about: "Dorian with a raised fourth note. Known in klezmer music as Mi Shebeirach.",
  },
  {
    id: "pelog",
    group: "Around the world",
    place: "Java and Bali, Indonesia",
    name: "Pelog, nearest piano keys",
    steps: [1, 2, 4, 1, 4],
    root: 64,
    feel: "Shimmering",
    about:
      "A gamelan is an orchestra of gongs and metal bars. Each one has its own tuning that piano keys can only hint at. This is one common five-note choice.",
  },
];

/** Shown once, under the world scales. */
export const WORLD_NOTE =
  "These are only the notes. Ragas, maqamat, qenet and gamelan tunings also carry their own melodies, ornaments and occasions, learned from teachers and by listening.";

/** Every note of a scale from its root up one octave. Rounded only by the caller: quarter tones keep their halves. */
export function scaleNotes(scale, root = scale.root) {
  const notes = [root];
  for (const step of scale.steps) notes.push(notes[notes.length - 1] + step);
  return notes;
}

/** Up, then back down, for playing. */
export function scaleRun(scale, root = scale.root) {
  const up = scaleNotes(scale, root);
  if (!scale.down) return [...up, ...up.slice(0, -1).reverse()];
  const down = [];
  let note = up[up.length - 1];
  for (const step of scale.down) down.push((note -= step));
  return [...up, ...down];
}

/** True when flats spell the scale more plainly than sharps, for example F major or C minor. */
export function prefersFlats(scale, root = scale.root) {
  const letters = (names) =>
    new Set(
      scaleNotes(scale, root)
        .slice(0, -1)
        .map((note) => names[Math.floor(note) % 12]),
    );
  const sharps = letters(["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"]);
  const flats = letters(["C", "D", "D", "E", "E", "F", "G", "G", "A", "A", "B", "B"]);
  return flats.size > sharps.size;
}

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const NATURALS = [0, 2, 4, 5, 7, 9, 11]; // semitones above C, letter by letter
const ACCIDENTALS = { "-1": "♭", 0: "", 1: "♯" };

/** The seven names of a scale that starts on `letter`, each letter used once, or null if that needs double accidentals. */
function spellFrom(letter, notes) {
  const names = new Map();
  let accidentals = 0;
  for (const [i, note] of notes.entries()) {
    const at = (letter + i) % 7;
    const off = ((note - NATURALS[at] + 18) % 12) - 6;
    if (Math.abs(off) > 1) return null;
    accidentals += Math.abs(off);
    names.set(note % 12, LETTERS[at] + ACCIDENTALS[off]);
  }
  return { names, accidentals };
}

/**
 * How to name notes in a scale: D E♭ F♯ G, not D E♭ G♭ G. Returns a function from a MIDI number to its name.
 * Scales of seven notes use every letter once. The others, and notes from outside, use plain sharps or flats.
 */
export function speller(scale, root = scale.root) {
  const flats = prefersFlats(scale, root);
  let best = null;
  if (scale.steps.length === 7 && !scale.quarter) {
    const notes = scaleNotes(scale, root).slice(0, -1);
    for (let letter = 0; letter < 7; letter++) {
      const spelling = spellFrom(letter, notes);
      if (spelling && (!best || spelling.accidentals < best.accidentals)) best = spelling;
    }
  }
  return (midi) => best?.names.get(((midi % 12) + 12) % 12) ?? nameOf(midi, flats);
}

/** Distances between two notes. `like` names a well-known tune that starts with it, going up. */
export const INTERVALS = [
  { size: 1, name: "Minor second", short: "semitone", like: "two sharks swimming closer" },
  { size: 2, name: "Major second", short: "tone", like: "Frère Jacques" },
  { size: 3, name: "Minor third", like: "Brahms' Lullaby" },
  { size: 4, name: "Major third", like: "When the Saints Go Marching In" },
  { size: 5, name: "Perfect fourth", like: "Amazing Grace" },
  { size: 6, name: "Tritone", like: "three whole tones, restless on its own" },
  { size: 7, name: "Perfect fifth", like: "Twinkle, Twinkle, first note to third" },
  { size: 8, name: "Minor sixth", like: "a sad, wide reach" },
  { size: 9, name: "Major sixth", like: "My Bonnie Lies Over the Ocean" },
  { size: 10, name: "Minor seventh", like: "a question left open" },
  { size: 11, name: "Major seventh", like: "almost an octave, and it aches to get there" },
  { size: 12, name: "Octave", like: "low C to high C, the same colour" },
];

export const CHORDS = [
  { name: "Major", steps: [0, 4, 7], root: 60, feel: "Bright and settled" },
  { name: "Minor", steps: [0, 3, 7], root: 69, feel: "Darker and more serious" },
  { name: "Diminished", steps: [0, 3, 6], root: 71, feel: "Tense, wants to move" },
  { name: "Augmented", steps: [0, 4, 8], root: 60, feel: "Strange and dreamy" },
  { name: "Dominant seventh", steps: [0, 4, 7, 10], root: 67, feel: "Leads the ear back home" },
];

/**
 * accents: strength of each click in one bar. 2 is the strong first beat, 1 is a lighter accent, 0 is a plain click.
 * unit: how many quarter notes one click lasts. count: what to say on each click.
 */
export const METERS = [
  { time: [2, 4], accents: [2, 0], unit: 1, feel: "Marches and polkas", count: ["1", "2"] },
  { time: [3, 4], accents: [2, 0, 0], unit: 1, feel: "Waltzes and lullabies", count: ["1", "2", "3"] },
  { time: [4, 4], accents: [2, 0, 1, 0], unit: 1, feel: "Most songs you know", count: ["1", "2", "3", "4"] },
  {
    time: [6, 8],
    accents: [2, 0, 0, 1, 0, 0],
    unit: 0.5,
    feel: "Two big swinging beats, like Row, Row, Row Your Boat",
    count: ["1", "2", "3", "4", "5", "6"],
  },
  {
    time: [5, 4],
    accents: [2, 0, 0, 1, 0],
    unit: 1,
    feel: "Three and then two",
    count: ["1", "2", "3", "4", "5"],
  },
  {
    time: [7, 8],
    accents: [2, 0, 1, 0, 1, 0, 0],
    unit: 0.5,
    feel: "Two, two, three. Common in Balkan dances",
    count: ["1", "2", "1", "2", "1", "2", "3"],
  },
  {
    time: [12, 8],
    accents: [2, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0],
    unit: 0.5,
    feel: "Four rolling beats, as in slow blues",
    count: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
  },
];

/** Traditional speed words, slow to fast. The numbers are a guide: books differ. */
export const TEMPOS = [
  { name: "Largo", means: "broad and very slow", from: 40, like: "a sleepy elephant" },
  { name: "Adagio", means: "slow and at ease", from: 60, like: "a quiet stroll" },
  { name: "Andante", means: "at a walking pace", from: 76, like: "walking to the park" },
  { name: "Moderato", means: "medium", from: 108, like: "walking with somewhere to be" },
  { name: "Allegro", means: "quick and cheerful", from: 120, like: "skipping" },
  { name: "Presto", means: "very fast", from: 168, like: "running for the bus" },
];
export const tempoFor = (bpm) => [...TEMPOS].reverse().find((tempo) => bpm >= tempo.from) || TEMPOS[0];

/** Patterns with x for a hit and . for a rest. `group` characters make one felt beat. Every character lasts `unit` quarter notes. */
export const PATTERNS = [
  { name: "Steady beat", place: "Everywhere", hits: "x...x...x...x...", group: 4, unit: 0.25 },
  { name: "Tresillo", place: "Cuba, Caribbean, New Orleans", hits: "x..x..x.", group: 2, unit: 0.5 },
  { name: "Habanera", place: "Cuba", hits: "x..xx.x.", group: 4, unit: 0.25 },
  { name: "Son clave, 3-2", place: "Cuba", hits: "x..x..x...x.x...", group: 4, unit: 0.25 },
  { name: "Standard bell", place: "Ghana, Togo, Benin, Nigeria", hits: "x.x.xx.x.x.x", group: 3, unit: 0.5 },
  { name: "Bossa nova", place: "Brazil", hits: "x..x..x...x..x..", group: 4, unit: 0.25 },
];
