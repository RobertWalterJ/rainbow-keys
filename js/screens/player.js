/**
 * The song player: stars, blocks or notes, in three modes.
 * Listen plays the song. My pace waits for each note, then shows how long to hold it.
 * Play along keeps moving, and the player catches each star as it lands.
 */
import { editor } from "./editor.js";
import { refresh } from "../tabs.js";
import { state, save } from "../state.js";
import { $, $$, esc, over, I, toast, calm, confetti, show, close, bar, whenClosed } from "../ui.js";
import { input, same, micBtn } from "../input.js";
import { got } from "../progress.js";
import { Sound } from "../audio/sound.js";
import { forToy } from "../library.js";
import { INSTRUMENTS, leftToRight } from "../data/instruments.js";
import { ON_TOY, toyKey } from "../data/songs.js";
import { isBlack, colOf, onOf, nameOf, cv, instrument } from "../music/pitch.js";
import { STAR, starFriend } from "../draw/stars.js";
import { keyboard } from "../draw/keyboard.js";
import { staffSVG, layoutBars } from "../draw/notation.js";
import { lineAt } from "../music/lyrics.js";
import { catchNote, isMissed, judgeLength, starsFor } from "../music/timing.js";
import { finish, takenOnTrust } from "./games.js";

// What the clef button says, and what it changes to.
const CLEFS = {
  treble: { label: "Treble clef", next: "bass" },
  bass: { label: "Bass clef", next: "grand" },
  grand: { label: "Both staves", next: "treble" },
};

const VIEWS = [
  ["stars", "Stars"],
  ["blocks", "Blocks"],
  ["staff", "Notes"],
];

/** Copies the notes, giving each its index `i` and start time `t` (quarter notes, pickup before 0). */
function timeline(song) {
  let time = -(song.pick || 0);
  const notes = song.notes.map((note, i) => {
    const timed = { ...note, i, t: time };
    time += note.d;
    return timed;
  });
  return { notes, endTime: time };
}

/** The one-octave range that holds the whole tune, or null if it needs both. */
function smallRange(notes) {
  const pitches = notes.filter((note) => note.m !== null).map((note) => note.m);
  if (Math.max(...pitches) <= 72) return [60, 72];
  if (Math.min(...pitches) >= 72) return [72, 84];
  return null;
}

/* ---- page ---- */

const OPTIONS_BUTTON =
  '<button class="ico" id="more" aria-label="Options" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M4 8h9m6 0h1M4 16h1m6 0h9"/><circle cx="16" cy="8" r="2.6"/><circle cx="8" cy="16" r="2.6"/></svg></button>';

/** Everything that is chosen once and then left alone. It opens from the button in the corner. */
function optionsHTML(song, canZoom, ownSongButtons) {
  const views = VIEWS.map(([view, label]) => `<button data-view="${view}">${label}</button>`).join("");
  const toy =
    ON_TOY[song.id] && instrument.id === "piano" ? '<button class="pill" id="toy">On the toy</button>' : "";
  const zoom = canZoom ? '<button class="pill" id="zoom" aria-pressed="false">Big keys</button>' : "";
  return `<span class="extra" hidden><span class="seg" role="group" aria-label="View">${views}</span><button class="pill" id="col">Colours</button><button class="pill" id="let">Letters</button><button class="pill" id="steps">Steps</button><button class="pill" id="clef"></button><button class="pill" id="full" aria-pressed="false">Full page</button>${song.notes.some((note) => note.w) ? '<button class="pill" id="sing">Words</button>' : ""}${toy}${zoom}${ownSongButtons}<small class="soft">${esc(song.credit || "Added by you")}</small></span>`;
}

function phraseButtonsHTML(count) {
  if (count <= 1) return "";
  const parts = Array.from(
    { length: count },
    (_, i) => `<button class="pill" data-ph="${i}">Part ${i + 1}</button>`,
  ).join("");
  return `<button class="pill" data-ph="all">Whole song</button>${parts}`;
}

const MIC_DELAY = 0.1; // seconds between a sound and the app being sure which note it was

const SLOWEST = 30; // percent of the written speed
const FASTEST = 150;

const tempoHTML = `<div class="tempo" role="group" aria-label="Speed"><button id="slow" aria-label="Slower">🐢</button><input id="speed" type="range" min="${SLOWEST}" max="${FASTEST}" step="5" aria-label="Speed, in percent"><button id="tp" title="Back to normal speed"></button><button id="fast" aria-label="Faster">🐇</button></div>`;

function pageHTML(song, phraseCount, canZoom) {
  const isMine = state.mine.some((mine) => mine.id === song.id);
  const remove = isMine
    ? '<button class="pill" id="edit">Edit</button><button class="pill" id="del">Remove</button>'
    : "";
  const buttons = phraseButtonsHTML(phraseCount);
  const parts =
    buttons && `<div class="rowf" id="parts" role="group" aria-label="Which part?">${buttons}</div>`;
  return `${bar(song.title, micBtn() + OPTIONS_BUTTON)}
  <div class="opts">${optionsHTML(song, canZoom, remove + parts)}</div>
  <div id="stage" tabindex="0" role="group" aria-label="The music"></div><div id="hud" aria-live="polite"></div><div class="kwrap"><p id="words" hidden></p><div id="kb" style="--kh:min(20vh,150px)"></div></div>
  <div class="dock"><div class="big"><button class="btn" id="listen">Hear it</button><button class="btn" id="turn">My pace</button><button class="btn" id="with">Play along</button><button class="btn go" id="gotit">${I.hand}Played it</button></div><div class="pace">${tempoHTML}</div>`;
}

