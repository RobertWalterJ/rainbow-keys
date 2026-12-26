/** The song player: stars, blocks or notes, with listen, wait-for-me and play-together modes. */
import { editor } from "./editor.js";
import { refresh } from "../tabs.js";
import { state, save } from "../state.js";
import { $, $$, esc, over, I, toast, calm, confetti, show, close, bar, whenClosed } from "../ui.js";
import { input, same, micBtn } from "../input.js";
import { got } from "../progress.js";
import { Sound } from "../audio/sound.js";
import { ON_TOY, toyKey } from "../data/songs.js";
import { LOW, HIGH, isBlack, COL, nameOf, cv, WHITES } from "../music/pitch.js";
import { STAR, starFriend } from "../draw/stars.js";
import { keyboard } from "../draw/keyboard.js";
import { staffSVG, layoutBars } from "../draw/notation.js";
import { finish } from "./games.js";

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

function optionsHTML(song, canZoom, ownSongButtons) {
  const views = VIEWS.map(([view, label]) => `<button data-view="${view}">${label}</button>`).join("");
  const toy = ON_TOY[song.id] ? '<button class="pill" id="toy">On the toy</button>' : "";
  const zoom = canZoom ? '<button class="pill" id="zoom" aria-pressed="false">Big keys</button>' : "";
  return `<span class="seg" role="group" aria-label="View">${views}</span>${micBtn()}<span class="extra" hidden><button class="pill" id="col">Colours</button><button class="pill" id="let">Letters</button><button class="pill" id="clef"></button><button class="pill" id="full" aria-pressed="false">Full page</button>${toy}${zoom}${ownSongButtons}</span>`;
}

function phraseButtonsHTML(count) {
  if (count <= 1) return "";
  const parts = Array.from(
    { length: count },
    (_, i) => `<button class="pill" data-ph="${i}">Part ${i + 1}</button>`,
  ).join("");
  return `<button class="pill" data-ph="all">Whole song</button>${parts}`;
}

function pageHTML(song, phraseCount, canZoom) {
  const isMine = state.mine.some((mine) => mine.id === song.id);
  const remove = isMine
    ? '<button class="pill" id="edit">Edit</button><button class="pill" id="del">Remove</button>'
    : "";
  return `${bar(song.title, OPTIONS_BUTTON)}
  <div class="opts">${optionsHTML(song, canZoom, remove)}</div>
  <div id="stage"></div><div class="kwrap"><div id="kb" style="--kh:min(20vh,150px)"></div></div>
  <div class="dock"><div class="big"><button class="btn" id="listen"></button><button class="btn" id="with"></button><button class="btn go" id="gotit">${I.hand}Got it</button></div><div class="scroll"><span class="tempo"><button id="slow" aria-label="Slower">−</button><span id="tp"></span><button id="fast" aria-label="Faster">+</button></span>${phraseButtonsHTML(phraseCount)}</div></div>`;
}

/* ---- stars view: notes fall towards the keys ---- */

function fallingStarHTML(note, whites, columnWidth, pixelsPerBeat) {
  const black = isBlack(note.m);
  // A black key's star sits on the line between two columns.
  const column = black ? whites.indexOf(note.m - 1) + 0.5 : whites.indexOf(note.m);
  const height = Math.max(26, note.d * pixelsPerBeat - 8);
  return `<div class="nt ${black ? "b" : ""}" data-i="${note.i}" style="left:${column * columnWidth}%;width:${columnWidth}%;bottom:${note.t * pixelsPerBeat}px;height:${height}px"><svg viewBox="-12 -12 24 24"><path d="${STAR}" fill="${black ? "#16191a" : "#fff36b"}" stroke="${black ? "#fff" : "#0d3a40"}" stroke-width="1.500" stroke-linejoin="round"/></svg></div>`;
}

/** A rest is a band of night sky with a sleeping star, as tall as the rest is long. */
function fallingRestHTML(note, pixelsPerBeat) {
  const height = Math.max(26, note.d * pixelsPerBeat - 8);
  return `<div class="nt night" data-i="${note.i}" style="bottom:${note.t * pixelsPerBeat}px;height:${height}px">${starFriend("asleep", "#cfdcf2")}</div>`;
}

