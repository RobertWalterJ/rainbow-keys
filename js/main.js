/** Starts the app. */
import "./install.js";
import { onSaveFail, followOtherWindows, state } from "./state.js";
import { over, close, toast } from "./ui.js";
import { Sound } from "./audio/sound.js";
import { instrument, useInstrument } from "./music/pitch.js";
import { computerKey } from "./input.js";
import { isLittle, pictures } from "./screens/little.js";
import { setupPage } from "./screens/setup.js";
import { go, startTabs, currentTab, refresh } from "./tabs.js";

onSaveFail(() => toast("The storage of this browser is full or switched off, so nothing new is being kept."));
followOtherWindows(() => over.hidden && refresh());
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
else go("today");
if (isLittle())
  pictures(); // a child was playing last time, so open on the pictures
else if (!state.asked) setupPage();

if ("serviceWorker" in navigator && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  keepUpToDate();
}

/**
 * The app opens from its saved copy and looks for an update each time it starts or comes back to the screen.
 * An update is loaded on the home page only, never in the middle of a song.
 * Not on localhost, where a saved copy would hide the change that somebody is working on.
 */
function keepUpToDate() {
  const worker = navigator.serviceWorker;
  let hasUpdate = false;
  const load = () => hasUpdate && over.hidden && currentTab() === "today" && location.reload();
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
