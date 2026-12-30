# Contributing

Thank you for helping. Ideas, bug reports, songs and code are all welcome. Open an issue to talk about anything large before you build it.

## Add a toy

Describe it in `js/data/instruments.js`: its keys, their colours and how they lie from left to right. Draw its keys in `js/draw/keyboard.js` and `css/toys.css`, and add its words to `TOY_HELP` and `LISTENING_HELP`. Songs that fit are found for you.

## Add a song

Add an entry to `js/data/songs.js`:

```js
[
  "buns",             // a short id
  "Hot Cross Buns",   // title
  "Traditional",      // who wrote it, and when if known
  1,                  // level, 1 (first tunes) to 5 (black keys)
  "4/4",              // time signature
  88,                 // beats per minute
  `E D C2|E D C2
C/C/C/C/ D/D/D/D/|E D C2`,
],
```

The notes are [ABC notation](https://abcnotation.com/wiki/abc:standard:v2.1). `C` is the lowest key, `c` the middle red key and `c'` the highest. A letter is one quarter note, `C2` is two, `C/` is half of one, `z` is a rest and `^F` is F sharp. Start a new line for each phrase. `npm test` checks that every bar adds up and that every note is on the piano.

To add words to sing, put them in `js/data/lyrics.js` under the same id. Write one syllable for each note: `-` splits a word and `_` holds a syllable for another note. The words must be in the public domain too.

Songs must be in the public domain or your own work. Please say where the tune came from. An old song can have a modern arrangement that is still protected, so use the plain melody.

## Add a scale, time signature or rhythm

They are plain data in `js/music/theory.js`, with a comment on each field. For music from a living tradition, please name the place, say what the notes leave out, and link a source in your pull request.

## Add a learning stage

Stages are in `js/data/stages.js`. Add one new idea at a time and keep using the old ones.

## Add a week

`js/data/weeks.js` pairs a song with a way to play together and a small sound experiment. Keep what to do and what to say short enough to read at a glance, and give the idea its proper name in bold. Tests check both, and that the song fits every toy.

## Rules the design follows

The rules for attention and for writing are in [CLAUDE.md](CLAUDE.md). In short: every page says where the eyes belong (the screen, the toy or each other), and the screen steps back when it is not the place to look.

1. A child's screen needs no reading: colour, shape, sound, one job at a time.
2. The piano is the interface. Colours and order on screen match the real keys.
3. Every touch answers at once. Wrong keys still make music, and nothing buzzes, locks or times out.
4. Notation is drawn the standard way. Letters go under a note, never inside its head.
5. Colour is never the only sign. Every colour has its letter, shape or place too.
6. No accounts, adverts, tracking or streaks.
7. Touch targets are at least 44 pixels. Check phone and landscape sizes, light and dark, and reduced motion.

## Code

- Plain JavaScript modules, HTML and CSS. No framework and no build step. Please keep it that way.
- Use clear names and small functions, with a comment where the reason is not obvious.
- Run `npm install` once, then `npm run format` and `npm test` before you send a change.
- Raise the version number in `sw.js` with every change, because the app is served from its saved copy. When you add, move or remove a file, update the list there too. A test checks the list.

## Libraries

Libraries live in `vendor/`, so the app still needs no build step. To add or update one, pin its exact version in `package.json`, describe it in `scripts/vendor.mjs`, then run `npm install` and `npm run vendor`. Do not edit `vendor/` by hand. A test checks each file against the hash in [vendor/README.md](vendor/README.md).

We keep our own ABC and MusicXML readers, notation drawing and scanner. [vendor/README.md](vendor/README.md) says why.
