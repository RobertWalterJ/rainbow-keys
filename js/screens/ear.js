/** Ear games: hear something, then choose between big picture buttons. */
import { $, esc, show, bar, whenClosed, shuffle } from "../ui.js";
import { Sound } from "../audio/sound.js";
import { INTERVALS, CHORDS } from "../music/theory.js";
import { finish } from "./games.js";
import { timers, clickAt } from "./pulse.js";

const ROUNDS = 8;
const CLICK_GAP = 0.3; // seconds

const pick = (list) => list[(Math.random() * list.length) | 0];
const randomRoot = () => 60 + ((Math.random() * 10) | 0);

/* ---- pictures, drawn in the icon style ---- */

const picture = (body) => `<svg viewBox="0 0 96 48" aria-hidden="true">${body}</svg>`;
const circle = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;

const PICTURES = {
  semitone: picture(circle(40, 30, 8) + circle(58, 22, 8)),
  tone: picture(circle(20, 36, 8) + circle(76, 12, 8)),
  sun: picture(
    circle(48, 24, 10) +
      '<path class="line" d="M48 3v6M48 39v6M27 24h6M63 24h6M33 9l4 4M59 35l4 4M63 9l-4 4M37 35l-4 4"/>',
  ),
  moon: picture('<path d="M55 5a20 20 0 1 0 13 32A17 17 0 0 1 55 5Z"/>'),
  twos: picture(circle(20, 24, 11) + circle(40, 24, 6) + circle(58, 24, 11) + circle(78, 24, 6)),
  threes: picture(circle(27, 24, 11) + circle(52, 24, 6) + circle(70, 24, 6)),
};

/** Two dots as far apart in height as the interval is wide. */
const intervalPicture = (size) => picture(circle(30, 24 + size * 1.5, 6) + circle(66, 24 - size * 1.5, 6));

/* ---- sounds: each returns how long it lasts, in milliseconds ---- */

function playNotes(clock, root, size) {
  clock.later(() => Sound.note(root, 0.4), 0);
  clock.later(() => Sound.note(root + size, 0.6), 520);
  return 1300;
}

/** A chord, note by note and then all together. */
export function playChord(clock, root, steps) {
  steps.forEach((step, i) => clock.later(() => Sound.note(root + step, 0.2, 0.8), i * 260));
  const together = steps.length * 260 + 200;
  clock.later(() => steps.forEach((step) => Sound.note(root + step, 0.8, 0.6)), together);
  return together + 1000;
}

function playMeter(beats) {
  const ac = Sound.wake();
  const total = 12; // the same length for twos and threes
  for (let i = 0; i < total; i++) clickAt(ac, ac.currentTime + 0.1 + i * CLICK_GAP, i % beats ? 0 : 2);
  return total * CLICK_GAP * 1000 + 300;
}

/* ---- the four games ---- */

const chordSteps = (name) => CHORDS.find((chord) => chord.name === name).steps;

/**
 * Each game: its question, its choices for a round, and how to sound any choice
 * over the same starting note.
 */
const GAMES = {
  steps: {
    title: "Small step or big step?",
    ask: "Small step or big step?",
    choices: () => [
      { key: 1, word: "Small step", hint: "semitone", picture: PICTURES.semitone },
      { key: 2, word: "Big step", hint: "tone", picture: PICTURES.tone },
    ],
    tip: "You will hear two notes. A small step is a semitone, the very next key. A big step is a tone, with one key in between.",
    play: (clock, key, root) => playNotes(clock, root, key),
  },
  mood: {
    title: "Major or minor?",
    ask: "Bright or dark?",
    choices: () => [
      { key: "Major", word: "Major", hint: "bright", picture: PICTURES.sun },
      { key: "Minor", word: "Minor", hint: "dark", picture: PICTURES.moon },
    ],
    tip: "You will hear three notes, then all of them together. Only the middle one differs: in a minor chord it is a semitone lower.",
    play: (clock, key, root) => playChord(clock, root, chordSteps(key)),
  },
  meter: {
    title: "Twos or threes?",
    ask: "Twos or threes?",
    choices: () => [
      { key: 2, word: "Twos", hint: "march", picture: PICTURES.twos },
      { key: 3, word: "Threes", hint: "waltz", picture: PICTURES.threes },
    ],
    tip: "Find the strong beat and count until it comes again. Swaying helps.",
    play: (clock, key) => playMeter(key),
  },
  intervals: {
    title: "Which distance?",
    ask: "How far apart?",
    choices: () =>
      shuffle(INTERVALS)
        .slice(0, 3)
        .sort((a, b) => a.size - b.size)
        .map((interval) => ({
          key: interval.size,
          word: interval.name,
          hint: interval.short || "",
          picture: intervalPicture(interval.size),
          like: interval.like,
        })),
    tip: "The distance between two notes is called an interval. Sing both notes and think of a song that starts that way.",
    play: (clock, key, root) => playNotes(clock, root, key),
  },
};

