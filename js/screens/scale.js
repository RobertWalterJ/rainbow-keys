/** One scale: see its steps, hear it, and walk up and down it on the keys. */
import { $, $$, I, esc, show, bar, whenClosed, calm } from "../ui.js";
import { input, same, micBtn } from "../input.js";
import { songBy } from "../library.js";
import { Sound } from "../audio/sound.js";
import { keyboard } from "../draw/keyboard.js";
import { STAR } from "../draw/stars.js";
import { WHITES, LOW, HIGH, colOf, onOf } from "../music/pitch.js";
import { INSTRUMENTS } from "../data/instruments.js";
import { STEP_NAMES, STEP_SHORT, scaleNotes, scaleRun, speller } from "../music/theory.js";
import { finish } from "./games.js";
import { player } from "./player.js";
import { playground } from "./playground.js";
import { timers } from "./pulse.js";

const NOTE_MS = 430;
const ROOTS = Array.from({ length: 12 }, (_, i) => LOW + i);

const isQuarter = (note) => !Number.isInteger(note);

/** The fill for a note: its key colour, or both neighbours' colours for a note between keys. */
export function noteFill(note) {
  if (!isQuarter(note)) return colOf(note);
  return `linear-gradient(90deg, ${colOf(Math.floor(note))} 50%, ${colOf(Math.ceil(note))} 50%)`;
}

/** A note's short name, such as E♭, or E½♭ for a quarter tone below E. */
const shortName = (note, spell) => (isQuarter(note) ? `${spell(Math.ceil(note))}½♭` : spell(note));

const spokenName = (note, spell) => (isQuarter(note) ? `${spell(Math.ceil(note))} half flat` : spell(note));

function bubbleHTML(note, root, spell) {
  const ink = isQuarter(note) ? "#fff" : onOf(note);
  const kind = isQuarter(note) ? "nb q" : "nb";
  return `<span class="${kind}" style="--x:${(note - root) / 12};--fill:${noteFill(note)};--ink:${ink}" role="img" aria-label="${spokenName(note, spell)}">${shortName(note, spell)}<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="${STAR}"/></svg></span>`;
}

function arcHTML(from, to, root) {
  const step = to - from;
  return `<span class="arc${step > 2 ? " wide" : ""}${step < 2 ? " small" : ""}" style="--x:${(from - root) / 12};--w:${step / 12}" role="img" aria-label="${STEP_NAMES[step]}"><b aria-hidden="true">${STEP_SHORT[step]}</b></span>`;
}

/** The step strip: notes spaced by pitch, so a tone is visibly twice a semitone. */
function stripHTML(notes, root, spell) {
  const smallest = Math.min(...notes.slice(1).map((note, i) => note - notes[i]));
  const arcs = notes
    .slice(1)
    .map((note, i) => arcHTML(notes[i], note, root))
    .join("");
  const bubbles = notes.map((note) => bubbleHTML(note, root, spell)).join("");
  return `<div class="line" style="--min:${smallest}">${arcs}${bubbles}</div>`;
}

/** The white keys that just hold one octave from `root`. */
function keyRange(root) {
  const low = [...WHITES].reverse().find((midi) => midi <= root);
  const high = WHITES.find((midi) => midi >= root + 12) || HIGH;
  return [low, high];
}

function rootsHTML(scale, root) {
  return ROOTS.map((midi) => {
    const name = speller(scale, midi)(midi);
    return `<button class="pill" data-root="${midi}" aria-pressed="${midi === root}" aria-label="Start on ${name}">${name}</button>`;
  }).join("");
}

function pageHTML(scale, root, options) {
  const spell = speller(scale, root);
  const title = options.title || (scale.quarter ? scale.name : `${spell(root)} ${scale.name}`);
  const picker =
    scale.quarter || options.id
      ? "<div></div>"
      : `<div class="roots scroll" role="group" aria-label="Starting note">${rootsHTML(scale, root)}</div>`;
  const songs = options.id ? [] : (scale.songs || []).map(songBy).filter(Boolean);
  const songButtons = songs
    .map((song) => `<button class="pill" data-song="${esc(song.id)}">${esc(song.title)}</button>`)
    .join("");
  const quarterNote = scale.quarter
    ? '<p class="between">The two-colour notes live between two piano keys, so this one is for listening. Your ears can go where the piano cannot.</p>'
    : "";
  const along = scale.quarter ? "" : '<button class="btn go" id="along">Play along</button>';
  return `<div class="xp scalepage">${bar(title, micBtn())}${picker}
    <div class="sbody">
      <div class="strip" id="strip"></div>
      <p class="status f" id="status" role="status"></p>
      <div class="about">
        ${quarterNote}
        <h3>${esc(scale.feel)}</h3>
        ${scale.place ? `<p class="soft">${esc(scale.place)}</p>` : ""}
        <p>${esc(scale.about)}</p>
        ${scale.also ? `<p class="soft">Also called ${esc(scale.also)}.</p>` : ""}
        ${options.id || scale.quarter ? "" : '<div class="rowf"><button class="pill" id="free">Play freely with it</button></div>'}
        ${songButtons ? `<div class="rowf"><span class="soft">Hear it in a song</span>${songButtons}</div>` : ""}
      </div>
    </div>
    <div class="kwrap"><div id="kb"></div></div>
    <div class="sacts"><button class="btn" id="listen"></button>${along}</div>
  </div>`;
}

