// Network first, saved copy when offline. Only ever touches this app's own caches,
// because every app on the same github.io address shares one store.
const PREFIX = "rainbowkeys-";
const OWN = PREFIX + "v18"; // change this number whenever a file is added, moved or removed

// The manifest is left out on purpose: a stale copy can stop the app from installing.
const SHELL = [
  "./",
  "style.css",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/logo.svg",
  "css/editor.css",
  "css/explore.css",
  "css/little.css",
  "css/playground.css",
  "css/reader.css",
  "css/sideways.css",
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
  "js/draw/keyboard.js",
  "js/draw/lid.js",
  "js/draw/notation.js",
  "js/draw/stars.js",
  "js/draw/timeline.js",
  "js/finder.js",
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
  "js/screens/piano.js",
  "js/screens/player.js",
  "js/screens/playground.js",
  "js/screens/pulse.js",
  "js/screens/reader.js",
  "js/screens/scale.js",
  "js/screens/scanner.js",
  "js/screens/songs.js",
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
  const isOld = (name) => name.startsWith(PREFIX) && name !== OWN;
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter(isOld).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

const isFont = (url) => /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const outside = isFont(url);
  const inside = url.href.startsWith(self.registration.scope) && !url.pathname.endsWith(".webmanifest");
  if (request.method !== "GET" || !(inside || outside)) return;
  // The browser keeps its own copies for ten minutes. Without "no-cache" (ask whether the file has changed),
  // an update could show new pages with old styles.
  const newest =
    inside && request.mode !== "navigate" ? new Request(request, { cache: "no-cache" }) : request;
  event.respondWith(
    fetch(newest)
      .then((response) => {
        if (response.ok || response.type === "opaque") {
          const copy = response.clone();
          event.waitUntil(caches.open(OWN).then((cache) => cache.put(request, copy)));
        }
        return response;
      })
      .catch(async () => {
        const cache = await caches.open(OWN);
        return (await cache.match(request, { ignoreSearch: inside })) || Response.error();
      }),
  );
});
