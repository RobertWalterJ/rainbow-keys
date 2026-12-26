/** Add music from a file or pasted ABC text. */
import { state as S, save } from "../state.js";
import { $, esc, show, bar } from "../ui.js";
import { staffSVG } from "../draw/notation.js";
import { parseABC } from "../music/abc.js";
import { fitToPiano } from "../music/fit.js";
import { readMusicFile, isPicture } from "../music/files.js";
import { player } from "./player.js";
import { reader } from "./reader.js";
import { addSheet } from "../sheets.js";
import { editor, emptySong } from "./editor.js";

export function importer() {
  show(`<div class="sheet">${bar("Add music")}<div class="wrap addmusic">
    <label class="drop" id="drop"><h2>Scan or open sheet music</h2><span class="soft">A photo, a PDF, or a music file (MusicXML, MIDI, ABC)</span><span class="btn go">Choose a file or photo</span><input type="file" id="file"></label>
    <div class="rowf"><label class="btn" id="cam">Take a photo<input type="file" id="shot" accept="image/*" capture="environment"></label><button class="btn" id="write">Write or play a tune</button></div>
    <label>Or paste ABC text<textarea id="abc" rows="6" spellcheck="false" placeholder="T:My tune&#10;M:4/4&#10;L:1/4&#10;K:C&#10;C C G G | A A G2 |">${esc(S.paste)}</textarea></label>
    <div><button class="btn" id="read">Read this text</button></div>
    <div id="res" aria-live="polite" style="display:grid;gap:16px"></div></div></div>`);
  $("#write").onclick = () => editor(emptySong());
  $("#shot").onchange = (e) => take(e.target.files[0]);
  const fail = (e) =>
    ($("#res").innerHTML = `<p class="err">${esc(e.message || "That file could not be read.")}</p>`);
  $("#abc").oninput = (e) => {
    S.paste = e.target.value;
    save();
  };
  $("#read").onclick = () => {
    try {
      chosen([parseABC($("#abc").value)]);
    } catch (e) {
      fail(e);
    }
  };
  function take(file) {
    if (!file) return;
    if (isPicture(file)) addSheet(file).then(reader);
    else readMusicFile(file).then(chosen).catch(fail);
  }
  $("#file").onchange = (e) => take(e.target.files[0]);
  const d = $("#drop");
  d.ondragover = (e) => e.preventDefault();
  d.ondrop = (e) => {
    e.preventDefault();
    take(e.dataTransfer.files[0]);
  };
  function chosen(parts) {
    let p = 0;
    const title = parts[0].title === "Untitled" ? "My tune" : parts[0].title;
    $("#res").innerHTML =
      `<label>Name<input id="nm" value="${esc(title)}"></label>${parts.length > 1 ? `<label>Which line is the tune?<select id="pt">${parts.map((x, i) => `<option value="${i}">${esc(x.part)} (${x.notes.filter((n) => n.m !== null).length} notes)</option>`).join("")}</select></label>` : ""}<p id="fit"></p><div style="background:#fff;border-radius:20px;padding:10px;overflow:hidden" id="pv"></div><div class="rowf"><button class="btn go" id="keep">Save and play</button></div>`;
    let s;
    const up = () => {
      s = fitToPiano(parts[p]);
      const f = s.fit,
        a = Math.abs(f.shift);
      $("#fit").textContent =
        (f.shift
          ? `Moved ${a} ${a === 1 ? "key" : "keys"} ${f.shift > 0 ? "up" : "down"} to suit this piano. `
          : "It already fits this piano. ") +
        (f.black
          ? `It uses black keys ${f.black} ${f.black === 1 ? "time" : "times"}. `
          : "It uses only the coloured keys. ") +
        (f.folded ? `${f.folded} notes were too far away and moved by an octave.` : "");
      $("#pv").innerHTML = staffSVG(s, s.notes.slice(0, 16), -(s.pick || 0), {
        width: $("#pv").clientWidth - 20,
        colour: 1,
        letters: 1,
        meter: 1,
        scale: 1.6,
      });
    };
    up();
    $("#pt")?.addEventListener("change", (e) => {
      p = +e.target.value;
      up();
    });
    $("#keep").onclick = () => {
      const x = {
        ...s,
        id: "my" + Date.now().toString(36),
        title: $("#nm").value.trim() || "My tune",
        bpm: s.bpm || 96,
      };
      delete x.fit;
      delete x.part;
      S.mine.unshift(x);
      S.paste = "";
      save();
      player(x);
    };
    $("#res").scrollIntoView({ behavior: "smooth", block: "start" });
  }
}
