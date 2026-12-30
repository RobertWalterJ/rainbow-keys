/** The note editor: put a scan right, write a tune, or play one in on the real piano. */
import { state, save } from "../state.js";
import { $, $$, bar, esc, show, toast, whenClosed, I } from "../ui.js";
import { input, micBtn } from "../input.js";
import { Sound } from "../audio/sound.js";
import { LOW, HIGH, nameOf } from "../music/pitch.js";
import { INSTRUMENTS } from "../data/instruments.js";
import { barProblems, tidySong } from "../music/check.js";
import { staffSVG, noteSymbol } from "../draw/notation.js";
import { keyboard } from "../draw/keyboard.js";
import { player } from "./player.js";
import { refresh } from "../tabs.js";

const LENGTHS = [
  [4, "Whole note"],
  [2, "Half note"],
  [1, "Quarter note"],
  [0.5, "Eighth note"],
  [0.25, "Sixteenth note"],
];
const TIMES = ["2/4", "3/4", "4/4", "5/4", "3/8", "6/8", "7/8", "9/8", "12/8"];
const UNDO_STEPS = 60;

const isDotted = (length) => LENGTHS.some(([plain]) => Math.abs(length - plain * 1.5) < 0.01);
const undotted = (length) => (isDotted(length) ? length / 1.5 : length);

export const emptySong = () => ({
  title: "My tune",
  credit: "",
  time: [4, 4],
  pick: 0,
  bpm: 96,
  flats: false,
  notes: [],
});

function pageHTML(song, picture) {
  const lengths = LENGTHS.map(
    ([length, name]) =>
      `<button data-len="${length}" aria-label="${name}" title="${name}">${noteSymbol(length)}</button>`,
  ).join("");
  const times = TIMES.map(
    (time) => `<option ${time === song.time.join("/") ? "selected" : ""}>${time}</option>`,
  ).join("");
  return `${bar("Edit the music", `<button class="btn go sm" id="done">Save and play</button>`)}
  <div class="edtop">
    <input id="title" value="${esc(song.title)}" aria-label="Name">
    <label>Time <select id="time">${times}</select></label>
    <label>Speed <input id="bpm" type="number" min="30" max="240" value="${song.bpm}"></label>
    ${picture ? '<button class="pill" id="compare" aria-pressed="false">Show scan</button>' : ""}
  </div>
  <div id="stage" class="edstage"><div id="scan" hidden></div><p id="check" role="status"></p><div class="score" id="score"></div></div>
  <div class="kwrap"><div id="kb" style="--kh:min(15vh,120px)"></div></div>
  <div class="dock eddock">
    <div class="rowf"><div class="seg" role="group" aria-label="What the keys do"><button data-mode="add">Add</button><button data-mode="change">Change</button></div>${micBtn()}</div>
    <div class="lens" role="group" aria-label="Note length">${lengths}<button data-act="dot">Dot</button><button data-act="rest">Rest</button></div>
    <div class="rowf edacts"><button class="pill" data-act="hear">Hear it</button><button class="pill" data-act="delete">Delete</button><button class="pill" data-act="undo">Undo</button><button class="pill" data-act="barline" id="barline" hidden>New bar here</button></div>
  </div>`;
}

const beats = (amount) => {
  const whole = Math.floor(amount);
  const part = { 0.25: "¼", 0.5: "½", 0.75: "¾" }[amount - whole] || "";
  return `${whole || !part ? whole : ""}${part} ${amount > 1 ? "beats" : "beat"}`;
};

/**
 * @param {object} original the song to edit; one with an id replaces the saved copy
 * @param {object} [options] picture: a canvas of the scanned page, to compare with
 */
