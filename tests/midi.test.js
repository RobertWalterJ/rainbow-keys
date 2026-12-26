import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMIDI } from "../js/music/midi.js";

const DIVISION = 96; // ticks per quarter note

const text = (string) => [...string].map((c) => c.charCodeAt(0));
const uint16 = (value) => [value >> 8, value & 255];
const uint32 = (value) => [...uint16(value >>> 16), ...uint16(value & 0xffff)];
const chunk = (id, data) => [...text(id), ...uint32(data.length), ...data];

function midiFile(...tracks) {
  const header = chunk("MThd", [...uint16(1), ...uint16(tracks.length), ...uint16(DIVISION)]);
  const end = [0, 0xff, 0x2f, 0];
  const body = tracks.flatMap((events) => chunk("MTrk", [...events, ...end]));
  return new Uint8Array([...header, ...body]).buffer;
}

test("reads tempo, time, key, track name and notes", () => {
  const [song] = parseMIDI(
    midiFile([
      ...[0, 0xff, 0x03, 4, ...text("Tune")],
      ...[0, 0xff, 0x51, 3, 0x07, 0xa1, 0x20], // 500000 microseconds: 120 bpm
      ...[0, 0xff, 0x58, 4, 3, 2, 24, 8], // 3/4
      ...[0, 0xff, 0x59, 2, 0xff, 0], // one flat
      ...[0, 0x90, 60, 80, 96, 0x80, 60, 0],
      // running status, and note-on with no velocity as note-off
      ...[0, 0x90, 62, 80, 48, 62, 0],
      // a rest, then a length of two quarters (as a two-byte delta)
      ...[96, 64, 80, 0x81, 0x40, 64, 0],
    ]),
  );
  assert.equal(song.bpm, 120);
  assert.deepEqual(song.time, [3, 4]);
  assert.equal(song.flats, true);
  assert.equal(song.part, "Tune");
  assert.deepEqual(
    song.notes.map((note) => [note.m, note.d]),
    [
      [60, 1],
      [62, 0.5],
      [null, 1],
      [64, 2],
    ],
  );
});

test("puts the higher part first and leaves out drums", () => {
  const note = (channel, pitch) => [0, 0x90 | channel, pitch, 80, 96, 0x80 | channel, pitch, 0];
  const parts = parseMIDI(midiFile(note(0, 48), note(1, 72), note(9, 38)));
  assert.deepEqual(
    parts.map((part) => [part.part, part.notes[0].m]),
    [
      ["Part 2", 72],
      ["Part 1", 48],
    ],
  );
});

test("rejects files it cannot use", () => {
  assert.throws(() => parseMIDI(new Uint8Array(text("RIFFxxxxxxxxxx")).buffer), /not a MIDI file/);
  assert.throws(() => parseMIDI(midiFile([])), /No notes/);
});
