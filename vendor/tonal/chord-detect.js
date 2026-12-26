// @tonaljs/chord-detect 4.12.2. MIT licence, see the files beside this one.
// Built by scripts/vendor.mjs. Do not edit.

// node_modules/@tonaljs/collection/dist/index.mjs
function rotate(times, arr) {
  if (!Array.isArray(arr)) return [];
  const len = arr.length;
  const n = (times % len + len) % len;
  return arr.slice(n, len).concat(arr.slice(0, n));
}
function compact(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter((n) => n === 0 || n);
}

// node_modules/@tonaljs/pitch/dist/index.mjs
function isNamedPitch(src) {
  return src !== null && typeof src === "object" && "name" in src && typeof src.name === "string" ? true : false;
}
function isPitch(pitch2) {
  return pitch2 !== null && typeof pitch2 === "object" && "step" in pitch2 && typeof pitch2.step === "number" && "alt" in pitch2 && typeof pitch2.alt === "number" && !isNaN(pitch2.step) && !isNaN(pitch2.alt) ? true : false;
}
var FIFTHS = [
  0,
  2,
  4,
  -1,
  1,
  3,
  5
];
var STEPS_TO_OCTS = FIFTHS.map((fifths) => Math.floor(fifths * 7 / 12));
function coordinates(pitch2) {
  if (!isPitch(pitch2)) return [NaN];
  const { step, alt, oct, dir = 1 } = pitch2;
  const f = FIFTHS[step] + 7 * alt;
  if (oct === void 0) return [dir * f];
  const o = oct - STEPS_TO_OCTS[step] - 4 * alt;
  return [dir * f, dir * o];
}
var FIFTHS_TO_STEPS = [
  3,
  0,
  4,
  1,
  5,
  2,
  6
];
function pitch(coord) {
  if (!Array.isArray(coord)) return {
    step: NaN,
    alt: NaN
  };
  const [f, o, dir] = coord;
  const step = FIFTHS_TO_STEPS[unaltered(f)];
  const alt = Math.floor((f + 1) / 7);
  if (o === void 0) return {
    step,
    alt,
    dir
  };
  return {
    step,
    alt,
    oct: o + 4 * alt + STEPS_TO_OCTS[step],
    dir
  };
}
function unaltered(f) {
  const i = (f + 1) % 7;
  return i < 0 ? 7 + i : i;
}

// node_modules/@tonaljs/pitch-interval/dist/index.mjs
var fillStr = (s, n) => Array(Math.abs(n) + 1).join(s);
var NoInterval = Object.freeze({
  empty: true,
  name: "",
  num: NaN,
  q: "",
  type: "",
  step: NaN,
  alt: NaN,
  dir: NaN,
  simple: NaN,
  semitones: NaN,
  chroma: NaN,
  coord: [],
  oct: NaN
});
var REGEX = /* @__PURE__ */ new RegExp("^(?:([-+]?\\d+)(d+|m|M|P|A+)|(A+|P|M|m|d+)([-+]?\\d+)|([-+])(A+|P|M|m|d+)(\\d+))$");
function tokenizeInterval(str) {
  const m = REGEX.exec(`${str}`);
  if (m === null) return ["", ""];
  if (m[1]) return [m[1], m[2]];
  if (m[3]) return [m[4], m[3]];
  return [m[5] + m[7], m[6]];
}
var cache = /* @__PURE__ */ new Map();
function interval(src) {
  return typeof src === "string" ? cached(src) : isPitch(src) ? interval(pitchName(src)) : isNamedPitch(src) ? interval(src.name) : NoInterval;
}
function cached(src) {
  let value = cache.get(src);
  if (!value) {
    value = parse(src);
    if (!value.empty) cache.set(src, value);
  }
  return value;
}
var SIZES = [
  0,
  2,
  4,
  5,
  7,
  9,
  11
];
var TYPES = "PMMPPMM";
function parse(str) {
  const tokens = tokenizeInterval(str);
  if (tokens[0] === "") return NoInterval;
  const num = +tokens[0];
  if (num === 0) return NoInterval;
  const q = tokens[1];
  const step = (Math.abs(num) - 1) % 7;
  const t = TYPES[step];
  if (t === "M" ? q === "P" : q === "M" || q === "m") return NoInterval;
  const type = t === "M" ? "majorable" : "perfectable";
  const name = "" + num + q;
  const dir = num < 0 ? -1 : 1;
  const simple = dir * (step === 0 && Math.abs(num) > 1 ? 8 : step + 1);
  const alt = qToAlt(type, q);
  const oct = Math.floor((Math.abs(num) - 1) / 7);
  return {
    empty: false,
    name,
    num,
    q,
    step,
    alt,
    dir,
    type,
    simple,
    semitones: dir * (SIZES[step] + alt + 12 * oct),
    chroma: (dir * (SIZES[step] + alt) % 12 + 12) % 12,
    coord: coordinates({
      step,
      alt,
      oct,
      dir
    }),
    oct
  };
}
function qToAlt(type, q) {
  return q === "M" && type === "majorable" || q === "P" && type === "perfectable" ? 0 : q === "m" && type === "majorable" ? -1 : /^A+$/.test(q) ? q.length : /^d+$/.test(q) ? -1 * (type === "perfectable" ? q.length : q.length + 1) : 0;
}
function pitchName(props) {
  const { step, alt, oct = 0, dir } = props;
  if (!dir) return "";
  const calcNum = step + 1 + 7 * oct;
  const num = calcNum === 0 ? step + 1 : calcNum;
  const d = dir < 0 ? "-" : "";
  const type = TYPES[step] === "M" ? "majorable" : "perfectable";
  return d + num + altToQ(type, alt);
}
function altToQ(type, alt) {
  if (alt === 0) return type === "majorable" ? "M" : "P";
  else if (alt === -1 && type === "majorable") return "m";
  else if (alt > 0) return fillStr("A", alt);
  else return fillStr("d", type === "perfectable" ? alt : alt + 1);
}

