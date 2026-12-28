/** Add music: pick where it comes from, then name it, hear it and keep it. */
import { state, save } from "../state.js";
import { $, $$, bar, esc, fold, show, whenClosed, I } from "../ui.js";
import { Sound } from "../audio/sound.js";
import { cv, isBlack, nameOf } from "../music/pitch.js";
import { parseABC } from "../music/abc.js";
import { fitToPiano } from "../music/fit.js";
import { readMusicFile, isPicture } from "../music/files.js";
import { tidyTitle } from "../music/title.js";
import { player } from "./player.js";
import { reader } from "./reader.js";
import { addSheet } from "../sheets.js";
import { editor, emptySong } from "./editor.js";

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const CAMERA = icon(
  "M4 8h3.500L9 5.500h6L16.500 8H20v11H4ZM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400Z",
);
const PAGE = icon("M6 3.500h8l4 4v13H6ZM14 3.500v4h4M9 12h6M9 16h6");
const PENCIL = icon("M5 19l1-4L16 5l3 3L9 18ZM14 7l3 3");

const EXAMPLE = "T:My tune&#10;M:4/4&#10;L:1/4&#10;K:C&#10;C C G G | A A G2 |";

/** Where does the music come from? */
export function importer() {
  show(`<div class="sheet">${bar("Add music")}<div class="wrap">
    <div class="sources">
      <label class="source">${CAMERA}<b>Take a photo</b><span class="soft sm">of sheet music</span><input type="file" id="shot" accept="image/*" capture="environment"></label>
      <label class="source">${PAGE}<b>Open a file</b><span class="soft sm">photo, PDF or music file</span><input type="file" id="file"></label>
      <button class="source" id="write">${PENCIL}<b>Make a tune</b><span class="soft sm">note by note</span></button>
    </div>
    <p class="err" id="problem" role="alert" hidden></p>
    ${fold(
      "Paste music as text",
      `<textarea id="abc" rows="6" spellcheck="false" aria-label="Music in ABC notation" placeholder="${EXAMPLE}">${esc(state.paste)}</textarea><button class="btn" id="read">Open</button>`,
      "more",
    )}</div></div>`);

  if (state.paste) $(".fold").open = true;

  const fail = (error) => {
    const box = $("#problem");
    if (!box) return; // closed while reading
    box.textContent = error.message || "That file could not be read.";
    box.hidden = false;
  };
  const take = (file) => {
    if (!file) return;
    if (isPicture(file)) addSheet(file).then(reader);
    else readMusicFile(file).then(newSong).catch(fail);
  };
  $("#shot").onchange = $("#file").onchange = (event) => take(event.target.files[0]);
  $("#write").onclick = () => editor(emptySong());
  $("#abc").oninput = (event) => {
    state.paste = event.target.value;
    save();
  };
  $("#read").onclick = () => {
    try {
      newSong([parseABC($("#abc").value)]);
    } catch (error) {
      fail(error);
    }
  };
  const sheet = $(".sheet");
  sheet.ondragover = (event) => event.preventDefault();
  sheet.ondrop = (event) => {
    event.preventDefault();
    take(event.dataTransfer.files[0]);
  };
}

const MOST_SHOWN = 12;

/** The first notes of the tune, up to the end of a phrase if one ends in time. */
function opening(notes) {
  const ends = notes.findLastIndex((note, i) => note.p && i >= 5 && i <= MOST_SHOWN);
  return notes.slice(0, ends > 0 ? ends : MOST_SHOWN);
}

/** Notes as coloured tiles: higher notes sit higher and longer notes are wider. */
function tilesHTML(notes, flats) {
  const pitches = notes.filter((note) => note.m !== null).map((note) => note.m);
  const lowest = Math.min(...pitches);
  const range = Math.max(...pitches) - lowest || 1;
  const tiles = notes.map(({ m, d }) =>
    m === null
      ? `<i style="flex-grow:${d}"></i>`
      : `<i class="on ${isBlack(m) ? "black" : ""}" style="flex-grow:${d};${cv(m)};--up:${(m - lowest) / range}">${nameOf(m, flats)}</i>`,
  );
  return tiles.join("");
}

/** Is this the right tune? One look, one listen, then keep it. `parts` holds the lines found in the file. */
function newSong(parts) {
  let part = 0;
  let song;
  let timers = [];

  show(`<div class="sheet">${bar("Your new song")}<div class="wrap newsong">
    <input id="name" value="${esc(tidyTitle(parts[0].title))}" aria-label="Name of the song" autocomplete="off">
    <div class="tiles" id="tiles" role="img" aria-label="The first notes of the song"></div>
    <div class="rowf"><button class="btn" id="hear"></button><button class="btn go" id="keep">Save and play</button></div>
    ${parts.length > 1 ? `<button class="quiet" id="other">Not the tune? Try another part</button>` : ""}
  </div></div>`);
  $("#x").onclick = importer;

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    $$("#tiles .now").forEach((tile) => tile.classList.remove("now"));
    if ($("#hear")) $("#hear").innerHTML = `${I.play}Listen`;
  }
  whenClosed(stop);

  function draw() {
    stop();
    song = fitToPiano(parts[part]);
    $("#tiles").innerHTML = tilesHTML(opening(song.notes), song.flats);
  }

  /** Plays the notes on the screen and lights each one in turn. */
  function listen() {
    if (timers.length) return stop();
    $("#hear").innerHTML = `${I.stop}Stop`;
    const tiles = $$("#tiles i");
    const beat = 60 / (song.bpm || 96);
    let at = 0;
    opening(song.notes).forEach(({ m, d }, i) => {
      timers.push(
        setTimeout(() => {
          $("#tiles .now")?.classList.remove("now");
          if (m === null) return;
          tiles[i].classList.add("now");
          Sound.note(m);
        }, at * 1000),
      );
      at += d * beat;
    });
    timers.push(setTimeout(stop, at * 1000));
  }

  $("#hear").onclick = listen;
  if ($("#other"))
    $("#other").onclick = () => {
      part = (part + 1) % parts.length;
      draw();
      listen();
    };
  $("#keep").onclick = () => {
    const { fit, part: line, ...rest } = song;
    const kept = {
      ...rest,
      id: "my" + Date.now().toString(36),
      title: $("#name").value.trim() || "My tune",
      bpm: song.bpm || 96,
    };
    state.mine.unshift(kept);
    state.paste = "";
    save();
    player(kept);
  };
  draw();
}