/** Marks the keys that belong to the scale and spells them the scale's way. */
function markKeys(element, notes, spell) {
  element.classList.add("scaled");
  for (const note of notes) {
    const key = !isQuarter(note) && element.querySelector(`[data-m="${note}"]`);
    if (!key) continue;
    key.classList.add("in");
    if (note === notes[0] || note === notes[notes.length - 1]) key.classList.add("tonic");
    key.querySelector("span").textContent = spell(note);
    key.setAttribute("aria-label", spell(note));
  }
}

/**
 * The full-screen page for one scale.
 *
 * @param {object} options scale (from SCALES), root (60 to 71), id and more (when it is a
 *   stage activity), title, play (start Play along at once)
 */
export function scaleScreen(options) {
  const { scale } = options;
  const root = scale.quarter ? scale.root : (options.root ?? scale.root);
  const spell = speller(scale, root);
  const up = scaleNotes(scale, root);
  const run = scaleRun(scale, root);
  const down = run.slice(up.length - 1).reverse(); // the way back, listed from low to high

  let mode = "free"; // or "listen" or "along"
  let position = 0; // index into run while playing along
  let slips = 0;
  let descending = false;

  show(pageHTML(scale, root, options), "toy");
  const clock = timers();
  whenClosed(clock.clear);

  const [low, high] = keyRange(root);
  const keys = keyboard($("#kb"), low, high, (midi) => handleNote(midi), INSTRUMENTS.piano);
  markKeys($("#kb"), [...up, ...down], spell);

  const drawStrip = (goingDown) => {
    descending = goingDown;
    $("#strip").innerHTML = stripHTML(goingDown ? down : up, root, spell);
  };

  /** The bubble that shows note `i` of the run, switching the strip when the way down differs. */
  const bubbleFor = (i) => {
    const goingDown = i >= up.length;
    if (scale.down && goingDown !== descending) drawStrip(goingDown);
    return $$("#strip .nb")[goingDown ? run.length - 1 - i : i];
  };

  const light = (bubble) => {
    $$("#strip .nb.on").forEach((other) => other.classList.remove("on"));
    bubble?.classList.add("on");
  };

  const setListenButton = () => {
    const playing = mode === "listen";
    $("#listen").innerHTML = playing ? `${I.stop}Stop` : `${I.play}Hear it`;
  };

  const rest = () => {
    mode = "free";
    clock.clear();
    keys.hint(0);
    setListenButton();
    $("#status").textContent = scale.down ? "Going up. The way down is different." : "";
    drawStrip(false);
  };

  const listen = () => {
    rest();
    mode = "listen";
    setListenButton();
    run.forEach((note, i) => {
      clock.later(() => {
        light(bubbleFor(i));
        $("#status").textContent = i < up.length ? "Going up" : "Coming down";
        Sound.note(note, 0.3);
        if (!isQuarter(note)) keys.flash(note, NOTE_MS - 80);
      }, i * NOTE_MS);
    });
    clock.later(rest, run.length * NOTE_MS + 500);
  };

  const prompt = () => {
    keys.hint(run[position]);
    $("#status").textContent = position < up.length ? "Walk up" : "Now walk down";
  };

  const playAlong = () => {
    rest();
    mode = "along";
    position = 0;
    slips = 0;
    prompt();
  };

  const complete = () => {
    const stars = slips <= 2 ? 3 : slips <= 6 ? 2 : 1;
    const name = scale.quarter ? scale.name : `${spell(root)} ${scale.name}`;
    finish(
      options.id,
      stars,
      `You walked ${esc(name)} up and down.`,
      () => scaleScreen({ ...options, root, play: true }),
      options.more,
    );
  };

  const advance = () => {
    const bubble = bubbleFor(position);
    light(bubble);
    bubble?.classList.add("done");
    navigator.vibrate?.(18);
    position++;
    keys.hint(0);
    if (position < run.length) {
      // the light stays a moment before the next key is shown
      clock.later(prompt, calm ? 0 : 140);
    } else {
      mode = "free";
      $("#status").textContent = "You made it home";
      clock.later(complete, 700);
    }
  };

  const handleNote = (midi, fromMic) => {
    if (!fromMic) Sound.note(midi);
    if (mode === "along") {
      if (same(midi, run[position], fromMic)) {
        if (fromMic) keys.flash(run[position]);
        advance();
      } else if (!fromMic) {
        slips++;
        keys.no(midi);
      }
    } else if (mode === "free") {
      const i = up.findIndex((note) => same(note, midi, fromMic));
      if (i >= 0) light(bubbleFor(i));
    }
  };

  input.onNote = handleNote;
  $("#listen").onclick = () => (mode === "listen" ? rest() : listen());
  $("#free")?.addEventListener("click", () => playground({ scale, root }));
  $("#along")?.addEventListener("click", playAlong);
  $(".roots")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-root]");
    if (!button) return;
    const midi = Number(button.dataset.root);
    Sound.note(midi);
    scaleScreen({ ...options, root: midi, play: false });
    $(`[data-root="${midi}"]`).focus({ preventScroll: true });
  });
  $(".sbody").addEventListener("click", (event) => {
    const button = event.target.closest("[data-song]");
    if (button) player(songBy(button.dataset.song));
  });

  rest();
  const chosen = $('.roots [aria-pressed="true"]');
  if (chosen) chosen.parentElement.scrollLeft = chosen.offsetLeft - chosen.parentElement.clientWidth / 2;
  if (options.play) playAlong();
}
