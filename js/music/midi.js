/** Reads standard MIDI files. midi-file decodes the bytes; this file turns the events into songs. */
import { parseMidi } from "../../vendor/midi-file/midi-file.js";
import { skyline, markPhrases } from "./melody.js";

const DRUM_CHANNEL = 9;
const HEADER_ID = 0x4d546864; // "MThd"
const TRACK_ID = 0x4d54726b; // "MTrk"

/**
 * Keeps the header and track chunks, dropping anything else, which the MIDI standard says to skip
 * and midi-file rejects.
 */
function onlyTracks(buffer) {
  const view = new DataView(buffer);
  const kept = [];
  for (let at = 0; at + 8 <= buffer.byteLength;) {
    const id = view.getUint32(at);
    const end = Math.min(at + 8 + view.getUint32(at + 4), buffer.byteLength);
    if (id === HEADER_ID || id === TRACK_ID) kept.push(new Uint8Array(buffer, at, end - at));
    at = end;
  }
  const bytes = new Uint8Array(kept.reduce((total, chunk) => total + chunk.length, 0));
  kept.reduce((at, chunk) => (bytes.set(chunk, at), at + chunk.length), 0);
  return bytes;
}

function readBytes(buffer) {
  if (buffer.byteLength < 14 || new DataView(buffer).getUint32(0) !== HEADER_ID) {
    throw Error("This is not a MIDI file.");
  }
  try {
    return parseMidi(onlyTracks(buffer));
  } catch {
    throw Error("This MIDI file is damaged and could not be read.");
  }
}

/** One track's notes, filed under their channel and timed in ticks. Fills in the header as it goes. */
function readTrack(events, header) {
  const track = { name: "", channels: {} };
  const sounding = {};
  let time = 0;
  for (const event of events) {
    time += event.deltaTime;
    const key = event.channel + ":" + event.noteNumber;

    if (event.type === "trackName") {
      track.name = event.text;
    } else if (event.type === "setTempo") {
      header.bpm ||= Math.round(6e7 / event.microsecondsPerBeat);
    } else if (event.type === "timeSignature") {
      header.time ||= [event.numerator, event.denominator];
    } else if (event.type === "keySignature") {
      header.flats = event.key < 0;
    } else if (event.type === "noteOn") {
      sounding[key] = time;
    } else if (event.type === "noteOff" && sounding[key] !== undefined) {
      // midi-file reports a note-on with no velocity as a note-off.
      if (event.channel !== DRUM_CHANNEL) {
        (track.channels[event.channel] ??= []).push({ t: sounding[key], e: time, m: event.noteNumber });
      }
      delete sounding[key];
    }
  }
  return track;
}

/** Ticks to quarter notes, snapped to the nearest sixteenth or triplet. */
function quantise(ticks, ticksPerQuarter) {
  const quarters = ticks / ticksPerQuarter;
  const sixteenth = Math.round(quarters * 4) / 4;
  const triplet = Math.round(quarters * 3) / 3;
  return Math.abs(quarters - sixteenth) <= Math.abs(quarters - triplet) + 0.02 ? sixteenth : triplet;
}

/** One part for each channel used in a track. */
function partsFromTrack(track, ticksPerQuarter) {
  return Object.values(track.channels).map((notes) => ({
    name: track.name.trim(),
    events: notes.map((note) => {
      const start = quantise(note.t, ticksPerQuarter);
      const end = quantise(note.e, ticksPerQuarter);
      return { m: note.m, t: start, d: Math.max(0.25, end - start) };
    }),
  }));
}

const averagePitch = (part) => part.events.reduce((total, note) => total + note.m, 0) / part.events.length;

/** Most likely melody first: parts with more than a few notes, then the highest. */
const byLikelyMelody = (a, b) =>
  (b.events.length > 7) - (a.events.length > 7) || averagePitch(b) - averagePitch(a);

/**
 * Parses a MIDI file.
 *
 * @param {ArrayBuffer} buffer
 * @returns {object[]} one song per track and channel, the likely melody first
 * @throws {Error} with a message for the user
 */
export function parseMIDI(buffer) {
  const { header: file, tracks } = readBytes(buffer);
  if (file.framesPerSecond) throw Error("This MIDI file uses film timing, which is not supported.");

  // Tempo, time and key are usually in the first track but apply to every part.
  const header = { time: null, bpm: 0, flats: false };
  const parts = tracks.flatMap((events) => partsFromTrack(readTrack(events, header), file.ticksPerBeat));
  if (!parts.length) throw Error("No notes found in that MIDI file.");

  const time = header.time || [4, 4];
  // Unnamed parts are numbered by their place in the file, so number them before sorting.
  const named = parts.map((part, i) => ({ ...part, name: part.name || "Part " + (i + 1) }));
  return named.sort(byLikelyMelody).map((part) =>
    markPhrases({
      title: "Untitled",
      credit: "",
      time,
      pick: 0,
      bpm: header.bpm,
      flats: header.flats,
      part: part.name,
      notes: skyline(part.events),
    }),
  );
}