export function editor(original, { picture } = {}) {
  let song = structuredClone(original);
  let at = song.notes.length ? 0 : -1; // the chosen note, -1 before any
  let mode = song.notes.length ? "change" : "add";
  let length = 1;
  const past = [];
  let playing = 0;

  show(pageHTML(song, picture), "toy");
  const keys = keyboard(
    $("#kb"),
    LOW,
    HIGH,
    (midi) => {
      Sound.note(midi);
      enter(midi);
    },
    INSTRUMENTS.piano,
  );

  function remember() {
    past.push(JSON.stringify({ song, at }));
    if (past.length > UNDO_STEPS) past.shift();
  }

  function draw() {
    const notes = song.notes.map((note, i) => ({ ...note, i }));
    const width = $("#stage").clientWidth - 20;
    $("#score").innerHTML = notes.length
      ? staffSVG(song, notes, -(song.pick || 0), {
          width,
          colour: true,
          letters: true,
          meter: true,
          scale: width > 700 ? 1.9 : 1.4,
        })
      : "<p>Tap the keys below, or play the real piano, to write the first note.</p>";
    showChoice();
    showProblems();
  }

  function showChoice() {
    $$("#score .g").forEach((element) => element.classList.toggle("on", Number(element.dataset.i) === at));
    const note = song.notes[at];
    const shown = mode === "change" && note ? note.d : length;
    $$("[data-len]").forEach((button) =>
      button.setAttribute("aria-pressed", Math.abs(Number(button.dataset.len) - undotted(shown)) < 0.01),
    );
    $('[data-act="dot"]').setAttribute("aria-pressed", isDotted(shown));
    $('[data-act="rest"]').setAttribute("aria-pressed", mode === "change" && note?.m === null);
    $$("[data-mode]").forEach((button) => button.setAttribute("aria-pressed", button.dataset.mode === mode));
    $('[data-act="undo"]').disabled = !past.length;
    $('[data-act="delete"]').disabled = !note;
    const scanned = song.notes.some((other) => other.bar);
    $("#barline").hidden = !scanned || mode === "add" || at < 1;
    $("#barline").setAttribute("aria-pressed", Boolean(note?.bar));
    keys.hint(mode === "change" ? note?.m || 0 : 0);
  }

  function showProblems() {
    const problems = song.notes.length ? barProblems(song) : [];
    $("#check").innerHTML = problems.length
      ? `${problems.length === 1 ? "One bar does" : `${problems.length} bars do`} not add up: ${problems
          .slice(0, 6)
          .map(
            ({ number, from, extra }) =>
              `<button class="pill" data-go="${from}">Bar ${number}, ${beats(Math.abs(extra))} ${extra > 0 ? "too long" : "short"}</button>`,
          )
          .join(" ")}`
      : "";
  }

  function choose(index) {
    at = Math.max(-1, Math.min(song.notes.length - 1, index));
    showChoice();
    $(`#score .g[data-i="${at}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  /** A key, or a rest when `midi` is null: added after the chosen note, or put in its place. */
  function enter(midi) {
    remember();
    if (mode === "change" && song.notes[at]) {
      song.notes[at].m = midi;
    } else {
      at++;
      song.notes.splice(at, 0, { m: midi, d: length, p: false });
    }
    draw();
    choose(at);
  }

  function setLength(value) {
    if (mode === "change" && song.notes[at]) {
      remember();
      song.notes[at].d = value;
      draw();
    } else {
      length = value;
      showChoice();
    }
  }

  const actions = {
    dot() {
      const now = mode === "change" && song.notes[at] ? song.notes[at].d : length;
      setLength(isDotted(now) ? undotted(now) : now * 1.5);
    },
    rest: () => enter(null),
    delete() {
      if (!song.notes[at]) return;
      remember();
      const [gone] = song.notes.splice(at, 1);
      // Keep the bar line and phrase mark that sat on the deleted note.
      const next = song.notes[at];
      if (next) {
        next.bar ||= gone.bar;
        next.p ||= gone.p;
      }
      at = Math.min(at, song.notes.length - 1);
      draw();
    },
    undo() {
      const before = past.pop();
      if (!before) return;
      ({ song, at } = JSON.parse(before));
      $("#time").value = song.time.join("/");
      draw();
    },
    barline() {
      remember();
      song.notes[at].bar = !song.notes[at].bar;
      draw();
    },
    hear,
  };

  /** Plays from the chosen note to the end; a second tap stops. */
  function hear() {
    const button = $('[data-act="hear"]');
    if (playing) {
      clearTimeout(playing);
      playing = 0;
      button.textContent = "Hear it";
      return;
    }
    let index = Math.max(0, at);
    button.textContent = "Stop";
    const step = () => {
      const note = song.notes[index];
      if (!note) {
        playing = 0;
        button.textContent = "Hear it";
        return;
      }
      choose(index++);
      if (note.m !== null) Sound.note(note.m, (note.d * 60) / song.bpm);
      playing = setTimeout(step, (note.d * 60000) / song.bpm);
    };
    step();
  }

  const hasNotes = () => song.notes.some((note) => note.m !== null);
  const written = () => JSON.stringify([song, $("#title").value, $("#bpm").value]);
  const before = written();
  let finished = false;

  /** Puts the song in My music, new or in place of the copy that was opened. */
  function keep() {
    const kept = tidySong({
      ...structuredClone(song),
      title: $("#title").value.trim() || "My tune",
    });
    kept.notes.forEach((note) => delete note.bar);
    delete kept.fit;
    delete kept.part;
    const place = state.mine.findIndex((mine) => mine.id === kept.id);
    if (place >= 0) state.mine[place] = kept;
    else state.mine.unshift((kept.id = "my" + Date.now().toString(36)) && kept);
    save();
    return kept;
  }

  function finishEditing() {
    if (!hasNotes()) {
      toast("Add a note first.");
      return;
    }
    finished = true;
    player(keep());
  }

  /** Leaving any other way keeps the work too. Undo puts back what was there. */
  function keepOnLeaving() {
    clearTimeout(playing);
    if (finished || !hasNotes() || written() === before) return;
    const old = state.mine.find((mine) => mine.id === song.id);
    const { id } = keep();
    setTimeout(() =>
      toast("Kept in My music.", [
        "Undo",
        () => {
          const place = state.mine.findIndex((mine) => mine.id === id);
          state.mine.splice(place, 1, ...(old ? [old] : []));
          save();
          refresh();
        },
      ]),
    );
  }

  $(".eddock").onclick = (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { len, act, mode: newMode } = button.dataset;
    if (len) setLength(Number(len));
    else if (act) actions[act]();
    else if (newMode) {
      mode = newMode;
      if (mode === "add" && song.notes[at]) length = song.notes[at].d;
      showChoice();
    }
  };
  $("#score").onclick = (event) => {
    const index = event.target.closest("[data-i]")?.dataset.i;
    if (index === undefined) return;
    mode = "change";
    choose(Number(index));
    if (song.notes[at].m) Sound.note(song.notes[at].m);
  };
  $("#check").onclick = (event) => {
    const from = event.target.closest("[data-go]")?.dataset.go;
    if (from === undefined) return;
    mode = "change";
    choose(Number(from));
  };
  $("#time").onchange = (event) => {
    remember();
    song.time = event.target.value.split("/").map(Number);
    draw();
  };
  $("#bpm").onchange = (event) => {
    song.bpm = Math.max(30, Math.min(240, Number(event.target.value) || 96));
    event.target.value = song.bpm;
  };
  $("#done").onclick = finishEditing;
  $("#compare")?.addEventListener("click", (event) => {
    const box = $("#scan");
    if (!box.firstChild) box.append(picture);
    box.hidden = !box.hidden;
    event.currentTarget.setAttribute("aria-pressed", !box.hidden);
  });
  input.onNote = (midi, heard) => {
    if (!heard) Sound.note(midi);
    while (midi < LOW) midi += 12;
    while (midi > HIGH) midi -= 12;
    keys.flash(midi);
    enter(midi);
  };
  whenClosed(keepOnLeaving);
  draw();
}
