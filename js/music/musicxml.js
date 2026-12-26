/** Reads MusicXML, plain (.musicxml, .xml) or zipped (.mxl). Needs a browser for DOMParser. */
import { skyline, markPhrases } from "./melody.js";
export function parseMusicXML(text) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.querySelector("parsererror") || !doc.querySelector("part"))
    throw Error("This MusicXML file could not be read.");
  const tx = (el, s) => el.querySelector(s)?.textContent.trim();
  const names = {};
  doc.querySelectorAll("score-part").forEach((p) => (names[p.id] = tx(p, "part-name") || p.id));
  const base = {
    title: tx(doc, "work-title") || tx(doc, "movement-title") || "Untitled",
    credit: tx(doc, "creator[type=composer]") || tx(doc, "creator") || "",
    bpm: Math.round(+(doc.querySelector("sound[tempo]")?.getAttribute("tempo") || 0)),
  };
  const parts = [];
  for (const p of doc.querySelectorAll("part")) {
    let div = 1,
      t = 0,
      time = [4, 4],
      gotTime = false,
      fifths = 0,
      pick = 0,
      tr = 0;
    const staves = {},
      open = {};
    [...p.children]
      .filter((x) => x.tagName === "measure")
      .forEach((me, mi) => {
        let now = t,
          max = t,
          start = t;
        for (const el of me.children) {
          const dur = () => (+tx(el, "duration") || 0) / div;
          if (el.tagName === "attributes") {
            div = +tx(el, "divisions") || div;
            fifths = +(tx(el, "fifths") ?? fifths);
            tr = +(tx(el, "transpose > chromatic") ?? tr);
            if (!gotTime && tx(el, "beats")) {
              time = [parseInt(tx(el, "beats")), +tx(el, "beat-type")];
              gotTime = true;
            }
          } else if (el.tagName === "backup") now -= dur();
          else if (el.tagName === "forward") now += dur();
          else if (el.tagName === "note" && !el.querySelector("grace")) {
            const d = dur(),
              chord = el.querySelector("chord"),
              at = chord ? now - d : now;
            const st = tx(el, "staff") || "1",
              step = tx(el, "pitch > step");
            if (step) {
              const m =
                12 * (+tx(el, "octave") + 1) +
                { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[step] +
                Math.round(+(tx(el, "alter") || 0)) +
                tr;
              const k = st + ":" + m,
                ties = [...el.querySelectorAll("tie")].map((x) => x.getAttribute("type"));
              if (ties.includes("stop") && open[k]) open[k].d += d;
              else (staves[st] ??= []).push((open[k] = { t: at, d, m }));
              if (!ties.includes("start")) delete open[k];
            }
            if (!chord) now += d;
          }
          max = Math.max(max, now);
        }
        if (mi === 0) {
          const bar = (4 * time[0]) / time[1];
          if (max - start < bar - 0.01) pick = max - start;
        }
        t = max;
      });
    const many = Object.keys(staves).length > 1;
    for (const s of Object.keys(staves).sort())
      parts.push({
        ...base,
        time,
        pick,
        flats: fifths < 0,
        part: names[p.id] + (many ? (s === "1" ? ", right hand" : ", left hand") : ""),
        notes: skyline(staves[s]),
      });
  }
  if (!parts.length) throw Error("No notes found in that file.");
  return parts.map(markPhrases);
}

export async function unzipMXL(buf) {
  const v = new DataView(buf),
    u = new Uint8Array(buf);
  let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error("This .mxl file could not be opened.");
  let p = v.getUint32(e + 16, true);
  const files = {};
  for (let i = v.getUint16(e + 10, true); i--;) {
    const nl = v.getUint16(p + 28, true),
      name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)),
      off = v.getUint32(p + 42, true);
    const s = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    files[name] = { data: u.slice(s, s + v.getUint32(p + 20, true)), method: v.getUint16(p + 10, true) };
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const read = async (f) =>
    f.method
      ? new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text()
      : new TextDecoder().decode(f.data);
  const box = files["META-INF/container.xml"],
    root = box && (await read(box)).match(/full-path="([^"]+)"/)?.[1];
  const f =
    files[root] || files[Object.keys(files).find((n) => /\.(musicxml|xml)$/i.test(n) && !/META-INF/.test(n))];
  if (!f) throw Error("No score found inside that .mxl file.");
  return read(f);
}
