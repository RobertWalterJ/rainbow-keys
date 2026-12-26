/** Reads a tune written in ABC notation (https://abcnotation.com). */

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTALS = { "^": 1, "^^": 2, _: -1, __: -2, "=": 0 };
// How much each note of a tuplet is shortened or stretched, by the number in "(3".
const TUPLET_RATIOS = { 2: 1.5, 3: 2 / 3, 4: 0.75, 6: 1 / 3 };

const ACCIDENTAL = String.raw`\^\^|\^|__|_|=`;
const LENGTH = String.raw`\d*\/*\d*`;

/** Everything that can appear in a line of music. Order matters: the first match wins. */
const TOKEN = new RegExp(
  [
    String.raw`"[^"]*"`, // chord symbol or annotation (ignored)
    String.raw`![^!]*!`, // decoration (ignored)
    String.raw`\{[^}]*\}`, // grace notes (ignored)
    String.raw`\[[A-Za-z]:[^\]]*\]`, // inline field (ignored)
    String.raw`\((?<tuplet>\d)(?::\d*)*`,
    String.raw`(?<barline>\|:|:\||::|\|\]|\|\||\[\||\|)`,
    String.raw`\[?(?<ending>[12])(?=[^\d\/])`,
    String.raw`\[(?<chord>[^\]]+)\](?<chordLength>${LENGTH})`,
    String.raw`(?<accidental>${ACCIDENTAL})?(?<letter>[A-Ga-g])(?<octave>[,']*)(?<length>${LENGTH})`,
    String.raw`[zx](?<restLength>${LENGTH})`,
    String.raw`(?<tie>-)`,
    String.raw`(?<broken>[<>])`,
  ].join("|"),
  "g",
);

const CHORD_NOTE = new RegExp(`(${ACCIDENTAL})?([A-Ga-g])([,']*)(${LENGTH})`, "g");