/* ---- stars view: notes fall into a row of boxes, one above each key, and are played when they get there ---- */

const LANDING = `<svg viewBox="-12 -12 24 24"><path d="${STAR}"/></svg>`;

/** The tail is as long as the note, with the count of each further beat written on it: 2, 3, 4. */
function tailHTML(note, height, pixelsPerBeat, beatLength) {
  let counts = "";
  for (let beat = 1; beat * beatLength < note.d - 0.01; beat++) {
    counts += `<b style="top:${height - beat * beatLength * pixelsPerBeat}px">${beat + 1}</b>`;
  }
  return `<span class="tail">${counts}</span>`;
}

function fallingStarHTML(note, whites, columnWidth, pixelsPerBeat, beatLength) {
  const black = isBlack(note.m);
  // A black key's star sits on the line between two columns.
  const column = black ? whites.indexOf(note.m - 1) + 0.5 : whites.indexOf(note.m);
  const height = Math.max(20, note.d * pixelsPerBeat - 6);
  const tail = tailHTML(note, height, pixelsPerBeat, beatLength);
  return `<div class="nt ${black ? "b" : ""}" data-i="${note.i}" style="left:${column * columnWidth}%;width:${columnWidth}%;bottom:${note.t * pixelsPerBeat}px;height:${height}px">${tail}<svg viewBox="-12 -12 24 24"><path d="${STAR}" fill="${black ? "#16191a" : "#fff36b"}" stroke="${black ? "#fff" : "#0d3a40"}" stroke-width="1.5" stroke-linejoin="round"/></svg></div>`;
}

/** A rest is a band of night sky with a sleeping star, as tall as the rest is long. */
function fallingRestHTML(note, pixelsPerBeat) {
  const height = Math.max(26, note.d * pixelsPerBeat - 8);
  return `<div class="nt night" data-i="${note.i}" style="bottom:${note.t * pixelsPerBeat}px;height:${height}px">${starFriend("asleep", "#cfdcf2")}</div>`;
}

function starsHTML(notes, low, high, pixelsPerBeat, toy, beatLength) {
  const whites = leftToRight(toy).filter((midi) => midi >= low && midi <= high);
  const columnWidth = 100 / whites.length;
  const columns = whites.map((midi) => `<div class="col" style="--c:${colOf(midi)}"></div>`).join("");
  const stars = notes
    .map((note) =>
      note.m === null
        ? fallingRestHTML(note, pixelsPerBeat)
        : fallingStarHTML(note, whites, columnWidth, pixelsPerBeat, beatLength),
    )
    .join("");
  const boxes = whites.map((midi) => `<i data-box="${midi}">${LANDING}</i>`).join("");
  return `${columns}<div class="boxes">${boxes}</div><div class="layer">${stars}</div>`;
}

/* ---- blocks view ---- */

/** Joins the tied pieces of each note within one bar. */
function joinPieces(pieces) {
  const byNote = {};
  for (const piece of pieces) {
    if (byNote[piece.i]) byNote[piece.i].d += piece.d;
    else byNote[piece.i] = { ...piece };
  }
  return Object.values(byNote).sort((a, b) => a.t - b.t);
}

/**
 * How far a note is from the one before, for the two smallest distances: a V for a half step (the very next key,
 * black or white) and a square bracket for a whole step (one key in between), as piano books mark them.
 */
function stepMark(piece, previous) {
  const distance = previous ? Math.abs(piece.m - previous) : 0;
  if (distance !== 1 && distance !== 2) return "";
  const [kind, path] = distance === 1 ? ["half", "M4 4l9 12 9-12"] : ["whole", "M4 4v11h18V4"];
  return `<svg class="step ${kind}" viewBox="0 0 26 20" aria-label="${kind} step"><path d="${path}"/><path d="${path}"/></svg>`;
}

/**
 * A sharp or flat, drawn the way it sits on the piano: a black key between its two coloured neighbours.
 * The neighbour that gives it its name keeps its letter: F for F♯, G for G♭.
 */
function blackBlockHTML(piece, { unit, colour, letters, flats, size, text, mark }) {
  const [low, high] = [piece.m - 1, piece.m + 1];
  const side = (midi) => (colour ? colOf(midi) : "#fff");
  const name = nameOf(piece.m, flats);
  const root = flats ? high : low;
  const letter =
    letters && text
      ? `<small class="${flats ? "right" : "left"}" style="color:${colour ? onOf(root) : "#0d3a40"}">${nameOf(root)}</small>`
      : "";
  const spoken = name.replace("♯", " sharp").replace("♭", " flat");
  return `<button class="bl black ${colour ? "" : "plain"} ${piece.d * unit < 60 ? "slim" : ""}" data-i="${piece.i}" style="--lo:${side(low)};--hi:${side(high)};${size}" aria-label="${spoken}"><b>${piece.m >= 72 ? "<em></em>" : ""}${text}</b>${letter}${mark}</button>`;
}

