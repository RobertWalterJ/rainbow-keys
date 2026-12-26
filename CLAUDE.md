# Rainbow Keys

Companion app for a 25-key rainbow toy piano (LeapFrog Twinkle Lights Learning Piano). Plain HTML, CSS and JS, no build step. No em dashes in user-facing copy.

## Layout

See README.md for the folders. ES modules, no bundler. `js/music/` and `js/data/` must stay free of page code so that `npm test` can load them.

`vendor/` is written by `scripts/vendor.mjs` (`npm run vendor`); never edit it by hand. PDF.js is not in the offline shell.

- Scanner: `js/music/scan.js` (classical image processing, sizes in staff gaps), run by `scan-worker.js`, opened by `pictures.js`. It is tuned on engraved single-line music. Re-test on several scores before changing a threshold.
- Rests are shown to children as a sleeping star; the notation keeps the real rest symbol.
- Little ones (`js/screens/little.js`): no reading, no failure, hold to leave, built for the microphone. Every child's screen says it once and then shows it (`js/cues.js`): a spoken word, then a hand that does it when nobody has joined in.

Key colours: C red, D orange, E yellow, F green, G blue, A purple, B pink. Keys are numbered C4 to C6 here; the toy's sounding octave is not in its manual, so the microphone matches note names only.

Other toys: `js/data/instruments.js` describes each one (xylophone colours come from the toy and its booklet; the kalimba borrows the piano colours). `instrument` in `js/music/pitch.js` is the toy in use. Songs, stages and scales are written for the piano, and `forToy` / `canDo` pick what suits the others.

## UX rules

Notation uses standard engraved shapes. Never alter a note head to fit a label: letters go underneath.

1. Two audiences. The child's screens need no reading: colour, shape, sound, one job at a time. Reading matter lives in Learn and Grown-ups.
2. The toy is the interface. Stripe, key and star on screen match the real piano, in the same order.
3. Every touch answers at once, with sound, movement and a light buzz. A wrong key still makes music and never buzzes or ends a game.
4. Less help over time: blocks, then coloured notes with letters, then colours only, then plain notation. Never add two new things in one stage.
5. Nothing is locked, timed or lost. No streaks, adverts, accounts or links on the child's screens.
6. Motion explains (what is next, what was found). It is off under reduced motion.
7. Touch targets 44px or more, portrait and landscape, light and dark.

## Shared origin

Storage keys start `rainbowkeys:` and caches start `rainbowkeys-`. Manifest id is `/rainbow-keys/`. Bump `OWN` in `sw.js` when the shell changes.

The service worker never saves the manifest, installs with `cache: "reload"`, and lists every file (a test checks). Changing the manifest id or scope makes the app a new install.

## Publishing

GitHub Pages serves `main` from the root folder. There is no workflow on purpose: do not add one without asking. Test locally and push once.

## Next

- Try with the child, then adjust key size, pace and round length
- Scanner: two-staff piano music, chords, ties and slurs, triplets, repeats
- Two-hand and chord songs, once it is known how many keys the toy sounds together
