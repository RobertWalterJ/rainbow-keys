// Every version of the app is saved whole and served from that copy, so it opens at once, works offline, and is
// never half old and half new. The browser looks for a changed sw.js at each start: the new version is saved
// beside the old one, then takes over. Only ever touches this app's own caches, because every app on the same
// github.io address shares one store.
const PREFIX = "rainbowkeys-";
const OWN = PREFIX + "v20"; // change this number with every update, or nobody will receive it
const READER = PREFIX + "pdfjs-3.11.174"; // large, so kept through updates; change it with the library

// The manifest is left out on purpose: a stale copy can stop the app from installing.
const SHELL = [
  "./",
  "style.css",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/logo.svg",
  "css/editor.css",
  "css/explore.css",
  "css/fonts.css",
  "css/little.css",
  "css/playground.css",
  "css/reader.css",
  "css/sideways.css",
  "css/today.css",
  "css/toys.css",
  "js/audio/hearing.js",
  "js/audio/note-tracker.js",
  "js/audio/pitch-detect.js",
  "js/audio/sound.js",
  "js/audio/strike-tracker.js",
  "js/cues.js",
  "js/data/glyphs.js",
  "js/data/instruments.js",
  "js/data/lyrics.js",
  "js/data/songs.js",
  "js/data/stages.js",
  "js/data/weeks.js",
  "js/draw/keyboard.js",
  "js/draw/lid.js",
  "js/draw/notation.js",
  "js/draw/stars.js",
  "js/draw/tiles.js",
  "js/draw/timeline.js",
  "js/draw/wave.js",
  "js/escape.js",
  "js/family.js",
  "js/finder.js",
  "js/focus.js",
  "js/input.js",
  "js/install.js",
  "js/library.js",
  "js/main.js",
  "js/music/abc.js",
  "js/music/check.js",
  "js/music/files.js",
  "js/music/fit.js",
  "js/music/harmony.js",
  "js/music/lyrics.js",
  "js/music/melody.js",
  "js/music/midi.js",
  "js/music/musicxml.js",
  "js/music/pictures.js",
  "js/music/pitch.js",
  "js/music/scan-worker.js",
  "js/music/scan.js",
  "js/music/theory.js",
  "js/music/timing.js",
  "js/music/title.js",
  "js/music/valid.js",
  "js/progress.js",
  "js/screens/beat.js",
  "js/screens/chart.js",
  "js/screens/ear.js",
  "js/screens/editor.js",
  "js/screens/explore.js",
  "js/screens/games.js",
  "js/screens/guide.js",
  "js/screens/import.js",
  "js/screens/learn.js",
  "js/screens/little.js",
  "js/screens/moment.js",
  "js/screens/player.js",
  "js/screens/playground.js",
  "js/screens/pulse.js",
  "js/screens/reader.js",
  "js/screens/scale.js",
  "js/screens/scanner.js",
  "js/screens/setup.js",
  "js/screens/songs.js",
  "js/screens/today.js",
  "js/screens/toy.js",
  "js/screens/tuner.js",
  "js/sheets.js",
  "js/state.js",
  "js/tabs.js",
  "js/ui.js",
  "vendor/canvas-confetti/confetti.js",
  "vendor/fflate/fflate.js",
  "vendor/fft/fft.js",
  "vendor/fuse/fuse.js",
  "vendor/midi-file/midi-file.js",
  "vendor/pitchy/pitchy.js",
  "vendor/tonal/chord-detect.js",
  "sounds/kalimba/60.mp3",
  "sounds/kalimba/65.mp3",
  "sounds/kalimba/71.mp3",
  "sounds/kalimba/76.mp3",
  "sounds/kalimba/81.mp3",
  "sounds/kalimba/86.mp3",
  "vendor/font-fredoka/fredoka.woff2",
  "vendor/font-nunito/nunito.woff2",
];

self.addEventListener("install", (event) => {
  // "reload" skips the browser's own cache, so an update never saves an old file.
  const fresh = SHELL.map((path) => new Request(path, { cache: "reload" }));
  event.waitUntil(
    caches
      .open(OWN)
      .then((cache) => cache.addAll(fresh))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  const isOld = (name) => name.startsWith(PREFIX) && name !== OWN && name !== READER;
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter(isOld).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

/** Saved copy first. Anything else comes from the internet, and PDF.js is saved on its first use. */
async function answer(request) {
  const own = await caches.open(OWN);
  const page = request.mode === "navigate" ? "./" : request;
  const saved = await own.match(page, { ignoreSearch: true });
  if (saved) return saved;
  if (!request.url.includes("/vendor/pdfjs/")) return fetch(request);
  const reader = await caches.open(READER);
  const kept = await reader.match(request, { ignoreSearch: true });
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok) await reader.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const inside = request.url.startsWith(self.registration.scope);
  if (request.method !== "GET" || !inside || request.url.endsWith(".webmanifest")) return;
  event.respondWith(answer(request));
});