// node_modules/@tonaljs/pitch-note/dist/index.mjs
var fillStr2 = (s, n) => Array(Math.abs(n) + 1).join(s);
var NoNote = Object.freeze({
  empty: true,
  name: "",
  letter: "",
  acc: "",
  pc: "",
  step: NaN,
  alt: NaN,
  chroma: NaN,
  height: NaN,
  coord: [],
  midi: null,
  freq: null
});
var cache2 = /* @__PURE__ */ new Map();
var stepToLetter = (step) => "CDEFGAB".charAt(step);
var altToAcc = (alt) => !Number.isInteger(alt) ? "" : alt < 0 ? fillStr2("b", -alt) : fillStr2("#", alt);
var accToAlt = (acc) => typeof acc !== "string" ? 0 : acc[0] === "b" ? -acc.length : acc.length;
function note(src) {
  const stringSrc = JSON.stringify(src);
  const cached2 = cache2.get(stringSrc);
  if (cached2) return cached2;
  const value = typeof src === "string" ? parse2(src) : isPitch(src) ? note(pitchName2(src)) : isNamedPitch(src) ? note(src.name) : NoNote;
  if (!value.empty) cache2.set(stringSrc, value);
  return value;
}
var REGEX2 = /^([a-gA-G]?)(#{1,}|b{1,}|x{1,}|)(-?\d+|)\s*(.*)$/;
function tokenizeNote(str) {
  const m = REGEX2.exec(str);
  return m ? [
    m[1].toUpperCase(),
    m[2].replace(/x/g, "##"),
    m[3],
    m[4]
  ] : [
    "",
    "",
    "",
    ""
  ];
}
function coordToNote(noteCoord) {
  return note(pitch(noteCoord));
}
var mod = (n, m) => (n % m + m) % m;
var SEMI = [
  0,
  2,
  4,
  5,
  7,
  9,
  11
];
function parse2(noteName) {
  const tokens = tokenizeNote(noteName);
  if (tokens[0] === "" || tokens[3] !== "") return NoNote;
  const letter = tokens[0];
  const acc = tokens[1];
  const octStr = tokens[2];
  const step = (letter.charCodeAt(0) + 3) % 7;
  const alt = accToAlt(acc);
  const oct = octStr.length ? Number(octStr) || 0 : void 0;
  const coord = coordinates({
    step,
    alt,
    oct
  });
  const name = pitchName2({
    step,
    alt,
    oct
  });
  const pc = letter + acc;
  const chroma = (SEMI[step] + alt + 120) % 12;
  const height = oct === void 0 ? mod(SEMI[step] + alt, 12) - 1188 : SEMI[step] + alt + 12 * (oct + 1);
  const midi = height >= 0 && height <= 127 ? height : null;
  return {
    empty: false,
    acc,
    alt,
    chroma,
    coord,
    freq: oct === void 0 ? null : Math.pow(2, (height - 69) / 12) * 440,
    height,
    letter,
    midi,
    name,
    oct,
    pc,
    step
  };
}
function pitchName2(props) {
  const { step, alt, oct } = props;
  const letter = stepToLetter(step);
  if (!letter) return "";
  const pc = letter + altToAcc(alt);
  return oct || oct === 0 ? pc + oct : pc;
}

// node_modules/@tonaljs/pitch-distance/dist/index.mjs
function transpose(noteName, intervalName) {
  const note$1 = note(noteName);
  const intervalCoord = Array.isArray(intervalName) ? intervalName : interval(intervalName).coord;
  if (note$1.empty || !intervalCoord || intervalCoord.length < 2) return "";
  const noteCoord = note$1.coord;
  const tr = noteCoord.length === 1 ? [noteCoord[0] + intervalCoord[0]] : [noteCoord[0] + intervalCoord[0], noteCoord[1] + intervalCoord[1]];
  return coordToNote(tr).name;
}

// node_modules/@tonaljs/pcset/dist/index.mjs
var EmptyPcset = {
  empty: true,
  name: "",
  setNum: 0,
  chroma: "000000000000",
  normalized: "000000000000",
  intervals: []
};
var setNumToChroma = (num) => Number(num).toString(2).padStart(12, "0");
var chromaToNumber = (chroma) => parseInt(chroma, 2);
var REGEX3 = /^[01]{12}$/;
function isChroma(set) {
  return REGEX3.test(set);
}
var isPcsetNum = (set) => Number.isInteger(set) && set >= 0 && set <= 4095;
var isPcset = (set) => set && isChroma(set.chroma);
var cache3 = { [EmptyPcset.chroma]: EmptyPcset };
function get(src) {
  const chroma = isChroma(src) ? src : isPcsetNum(src) ? setNumToChroma(src) : Array.isArray(src) ? listToChroma(src) : isPcset(src) ? src.chroma : EmptyPcset.chroma;
  return cache3[chroma] = cache3[chroma] || chromaToPcset(chroma);
}
var IVLS = [
  "1P",
  "2m",
  "2M",
  "3m",
  "3M",
  "4P",
  "5d",
  "5P",
  "6m",
  "6M",
  "7m",
  "7M"
];
function chromaToIntervals(chroma) {
  const intervals = [];
  for (let i = 0; i < 12; i++) if (chroma.charAt(i) === "1") intervals.push(IVLS[i]);
  return intervals;
}
function modes(set, normalize = true) {
  const binary = get(set).chroma.split("");
  return compact(binary.map((_, i) => {
    const r = rotate(i, binary);
    return normalize && r[0] === "0" ? null : r.join("");
  }));
}
function rotateChroma(v) {
  return (v << 1 | v >>> 11) & 4095;
}
function chromaToPcset(chroma) {
  const setNum = chromaToNumber(chroma);
  if (setNum === 0) return EmptyPcset;
  let normalizedNum = Infinity;
  let r = setNum;
  for (let i = 0; i < 12; i++) {
    if (r >= 2048 && r < normalizedNum) normalizedNum = r;
    r = rotateChroma(r);
  }
  return {
    empty: false,
    name: "",
    setNum,
    chroma,
    normalized: setNumToChroma(normalizedNum),
    intervals: chromaToIntervals(chroma)
  };
}
function listToChroma(set) {
  if (set.length === 0) return EmptyPcset.chroma;
  let pitch2;
  const binary = [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
  ];
  for (let i = 0; i < set.length; i++) {
    pitch2 = note(set[i]);
    if (pitch2.empty) pitch2 = interval(set[i]);
    if (!pitch2.empty) binary[pitch2.chroma] = 1;
  }
  return binary.join("");
}

// node_modules/@tonaljs/chord-type/dist/index.mjs
var CHORDS = [
  [
    "1P 3M 5P",
    "major",
    "M ^  maj"
  ],
  [
    "1P 3M 5P 7M",
    "major seventh",
    "maj7 \u0394 \u03947 ma7 M7 Maj7 ^7"
  ],
  [
    "1P 3M 5P 7M 9M",
    "major ninth",
    "maj9 \u03949 ma9 M9 Maj9 ^9"
  ],
  [
    "1P 3M 5P 7M 9M 11P",
    "major eleventh",
    "maj11 Maj11 M11 \u039411 ma11 ^11"
  ],
  [
    "1P 3M 5P 7M 9M 13M",
    "major thirteenth",
    "maj13 \u039413 ma13 M13 Maj13 ^13"
  ],
  [
    "1P 3M 5P 6M",
    "sixth",
    "6 add6 add13 M6"
  ],
  [
    "1P 3M 5P 6M 9M",
    "sixth added ninth",
    "6add9 6/9 69 M69"
  ],
  [
    "1P 3M 6m 7M",
    "major seventh flat sixth",
    "M7b6 ^7b6"
  ],
  [
    "1P 3M 5P 7M 11A",
    "major seventh sharp eleventh",
    "maj#4 \u0394#4 \u0394#11 M7#11 ^7#11 maj7#11 maj#11"
  ],
  [
    "1P 3M 5P 7M 9A",
    "major seventh sharp ninth",
    "maj7#9 M7#9 \u0394#9 ^7#9"
  ],
  [
    "1P 3m 5P",
    "minor",
    "m min -"
  ],
  [
    "1P 3m 5P 7m",
    "minor seventh",
    "m7 min7 mi7 -7"
  ],
  [
    "1P 3m 5P 7M",
    "minor/major seventh",
    "mMaj7 m/ma7 m/maj7 mM7 m/M7 -\u03947 m\u0394 -^7 -maj7"
  ],
  [
    "1P 3m 5P 6M",
    "minor sixth",
    "m6 -6"
  ],
  [
    "1P 3m 5P 7m 9M",
    "minor ninth",
    "m9 -9"
  ],
  [
    "1P 3m 5P 7M 9M",
    "minor/major ninth",
    "mM9 mMaj9 -^9"
  ],
  [
    "1P 3m 5P 7m 9M 11P",
    "minor eleventh",
    "m11 -11"
  ],
  [
    "1P 3m 5P 7m 9M 13M",
    "minor thirteenth",
    "m13 -13"
  ],
  [
    "1P 3m 5P 7M 9M 11P",
    "minor/major eleventh",
    "mMaj11 mM11 -^11"
  ],
  [
    "1P 3m 5P 7M 9M 13M",
    "minor/major thirteenth",
    "mMaj13 mM13 -^13"
  ],
  [
    "1P 3m 5P 6m",
    "minor flat sixth",
    "mb6 -b6"
  ],
  [
    "1P 3m 5P 6m 7m",
    "minor seventh flat sixth",
    "m7b6 -7b6"
  ],
  [
    "1P 3m 5P 6m 7m 9M",
    "minor ninth flat sixth",
    "m9b6 -9b6"
  ],
  [
    "1P 3m 5d",
    "diminished",
    "dim \xB0 o"
  ],
  [
    "1P 3m 5d 7d",
    "diminished seventh",
    "dim7 \xB07 o7"
  ],
  [
    "1P 3m 5d 7m",
    "half-diminished",
    "m7b5 \xF8 \xF87 -7b5 h7 h"
  ],
  [
    "1P 3M 5P 7m",
    "dominant seventh",
    "7 dom"
  ],
  [
    "1P 3M 5P 7m 9M",
    "dominant ninth",
    "9"
  ],
  [
    "1P 3M 5P 7m 9M 13M",
    "dominant thirteenth",
    "13"
  ],
  [
    "1P 3M 5P 7m 11A",
    "lydian dominant seventh",
    "7#11 7#4"
  ],
  [
    "1P 3M 5P 7m 9m",
    "dominant flat ninth",
    "7b9"
  ],
  [
    "1P 3M 5P 7m 9A",
    "dominant sharp ninth",
    "7#9"
  ],
  [
    "1P 3M 7m 9m",
    "altered",
    "alt7"
  ],
  [
    "1P 4P 5P",
    "suspended fourth",
    "sus4 sus"
  ],
  [
    "1P 2M 5P",
    "suspended second",
    "sus2"
  ],
  [
    "1P 4P 5P 7m",
    "suspended fourth seventh",
    "7sus4 7sus"
  ],
  [
    "1P 5P 7m 9M 11P",
    "eleventh",
    "11"
  ],
  [
    "1P 4P 5P 7m 9m",
    "suspended fourth flat ninth",
    "7b9sus4 b9sus phryg 7b9sus 7susb9"
  ],
  [
    "1P 5P",
    "fifth",
    "5"
  ],
  [
    "1P 3M 5A",
    "augmented",
    "aug + +5 ^#5"
  ],
  [
    "1P 3m 5A",
    "minor augmented",
    "m#5 -#5 m+"
  ],
  [
    "1P 3M 5A 7M",
    "augmented seventh",
    "maj7#5 maj7+5 +maj7 ^7#5"
  ],
  [
    "1P 3M 5P 7M 9M 11A",
    "major sharp eleventh (lydian)",
    "maj9#11 \u03949#11 ^9#11"
  ],
  [
    "1P 2M 4P 5P",
    "",
    "sus24 sus4add9"
  ],
  [
    "1P 3M 5A 7M 9M",
    "",
    "maj9#5 Maj9#5"
  ],
  [
    "1P 3M 5A 7m",
    "seventh augmented fifth",
    "7#5 +7 7+ 7aug aug7"
  ],
  [
    "1P 3M 5A 7m 9A",
    "",
    "7#5#9 7#9#5 7alt"
  ],
  [
    "1P 3M 5A 7m 9M",
    "",
    "9#5 9+"
  ],
  [
    "1P 3M 5A 7m 9M 11A",
    "",
    "9#5#11"
  ],
  [
    "1P 3M 5A 7m 9m",
    "",
    "7#5b9 7b9#5"
  ],
  [
    "1P 3M 5A 7m 9m 11A",
    "",
    "7#5b9#11"
  ],
  [
    "1P 3M 5A 9A",
    "",
    "+add#9"
  ],
  [
    "1P 3M 5A 9M",
    "",
    "M#5add9 +add9"
  ],
  [
    "1P 3M 5P 6M 11A",
    "",
    "M6#11 6#11"
  ],
  [
    "1P 3M 5P 6M 7M 9M",
    "",
    "M7add13"
  ],
  [
    "1P 3M 5P 6M 9M 11A",
    "",
    "69#11"
  ],
  [
    "1P 3m 5P 6M 9M",
    "",
    "m69 -69"
  ],
  [
    "1P 3M 5P 6m 7m",
    "",
    "7b6"
  ],
  [
    "1P 3M 5P 7M 9A 11A",
    "",
    "maj7#9#11"
  ],
  [
    "1P 3M 5P 7M 9M 11A 13M",
    "",
    "M13#11 maj13#11 M13+4 M13#4 ^13#11"
  ],
  [
    "1P 3M 5P 7M 9m",
    "",
    "M7b9"
  ],
  [
    "1P 3M 5P 7m 11A 13m",
    "",
    "7#11b13"
  ],
  [
    "1P 3M 5P 7m 13M",
    "",
    "7add6 67 7add13"
  ],
  [
    "1P 3M 5P 7m 9A 11A",
    "",
    "7#9#11"
  ],
  [
    "1P 3M 5P 7m 9A 11A 13M",
    "",
    "13#9#11"
  ],
  [
    "1P 3M 5P 7m 9A 11A 13m",
    "",
    "7#9#11b13"
  ],
  [
    "1P 3M 5P 7m 9A 13M",
    "",
    "13#9"
  ],
  [
    "1P 3M 5P 7m 9A 13m",
    "",
    "7#9b13"
  ],
  [
    "1P 3M 5P 7m 9M 11A",
    "",
    "9#11 9+4 9#4"
  ],
  [
    "1P 3M 5P 7m 9M 11A 13M",
    "",
    "13#11 13+4 13#4"
  ],
  [
    "1P 3M 5P 7m 9M 11A 13m",
    "",
    "9#11b13"
  ],
  [
    "1P 3M 5P 7m 9m 11A",
    "",
    "7b9#11"
  ],
  [
    "1P 3M 5P 7m 9m 11A 13M",
    "",
    "13b9#11"
  ],
  [
    "1P 3M 5P 7m 9m 11A 13m",
    "",
    "7b9b13#11 7b9#11b13"
  ],
  [
    "1P 3M 5P 7m 9m 13M",
    "",
    "13b9"
  ],
  [
    "1P 3M 5P 7m 9m 13m",
    "",
    "7b9b13"
  ],
  [
    "1P 3M 5P 7m 9m 9A",
    "",
    "7b9#9"
  ],
  [
    "1P 3M 5P 9M",
    "",
    "Madd9 2 add9 add2"
  ],
  [
    "1P 3M 4P 5P",
    "",
    "Madd4 add4"
  ],
  [
    "1P 3M 4P 5P 7m",
    "",
    "7susadd3 7sus4add3"
  ],
  [
    "1P 3M 5P 9m",
    "",
    "Maddb9"
  ],
  [
    "1P 3M 5d",
    "",
    "Mb5"
  ],
  [
    "1P 3M 5d 6M 7m 9M",
    "",
    "13b5"
  ],
  [
    "1P 3M 5d 7M",
    "",
    "M7b5 maj7b5 ^7b5"
  ],
  [
    "1P 3M 5d 7M 9M",
    "",
    "M9b5"
  ],
  [
    "1P 3M 5d 7m",
    "",
    "7b5"
  ],
  [
    "1P 3M 5d 7m 9M",
    "",
    "9b5"
  ],
  [
    "1P 3M 7m",
    "",
    "7no5"
  ],
  [
    "1P 3M 7m 13m",
    "",
    "7b13"
  ],
  [
    "1P 3M 7m 9M",
    "",
    "9no5"
  ],
  [
    "1P 3M 7m 9M 13M",
    "",
    "13no5"
  ],
  [
    "1P 3M 7m 9M 13m",
    "",
    "9b13"
  ],
  [
    "1P 3m 4P 5P",
    "",
    "madd4 -add4"
  ],
  [
    "1P 3m 5P 6m 7M",
    "",
    "mMaj7b6"
  ],
  [
    "1P 3m 5P 6m 7M 9M",
    "",
    "mMaj9b6"
  ],
  [
    "1P 3m 5P 7m 11P",
    "",
    "m7add11 m7add4"
  ],
  [
    "1P 3m 5P 9M",
    "",
    "madd9 madd2 -add9 -add2"
  ],
  [
    "1P 3m 5d 6M 7M",
    "",
    "o7M7"
  ],
  [
    "1P 3m 5d 7M",
    "",
    "oM7 o^7"
  ],
  [
    "1P 3m 6m 7M",
    "",
    "mb6M7"
  ],
  [
    "1P 3m 6m 7m",
    "",
    "m7#5"
  ],
  [
    "1P 3m 6m 7m 9M",
    "",
    "m9#5"
  ],
  [
    "1P 3m 5A 7m 9M 11P",
    "",
    "m11A"
  ],
  [
    "1P 3m 6m 9m",
    "",
    "mb6b9"
  ],
  [
    "1P 3m 5d 7m 9M",
    "",
    "m9b5 h9 \xF89"
  ],
  [
    "1P 4P 5A 7M",
    "",
    "M7#5sus4"
  ],
  [
    "1P 4P 5A 7M 9M",
    "",
    "M9#5sus4"
  ],
  [
    "1P 4P 5A 7m",
    "",
    "7#5sus4"
  ],
  [
    "1P 4P 5P 7M",
    "",
    "M7sus4"
  ],
  [
    "1P 4P 5P 7M 9M",
    "",
    "M9sus4"
  ],
  [
    "1P 4P 5P 7m 9M",
    "",
    "9sus4 9sus"
  ],
  [
    "1P 4P 5P 7m 9M 13M",
    "",
    "13sus4 13sus"
  ],
  [
    "1P 4P 5P 7m 9m 13m",
    "",
    "7sus4b9b13 7b9b13sus4 7susb9b13"
  ],
  [
    "1P 4P 7m 10m",
    "",
    "quartal 4"
  ],
  [
    "1P 5P 7m 9m 11P",
    "",
    "11b9"
  ]
];
var NoChordType = {
  ...EmptyPcset,
  name: "",
  quality: "Unknown",
  family: "",
  complexity: 0,
  intervals: [],
  aliases: []
};
var dictionary = [];
var index = /* @__PURE__ */ Object.create(null);
function get2(type) {
  return index[type] || NoChordType;
}
function all() {
  return dictionary.slice();
}
function add(intervals, aliases, fullName) {
  const quality = getQuality(intervals);
  const chord = {
    ...get(intervals),
    name: fullName || "",
    quality,
    family: family(intervals),
    complexity: complexity(intervals),
    intervals,
    aliases
  };
  dictionary.push(chord);
  if (chord.name) index[chord.name] = chord;
  index[chord.setNum] = chord;
  index[chord.chroma] = chord;
  chord.aliases.forEach((alias) => addAlias(chord, alias));
}
function addAlias(chord, alias) {
  index[alias] = chord;
}
function getQuality(intervals) {
  const has = (interval2) => intervals.indexOf(interval2) !== -1;
  return has("5A") ? "Augmented" : has("3M") ? "Major" : has("5d") ? "Diminished" : has("3m") ? "Minor" : "Unknown";
}
function family(intervals) {
  if (!Array.isArray(intervals) || !intervals.length) return "";
  const find = (...nums) => intervals.find((ivl) => nums.includes(parseInt(ivl, 10)));
  const third = find(3, 10)?.slice(-1);
  const fifth = find(5)?.slice(-1);
  const seventh = find(7)?.slice(-1);
  if (third === "M") return seventh === "m" ? "dominant" : fifth === "A" ? "augmented" : "major";
  if (third === "m") return fifth !== "d" ? "minor" : seventh === "m" ? "half-diminished" : "diminished";
  if (find(2, 4, 11)) return "suspended";
  if (seventh === "m") return "dominant";
  if (seventh === "M") return "major";
  if (fifth === "d") return "diminished";
  if (fifth === "A") return "augmented";
  return "power";
}
function complexity(intervals) {
  if (!Array.isArray(intervals)) return 0;
  const ivls = intervals.map((name) => interval(name)).filter((i) => !i.empty);
  return Math.max(0, new Set(ivls.map((i) => i.chroma)).size - 3) + 2 * outsideMajorScale([...new Set(ivls.map((i) => i.coord[0]))]);
}
function outsideMajorScale(fifths) {
  const inside = fifths.map((low) => fifths.filter((f) => f >= low && f <= low + 6).length);
  return fifths.length - Math.max(0, ...inside);
}
CHORDS.forEach(([ivls, fullName, names]) => add(ivls.split(" "), names.split(" "), fullName));
dictionary.sort((a, b) => a.setNum - b.setNum);

// node_modules/@tonaljs/chord-detect/dist/index.mjs
var namedSet = (notes) => {
  const pcToName = notes.reduce((record, n) => {
    const chroma = note(n).chroma;
    if (chroma !== void 0) record[chroma] = record[chroma] || note(n).name;
    return record;
  }, {});
  return (chroma) => pcToName[chroma];
};
var simpleIntervals = (chordType) => chordType.intervals.map((name) => {
  const ivl = interval(name);
  return `${(ivl.simple - 1) % 7 + 1}${ivl.q}`;
});
var isUnusual = (chordType) => {
  const ivls = simpleIntervals(chordType);
  const has = (ivl) => ivls.includes(ivl);
  const third = has("3M") || has("3m");
  const seventh = has("7M") || has("7m");
  const alteredFifth = has("5d") && (has("3m") || seventh) || has("5A") && !has("3m");
  const dominant = has("3M") && has("7m");
  return !has("5P") && !alteredFifth && !dominant || (has("5P") || has("5d")) && has("3m") && has("6m") || third && !seventh && has("6M") && has("4P") || has("5d") && has("6M") && has("7M");
};
function detect(source, options = {}) {
  if (!Array.isArray(source)) return [];
  const valid = source.map((n) => note(n)).filter((n) => !n.empty);
  if (valid.length === 0) return [];
  const lowest = valid.every((n) => n.oct !== void 0) ? valid.reduce((low, n, i) => n.height < valid[low].height ? i : low, 0) : 0;
  return findMatches([valid[lowest], ...valid.filter((_, i) => i !== lowest)].map((n) => n.pc), 1, options).filter((chord) => chord.weight).sort((a, b) => b.weight - a.weight).map((chord) => chord.name);
}
var BITMASK = {
  anyThirds: 384,
  perfectFifth: 16,
  nonPerfectFifths: 40,
  anySeventh: 3
};
var testChromaNumber = (bitmask) => (chromaNumber) => Boolean(chromaNumber & bitmask);
var hasAnyThird = testChromaNumber(BITMASK.anyThirds);
var hasPerfectFifth = testChromaNumber(BITMASK.perfectFifth);
var hasAnySeventh = testChromaNumber(BITMASK.anySeventh);
var hasNonPerfectFifth = testChromaNumber(BITMASK.nonPerfectFifths);
function hasAnyThirdAndPerfectFifthAndAnySeventh(chordType) {
  const chromaNumber = parseInt(chordType.chroma, 2);
  return hasAnyThird(chromaNumber) && hasPerfectFifth(chromaNumber) && hasAnySeventh(chromaNumber);
}
function withPerfectFifth(chroma) {
  const chromaNumber = parseInt(chroma, 2);
  return hasNonPerfectFifth(chromaNumber) ? chroma : (chromaNumber | 16).toString(2);
}
function addPerfectFifth(chroma) {
  return (parseInt(chroma, 2) | 16).toString(2);
}
var NO_FIFTH = 0.4;
var COMPOSED_ONE = 0.6;
var COMPOSED_MORE = 0.45;
function isRootless(chordType) {
  const ivls = simpleIntervals(chordType);
  const has = (ivl) => ivls.includes(ivl);
  const seventh = has("7M") || has("7m");
  return has("7d") || has("5A") || has("6M") && !seventh;
}
var TENSIONS = [
  [1, "b9"],
  [2, "9"],
  [3, "#9"],
  [5, "11"],
  [6, "#11"],
  [8, "b13"],
  [9, "13"]
];
var NATURAL = [
  "9",
  "11",
  "13"
];
var DEGREE = {
  1: [9, false],
  2: [9, true],
  3: [9, false],
  5: [11, true],
  6: [11, false],
  8: [13, false],
  9: [13, true]
};
function isComposable(chordType) {
  if (chordType.aliases.some((alias) => alias.includes("add"))) return false;
  const ivls = simpleIntervals(chordType);
  const has = (ivl) => ivls.includes(ivl);
  const third = has("3M") || has("3m") || has("4P") || has("2M");
  const seventh = has("7M") || has("7m") || has("7d") || has("6M");
  return third && seventh && !isUnusual(chordType);
}
function composedName(mode, isExcluded) {
  const notes = parseInt(mode, 2);
  const size = (chordType) => chordType.chroma.split("1").length - 1;
  let best;
  for (const chordType of all()) {
    if (isExcluded(chordType) || !isComposable(chordType)) continue;
    const chroma = parseInt(chordType.chroma, 2);
    if ((chroma & notes) !== chroma || chroma === notes) continue;
    const tensions = tensionsOver(notes, chordType);
    if (tensions === void 0) continue;
    const candidate = {
      name: written(chordType.aliases[0], tensions),
      size: size(chordType),
      natural: tensions.natural.length,
      tensions: tensions.all.length,
      rootless: isRootless(chordType)
    };
    if (!best || candidate.size > best.size || candidate.size === best.size && candidate.natural < best.natural) best = candidate;
  }
  return best && {
    name: best.name,
    tensions: best.tensions,
    rootless: best.rootless
  };
}
function written(alias, tensions) {
  const runOn = alias + tensions.altered.join("");
  if (Array.from({ length: runOn.length - alias.length }, (_, i) => runOn.slice(0, alias.length + i + 1)).some((prefix) => !get2(prefix).empty)) return `${alias}(${tensions.all.join(",")})`;
  return runOn + (tensions.natural.length ? `(${tensions.natural.join(",")})` : "");
}
function tensionsOver(notes, base) {
  const chroma = parseInt(base.chroma, 2);
  const altered = [];
  const natural = [];
  const tensions = [];
  const degrees = base.intervals.map((ivl) => interval(ivl)).filter((ivl) => ivl.num >= 9).map((ivl) => DEGREE[ivl.chroma]).filter((degree) => degree !== void 0);
  for (let semitones = 1; semitones < 12; semitones++) {
    const bit = 1 << 11 - semitones;
    if (!(notes & bit) || chroma & bit) continue;
    const tension = TENSIONS.find(([st]) => st === semitones);
    if (!tension) return void 0;
    degrees.push(DEGREE[semitones]);
    (NATURAL.includes(tension[1]) ? natural : altered).push(tension[1]);
    tensions.push(tension[1]);
  }
  if (degrees.some(([degree, isNatural]) => isNatural && degrees.some(([d, n]) => d === degree && !n))) return void 0;
  return {
    altered,
    natural,
    all: tensions
  };
}
function findMatches(notes, weight, options) {
  const tonic = notes[0];
  const tonicChroma = note(tonic).chroma;
  const noteName = namedSet(notes);
  const allModes = modes(notes, false);
  const exclude = options.exclude ?? [];
  const isExcluded = (chordType) => exclude.some((t) => t === chordType.name || chordType.aliases.includes(t));
  const found = [];
  const add2 = (chordTypes, index2, readingWeight, suffix = "") => {
    const baseNote = noteName(index2);
    const spelled = (chordType) => chordType.intervals.filter((ivl) => notes.includes(transpose(baseNote, ivl))).length;
    chordTypes.sort((a, b) => spelled(b) - spelled(a));
    const rarity = chordTypes.every(isUnusual) ? 0.1 : 1;
    chordTypes.forEach((chordType) => {
      const chordName = chordType.aliases[0] + suffix;
      if (index2 !== tonicChroma) found.push({
        weight: 0.5 * rarity * readingWeight,
        name: `${baseNote}${chordName}/${tonic}`
      });
      else found.push({
        weight: rarity * readingWeight,
        name: `${baseNote}${chordName}`
      });
    });
  };
  allModes.forEach((mode, index2) => {
    const modeWithPerfectFifth = options.assumePerfectFifth && withPerfectFifth(mode);
    const chordTypes = all().filter((chordType) => {
      if (isExcluded(chordType)) return false;
      if (options.assumePerfectFifth && hasAnyThirdAndPerfectFifthAndAnySeventh(chordType)) return chordType.chroma === modeWithPerfectFifth;
      return chordType.chroma === mode;
    });
    add2(chordTypes, index2, weight);
    let withoutFifthCount = 0;
    if (options.missingFifth !== false && !options.assumePerfectFifth && chordTypes.length === 0) {
      const fifth = addPerfectFifth(mode);
      const withoutFifth = all().filter((chordType) => !isExcluded(chordType) && hasAnyThirdAndPerfectFifthAndAnySeventh(chordType) && chordType.chroma === fifth);
      add2(withoutFifth, index2, NO_FIFTH * weight, "no5");
      withoutFifthCount = withoutFifth.length;
    }
    if (options.compose !== false && index2 === tonicChroma && chordTypes.length === 0 && withoutFifthCount === 0) {
      const composed = composedName(mode, isExcluded);
      if (composed) {
        const reading = composed.tensions === 1 && !composed.rootless ? COMPOSED_ONE : COMPOSED_MORE;
        found.push({
          weight: reading * weight,
          name: `${tonic}${composed.name}`
        });
      }
    }
  });
  return found;
}
export {
  detect
};
