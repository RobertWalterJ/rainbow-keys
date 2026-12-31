<img src="icons/logo.svg" width="96" alt="A smiling star on seven rainbow stripes">

# Rainbow Keys

A free companion app for the 25-key rainbow toy piano (the LeapFrog Twinkle Lights Learning Piano), and for anyone who learns well with colour. It shows music as falling stars, colour blocks or real sheet music, always with the same note names and the same colours as the keys.

**Open it:** https://robertwalterj.github.io/rainbow-keys/

On a phone, open the link in Chrome and choose **Add to Home screen**. After the first visit it works offline.

## What it does

- **Today:** one song for the week, one way to play it with your child, and one small experiment in why things sound different. Read it, then put the phone down.
- **Learn:** a path of small steps, from two notes to reading both clefs on a grand staff. Colour and letter help fades as reading grows.
- **Three toys:** the piano, a Fisher-Price xylophone and a 17-key kalimba in C. Songs, colours and lessons follow the toy you choose, and the app can be taught how yours is tuned.
- **Songs:** 73 public-domain and traditional tunes: nursery rhymes, folk songs, famous pieces and Christmas carols, with words to sing along to. The app waits for each note, plays it for you, or plays along with you.
- **Explore:** scales and modes from major to Dorian to Hijaz, time signatures, tempo, rhythm patterns and ear training.
- **Star games:** for a child of about one to three with a grown-up, for now and then. Nothing to read and no wrong answers. The phone listens to the real toy and answers with stars, and goes dark when nobody is playing.
- **Sheet music reader:** keep PDFs and photos in the app, turn pages, and colour the printed notes or add letters without changing the page.
- **Add music:** scan a photo or PDF of printed sheet music, open MusicXML, MIDI or ABC, or play a tune in and edit it.
- **Hears you play:** through the phone's microphone, or a USB or Bluetooth MIDI keyboard.

## Where to look

The app is built around one question: where should your eyes be right now? When you learn a song, on the music and the toy, so the controls tuck away once the app is listening. When you play with your child, on each other, so the page turns dark and the phone may sleep. The rules are in [CLAUDE.md](CLAUDE.md) and `js/focus.js`.

On the first start, one page asks which toys you have and, if you like, what you call your child and when they were born. Every question can be skipped. The answers choose which ideas to suggest, never what is allowed, and Help has a button to forget them.

There are no accounts, adverts, tracking or purchases. Your music, pictures and sound stay on your device. Browsers keep storage by web address, so other apps published at the same address could read what is saved. If that matters to you, host a copy at an address of its own.

## About the scanner

It reads clean, printed music with one melody line. In our tests on 26 computer-engraved pages it read about 99 in 100 notes correctly, and slightly fewer when the same pages were blurred, tilted and shaded to look like photos. Old, small or crowded piano scores do not read well yet: when a page looks unreliable, the reader leaves it uncoloured rather than guess. Bars that do not add up are marked, and any note can be fixed in the editor.

## Run it yourself

No build step, and nothing to install to run it or to run the tests. Any static file server works:

```sh
git clone https://github.com/RobertWalterJ/rainbow-keys
cd rainbow-keys
npm start        # serves http://localhost:8080
npm test         # Node 20 or newer
```

`npm install` is only needed to format the code, rebuild `vendor/`, or run the cross-check of our scales against [Tonal](https://github.com/tonaljs/tonal), which is skipped without it.

## How the code is laid out

| Folder                       | What is there                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------- |
| `js/main.js`, `tabs.js`      | Start-up and the bottom tabs                                                     |
| `js/focus.js`                | Where the eyes belong on each page, and how the app steps back                   |
| `js/screens/`                | One file for each screen or game                                                 |
| `js/music/`                  | Pitch names, scales, file readers, the scanner. No page code, so easy to test    |
| `js/draw/`                   | The keyboard, notation, piano lid and stars, drawn as SVG and HTML               |
| `js/audio/`                  | The synthesiser, microphone and pitch detection                                  |
| `js/data/`                   | Songs, learning stages and music symbols                                         |
| `js/state.js`, `progress.js` | What is saved on the device, stars, and spaced review                            |
| `vendor/`                    | Pinned copies of open-source libraries. See [vendor/README.md](vendor/README.md) |
| `scripts/`                   | `vendor.mjs`, which rebuilds `vendor/`                                           |
| `tests/`                     | Unit tests                                                                       |

Want to add a song, a scale or a stage? See [CONTRIBUTING.md](CONTRIBUTING.md). It takes a few lines.

## Licence

The code is under the [MIT Licence](LICENSE). Music symbols come from [Bravura](https://github.com/steinbergmedia/bravura) by Steinberg, under the [SIL Open Font License](LICENSE-Bravura.txt). The kalimba recordings are from the Fluid (R3) SoundFont by Frank Wen, under [CC BY 3.0](sounds/README.md). The songs are in the public domain or traditional.

The app includes these libraries, each with its licence beside it in [vendor/](vendor/README.md):

- [pitchy](https://github.com/ianprime0509/pitchy) with [fft.js](https://github.com/indutny/fft.js) (MIT), to hear which note is played
- [midi-file](https://github.com/carter-thaxton/midi-file) (MIT), to read MIDI files
- [fflate](https://101arrowz.github.io/fflate) (MIT), to open compressed MusicXML
- [Fuse.js](https://www.fusejs.io/) (Apache-2.0), to search the songs
- [Tonal](https://github.com/tonaljs/tonal) (MIT), to name the chords that are played
- [canvas-confetti](https://github.com/catdad/canvas-confetti) (ISC), for the stars
- [Fredoka](https://github.com/hafontia/Fredoka-One) and [Nunito](https://github.com/googlefonts/nunito) (OFL-1.1), the typefaces
- [PDF.js](https://mozilla.github.io/pdf.js/) by Mozilla (Apache 2.0), loaded only when you open a PDF

This is a home-made project. It is not connected with, or endorsed by, LeapFrog.
