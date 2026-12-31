/** Home, for the grown-up: one song to learn this week, then two things to do with it away from the screen. */
import { $, esc, view, I } from "../ui.js";
import { state, save } from "../state.js";
import { canStudy, canTry, childName, learnAs, personal } from "../family.js";
import { go } from "../tabs.js";
import { input } from "../input.js";
import { songBy, forToy } from "../library.js";
import { instrument } from "../music/pitch.js";
import { WEEKS, TOGETHER, SOUNDS } from "../data/weeks.js";
import { opening, tilesHTML } from "../draw/tiles.js";
import { starFriend } from "../draw/stars.js";
import { player } from "./player.js";
import { playTogether, whySound } from "./moment.js";
import { littleOnes } from "./little.js";
import { pictureHTML, toysPage } from "./toy.js";
import { helpPage } from "./guide.js";
import { installBtn } from "../install.js";

const arrow = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const TWO = arrow(
  "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm9 2a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600ZM2.500 19.500c0-3 2.500-5 5.500-5s5.500 2 5.500 5M15.500 16.300c2.800-.8 6 .8 6 3.200",
);
const WAVE = arrow("M3 12h2.500L8 5l4 14 4-11 2 4h3");

const tilesIcon = arrow("M5 19V9M12 19V5M19 19v-7");

const chosenWeek = () => (Number.isInteger(state.week) ? state.week : 0) % WEEKS.length;

function turnTo(week) {
  state.week = (week + WEEKS.length) % WEEKS.length;
  save();
  todayScreen();
}

/** This week's sound idea, or another one when it needs a toy that is not at home. */
function soundFor(at) {
  const { sound } = WEEKS[at];
  if (canTry(SOUNDS[sound])) return sound;
  const possible = Object.keys(SOUNDS).filter((id) => canTry(SOUNDS[id]));
  return possible[at % possible.length];
}

const nextHTML = (id, icon, name, about) =>
  `<button class="then" id="${id}">${icon}<span><b>${name}</b><small>${about}</small></span></button>`;

export function todayScreen() {
  learnAs("me"); // home is the grown-up's page, so the stars are theirs again
  input.onNote = null;
  const at = chosenWeek();
  const week = WEEKS[at];
  const sound = soundFor(at);
  const original = songBy(week.song);
  const song = forToy(original) || original;
  view.innerHTML = `<div class="today">
    <header><h1>Today</h1><button class="pill" id="toys" aria-label="My toy: ${instrument.title}. Change it.">${pictureHTML(instrument)}<span>${instrument.title}</span></button><button class="pill" id="help">Help</button></header>
    <section class="weekcard" aria-labelledby="song">
      <div class="which"><button class="ico" id="earlier" aria-label="Song before">${arrow("M15 5l-7 7 7 7")}</button><span>Song ${at + 1} of ${WEEKS.length}</span><button class="ico" id="later" aria-label="Next song">${arrow("M9 5l7 7-7 7")}</button></div>
      <h2 id="song">${esc(song.title)}</h2>
      <div class="tiles" role="img" aria-label="The first notes of the song">${tilesHTML(opening(song.notes), song.flats)}</div>
      <button class="btn go" id="learn">${I.play}Learn it</button>
      <p class="soft sm">Stay with one song for a week or more. Children love what they already know.</p>
    </section>
    <section class="thens" aria-labelledby="without">
      <h3 id="without">Then play, without the phone</h3>
      ${nextHTML("together", TWO, personal(TOGETHER[week.together].name), "Play together")}
      ${nextHTML("sound", WAVE, SOUNDS[sound].name, "Why it sounds different")}
    </section>
    <section class="thens aside" aria-label="On the screen">
      ${canStudy() ? nextHTML("lessons", tilesIcon, childName() ? `Lessons for ${childName()}` : "Lessons for your child", "With their own stars") : ""}
      ${nextHTML("little", starFriend("awake", "#fff36b"), "Star games", "On the screen, for now and then")}
      ${installBtn()}
    </section>
  </div>`;
  $("#earlier").onclick = () => turnTo(at - 1);
  $("#later").onclick = () => turnTo(at + 1);
  $("#toys").onclick = toysPage;
  $("#help").onclick = helpPage;
  const together = () => playTogether(week.together, original);
  $("#learn").onclick = () => player(original, { then: { label: "Play it together", go: together } });
  $("#together").onclick = together;
  $("#sound").onclick = () => whySound(sound);
  $("#lessons")?.addEventListener("click", () => {
    learnAs("child");
    go("learn");
  });
  $("#little").onclick = littleOnes;
}
