/** Reads standard MIDI files. */
import { skyline, markPhrases } from "./melody.js";

const DRUM_CHANNEL = 9;

/** Reads a buffer from front to back. */
function cursor(buffer) {
  const view = new DataView(buffer);
  let position = 0;
  const byte = () => view.getUint8(position++);
  return {
    view,
    byte,
    get position() {
      return position;
    },
    set position(value) {
      position = value;
    },
    peek: () => view.getUint8(position),
    uint16() {
      const value = view.getUint16(position);
      position += 2;
      return value;
    },
    uint32() {
      const value = view.getUint32(position);
      position += 4;
      return value;
    },
    text(length) {
      let text = "";
      for (let i = 0; i < length; i++) text += String.fromCharCode(byte());
      return text;
    },
    /** A MIDI variable-length number: seven bits per byte, high bit set on all but the last. */
    variable() {
      let value = 0;
      let next;
      do {
        next = byte();
        value = (value << 7) | (next & 127);
      } while (next & 128);
      return value;
    },
  };
}

/** A meta event: track name, tempo, time signature or key signature. */
function readMeta(input, header, track) {
  const type = input.byte();
  const length = input.variable();
  const start = input.position;
  if (type === 0x03) {
    track.name = input.text(length);
  } else if (type === 0x51 && !header.bpm) {
    // Microseconds per quarter note, in three bytes (the mask drops the length byte before them).
    const microseconds = input.view.getUint32(start - 1) & 0xffffff;
    header.bpm = Math.round(6e7 / microseconds);
  } else if (type === 0x58 && !header.time) {
    header.time = [input.view.getUint8(start), 2 ** input.view.getUint8(start + 1)];
  } else if (type === 0x59) {
    header.flats = input.view.getInt8(start) < 0;
  }
  input.position = start + length;
}

/** A note or controller message. Finished notes are filed under their channel, timed in ticks. */
function readChannelEvent(input, status, time, track) {
  const channel = status & 15;
  const type = status >> 4;
  const note = input.byte();
  // Program change and channel pressure carry one data byte; the others carry two.
  const velocity = type === 12 || type === 13 ? 0 : input.byte();
  const key = channel + ":" + note;

  if (type === 9 && velocity) {
    track.sounding[key] = time;
  } else if ((type === 8 || type === 9) && track.sounding[key] !== undefined) {
    // A note-on with no velocity also means note-off.
    if (channel !== DRUM_CHANNEL) {
      (track.channels[channel] ??= []).push({ t: track.sounding[key], e: time, m: note });
    }
    delete track.sounding[key];
  }
}

function readTrack(input, end, header) {
  const track = { name: "", sounding: {}, channels: {} };
  let time = 0;
  let status = 0;
  while (input.position < end) {
    time += input.variable();
    // Without a new status byte, the previous one still applies ("running status").
    if (input.peek() & 128) status = input.byte();

    if (status === 0xff) {
      readMeta(input, header, track);
    } else if (status >= 0xf0) {
      const length = input.variable(); // system exclusive: skip
      input.position += length;
    } else {
      readChannelEvent(input, status, time, track);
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
  const input = cursor(buffer);
  if (input.text(4) !== "MThd") throw Error("This is not a MIDI file.");
  input.position += 4 + 2; // header length and format
  const trackCount = input.uint16();
  const division = input.uint16();
  if (division & 0x8000) throw Error("This MIDI file uses film timing, which is not supported.");

  // Tempo, time and key are usually in the first track but apply to every part.
  const header = { time: null, bpm: 0, flats: false };
  const parts = [];
  for (let i = 0; i < trackCount && input.position < buffer.byteLength - 8; i++) {
    const id = input.text(4);
    const length = input.uint32();
    const end = input.position + length;
    if (id === "MTrk") parts.push(...partsFromTrack(readTrack(input, end, header), division));
    input.position = end;
  }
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
