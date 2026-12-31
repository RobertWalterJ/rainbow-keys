/**
 * The playground: pick a home note and a scale, and play. Nothing is scored. The scale is drawn as a shape on a
 * circle of all twelve notes, its keys stay lit, and the page says what was played.
 */
import { $, $$, I, esc, show, bar, whenClosed } from "../ui.js";
import { input, micBtn } from "../input.js";
import { Sound } from "../audio/sound.js";
import { ontoToy } from "../audio/hearing.js";
import { keyboard } from "../draw/keyboard.js";
import { INSTRUMENTS } from "../data/instruments.js";
import { colOf, instrument, isBlack, nameOf, onOf } from "../music/pitch.js";
import { SCALES, scaleNotes, speller } from "../music/theory.js";
import { PLAYABLE, chordsIn, keyThatFits, nameChord, neighbours, signOf } from "../music/harmony.js";
import { playChord } from "./ear.js";
import { timers } from "./pulse.js";

const NOTE_MS = 430;
const TOGETHER_MS = 900; // notes this close to each other are heard as one chord
const REMEMBERED = 10; // how many notes back the page looks to tell which key somebody is in
const RADIUS = 40; // of the circle, in percent of its box

/** Where a note sits, like the hours of a clock, with home at the top. */
function spot(semitones, radius = RADIUS) {
  const angle = (semitones / 12) * 2 * Math.PI;
  return [50 + radius * Math.sin(angle), 50 - radius * Math.cos(angle)];
}

const cornersOf = (semitones) =>
  semitones
    .map((each) =>
      spot(each)
        .map((n) => n.toFixed(2))
        .join(","),
    )
    .join(" ");

const mod12 = (n) => ((n % 12) + 12) % 12;

/** One note on the circle. Those in the scale are large and in the colour of their key. */
function dotHTML(midi, root, isInside, spell) {
  const [x, y] = spot(midi - root);
  const look = `left:${x}%;top:${y}%;--c:${colOf(midi)};--on:${onOf(midi)}`;
  const kind = `${isInside ? "in" : ""} ${midi === root ? "tonic" : ""}`;
  return `<button class="dot ${kind}" data-m="${midi}" style="${look}">${spell(midi)}</button>`;
}

function pickersHTML() {
  const groups = [...new Set(PLAYABLE.map((scale) => scale.group))];
  const scales = groups.map((group) => {
    const options = PLAYABLE.filter((scale) => scale.group === group).map(
      (scale) => `<option value="${scale.id}">${esc(scale.name)}</option>`,
    );
    return `<optgroup label="${esc(group)}">${options.join("")}</optgroup>`;
  });
  return `<label>Home<select id="home"></select></label><label class="long">Scale<select id="scale">${scales.join("")}</select></label>`;
}

const PAGE = () => `<div class="xp playground">${bar("Playground", micBtn())}
  <div class="pickers">${pickersHTML()}</div>
  <div class="circle"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${RADIUS}"/><polygon id="shape"/><polygon id="chordshape"/></svg><div id="dots"></div><p id="now" role="status"></p>
    <button class="corner" id="listen"></button><button class="corner" id="hum" aria-pressed="false" title="Hum the home note">${I.ear}Hum</button></div>
  <div class="facts"><p id="told" aria-live="polite"></p><div class="scroll" id="chords" role="group" aria-label="Chords in this key"></div><div id="ways"></div></div>
  <div class="kwrap"><div id="kb"></div></div>
</div>`;