function starsHTML(notes, low, high, pixelsPerBeat) {
  const whites = WHITES.filter((midi) => midi >= low && midi <= high);
  const columnWidth = 100 / whites.length;
  const columns = whites.map((midi) => `<div class="col" style="--c:${COL[nameOf(midi)]}"></div>`).join("");
  const stars = notes
    .map((note) =>
      note.m === null
        ? fallingRestHTML(note, pixelsPerBeat)
        : fallingStarHTML(note, whites, columnWidth, pixelsPerBeat),
    )
    .join("");
  return `${columns}<div class="layer">${stars}</div>`;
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

/** One note or rest as a block whose width shows its length. */
function blockHTML(piece, { unit, colour, letters, flats, carriedOver }) {
  const size = `--d:${piece.d};--u:${unit}px`;
  if (piece.m === null) {
    return `<button class="bl rest" data-i="${piece.i}" style="${size}" aria-label="Rest">${starFriend("asleep", "#cfdcf2")}</button>`;
  }
  const look = colour ? cv(piece.m) : "--c:#fff;--on:#0d3a40;border:3px solid #0d3a40";
  const name = nameOf(piece.m, flats);
  const upperMark = piece.m >= 72 ? "<em></em>" : "";
  const text = carriedOver || !letters ? "" : name;
  return `<button class="bl ${piece.m >= 84 ? "hh" : ""}" data-i="${piece.i}" style="${look};${size}" aria-label="${name}">${upperMark}${text}</button>`;
}

function blocksHTML(bars, allNotes, firstShown, look) {
  let html = "";
  let lastIndex = -1; // the note that ended the bar before
  for (const measure of bars) {
    const index = measure.p[0].i;
    // Start a new row where a phrase starts.
    if (index !== firstShown && allNotes[index].p && index !== lastIndex) html += '<span class="br"></span>';

    const blocks = joinPieces(measure.p)
      .map((piece) => blockHTML(piece, { ...look, carriedOver: piece.tied && lastIndex === piece.i }))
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
  const top = stage.scrollTop + note.top - box.top - box.height * 0.3;
  if (jump || note.bottom > box.bottom - 20 || note.top < box.top) {
    stage.scrollTo({ top, behavior: jump || calm ? "auto" : "smooth" });
  }
}

/**
 * Opens the player for a song.
 *
 * @param {object} song
 * @param {object} [options] view ("stars", "blocks" or "staff"), colour, letters,
 *   clef ("treble", "bass" or "grand"),
 *   and, when played as part of the learning path, id (activity) and more (offer Next)
 */
export function player(song, options = {}) {
  const session = {
    view: options.view || state.view || "blocks",
    colour: options.colour ?? true,
    letters: options.letters ?? true,
    clef: options.clef || "treble",
    mode: "turn", // "turn" waits for the player; "listen" and "with" move by themselves
    current: 0, // index of the note to play next
    position: 0, // time shown, in quarter notes
    from: 0, // first note of the chosen part
    to: song.notes.length, // one past its last note
    part: undefined, // "all" or a phrase number as text
    tempo: state.tempo[song.id] || 100, // percent
    misses: 0, // wrong keys on the current note
    hits: 0, // notes found first time
    low: LOW,
    high: HIGH,
  };
  const { notes, endTime } = timeline(song);
  const phraseStarts = notes.filter((note) => note.p).map((note) => note.i);
  const range = smallRange(notes);
  const beatLength = song.time[1] === 8 && song.time[0] % 3 === 0 ? 1.5 : 4 / song.time[1];
  const fullBar = (4 * song.time[0]) / song.time[1];

  let wholeKeyboard = true;
  let keys;
  let fallingLayer;
  let frame = 0;
  let lastFrameTime = 0;
  let lastBeat = null;

  show(pageHTML(song, phraseStarts.length, Boolean(range)));
  const stage = $("#stage");

  const startOf = (i) => (i < notes.length ? notes[i].t : endTime);
  const pixelsPerBeat = () => Math.max(46, stage.clientHeight / (4.6 * Math.max(1, song.bpm / 100)));
  const clearHeard = () => notes.forEach((note) => (note.hit = false));
  const removeCountIn = () => $(".count", over)?.remove();

  /* ---- drawing ---- */

  function buildKeys() {
    const [low, high] = wholeKeyboard || !range ? [LOW, HIGH] : range;
    keys = keyboard($("#kb"), low, high, (midi) => handleNote(midi));
    session.low = low;
    session.high = high;
  }

  function drawStage(shown) {
    const width = stage.clientWidth;
    if (session.view === "stars") {
      stage.innerHTML = starsHTML(shown, session.low, session.high, pixelsPerBeat());
      fallingLayer = $(".layer", stage);
    } else if (session.view === "blocks") {
      const bars = layoutBars(song, shown, shown[0].t);
      // Width of one beat: fit about two bars across, within comfortable limits.
      const unit = Math.min(
        74,
        Math.max(38, (Math.min(width, 980) - 42) / Math.max(4, Math.min(8, fullBar * 2))),
      );
      const look = { unit, colour: session.colour, letters: session.letters, flats: song.flats };
      stage.innerHTML = blocksHTML(bars, notes, session.from, look);
    } else {
      const svg = staffSVG(song, shown, shown[0].t, {
        width: Math.min(stage.clientWidth, 1100) - 20,
        colour: session.colour,
        letters: session.letters,
        meter: true,
        clef: session.clef,
        scale: stage.clientWidth > 700 ? 2.1 : 1.4,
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
      element.classList.toggle("done", i < session.current);
      element.classList.toggle("on", i === session.current);
    });
    const waiting = session.mode === "turn" && session.current < session.to;
    keys.hint(waiting ? notes[session.current].m : 0);
    if (session.view !== "stars") scrollToCurrent(stage, jump);
    if (jump && session.mode === "turn") {
      session.position = startOf(session.current);
      placeStars();
    }
  }

  function placeStars() {
    if (fallingLayer) {
      fallingLayer.style.transform = `translateY(${session.position * pixelsPerBeat()}px)`;
    }
  }

  function updateControls() {
    $$("[data-view]").forEach((button) =>
      button.setAttribute("aria-pressed", button.dataset.view === session.view),
    );
    $("#col").hidden = $("#let").hidden = session.view === "stars";
    $("#clef").hidden = session.view !== "staff";
    $("#clef").textContent = CLEFS[session.clef].label;
    $("#col").setAttribute("aria-pressed", session.colour);
    $("#let").setAttribute("aria-pressed", session.letters);
    $("#tp").textContent = session.tempo + "%";
    $("#listen").innerHTML = session.mode === "listen" ? I.stop + "Stop" : I.play + "Listen";
    $("#with").innerHTML = session.mode === "with" ? I.stop + "Stop" : "Together";
    $("#gotit").disabled = session.mode !== "turn";
    $$("[data-ph]").forEach((button) =>
      button.setAttribute("aria-pressed", button.dataset.ph === (session.part ?? "all")),
    );
  }

  /* ---- playing ---- */

  /** The sleeping star breathes for about as long as the rest lasts. */
  function showNap(rest) {
    const star = $(`[data-i="${rest.i}"] .friend, [data-i="${rest.i}"] .nap`, stage);
    star?.animate?.([{ scale: 1 }, { scale: calm ? 1 : 1.35 }, { scale: 1 }], {
      duration: Math.max(700, (rest.d * 60000) / song.bpm),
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
    session.current = session.from;
    session.misses = session.hits = 0;
    skipRests();
    showProgress(true);
  }

  function waitForPlayer() {
    session.mode = "turn";
    removeCountIn();
    restart();
    updateControls();
  }

  /**
   * A note from the keys, the microphone (`fromMic`) or the Got it button (`sure`).
   */
  function handleNote(midi, fromMic, sure) {
    if (!fromMic && !sure) Sound.note(midi);
    if (session.mode !== "turn" || session.current >= session.to) return;
    const wanted = notes[session.current];

    if (sure || same(midi, wanted.m, fromMic)) {
      if (fromMic || sure) keys.flash(wanted.m);
      if (!session.misses) session.hits++;
      session.misses = 0;
      session.current++;
      skipRests();
      showProgress();
      if (session.current >= session.to) {
        setTimeout(() => {
          if (session.current >= session.to && stage.isConnected) complete();
        }, 600);
      }
    } else if (!fromMic) {
      session.misses++;
      keys.no(midi);
    }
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
      toast(hasNext ? "That part is ready. Here is the next one." : "Every part done. Now the whole song.");
      pickPart(hasNext ? String(next) : "all");
      return;
    }
    state.prog["song-" + song.id] = Math.max(got("song-" + song.id), stars);
    state.last = song.id;
    const { view, colour, letters, clef } = session;
    const again = () => player(song, { ...options, view, colour, letters, clef });
    finish(options.id, stars, `You played all of ${esc(song.title)}.`, again, options.more);
  }

  /** Starts "listen" or "with" mode, or stops it if it is already running. */
  function run(mode) {
    if (session.mode === mode) {
      waitForPlayer();
      return;
    }
    session.mode = mode;
    session.current = session.from;
    Sound.wake();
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

  /** While waiting for the player, glide to the current note. */
  function glide(seconds) {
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
    if (session.position < startOf(session.to)) {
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
    if (session.mode === "listen") Sound.note(note.m, (note.d * 60) / song.bpm);
    const lit = (note.d * 60000) / song.bpm / (session.tempo / 100) - 70;
    keys.flash(note.m, Math.max(130, lit));
  }

  function playAlong(seconds) {
    session.position += (((seconds * song.bpm) / 60) * session.tempo) / 100;
    if (session.mode === "with") metronome();

    let moved = false;
    while (session.current < session.to && notes[session.current].t <= session.position) {
      const note = notes[session.current];
      if (!note.hit) {
        note.hit = moved = true;
        sound(note);
      }
      if (session.position < startOf(session.current + 1)) break;
      note.hit = false;
      session.current++;
    }
    if (moved) showProgress();
    if (session.position >= startOf(session.to)) {
      clearHeard();
      waitForPlayer();
    }
    placeStars();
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
    session.current = session.from;
    skipRests();
    render();
    restart();
    updateControls();
  }

  /* ---- controls ---- */

  function redraw() {
    render();
    updateControls();
  }

  function changeTempo(change) {
    session.tempo = Math.min(150, Math.max(40, session.tempo + change));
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
    toastUndo(removed);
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
      redraw();
    };
    $("#let").onclick = () => {
      session.letters = !session.letters;
      redraw();
    };
    $("#clef").onclick = () => {
      session.clef = CLEFS[session.clef].next;
      redraw();
    };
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
    $("#edit")?.addEventListener("click", () => editor(song));
    $("#toy")?.addEventListener("click", explainToy);
    $("#del")?.addEventListener("click", removeSong);
  }

  function wireDock() {
    $("#listen").onclick = () => {
      clearHeard();
      run("listen");
    };
    $("#with").onclick = () => {
      clearHeard();
      removeCountIn();
      run("with");
    };
    $("#gotit").onclick = () => {
      if (session.current >= session.to) return;
      if (!Sound.mic) Sound.note(notes[session.current].m, 0, 0.5);
      handleNote(0, false, true);
    };
    $("#slow").onclick = () => changeTempo(-10);
    $("#fast").onclick = () => changeTempo(10);
    $(".dock").addEventListener("click", (event) => {
      const part = event.target.closest("[data-ph]")?.dataset.ph;
      if (part) pickPart(part);
    });
  }

  /** Tapping a note on the stage jumps to it. */
  function wireStage() {
    stage.onclick = (event) => {
      const i = event.target.closest("[data-i]")?.dataset.i;
      if (!i || session.mode !== "turn") return;
      session.current = Number(i);
      skipRests();
      const midi = notes[session.current]?.m;
      if (midi) Sound.note(midi);
      showProgress();
    };
  }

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
  input.onNote = handleNote;
  frame = requestAnimationFrame((now) => {
    lastFrameTime = now;
    tick(now);
  });
  resizeWatcher.observe(stage);
  whenClosed(() => {
    cancelAnimationFrame(frame);
    resizeWatcher.disconnect();
  });
}

/** After removing one of the player's own songs, offers to put it back. */
function toastUndo(song) {
  const box = $("#toast");
  box.innerHTML = "";
  box.append("Removed. ");
  const button = document.createElement("button");
  button.textContent = "Undo";
  button.style.cssText = "text-decoration:underline;pointer-events:auto;min-height:32px";
  button.onclick = () => {
    state.mine.unshift(song);
    save();
    box.classList.remove("on");
    refresh();
  };
  box.append(button);
  box.classList.add("on");
  setTimeout(() => box.classList.remove("on"), 6000);
}