/** "2", "/", "3/2" and so on, as a multiple of the unit note length. */
function lengthValue(text) {
  if (!text) return 1;
  const [, top, slashes, bottom] = text.match(/^(\d*)(\/*)(\d*)$/);
  const multiple = Number(top) || 1;
  if (!slashes) return multiple;
  return multiple / (bottom ? Number(bottom) : 2 ** slashes.length);
}

/** The sharps (+1) or flats (-1) of a K: field, by note letter. */
function keySignature(value) {
  const match = value.trim().match(/^([A-G])([#b]?)\s*(m(?!aj|ix)|min|dor|mix|phr|lyd|loc|maj)?/i);
  if (!match) return {};
  const [, tonic, sign, mode = ""] = match;

  // Position on the circle of fifths: positive counts sharps, negative counts flats.
  const major = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 }[tonic.toUpperCase()];
  const shift = sign === "#" ? 7 : sign === "b" ? -7 : 0;
  const modeShift = { m: -3, min: -3, dor: -2, mix: -1, phr: -4, lyd: 1, loc: -5 }[mode.toLowerCase()] || 0;
  const fifths = major + shift + modeShift;

  const order = fifths > 0 ? "FCGDAEB" : "BEADGCF";
  const signature = {};
  for (const letter of [...order].slice(0, Math.abs(fifths))) signature[letter] = Math.sign(fifths);
  return signature;
}

/** A time signature such as [6, 8] from an M: field, or null. */
function meter(value) {
  const text = value.trim();
  if (text === "C") return [4, 4];
  if (text === "C|") return [2, 2];
  const match = value.match(/(\d+)\/(\d+)/);
  return match ? [Number(match[1]), Number(match[2])] : null;
}

/** Quarter notes per minute from a Q: field such as "1/4=120" or "90". */
function tempo(value) {
  const match = value.match(/(?:(\d+)\/(\d+)\s*=\s*)?(\d+)\s*$/);
  if (!match) return 0;
  const [, top, bottom, perMinute] = match;
  return Math.round(perMinute * (top ? (4 * top) / bottom : 1));
}

/** Reads the header fields and collects the lines of music of the first voice. */
function readFields(text) {
  const tune = {
    song: { title: "Untitled", credit: "", time: [4, 4], bpm: 0, notes: [], pick: 0 },
    unit: null, // default note length, in quarter notes
    key: {},
    body: [],
    hasKey: false, // the K: field ends the header
  };
  let tempoText = "";
  let voice = null;
  let firstVoice = null;

  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.replace(/%.*$/, "").trimEnd();
    const field = line.match(/^([A-Za-z]):\s*(.*)$/);

    if (!field) {
      if (tune.hasKey && line.trim() && voice === firstVoice) {
        tune.body.push(line.replace(/^\[V:[^\]]*\]/, ""));
      }
      continue;
    }

    const [, name, value] = field;
    if (name === "X" && tune.hasKey) break; // only the first tune
    if (name === "T" && tune.song.title === "Untitled") {
      tune.song.title = value.trim();
    } else if (name === "C") {
      tune.song.credit = value.trim();
    } else if (name === "M") {
      const time = meter(value);
      if (time && !tune.hasKey) tune.song.time = time;
    } else if (name === "L") {
      const fraction = value.match(/(\d+)\/(\d+)/);
      if (fraction) tune.unit = (4 * fraction[1]) / fraction[2];
    } else if (name === "Q") {
      tempoText = value;
    } else if (name === "V") {
      voice = value.split(/\s/)[0];
      firstVoice ??= voice;
    } else if (name === "K") {
      if (!tune.hasKey) tune.key = keySignature(value);
      tune.hasKey = true;
    }
  }

  tune.song.bpm = tempo(tempoText);
  return tune;
}

/** Plays through the lines of music and returns the notes, filling in song.pick on the way. */
function readNotes(body, song, unit, key) {
  const notes = [];
  let barAccidentals = {}; // accidentals written so far in this bar, by letter and octave
  let repeatStart = 0;
  let firstEnding = null; // where a "1." ending began
  let tied = false;
  let tuplet = null;
  let broken = 1; // length factor carried over to the next note by > or <
  let newPhrase = true;
  let pickupChecked = false;

  /** If the music before the first bar line is short of a full bar, it is a pickup. */
  const checkPickup = () => {
    if (pickupChecked || !notes.length) return;
    pickupChecked = true;
    const fullBar = (4 * song.time[0]) / song.time[1];
    const soFar = notes.reduce((total, note) => total + note.d, 0);
    if (soFar < fullBar - 0.01) song.pick = soFar;
  };

  const addNote = (midi, units) => {
    let duration = units;
    duration *= unit * broken;
    broken = 1;
    if (tuplet) {
      duration *= tuplet.ratio;
      if (!--tuplet.left) tuplet = null;
    }
    const last = notes[notes.length - 1];
    if (tied && last && last.m === midi) {
      last.d += duration;
    } else {
      notes.push({ m: midi, d: duration, p: newPhrase });
      newPhrase = false;
    }
    tied = false;
  };

  const midiNumber = (accidental, letter, octaveMarks) => {
    const upper = letter.toUpperCase();
    const ups = octaveMarks.split("'").length - 1;
    const downs = octaveMarks.split(",").length - 1;
    const octave = (letter === upper ? 0 : 1) + ups - downs;
    const id = upper + octave;
    if (accidental) barAccidentals[id] = ACCIDENTALS[accidental];
    const alter = barAccidentals[id] ?? key[upper] ?? 0;
    return 60 + SEMITONES[upper] + 12 * octave + alter;
  };

  const barLine = (mark) => {
    checkPickup();
    barAccidentals = {};
    if (mark === ":|" || mark === "::") {
      const repeated = notes.slice(repeatStart, firstEnding ?? notes.length);
      notes.push(...repeated.map((note) => ({ ...note })));
      firstEnding = null;
      repeatStart = notes.length;
    }
    if (mark === "|:") repeatStart = notes.length;
  };

  // Only one line of melody is kept, so a chord becomes its top note.
  const chord = (inside, outerLength) => {
    let top = null;
    let topLength = "";
    for (const [, accidental, letter, octaveMarks, length] of inside.matchAll(CHORD_NOTE)) {
      const midi = midiNumber(accidental, letter, octaveMarks);
      if (top === null || midi > top) {
        top = midi;
        topLength = length;
      }
    }
    if (top !== null) addNote(top, lengthValue(outerLength) * lengthValue(topLength));
  };

  // "A>B" lengthens the first note and shortens the second; "<" does the reverse.
  const brokenRhythm = (mark) => {
    const last = notes[notes.length - 1];
    if (!last) return;
    const longFirst = mark === ">";
    last.d *= longFirst ? 1.5 : 0.5;
    broken = longFirst ? 0.5 : 1.5;
  };

  for (const line of body) {
    newPhrase = true;
    for (const { groups } of line.matchAll(TOKEN)) {
      if (groups.barline) {
        barLine(groups.barline);
      } else if (groups.ending) {
        if (groups.ending === "1") firstEnding = notes.length;
      } else if (groups.tuplet) {
        tuplet = { left: Number(groups.tuplet), ratio: TUPLET_RATIOS[groups.tuplet] || 1 };
      } else if (groups.chord) {
        chord(groups.chord, groups.chordLength);
      } else if (groups.letter) {
        const midi = midiNumber(groups.accidental, groups.letter, groups.octave);
        addNote(midi, lengthValue(groups.length));
      } else if (groups.restLength !== undefined) {
        addNote(null, lengthValue(groups.restLength));
      } else if (groups.tie) {
        tied = true;
      } else if (groups.broken) {
        brokenRhythm(groups.broken);
      }
    }
  }
  return notes;
}

/**
 * Parses the first tune in an ABC text.
 *
 * @param {string} text
 * @returns {object} song: {title, credit, time, bpm, pick, flats, notes}
 * @throws {Error} with a message for the user if there is no key line or no notes
 */
export function parseABC(text) {
  const { song, unit, key, body, hasKey } = readFields(text);
  if (!hasKey) {
    throw Error("This does not look like ABC music. It needs a line starting with K: for the key.");
  }
  // ABC's rule for a missing L: field.
  const defaultUnit = song.time[0] / song.time[1] < 0.75 ? 0.25 : 0.5;
  song.flats = Object.values(key).includes(-1);

  const notes = readNotes(body, song, unit ?? defaultUnit, key);
  if (!notes.some((note) => note.m !== null)) throw Error("No notes found in that ABC text.");
  song.notes = notes;
  return song;
}
