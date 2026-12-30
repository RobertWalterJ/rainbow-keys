/** The bottom tabs and which screen each one opens. */
import { $, $$, view } from "./ui.js";
import { Sound } from "./audio/sound.js";
import { todayScreen } from "./screens/today.js";
import { songsScreen } from "./screens/songs.js";
import { learnScreen } from "./screens/learn.js";
import { exploreScreen } from "./screens/explore.js";

const SCREENS = { today: todayScreen, songs: songsScreen, learn: learnScreen, explore: exploreScreen };
let current = "today";

export const currentTab = () => current;
export const refresh = () => SCREENS[current]();

export function go(name) {
  current = SCREENS[name] ? name : "today";
  Sound.stopListening();
  $$("#tabs button").forEach((button) => {
    if (button.dataset.tab === current) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  refresh();
  view.scrollTop = 0;
}

export const startTabs = () => {
  $("#tabs").onclick = (event) => {
    const button = event.target.closest("button");
    if (button) go(button.dataset.tab);
  };
};
