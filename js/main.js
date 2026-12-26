/** Starts the app. */
import "./install.js";
import { onSaveFail, state } from "./state.js";
import { over, close, toast } from "./ui.js";
import { Sound } from "./audio/sound.js";
import { instrument, useInstrument } from "./music/pitch.js";
import { computerKey } from "./input.js";
import { isLittle, pictures } from "./screens/little.js";
import { go, startTabs, currentTab, refresh } from "./tabs.js";

onSaveFail(() => toast("This browser is not keeping progress."));
useInstrument(state.instrument);
Sound.voice = instrument.voice;
startTabs();

addEventListener("keydown", (event) => {
  if (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.repeat || event.metaKey || event.ctrlKey)
    return;
  if (event.key === "Escape" && !over.hidden) close();
  else computerKey(event.key);
});

// The Hear me button appears once the page learns that it may listen.
addEventListener("rainbowkeys:mic", () => over.hidden && refresh());

// The phone's back button closes a full-screen page instead of leaving the app.
if (window.top === window) {
  new MutationObserver(() => {
    if (!over.hidden && history.state !== "o") history.pushState("o", "");
  }).observe(over, { attributes: true, childList: true });
  addEventListener("popstate", () => {
    if (over.hidden) return;
    if (isLittle()) pictures();
    else close();
  });
}

// When hosted as a Claude artifact, stay on the same tab through an update.
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ tab: currentTab() }));
if (hot?.ready) hot.ready((data) => go(data?.tab));
else go("play");
if (isLittle()) pictures(); // a child was playing last time, so open on the pictures

if ("serviceWorker" in navigator && /github\.io$|localhost/.test(location.hostname)) {
  keepUpToDate();
}

/**
 * Every start loads the newest files. A phone can keep the app open for days, though, so it also looks for an
 * update on coming back to the screen, and loads it on the home page only, never in the middle of a song.
 */
function keepUpToDate() {
  const worker = navigator.serviceWorker;
  let hasUpdate = false;
  const load = () => hasUpdate && over.hidden && currentTab() === "play" && !Sound.mic && location.reload();
  const isFirstVisit = !worker.controller;
  worker.addEventListener("controllerchange", () => {
    hasUpdate = !isFirstVisit;
    load();
  });
  worker
    .register("sw.js")
    .then((registration) =>
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) return;
        load();
        registration.update().catch(() => {}); // offline is fine
      }),
    )
    .catch(() => {});
}