/** @param {object} [options] scale (from SCALES) and root (60 to 71) to start with */
export function playground(options = {}) {
  let scale = options.scale || SCALES[0];
  let root = 60 + mod12(options.root ?? 60);
  let spell; // names notes the way this key does
  let inside; // the notes of the scale, 0 for home up to 11
  let keys;
  let keysToy; // the toy whose keys are drawn
  let lately = []; // { midi, at } of the last notes played
  let playing = false;

  show(PAGE(), "toy");
  const clock = timers();
  whenClosed(() => {
    clock.clear();
    Sound.hum(0);
  });

  const keyName = (key) => `${speller(key.scale, key.root)(key.root)} ${key.scale.name.split(/,| and /)[0]}`;
  const here = () => keyName({ scale, root });
  const isInside = (midi) => inside.includes(mod12(midi - root));

  /* ---- drawing ---- */

  /** The keys of the toy itself, or a piano when the toy lacks some notes of this scale. */
  function buildKeys() {
    const onToy = scaleNotes(scale, root).every((note) =>
      instrument.keys.some((key) => mod12(key - note) === 0),
    );
    const toy = onToy ? instrument : INSTRUMENTS.piano;
    if (toy !== keysToy) {
      keysToy = toy;
      keys = keyboard($("#kb"), toy.keys[0], toy.keys.at(-1), (midi) => played(midi), toy);
    }
    $("#kb").classList.add("scaled");
    for (const key of $$("#kb [data-m]")) {
      const midi = Number(key.dataset.m);
      key.classList.toggle("in", isInside(midi));
      key.classList.toggle("tonic", mod12(midi - root) === 0);
      const label = $("span", key);
      label.firstChild.textContent = isInside(midi) ? spell(midi) : nameOf(midi);
      key.setAttribute("aria-label", label.firstChild.textContent);
    }
  }

  function drawCircle() {
    const notes = Array.from({ length: 12 }, (_, i) => root + i);
    $("#dots").innerHTML = notes.map((midi) => dotHTML(midi, root, isInside(midi), spell)).join("");
    $("#shape").setAttribute("points", cornersOf(inside));
    $("#chordshape").setAttribute("points", "");
  }

  const chordName = (chordRoot, chord) => spell(chordRoot) + signOf(chord);

  function drawChords() {
    const chords = chordsIn(scale, root).map(
      ({ number, root: low, chord }) =>
        `<button class="chord" data-low="${low}" data-kind="${chord.name}" aria-label="${spell(low)} ${chord.name.toLowerCase()}" style="--c:${colOf(low)}"><b>${chordName(low, chord)}</b><small>${number === 1 ? "home" : number}</small></button>`,
    );
    $("#chords").innerHTML =
      chords.join("") || '<p class="soft">No simple chords here. Play its notes one by one.</p>';
  }

  const wayHTML = (key) =>
    `<button class="pill" data-go="${key.scale.id}:${key.root}">${esc(keyName(key))}</button>`;

  function drawWays() {
    const { same, near } = neighbours(scale, root);
    const group = (title, list) =>
      list.length ? `<h3>${title}</h3><div class="rowf">${list.map(wayHTML).join("")}</div>` : "";
    $("#ways").innerHTML =
      group("Change one note", near) +
      group("Same notes, new home", same.slice(0, 7)) +
      `<p class="soft">${esc(scale.feel)}. ${esc(scale.about)}</p>`;
  }

  function choose(nextScale, nextRoot) {
    scale = nextScale;
    root = 60 + mod12(nextRoot);
    spell = speller(scale, root);
    inside = scaleNotes(scale, root)
      .slice(0, -1)
      .map((note) => note - root);
    lately = [];
    const homes = Array.from({ length: 12 }, (_, i) => 60 + i);
    $("#home").innerHTML = homes
      .map((midi) => `<option value="${midi}">${speller(scale, midi)(midi)}</option>`)
      .join("");
    $("#home").value = root;
    $("#scale").value = scale.id;
    stop();
    drawCircle();
    buildKeys();
    drawChords();
    drawWays();
    say(spell(root), `Home is ${spell(root)}. The lit keys belong to ${here()}.`);
    if (Sound.humming) Sound.hum(root);
  }

  /** The big word in the middle of the circle, and the sentence below it. */
  function say(big, sentence) {
    $("#now").textContent = big;
    $("#told").textContent = sentence;
  }

  /* ---- what was played ---- */

  const light = (midi) => {
    const dot = $$("#dots .dot")[mod12(midi - root)];
    dot.classList.remove("on");
    void dot.offsetWidth; // forces a reflow so the animation starts again
    dot.classList.add("on");
  };

  const showChord = (midis) => {
    const corners = [...new Set(midis.map((midi) => mod12(midi - root)))].sort((a, b) => a - b);
    $("#chordshape").setAttribute("points", cornersOf(corners));
  };

  function describeNote(midi) {
    const place = inside.indexOf(mod12(midi - root));
    if (place === 0) return `${spell(midi)} is home.`;
    if (place > 0) return `${spell(midi)} is note ${place + 1} of ${here()}.`;
    return `${spell(midi)} is a visitor. It is not in ${here()}, so it stands out.`;
  }

  function describeChord(chord) {
    const name = `${spell(chord.root)} ${chord.name}`;
    const place = inside.indexOf(mod12(chord.root - root));
    const notes = lately.map(({ midi }) => midi);
    if (place < 0 || !notes.every(isInside)) return `You played ${name}, a chord from outside ${here()}.`;
    return place === 0
      ? `You played ${name}, the home chord of ${here()}.`
      : `You played ${name}, chord ${place + 1} of ${here()}.`;
  }

  /** After a few notes from outside: the key that they do belong to, as a button to go there. */
  function offerKey() {
    const notes = lately.map(({ midi }) => midi);
    // When all of them together fit nothing, the older ones may be from before a change of key.
    for (let start = 0; start < notes.length; start++) {
      const key = keyThatFits(notes.slice(start), scale, root);
      if (!key) continue;
      $("#told").insertAdjacentHTML("beforeend", ` Your notes fit ${wayHTML(key)}`);
      return;
    }
  }

  function played(midi, fromMic) {
    if (fromMic) {
      midi = ontoToy(midi, keysToy);
      keys.flash(midi, 300);
    } else {
      Sound.note(midi);
    }
    if (playing) stop();
    const at = performance.now();
    lately = [...lately, { midi, at }].slice(-REMEMBERED);
    light(midi);
    const together = lately.filter((note) => at - note.at < TOGETHER_MS).map((note) => note.midi);
    const chord = nameChord(together);
    if (chord) {
      showChord(together);
      say(spell(chord.root) + chord.sign, describeChord(chord));
    } else {
      $("#chordshape").setAttribute("points", "");
      say(spell(midi), describeNote(midi));
    }
    offerKey();
  }

  function hearChord(low, kind) {
    stop();
    const found = chordsIn(scale, root).find((each) => each.root === low && each.chord.name === kind);
    const notes = found.chord.steps.map((step) => low + step);
    Sound.wake();
    playChord(clock, low, found.chord.steps);
    notes.forEach((midi) => {
      keys.flash(midi, 1400);
      light(midi);
    });
    showChord(notes);
    say(
      chordName(low, found.chord),
      `${notes.map(spell).join(", ")}. ${spell(low)} ${kind.toLowerCase()} is ${found.number === 1 ? "the home chord" : `chord ${found.number}`} of ${here()}.`,
    );
  }

  /* ---- listening ---- */

  function stop() {
    playing = false;
    clock.clear();
    $("#listen").innerHTML = `${I.play}Hear it`;
  }

  function listen() {
    stop();
    playing = true;
    $("#listen").innerHTML = `${I.stop}Stop`;
    $("#chordshape").setAttribute("points", "");
    scaleNotes(scale, root).forEach((midi, i) =>
      clock.later(() => {
        Sound.note(midi, 0.3);
        keys.flash(midi, NOTE_MS - 80);
        light(midi);
        say(spell(midi), describeNote(midi));
      }, i * NOTE_MS),
    );
    clock.later(stop, (scale.steps.length + 1) * NOTE_MS);
  }

  function toggleHum() {
    const on = !Sound.humming;
    if (on && Sound.mic) {
      $("#told").textContent = "The hum rests while the app is listening, so that it hears only you.";
      return;
    }
    Sound.wake();
    Sound.hum(on ? root : 0);
    $("#hum").setAttribute("aria-pressed", on);
  }

  input.onNote = played;
  $("#listen").onclick = () => (playing ? stop() : listen());
  $("#hum").onclick = toggleHum;
  $("#mic")?.addEventListener("click", () => {
    Sound.hum(0);
    $("#hum").setAttribute("aria-pressed", false);
  });
  $("#home").onchange = (event) => choose(scale, Number(event.target.value));
  $("#scale").onchange = (event) =>
    choose(
      SCALES.find(({ id }) => id === event.target.value),
      root,
    );
  $("#dots").onclick = (event) => {
    const midi = Number(event.target.closest("[data-m]")?.dataset.m);
    if (!midi) return;
    played(midi);
    keys.flash(midi, 300);
  };
  $("#chords").onclick = (event) => {
    const button = event.target.closest(".chord");
    if (button) hearChord(Number(button.dataset.low), button.dataset.kind);
  };
  $(".facts").addEventListener("click", (event) => {
    const [id, home] = event.target.closest("[data-go]")?.dataset.go.split(":") || [];
    if (!id) return;
    choose(
      SCALES.find((each) => each.id === id),
      Number(home),
    );
    listen();
  });

  choose(scale, root);
}
