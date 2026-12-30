/** Works out what kind of music file was chosen and hands it to the right reader. */
import { parseABC } from "./abc.js";
import { parseMusicXML, unzipMXL } from "./musicxml.js";
import { parseMIDI } from "./midi.js";
import { playableParts } from "./valid.js";

/** True for photos and PDFs, which go to the scanner. */
export const isPicture = (file) =>
  /^image\/|pdf$/.test(file.type) || /\.(pdf|jpe?g|png|webp|heic)$/i.test(file.name);

/** @returns {Promise<object[]>} the parts found in a MusicXML, MIDI or ABC file */
export async function readMusicFile(file) {
  const buf = await file.arrayBuffer(),
    h = new Uint8Array(buf.slice(0, 4)),
    name = file.name.replace(/\.[^.]+$/, "");
  let parts;
  if (h[0] === 0x4d && h[1] === 0x54) parts = parseMIDI(buf);
  else if (h[0] === 0x50 && h[1] === 0x4b) parts = parseMusicXML(await unzipMXL(buf));
  else {
    let b = new Uint8Array(buf);
    const t = new TextDecoder(h[0] === 0xff ? "utf-16le" : h[0] === 0xfe ? "utf-16be" : "utf-8").decode(b);
    parts = /<score-partwise/.test(t) ? parseMusicXML(t) : [parseABC(t)];
  }
  parts.forEach((p) => {
    if (p.title === "Untitled") p.title = name;
  });
  return playableParts(parts);
}