/** One note or rest as a block whose width shows its length. */
function blockHTML(piece, { unit, colour, letters, flats, steps, carriedOver, previous }) {
  const size = `--d:${piece.d};--u:${unit}px`;
  if (piece.m === null) {
    return `<button class="bl rest" data-i="${piece.i}" style="${size}" aria-label="Rest">${starFriend("asleep", "#cfdcf2")}</button>`;
  }
  const look = colour ? cv(piece.m) : "--c:#fff;--on:#0d3a40;border:3px solid #0d3a40";
  const name = nameOf(piece.m, flats);
  const upperMark = piece.m >= 72 ? "<em></em>" : "";
  const text = carriedOver || !letters ? "" : name;
  const mark = steps && !carriedOver ? stepMark(piece, previous) : "";
  if (isBlack(piece.m)) return blackBlockHTML(piece, { unit, colour, letters, flats, size, text, mark });
  return `<button class="bl ${piece.m >= 84 ? "hh" : ""}" data-i="${piece.i}" style="${look};${size}" aria-label="${name}">${upperMark}${text}${mark}</button>`;
}

function blocksHTML(bars, allNotes, firstShown, look) {
  let html = "";
  let lastIndex = -1; // the note that ended the bar before
  for (const measure of bars) {
    const index = measure.p[0].i;
    // Start a new row where a phrase starts.
    if (index !== firstShown && allNotes[index].p && index !== lastIndex) html += '<span class="br"></span>';

    const blocks = joinPieces(measure.p)
      .map((piece) =>
        blockHTML(piece, {
          ...look,
          carriedOver: piece.tied && lastIndex === piece.i,
          previous: allNotes[piece.i - 1]?.m,
        }),
      )
      .join("");
    html += `<div class="meas">${blocks}</div>`;
    lastIndex = measure.p[measure.p.length - 1].i;
  }
  return `<div class="blocks">${html}</div>`;
}

/** Scrolls the stage so that the current note sits about a third of the way down. */
function scrollToCurrent(stage, jump) {
  const current = $(".on[data-i]", stage);
  if (!current) return;
  const note = current.getBoundingClientRect();
  const box = stage.getBoundingClientRect();
  // A tall note (a whole line of staff) goes to the top, so that all of it can be seen.
  const above = note.height > box.height * 0.45 ? 0.03 : 0.3;
  const top = stage.scrollTop + note.top - box.top - box.height * above;
  if (jump || note.bottom > box.bottom - 20 || note.top < box.top) {
    stage.scrollTo({ top, behavior: jump || calm ? "auto" : "smooth" });
  }
}

/**
 * Opens the player for a song.
 *
 * @param {object} original the song, as it is written for the piano
 * @param {object} [options] view ("stars", "blocks" or "staff"), colour, letters,
 *   then ({label, go}: what to do after the song),
 *   clef ("treble", "bass" or "grand"),
 *   and, when played as part of the learning path, id (activity) and more (offer Next)
 */
