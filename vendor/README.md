# Vendored libraries

Pinned copies of open-source libraries, served with the app so that it needs no build step and no other site.
This folder is written by `scripts/vendor.mjs`. Do not edit it by hand.

To check or update: change the exact version in `package.json`, then run `npm install`, `npm run vendor` and `npm test`.
Running `npm run vendor` with unchanged versions must leave this folder unchanged.

| Library | Version | Licence | Homepage | Used for | Imported by | File | sha256 |
| ------- | ------- | ------- | -------- | -------- | ----------- | ---- | ------ |
| pitchy | 4.1.0, with fft.js 4.0.4 | MIT | https://github.com/ianprime0509/pitchy | Finds the pitch heard by the microphone | `js/audio/pitch-detect.js` | `pitchy/pitchy.js` | `6a013e00f36e15473f9f4fd6a90d55b6dd2eebc73423a7f350393abf7af4af87` |
| fft.js | 4.0.4 | MIT | https://github.com/indutny/fft.js | Splits the sound of a struck toy into its pitches | `js/audio/strike-tracker.js` | `fft/fft.js` | `a1b9d76b54bc490002bd4d01c6f699560ebc6a7638c4345ede660682fb86c365` |
| midi-file | 1.2.4 | MIT | https://github.com/carter-thaxton/midi-file | Reads the bytes of MIDI files | `js/music/midi.js` | `midi-file/midi-file.js` | `3e0a09fc7ced5ddd4bc0473efefbaaa906ea3f32d41ae877f745645a11752801` |
| fflate | 0.8.4 | MIT | https://101arrowz.github.io/fflate | Unzips compressed MusicXML (.mxl) | `js/music/musicxml.js` | `fflate/fflate.js` | `a590b578d47463287bf381aa889a0083bbee62433f3904c62ae193c861c2a356` |
| fuse.js | 7.5.0 | Apache-2.0 | https://www.fusejs.io/ | Finds songs in the library, typing mistakes included | `js/finder.js` | `fuse/fuse.js` | `8d0ff71fbe94cadc319be0c559c64fe7ce2754afe47c9f0a67579d4112c6b62b` |
| @tonaljs/chord-detect | 4.12.2 | MIT | https://github.com/tonaljs/tonal | Names the chord that was played | `js/music/harmony.js` | `tonal/chord-detect.js` | `034fb8fd2c23617e2209ab0502a5edf492cd1eaab04fa79f3573cf4b365a9cc0` |
| canvas-confetti | 1.9.4 | ISC | https://github.com/catdad/canvas-confetti | Star confetti | `js/ui.js` | `canvas-confetti/confetti.js` | `d29dc7b2dae5d04baf55666e4f677bbf7f8b0bf587e1ace6098823c4363e7589` |
| pdfjs-dist | 3.11.174 | Apache-2.0 | https://mozilla.github.io/pdf.js/ | Opens PDF sheet music | `js/music/pictures.js` | `pdfjs/pdf.min.js` | `5b5799e6f8c680663207ac5b42ee14eed2a406fa7af48f50c154f0c0b1566946` |
| pdfjs-dist | 3.11.174 | Apache-2.0 | https://mozilla.github.io/pdf.js/ | Opens PDF sheet music | `js/music/pictures.js` | `pdfjs/pdf.worker.min.js` | `feabdf309770ed24bba31a5467836cdc8cf639c705af27d52b585b041bb8527b` |
| @fontsource-variable/fredoka | 6.0.1 | OFL-1.1 | https://fontsource.org/fonts/fredoka | The rounded letters of titles and buttons | `css/fonts.css` | `font-fredoka/fredoka.woff2` | `86313f9d6424c30fbae897fa1d0a25214d8639da873ae3ecb9791ab3d8604e69` |
| @fontsource-variable/nunito | 6.0.2 | OFL-1.1 | https://fontsource.org/fonts/nunito | The letters of longer text | `css/fonts.css` | `font-nunito/nunito.woff2` | `392ceb65b76c2fb3b67c410d5944b2c95d2feec1bebc18ca5d6c8600b66b1789` |

The built files (pitchy, midi-file, fflate, tonal) hold only what the app imports, as one readable module each.
canvas-confetti, Fuse.js, PDF.js and the fonts are copied byte for byte as published (Fuse.js and PDF.js are published minified).

The app loads only the chord finder of [Tonal](https://github.com/tonaljs/tonal). The whole of it is a development
dependency: `tests/theory-tonal.test.js` uses it to cross-check our scales and chords.

## What we wrote ourselves, and why

- ABC reader: [abcjs](https://www.abcjs.net/) is far larger than we need.
- MusicXML reader: we only need melody lines, read with the browser's own XML parser.
- Notation drawing: children need coloured note heads and letter chips.
- Sheet music scanner: we know of no small scanner that runs in the browser.