const answerHTML = (choice, i) =>
  `<button class="answer" data-i="${i}">${choice.picture}<b class="f">${esc(choice.word)}</b><span class="soft sm">${esc(choice.hint)}</span></button>`;

/**
 * Eight rounds of listening.
 *
 * @param {object} options kind ("steps", "mood", "meter" or "intervals"), id and more
 *   (when it is a stage activity), title
 */
export function earGame(options) {
  const game = GAMES[options.kind];
  let round = 0;
  let clean = 0; // rounds answered right first time
  let choices = [];
  let answer = 0; // index of the right choice
  let root = 60;
  let missed = false;
  let locked = false;
  let previous = null;

  show(
    `<div class="xp ear">${bar(options.title || game.title)}
    <div class="sfield">
      <div class="dots" id="d"></div>
      <h1>${game.ask}</h1>
      <p class="tip soft">${game.tip}</p>
      <button class="btn" id="rep">Hear it again</button>
      <p class="status f" id="status" role="status"></p>
    </div>
    <div class="answers" id="answers"></div>
  </div>`,
    "screen",
  );
  const clock = timers();
  whenClosed(clock.clear);

  const drawDots = () => {
    $("#d").innerHTML = Array.from(
      { length: ROUNDS },
      (_, i) => `<i class="${i < round ? "y" : ""}"></i>`,
    ).join("");
  };

  const button = (i) => $(`.answer[data-i="${i}"]`);
  const sound = (i) => game.play(clock, choices[i].key, root);
  const replay = () => {
    clock.clear();
    sound(answer);
  };

  const newRound = () => {
    choices = game.choices();
    do answer = choices.indexOf(pick(choices));
    while (options.kind === "intervals" && choices[answer].key === previous);
    previous = choices[answer].key;
    root = randomRoot();
    missed = false;
    locked = false;
    drawDots();
    $("#status").textContent = "Listen";
    $("#answers").innerHTML = choices.map(answerHTML).join("");
    clock.later(replay, 450);
  };

  const next = () => {
    if (round < ROUNDS) {
      newRound();
      return;
    }
    finish(
      options.id,
      clean >= 7 ? 3 : clean >= 5 ? 2 : 1,
      `${clean} of ${ROUNDS} heard first time.`,
      () => earGame(options),
      options.more,
    );
  };

  const right = () => {
    const choice = choices[answer];
    locked = true;
    if (!missed) clean++;
    round++;
    drawDots();
    clock.clear();
    button(answer).classList.add("yes");
    $("#status").textContent = choice.like ? `Yes! Like ${choice.like}` : "Yes!";
    navigator.vibrate?.(20);
    clock.later(next, choice.like ? 2400 : 900);
  };

  /** Plays the guess and then the right one, lighting each, so the ear can compare. */
  const compare = (guess) => {
    missed = true;
    locked = true;
    clock.clear();
    button(guess).classList.add("tried");

    const playBoth = () => {
      $("#status").textContent = `This is ${choices[guess].word.toLowerCase()}`;
      button(guess).classList.add("sounding");
      const first = sound(guess);
      clock.later(() => {
        button(guess).classList.remove("sounding");
        button(answer).classList.add("sounding");
        const like = choices[answer].like;
        $("#status").textContent =
          `We played ${choices[answer].word.toLowerCase()}${like ? `, like ${like}` : ""}`;
        const second = sound(answer);
        clock.later(() => {
          button(answer).classList.remove("sounding");
          button(answer).classList.add("hintme");
          locked = false;
        }, second);
      }, first);
    };
    clock.later(playBoth, 350);
  };

  $("#answers").onclick = (event) => {
    const chosen = event.target.closest("[data-i]");
    if (!chosen || locked) return;
    const i = Number(chosen.dataset.i);
    if (i === answer) right();
    else compare(i);
  };
  $("#rep").onclick = () => {
    if (locked) return;
    Sound.wake();
    replay();
  };
  newRound();
}