export function player(original, options = {}) {
  // A song that the toy has no notes for is shown on the piano's keys instead.
  const moved = forToy(original);
  const song = moved || original;
  const toy = moved ? instrument : INSTRUMENTS.piano;
  const session = {
    view: options.view || state.view || "blocks",
    colour: options.colour ?? state.colour ?? true,
    letters: options.letters ?? state.letters ?? true,
    clef: options.clef || "treble",
    steps: Boolean(state.steps), // mark half and whole steps between blocks
    words: song.notes.some((note) => note.w) && !state.noWords,
    mode: "turn", // "turn" is My pace; "listen" and "with" (Play along) move by themselves
    current: 0, // index of the note to play next
    position: 0, // time shown, in quarter notes
    from: 0, // first note of the chosen part
    to: song.notes.length, // one past its last note
    part: undefined, // "all" or a phrase number as text
    tempo: state.tempo[song.id] || 100, // percent
    misses: 0, // wrong keys on the current note
    hits: 0, // notes found first time
    holding: null, // index of the note that is sounding now
    lastHit: null, // My pace: { i, at } of the note played last, to tell how long it was given
    held: { right: 0, total: 0 }, // My pace: long notes given their full length
    joined: false, // Play along: somebody has caught a star
    onTrust: 0, // notes passed with Played it
    low: toy.keys[0],
    high: toy.keys.at(-1),
  };
  const { notes, endTime } = timeline(song);
  const phraseStarts = notes.filter((note) => note.p).map((note) => note.i);
  const range = toy.id === "piano" ? smallRange(notes) : null;
  const beatLength = song.time[1] === 8 && song.time[0] % 3 === 0 ? 1.5 : 4 / song.time[1];
  const fullBar = (4 * song.time[0]) / song.time[1];

  let wholeKeyboard = true;
  let keys;
  let fallingLayer;
  let frame = 0;
  let lastFrameTime = 0;
  let lastBeat = null;

  show(pageHTML(song, phraseStarts.length, Boolean(range)), "toy");
  const stage = $("#stage");

  const startOf = (i) => (i < notes.length ? notes[i].t : endTime);
  // Quick notes need enough room between them to tell which star is in the box.
  const shortestNote = Math.max(0.5, Math.min(...notes.map((note) => note.d)));
  const pixelsPerBeat = () =>
    Math.max(46, 32 / shortestNote, stage.clientHeight / (4.6 * Math.max(1, song.bpm / 100)));
  /** Quarter notes per second. */
  const speed = () => ((song.bpm / 60) * session.tempo) / 100;
  /** Notes long enough to be worth counting. */
  const isLong = (note) => note.d >= 1 && note.d >= shortestNote * 1.5;
  const clearHeard = () => notes.forEach((note) => (note.hit = note.result = false));
  const removeCountIn = () => $(".count", over)?.remove();

  /* ---- drawing ---- */

  function buildKeys() {
    const [low, high] = wholeKeyboard || !range ? [toy.keys[0], toy.keys.at(-1)] : range;
    keys = keyboard($("#kb"), low, high, (midi) => handleNote(midi), toy);
    session.low = low;
    session.high = high;
  }

  /** Large enough to read from the piano, but never so large that a whole line does not fit. */
  function staffScale() {
    const widest = stage.clientWidth > 700 ? 2.1 : 1.4;
    const lineHeight = session.clef === "grand" ? 235 : 130;
    return Math.max(0.95, Math.min(widest, stage.clientHeight / lineHeight));
  }

  function drawStage(shown) {
    const width = stage.clientWidth;
    if (session.view === "stars") {
      stage.innerHTML = starsHTML(shown, session.low, session.high, pixelsPerBeat(), toy, beatLength);
      fallingLayer = $(".layer", stage);
    } else if (session.view === "blocks") {
      const bars = layoutBars(song, shown, shown[0].t);
      // Width of one beat: fit about two bars across, within comfortable limits.
      const across = Math.min(width, 1200) - 42;
      const comfortable = Math.min(
        width > 1000 ? 134 : width > 600 ? 96 : 74,
        Math.max(38, across / Math.max(4, Math.min(8, fullBar * 2))),
      );
      // Quick notes still need room for their letter, as long as a bar fits on the screen.
      const shortest = Math.min(...shown.filter((note) => note.m !== null).map((note) => note.d));
      const unit = Math.max(comfortable, Math.min(38 / shortest, across / fullBar));
      const { colour, letters, steps } = session;
      const height = Math.max(64, comfortable * 0.78);
      const look = { unit, colour, letters, steps, flats: song.flats };
      stage.innerHTML = blocksHTML(bars, notes, session.from, look);
      stage.firstElementChild.style.setProperty("--h", `${height}px`);
    } else {
      const svg = staffSVG(song, shown, shown[0].t, {
        width: Math.min(stage.clientWidth, 1100) - 20,
        colour: session.colour,
        letters: session.letters,
        meter: true,
        clef: session.clef,
        scale: staffScale(),
      });
      stage.innerHTML = `<div class="score">${svg}</div>`;
    }
  }

  function render() {
    stage.className = session.view === "stars" ? "lane" : "";
    fallingLayer = null;
    stage.scrollTop = 0;
    drawStage(notes.slice(session.from, session.to));
    showProgress(true);
  }

  /** Highlights the current note and key. `jump` moves there without animating. */
  function showProgress(jump) {
    $$("[data-i]", stage).forEach((element) => {
      const i = Number(element.dataset.i);
      const held = i === session.holding;
      element.classList.toggle("held", held);
      element.classList.toggle("done", i < session.current && !held);
      element.classList.toggle("on", held || (i === session.current && session.holding === null));
      element.classList.toggle("caught", notes[i].result === "perfect" || notes[i].result === "good");
      element.classList.toggle("missed", notes[i].result === "missed");
    });
    showBox();
    showWords();
    const waiting = session.mode === "turn" && session.current < session.to && session.holding === null;
    // With colours and letters both off, the player is reading. The key lights up only after a miss.
    const isReading = session.view !== "stars" && !session.colour && !session.letters && !session.misses;
    keys.hint(waiting && !isReading ? notes[session.current].m : 0);
    if (session.view !== "stars") scrollToCurrent(stage, jump);
    if (jump && session.mode === "turn" && session.holding === null) {
      session.position = startOf(session.current);
      placeStars();
    }
  }

  /** The boxes a note lands in: its own, or for a black key the two it sits between. */
  function boxesFor(midi) {
    const landing = isBlack(midi) ? [midi - 1, midi + 1] : [midi];
    return $$(".boxes i", stage).filter((box) => landing.includes(Number(box.dataset.box)));
  }

  /** Lights the box that the next star lands in. */
  function showBox() {
    $$(".boxes .due", stage).forEach((box) => box.classList.remove("due"));
    const midi = notes[session.holding ?? session.current]?.m;
    if (midi && session.current < session.to) boxesFor(midi).forEach((box) => box.classList.add("due"));
  }

  /** The box flashes at the moment its note is played. */
  function popBox(midi) {
    boxesFor(midi).forEach((box) =>
      box.animate?.([{ background: "#fff" }, { background: "#fff0" }], { duration: 350, easing: "ease-out" }),
    );
  }

  /** The line to sing, with the syllable of the current note lit up. */
  function showWords() {
    const box = $("#words");
    if (!box || box.hidden) return;
    const { start, words, now } = lineAt(
      notes,
      Math.max(session.from, Math.min(session.holding ?? session.current, session.to - 1)),
    );
    if (box.dataset.line !== String(start)) {
      box.dataset.line = start;
      box.innerHTML = words.map(({ text, ends }) => `<span>${esc(text)}</span>${ends ? " " : ""}`).join("");
    }
    [...box.children].forEach((syllable, i) => syllable.classList.toggle("now", i === now));
  }

  function placeStars() {
    if (fallingLayer) {
      fallingLayer.style.transform = `translateY(${session.position * pixelsPerBeat()}px)`;
      drainTail();
    }
  }

  /** The star that is sounding stays in its box, and its tail runs down into it. */
  function drainTail() {
    if (session.holding === null) return;
    const star = $(".nt.held", fallingLayer);
    const gone = Math.max(0, session.position - notes[session.holding].t) * pixelsPerBeat();
    star?.style.setProperty("--gone", `${gone}px`);
  }

  /* ---- holding a note for its full length ---- */

  let sweeps = []; // running animations that show the length on blocks and notes

  function stopSweeps() {
    sweeps.forEach((sweep) => sweep.cancel());
    sweeps = [];
    $$(".sweep", stage).forEach((element) => element.remove());
  }

  /** Fills each block of the note, or empties its highlight on the staff, over the time that it lasts. */
  function sweepNote(i, ms) {
    let delay = 0;
    for (const element of $$(`[data-i="${i}"]`, stage)) {
      if (element.matches(".bl")) {
        const length = (parseFloat(element.style.getPropertyValue("--d")) / notes[i].d) * ms;
        const sweep = document.createElement("i");
        sweep.className = "sweep";
        element.append(sweep);
        const timing = { duration: length, delay, fill: "both" };
        sweeps.push(sweep.animate([{ width: "0%" }, { width: "100%" }], timing));
        delay += length;
      } else if (element.matches(".g")) {
        const emptying = [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(100% 0 0 0)" }];
        sweeps.push($(".halo", element).animate(emptying, { duration: ms, fill: "both" }));
      }
    }
  }

  function startHold(i) {
    letGo();
    session.holding = i;
    const ms = (notes[i].d / speed()) * 1000;
    keys.hold(notes[i].m, ms);
    sweepNote(i, ms);
  }

  function letGo() {
    if (session.holding !== null) $(".nt.held", stage)?.style.removeProperty("--gone");
    session.holding = null;
    stopSweeps();
    keys.hold(0);
  }

  /** A word that floats up from the box of a note, or from the top of the page in the other views. */
  function cheer(text, midi, kind = "") {
    const box = boxesFor(midi)[0]?.getBoundingClientRect();
    const area = stage.getBoundingClientRect();
    const word = document.createElement("b");
    word.className = kind;
    word.textContent = text;
    const middle = box ? box.left + box.width / 2 : area.left + area.width / 2;
    word.style.left = `${Math.min(area.right - 70, Math.max(area.left + 70, middle))}px`;
    word.style.top = `${box ? box.top - 34 : area.top + 12}px`;
    $("#hud").replaceChildren(word);
    word.animate(
      [
        { opacity: 0, translate: "-50% 10px" },
        { opacity: 1, translate: "-50% 0", offset: 0.2 },
        { opacity: 1, translate: "-50% 0", offset: 0.75 },
        { opacity: 0, translate: "-50% -10px" },
      ],
      { duration: 1100, fill: "forwards" },
    );
  }

  function updateControls() {
    $$("[data-view]").forEach((button) =>
      button.setAttribute("aria-pressed", button.dataset.view === session.view),
    );
    $("#col").hidden = $("#let").hidden = session.view === "stars";
    $("#sing")?.setAttribute("aria-pressed", session.words);
    $("#words").hidden = !session.words;
    $("#steps").hidden = session.view !== "blocks";
    $("#steps").setAttribute("aria-pressed", session.steps);
    $("#clef").hidden = session.view !== "staff" || !toy.hasBlackKeys;
    $("#clef").textContent = CLEFS[session.clef].label;
    $("#col").setAttribute("aria-pressed", session.colour);
    $("#let").setAttribute("aria-pressed", session.letters);
    $("#tp").textContent = session.tempo + "%";
    $("#speed").value = session.tempo;
    ["listen", "turn", "with"].forEach((mode) =>
      $(`#${mode}`).setAttribute("aria-pressed", mode === session.mode),
    );
    $("#gotit").disabled = session.mode === "listen";
    $$("[data-ph]").forEach((button) =>
      button.setAttribute("aria-pressed", button.dataset.ph === (session.part ?? "all")),
    );
  }

  /* ---- playing ---- */

  /** The sleeping star breathes for about as long as the rest lasts. */
  function showNap(rest) {
    const star = $(`[data-i="${rest.i}"] .friend, [data-i="${rest.i}"] .nap`, stage);
    const wait = session.holding === null ? 0 : (rest.t - notes[session.holding].t) / speed();
    star?.animate?.([{ scale: 1 }, { scale: calm ? 1 : 1.35 }, { scale: 1 }], {
      delay: wait * 1000,
      duration: Math.max(700, (rest.d * 1000) / speed()),
      easing: "ease-in-out",
    });
  }

  function skipRests() {
    while (session.current < session.to && notes[session.current].m === null) {
      showNap(notes[session.current]);
      session.current++;
    }
  }

  function restart() {
    letGo();
    session.current = session.from;
    session.misses = session.hits = session.onTrust = 0;
    session.lastHit = null;
    session.held = { right: 0, total: 0 };
    skipRests();
    showProgress(true);
  }

  function waitForPlayer() {
    session.mode = "turn";
    clearHeard();
    removeCountIn();
    restart();
    updateControls();
  }

  /**
   * A note from the keys, the microphone (`fromMic`) or the Played it button (`sure`).
   */
  function handleNote(midi, fromMic, sure) {
    if (!fromMic && !sure) Sound.note(midi);
    if (session.mode === "with") tryToCatch(midi, fromMic, sure);
    if (session.mode !== "turn" || session.current >= session.to) return;
    const wanted = notes[session.current];

    if (sure || same(midi, wanted.m, fromMic)) {
      checkLength();
      session.lastHit = { i: wanted.i, at: performance.now() };
      startHold(wanted.i);
      popBox(wanted.m);
      if (sure) session.onTrust++;
      else if (!session.misses) session.hits++;
      session.misses = 0;
      session.current++;
      skipRests();
      showProgress();
    } else if (!fromMic) {
      session.misses++;
      keys.no(midi);
      keys.hint(wanted.m);
    }
  }

  /** My pace: was the note before given its full length? Taking longer is fine; hurrying a long note is not. */
  function checkLength() {
    if (!session.lastHit) return;
    const { i, at } = session.lastHit;
    if (!isLong(notes[i])) return;
    const written = (notes[session.current].t - notes[i].t) / speed();
    const verdict = judgeLength((performance.now() - at) / 1000, written);
    if (verdict === "long") return;
    session.held.total++;
    if (verdict === "right") session.held.right++;
    else cheer("Hold it longer", notes[i].m, "hint");
  }

  /** Play along: a note was played, so catch the star it was meant for. */
  function tryToCatch(midi, fromMic, sure) {
    const heardLate = fromMic ? MIC_DELAY * speed() : 0;
    const played = notes.slice(session.from, session.to);
    const caught = catchNote(
      played,
      session.position - heardLate,
      speed(),
      (wanted) => sure || same(midi, wanted, fromMic),
    );
    if (!caught) return;
    const { note, result } = caught;
    note.result = result;
    session.joined = true;
    markMissed();
    if (sure) session.onTrust++;
    popBox(note.m); // the star lights up too; words here would pull the eyes off the next one
    showProgress();
  }

  /** Play along: stars that nobody caught turn grey, but only once somebody has joined in. */
  function markMissed() {
    if (!session.joined) return;
    const heardLate = Sound.mic ? MIC_DELAY * speed() : 0;
    const missed = notes
      .slice(session.from, session.to)
      .filter((note) => isMissed(note, session.position - heardLate, speed()));
    if (!missed.length) return;
    missed.forEach((note) => (note.result = "missed"));
    showProgress();
  }

  /** Play along: the end of the song or part. */
  function finishAlong() {
    const played = notes.slice(session.from, session.to).filter((note) => note.m !== null);
    const caught = played.filter((note) => note.result === "perfect" || note.result === "good").length;
    const heard = caught - session.onTrust;
    const wasOnTrust = session.onTrust > 0;
    const isPart = session.part !== undefined && session.part !== "all";
    waitForPlayer();
    if (!caught) return; // somebody only watched
    const score = `You caught ${caught} of ${played.length} stars.`;
    if (isPart) toast(score);
    else if (wasOnTrust) celebrate(starsFor(heard / played.length), takenOnTrust(heard));
    else celebrate(starsFor(caught / played.length), score);
  }

  function starsEarned() {
    const total = notes.slice(session.from, session.to).filter((note) => note.m !== null).length;
    const share = session.hits / total;
    return share >= 0.9 ? 3 : share >= 0.7 ? 2 : 1;
  }

  /** A part leads to the next part; the whole song leads to the win screen. */
  function complete() {
    const stars = starsEarned();
    if (session.part !== undefined && session.part !== "all") {
      Sound.win();
      confetti();
      const next = Number(session.part) + 1;
      const hasNext = next < phraseStarts.length;
      toast(
        hasNext
          ? "You have that part. Here is the next one."
          : "You have every part. Now play them as one song.",
      );
      pickPart(hasNext ? String(next) : "all");
      return;
    }
    const { right, total } = session.held;
    const count = right === total ? `all ${total}` : `${right} of ${total}`;
    const lengths = right ? ` You held ${count} long notes for their full length.` : "";
    const played = `You played all of ${esc(song.title)}.`;
    celebrate(stars, session.onTrust ? `${played} ${takenOnTrust(session.hits)}` : played + lengths);
  }

  function celebrate(stars, line) {
    state.prog["song-" + song.id] = Math.max(got("song-" + song.id), stars);
    state.last = song.id;
    const { view, colour, letters, clef } = session;
    const again = () => player(original, { ...options, view, colour, letters, clef });
    finish(options.id, stars, line, again, options.more, options.then);
  }

  /** Starts "listen" or "with" mode, or stops it if it is already running. */
  function run(mode) {
    if (session.mode === mode) {
      waitForPlayer();
      return;
    }
    letGo();
    clearHeard();
    removeCountIn();
    session.mode = mode;
    session.current = session.from;
    session.joined = false;
    session.onTrust = 0;
    Sound.wake();
    if (mode === "with" && !state.toldAlong) {
      toast("Play each star as it lands in its box, and hold the key until its tail has gone.");
      state.toldAlong = true;
      save();
    }
    // Playing together starts a bar early for the count-in.
    session.position = startOf(session.from) - (mode === "with" ? fullBar : 0.5);
    lastBeat = null;
    if (mode === "with") {
      const count = document.createElement("div");
      count.className = "count";
      stage.appendChild(count);
    }
    showProgress(true);
    updateControls();
    lastFrameTime = performance.now();
  }

  /** My pace, after a note is played: the song moves on for as long as the note lasts, then waits again. */
  function moveThroughNote(seconds) {
    const start = notes[session.holding].t;
    const end = startOf(session.current);
    if (session.position < start - 0.02) {
      // the note came early, so catch up with it first
      session.position += Math.max((start - session.position) * Math.min(1, seconds * 18), seconds);
    } else {
      session.position = Math.min(end, session.position + seconds * speed());
    }
    placeStars();
    if (session.position < end) return;
    letGo();
    showProgress();
    if (session.current >= session.to) complete();
  }

  /** While waiting for the player, glide to the current note. */
  function glide(seconds) {
    if (session.holding !== null) {
      moveThroughNote(seconds);
      return;
    }
    const target = startOf(Math.min(session.current, session.to));
    const distance = target - session.position;
    if (Math.abs(distance) > 0.002) {
      session.position += distance * Math.min(1, seconds * 11);
      placeStars();
    }
  }

  /** On each new beat, clicks the metronome and counts down to the first note. */
  function metronome() {
    const beat = Math.floor(session.position / beatLength + 1e-6);
    if (beat === lastBeat) return;
    lastBeat = beat;
    const start = startOf(session.from);
    const beatsLeft = Math.ceil((start - session.position) / beatLength - 1e-6);
    // Once the song has begun, a listening microphone would hear the clicks as notes.
    const silent = Sound.mic && session.position >= start - 0.01;
    if (session.position < startOf(session.to) && !silent) {
      const intoBar = (((beat * beatLength) % fullBar) + fullBar) % fullBar;
      Sound.click(intoBar < 0.01);
    }
    const count = $(".count", over);
    if (!count) return;
    if (beatsLeft > 0) count.textContent = beatsLeft;
    else count.remove();
  }

  /** Sounds and lights up a note as playback reaches it. */
  function sound(note) {
    if (note.m === null) {
      showNap(note);
      return;
    }
    if (session.mode === "listen") {
      popBox(note.m);
      Sound.note(note.m, note.d / speed());
    }
    startHold(note.i);
  }

  function playAlong(seconds) {
    session.position += seconds * speed();
    if (session.mode === "with") {
      metronome();
      markMissed();
    }

    let moved = false;
    while (session.current < session.to && notes[session.current].t <= session.position) {
      const note = notes[session.current];
      if (!note.hit) {
        note.hit = moved = true;
        sound(note);
      }
      if (session.position < startOf(session.current + 1)) break;
      note.hit = false;
      if (session.holding === session.current) letGo();
      session.current++;
      moved = true;
    }
    if (moved) showProgress();
    placeStars();
    if (session.position < startOf(session.to)) return;
    if (session.mode === "with") finishAlong();
    else waitForPlayer();
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const seconds = Math.min(0.1, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    if (session.mode === "turn") glide(seconds);
    else playAlong(seconds);
  }

  /** Chooses the whole song ("all") or one phrase ("0", "1", ...). */
  function pickPart(part) {
    session.part = part;
    const i = Number(part);
    [session.from, session.to] =
      part === "all" ? [0, notes.length] : [phraseStarts[i], phraseStarts[i + 1] ?? notes.length];
    clearHeard();
    removeCountIn();
    session.mode = "turn";
    restart();
    render();
    updateControls();
  }

  /* ---- controls ---- */

  function redraw() {
    render();
    updateControls();
  }

  function setTempo(percent) {
    session.tempo = Math.min(FASTEST, Math.max(SLOWEST, percent));
    state.tempo[song.id] = session.tempo;
    save();
    updateControls();
  }

  function explainToy() {
    const midi = toyKey(song.id);
    const which = midi >= 84 ? "last" : midi >= 72 ? "higher" : "lower";
    toast(
      `Toy: slide to the star, lift the lid, then press the ${which} ${nameOf(midi)}. Its stars will show this tune.`,
    );
  }

  function removeSong() {
    const at = state.mine.findIndex((mine) => mine.id === song.id);
    const [removed] = state.mine.splice(at, 1);
    save();
    close();
    toast("Removed.", [
      "Undo",
      () => {
        state.mine.unshift(removed);
        save();
        refresh();
      },
    ]);
  }

  function wireOptions() {
    $(".opts").onclick = (event) => {
      const view = event.target.closest("[data-view]")?.dataset.view;
      if (!view) return;
      session.view = view;
      state.view = view;
      save();
      redraw();
    };
    $("#col").onclick = () => {
      session.colour = !session.colour;
      if (!options.id) state.colour = session.colour; // a lesson chooses its own help
      save();
      redraw();
    };
    $("#let").onclick = () => {
      session.letters = !session.letters;
      if (!options.id) state.letters = session.letters;
      save();
      redraw();
    };
    $("#steps").onclick = () => {
      session.steps = !session.steps;
      state.steps = session.steps;
      save();
      redraw();
      if (session.steps)
        toast(
          "The V marks a semitone, the very next key. The square bracket marks a tone, with one key in between.",
        );
    };
    $("#clef").onclick = () => {
      session.clef = CLEFS[session.clef].next;
      redraw();
    };
    $("#sing")?.addEventListener("click", () => {
      session.words = !session.words;
      state.noWords = !session.words;
      save();
      updateControls();
      showWords();
    });
    $("#zoom")?.addEventListener("click", (event) => {
      wholeKeyboard = !wholeKeyboard;
      event.currentTarget.setAttribute("aria-pressed", !wholeKeyboard);
      buildKeys();
      render();
    });
    $("#full").onclick = (event) => {
      const full = over.classList.toggle("full");
      event.currentTarget.setAttribute("aria-pressed", full);
    };
    $("#more").onclick = (event) => {
      const extra = $(".extra");
      extra.hidden = !extra.hidden;
      event.currentTarget.setAttribute("aria-expanded", !extra.hidden);
    };
    $("#edit")?.addEventListener("click", () => editor(original));
    $("#toy")?.addEventListener("click", explainToy);
    $("#del")?.addEventListener("click", removeSong);
  }

  function wireDock() {
    $("#listen").onclick = () => run("listen");
    $("#turn").onclick = waitForPlayer;
    $("#with").onclick = () => run("with");
    $("#gotit").onclick = () => {
      if (session.current >= session.to) return;
      if (session.mode === "with") {
        handleNote(0, false, true);
        return;
      }
      if (!Sound.mic) Sound.note(notes[session.current].m, 0, 0.5);
      handleNote(0, false, true);
    };
    $("#slow").onclick = () => setTempo(session.tempo - 10);
    $("#fast").onclick = () => setTempo(session.tempo + 10);
    $("#speed").oninput = (event) => setTempo(Number(event.target.value));
    $("#tp").onclick = () => setTempo(100);
    $("#parts")?.addEventListener("click", (event) => {
      const part = event.target.closest("[data-ph]")?.dataset.ph;
      if (!part) return;
      $("#more").click(); // the options have done their job
      pickPart(part);
    });
  }

  /** Tapping a note on the stage jumps to it. */
  function wireStage() {
    stage.onclick = (event) => {
      const i = event.target.closest("[data-i]")?.dataset.i;
      if (!i || session.mode !== "turn") return;
      letGo();
      session.lastHit = null;
      session.current = Number(i);
      skipRests();
      const midi = notes[session.current]?.m;
      if (midi) Sound.note(midi);
      showProgress();
    };
  }

  /* ---- tucking the controls away ---- */

  const listeners = new AbortController();
  const TUCK_AFTER = 4000;
  let tuckTimer;

  /** Shows the controls, and hides them again soon if the app is listening to the real piano. */
  function showControls() {
    clearTimeout(tuckTimer);
    over.classList.remove("tucked");
    if (!Sound.mic) return;
    tuckTimer = setTimeout(() => {
      if (Sound.mic && $(".extra")?.hidden) over.classList.add("tucked");
    }, TUCK_AFTER);
  }
  function wireTucking() {
    const { signal } = listeners;
    addEventListener("rainbowkeys:listening", showControls, { signal });
    // The first tap only brings the controls back. It does not also press what is under the finger.
    let swallow = false;
    over.addEventListener(
      "pointerdown",
      () => {
        swallow = over.classList.contains("tucked");
        showControls();
      },
      { capture: true, signal },
    );
    over.addEventListener("click", (event) => swallow && event.stopPropagation(), { capture: true, signal });
    showControls();
  }

  wireTucking();
  wireOptions();
  wireDock();
  wireStage();

  // Redraw shortly after the stage changes size.
  let resizeTimer;
  const resizeWatcher = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => stage.isConnected && render(), 120);
  });

  buildKeys();
  skipRests();
  redraw();
  showWords();
  input.onNote = handleNote;
  frame = requestAnimationFrame((now) => {
    lastFrameTime = now;
    tick(now);
  });
  resizeWatcher.observe(stage);
  whenClosed(() => {
    cancelAnimationFrame(frame);
    resizeWatcher.disconnect();
    listeners.abort();
    clearTimeout(tuckTimer);
  });
}
