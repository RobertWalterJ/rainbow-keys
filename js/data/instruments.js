/** For each note: the colour, the colour of a letter on it, and the word to say. */
const PIANO_COLOURS = {
  C: ["#d8323f", "#fff", "red"],
  D: ["#f2894a", "#2b1204", "orange"],
  E: ["#fbcb1d", "#2b2204", "yellow"],
  F: ["#5aa23a", "#071c00", "green"],
  G: ["#49b1e6", "#04202f", "blue"],
  A: ["#7c55b3", "#fff", "purple"],
  B: ["#e066b3", "#2d0420", "pink"],
};

/**
 * The toys the app can follow. `keys` are the coloured keys or bars from low to high, written from middle C (60).
 * `colours` go by note name. A name with ' is that note from 72 up, for a toy that paints its high C differently.
 * `order` is how the keys lie from left to right, if that is not simply low to high.
 * `part` is what one key is called, and `numbers` says that number notation (1 is C) is printed on them.
 * `highestHz` is the highest pitch worth listening for.
 */
export const INSTRUMENTS = {
  piano: {
    id: "piano",
    name: "piano",
    part: "key",
    title: "Piano",
    keys: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84],
    hasBlackKeys: true,
    colours: PIANO_COLOURS,
    voice: "Piano",
    highestHz: 2300,
    listening: "Listening. Use the piano sound on the toy, with the phone close by.",
  },
  // Fisher-Price Classic Xylophone. Colours from the toy, notes from its colour-coded song booklet.
  xylophone: {
    id: "xylophone",
    name: "xylophone",
    part: "bar",
    title: "Xylophone",
    keys: [60, 62, 64, 65, 67, 69, 71, 72],
    hasBlackKeys: false,
    colours: {
      C: ["#40306b", "#fff", "purple"],
      D: ["#0b4fc9", "#fff", "blue"],
      E: ["#087fa8", "#fff", "teal"],
      F: ["#46a336", "#071c00", "green"],
      G: ["#f3df45", "#2b2204", "yellow"],
      A: ["#f58f0a", "#2b1204", "orange"],
      B: ["#d9252e", "#fff", "red"],
      "C'": ["#a81522", "#fff", "red"],
    },
    voice: "Bells",
    highestHz: 5200, // short metal bars can sound very high
    listening: "Listening. Tap one bar at a time, with the phone close by.",
  },
  // The common 17-key kalimba in C: the longest key is in the middle, and the notes climb left, right, left, right.
  // Its keys are plain metal, so it borrows the colours of the piano.
  kalimba: {
    id: "kalimba",
    name: "kalimba",
    title: "Kalimba",
    part: "key",
    keys: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86, 88],
    order: [86, 83, 79, 76, 72, 69, 65, 62, 60, 64, 67, 71, 74, 77, 81, 84, 88],
    numbers: true,
    hasBlackKeys: false,
    colours: PIANO_COLOURS,
    voice: "Kalimba",
    highestHz: 2300,
    listening: "Listening. Pluck one key at a time, with the phone close by.",
  },
};

/** The keys of a toy as they lie, from left to right. */
export const leftToRight = (toy) => toy.order || toy.keys;
