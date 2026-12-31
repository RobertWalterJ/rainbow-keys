# Rainbow Keys

Companion app for a 25-key rainbow toy piano (LeapFrog Twinkle Lights Learning Piano). Plain HTML, CSS and JS, no build step. No em dashes in user-facing copy.

## Layout

See README.md for the folders. ES modules, no bundler. `js/music/` and `js/data/` must stay free of page code so that `npm test` can load them.

`vendor/` is written by `scripts/vendor.mjs` (`npm run vendor`); never edit it by hand. PDF.js is not in the offline shell: it has its own cache in `sw.js`, named after its version.

- Today: `js/data/weeks.js` holds the weekly songs, ways to play together and sound experiments. Tests check that each song fits every toy and that each idea is short.
- Family (`js/family.js`): the toys at home and one optional child (name, month of birth), kept in this browser. Age suggests and never locks. The name is only written on the screen, never passed to `say()`, because some phones use an online service for speech. No scores or milestones for the child.
- Anything imported goes through `js/music/valid.js`, so that a faulty file cannot freeze the app.
- Scanner: `js/music/scan.js` (classical image processing, sizes in staff gaps), run by `scan-worker.js`, opened by `pictures.js`. It is tuned on engraved single-line music. Re-test on several scores before changing a threshold.
- Rests are shown to children as a sleeping star; the notation keeps the real rest symbol.
- Little ones (`js/screens/little.js`): no reading, no failure, hold to leave, built for the microphone. Every child's screen says it once and then shows it (`js/cues.js`): a spoken word, then a hand that does it when nobody has joined in.

Key colours: C red, D orange, E yellow, F green, G blue, A purple, B pink. Keys are numbered C4 to C6 here; the toy's sounding octave is not in its manual, so the microphone matches note names only.

Other toys: `js/data/instruments.js` describes each one (xylophone colours come from the toy and its booklet; the kalimba borrows the piano colours). `instrument` in `js/music/pitch.js` is the toy in use. Songs, stages and scales are written for the piano, and `forToy` / `canDo` pick what suits the others.

## Attention rules

The screen is never the most interesting thing in the room. The first user is a grown-up who learns a song, then plays it with a child of about one to three on a real toy. `js/focus.js` enforces the parts that code can enforce.

1. Every full-screen page says where the eyes belong: `show(html, "screen" | "toy" | "together")`. A page that does not say is an error.
2. **toy**: hands on the real keys. The phone stays awake, and once the app is listening everything but the music tucks away. No praise in words while somebody is playing.
3. **together**: read once, then put the phone down. No sound, movement, messages or microphone, and the phone may sleep.
4. One loud button (`.btn.go`) on a page, for the likeliest next thing. What is chosen once goes in the options panel.
5. Nothing moves or sounds by itself to call anybody back. In the star games the hand shows what to do three times, and then the screen goes dark until somebody plays.
6. A page ends by sending people away from the screen, not on to more screen.

## Writing

Write for the person who is reading at that moment.

- **Children under about three** get no written words: a picture, a sound, a pointing hand and a few spoken words, said once.
- **Words for a grown-up to say to a child** are warm, short and never a test.
- **Teaching for the grown-up** goes from something they can hear or feel, to the plain idea, to its proper name in bold. One new idea at a time, correct enough for a physics or music teacher, no jargon left unexplained.
- **Buttons**: _Hear it_ means the app plays, _Hear me_ means the app listens, _Played it_ means go on without listening. Do not mix them.
- **Instructions** say what to do first, then what will happen. Errors say how to put it right.
- Praise describes what was done. Do not promise that music makes children cleverer, and do not claim more than the research shows.
- Canadian spelling. _Tone_ and _semitone_ for steps.

## UX rules

Notation uses standard engraved shapes. Never alter a note head to fit a label: letters go underneath.

1. Two audiences. The child's screens need no reading: colour, shape, sound, one job at a time. Reading matter lives in Today, Learn, Explore and Help.
2. The toy is the interface. Stripe, key and star on screen match the real piano, in the same order.
3. Every touch answers at once, with sound, movement and a light buzz. A wrong key still makes music and never buzzes or ends a game.
4. Less help over time: blocks, then coloured notes with letters, then colours only, then plain notation. Never add two new things in one stage.
5. Nothing is locked, timed or lost. No streaks, adverts, accounts or links on the child's screens.
6. Motion explains (what is next, what was found). It is off under reduced motion.
7. Colour is never the only sign: every colour has its letter, shape or place too.
8. Touch targets 44px or more, portrait and landscape, light and dark.

## Shared origin

Every app at the same address can read this one's storage. No code here can prevent that; only an address of its own can. Help says so under Your privacy: keep that text true.

Storage keys start `rainbowkeys:` and caches start `rainbowkeys-`. Manifest id is `/rainbow-keys/`. Bump `OWN` in `sw.js` with **every** update: the app is served from its saved copy, so without a new number nobody receives the change. It is not registered on localhost.

The service worker never saves the manifest, installs with `cache: "reload"`, and lists every file (a test checks). Changing the manifest id or scope makes the app a new install.

## Publishing

GitHub Pages serves `main` from the root folder. There is no workflow on purpose: do not add one without asking. Test locally and push once.

## Next

- Try with the child, then adjust key size, pace and round length
- Scanner: two-staff piano music, chords, ties and slurs, triplets, repeats
- Two-hand and chord songs, once it is known how many keys the toy sounds together
