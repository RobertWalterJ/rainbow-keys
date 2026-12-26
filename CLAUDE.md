# Rainbow Keys

Companion app for a 25-key rainbow toy piano (LeapFrog Twinkle Lights Learning Piano). Plain HTML, CSS and JS, no build step. No em dashes in user-facing copy.

## Layout

- `js/music.js`: ABC, MusicXML/MXL and MIDI readers, fit to 25 keys, pitch detection
- `js/songs.js`: song library (ABC, one phrase per line) and the learning path `STAGES`
- `js/sound.js`: synthesiser and microphone. `js/draw.js`: colours, lid, keyboard, notation
- `js/app.js`: screens, games, player, importer. `js/glyphs.js`: Bravura outlines (OFL)

Key colours: C red, D orange, E yellow, F green, G blue, A purple, B pink. Keys are numbered C4 to C6 here; the toy's sounding octave is not in its manual, so the microphone matches note names only.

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

## Next

- Try with the child, then adjust key size, pace and round length
- Read photos and PDFs of sheet music (needs a recognition service, and an easy way to correct mistakes)
- Two-hand and chord songs, once it is known how many keys the toy sounds together
- Record a tune by playing it
