/** The bottom tabs and which screen each one opens. */
import { $, $$, view } from "./ui.js";
import { instrument } from "./music/pitch.js";
import { pianoScreen } from "./screens/piano.js";
import { learnScreen } from "./screens/learn.js";
import { songsScreen } from "./screens/songs.js";
import { exploreScreen } from "./screens/explore.js";
import { guideScreen } from "./screens/guide.js";

const SCREENS = {
  play: pianoScreen,
  learn: learnScreen,
  songs: songsScreen,
  explore: exploreScreen,
  guide: guideScreen,
};
let current = "play";

export const currentTab = () => current;
export const refresh = () => SCREENS[current]();

/** The first tab is named after the toy being played. */
export function nameToyTab() {
  $('#tabs [data-tab="play"]').lastChild.textContent = instrument.title;
}

export function go(name) {
  current = SCREENS[name] ? name : "play";
  $$("#tabs button").forEach((button) => {
    if (button.dataset.tab === current) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  nameToyTab();
  refresh();
  view.scrollTop = 0;
}

export const startTabs = () => {
  $("#tabs").onclick = (event) => {
    const button = event.target.closest("button");
    if (button) go(button.dataset.tab);
  };
};
