/** Reads MusicXML, plain (.musicxml, .xml) or zipped (.mxl). Needs a browser for DOMParser. */
import { unzipSync } from "../../vendor/fflate/fflate.js";
import { skyline, markPhrases } from "./melody.js";

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** The text of the first match inside an element, or undefined. */
const textOf = (element, selector) => element.querySelector(selector)?.textContent.trim();

function readPartNames(doc) {
  const names = {};
  doc.querySelectorAll("score-part").forEach((part) => {
    names[part.id] = textOf(part, "part-name") || part.id;
  });
  return names;
}

function readDetails(doc) {
  const tempo = doc.querySelector("sound[tempo]")?.getAttribute("tempo") || 0;
  return {
    title: textOf(doc, "work-title") || textOf(doc, "movement-title") || "Untitled",
    credit: textOf(doc, "creator[type=composer]") || textOf(doc, "creator") || "",
    bpm: Math.round(Number(tempo)),
  };
}

/** Takes in an <attributes> element, which may change any of these part way through. */
function readAttributes(element, part) {
  part.divisions = Number(textOf(element, "divisions")) || part.divisions;
  part.fifths = Number(textOf(element, "fifths") ?? part.fifths);
  part.transpose = Number(textOf(element, "transpose > chromatic") ?? part.transpose);
  if (!part.time && textOf(element, "beats")) {
    part.time = [parseInt(textOf(element, "beats")), Number(textOf(element, "beat-type"))];
  }
}

/** Adds one pitched <note> to its staff, joining it to an earlier one if they are tied. */
function addPitchedNote(element, start, duration, part) {
  const step = textOf(element, "pitch > step");
  if (!step) return; // a rest
  const staff = textOf(element, "staff") || "1";
  const octave = Number(textOf(element, "octave"));
  const alter = Math.round(Number(textOf(element, "alter") || 0));
  const midi = 12 * (octave + 1) + SEMITONES[step] + alter + part.transpose;

  const id = staff + ":" + midi;
  const ties = [...element.querySelectorAll("tie")].map((tie) => tie.getAttribute("type"));
  if (ties.includes("stop") && part.openTies[id]) {
    part.openTies[id].d += duration;
  } else {
    const note = { t: start, d: duration, m: midi };
    part.openTies[id] = note;
    (part.staves[staff] ??= []).push(note);
  }
  if (!ties.includes("start")) delete part.openTies[id];
}

/** Reads a measure starting at time `start`, and returns the time it ends. */
function readMeasure(measure, start, part) {
  let now = start;
  let end = start;
  for (const element of measure.children) {
    const duration = () => (Number(textOf(element, "duration")) || 0) / part.divisions;
    if (element.tagName === "attributes") {
      readAttributes(element, part);
    } else if (element.tagName === "backup") {
      now -= duration();
    } else if (element.tagName === "forward") {
      now += duration();
    } else if (element.tagName === "note" && !element.querySelector("grace")) {
      const length = duration();
      // A chord note starts with the note before it and does not move time on.
      const chord = element.querySelector("chord");
      addPitchedNote(element, chord ? now - length : now, length, part);
      if (!chord) now += length;
    }
    end = Math.max(end, now);
  }
  return end;
}

/** Collects the notes of one <part>, grouped by staff. */
function readPart(element) {
  const part = {
    divisions: 1, // duration units per quarter note
    time: null,
    fifths: 0, // key signature; negative means flats
    transpose: 0, // semitones from written to sounding pitch
    pick: 0,
    staves: {},
    openTies: {},
  };
  let time = 0;
  const measures = [...element.children].filter((child) => child.tagName === "measure");
  measures.forEach((measure, index) => {
    const start = time;
    time = readMeasure(measure, start, part);
    if (index === 0) {
      const beats = part.time || [4, 4];
      const fullBar = (4 * beats[0]) / beats[1];
      if (time - start < fullBar - 0.01) part.pick = time - start;
    }
  });
  part.time ??= [4, 4];
  return part;
}

/** One song for each staff that has notes. */
function songsFromPart(part, name, details) {
  const staffNumbers = Object.keys(part.staves).sort();
  const twoHands = staffNumbers.length > 1;
  return staffNumbers.map((staff) => {
    const hand = staff === "1" ? ", right hand" : ", left hand";
    return {
      ...details,
      time: part.time,
      pick: part.pick,
      flats: part.fifths < 0,
      part: name + (twoHands ? hand : ""),
      notes: skyline(part.staves[staff]),
    };
  });
}

/**
 * Parses an uncompressed MusicXML score.
 *
 * @param {string} text
 * @returns {object[]} one song per part and staff
 * @throws {Error} with a message for the user
 */
export function parseMusicXML(text) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.querySelector("parsererror") || !doc.querySelector("part")) {
    throw Error("This MusicXML file could not be read.");
  }
  const names = readPartNames(doc);
  const details = readDetails(doc);
  const songs = [...doc.querySelectorAll("part")].flatMap((element) =>
    songsFromPart(readPart(element), names[element.id], details),
  );
  if (!songs.length) throw Error("No notes found in that file.");
  return songs.map(markPhrases);
}

const LARGEST_SCORE = 20e6; // bytes, unpacked

/**
 * Takes the score out of a compressed .mxl file.
 *
 * @param {ArrayBuffer} buffer
 * @returns {Promise<string>} the MusicXML text
 */
export async function unzipMXL(buffer) {
  let files;
  try {
    // A small file can hide a huge one, so anything too large to be a score is left packed.
    files = unzipSync(new Uint8Array(buffer), { filter: (file) => file.originalSize < LARGEST_SCORE });
  } catch {
    throw Error("This .mxl file could not be opened.");
  }
  const text = (data) => new TextDecoder().decode(data);
  // META-INF/container.xml names the score; fall back to the first XML file.
  const container = files["META-INF/container.xml"];
  const path = container && text(container).match(/full-path="([^"]+)"/)?.[1];
  const isScore = (name) => /\.(musicxml|xml)$/i.test(name) && !/META-INF/.test(name);
  const score = files[path] || files[Object.keys(files).find(isScore)];
  if (!score) throw Error("No score found inside that .mxl file.");
  return text(score);
}
