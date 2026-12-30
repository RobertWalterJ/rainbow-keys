/**
 * Rebuilds vendor/ from the exact library versions in package.json.
 * Run `npm install`, then `npm run vendor`. Never edit vendor/ by hand.
 */
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const from = (path) => ROOT + "node_modules/" + path;
const to = (path) => ROOT + "vendor/" + path;
const versionOf = (name) => JSON.parse(readFileSync(from(name + "/package.json"), "utf8")).version;

/**
 * entry: build one ES module from these exports. copy: take these files as published.
 * Each output is [file name, source].
 */
const LIBRARIES = [
  {
    name: "pitchy",
    bundles: ["fft.js"],
    licence: "MIT",
    home: "https://github.com/ianprime0509/pitchy",
    use: "Finds the pitch heard by the microphone",
    importer: "js/audio/pitch-detect.js",
    entry: ["pitchy.js", 'export { PitchDetector } from "pitchy";'],
    licences: ["LICENSE"],
  },
  {
    name: "fft",
    package: "fft.js",
    licence: "MIT",
    home: "https://github.com/indutny/fft.js",
    use: "Splits the sound of a struck toy into its pitches",
    importer: "js/audio/strike-tracker.js",
    entry: ["fft.js", 'export { default as FFT } from "fft.js";'],
    licences: ["README.md"],
  },
  {
    name: "midi-file",
    licence: "MIT",
    home: "https://github.com/carter-thaxton/midi-file",
    use: "Reads the bytes of MIDI files",
    importer: "js/music/midi.js",
    entry: ["midi-file.js", 'export { default as parseMidi } from "midi-file/lib/midi-parser.js";'],
    licences: ["LICENSE.md"],
  },
  {
    name: "fflate",
    licence: "MIT",
    home: "https://101arrowz.github.io/fflate",
    use: "Unzips compressed MusicXML (.mxl)",
    importer: "js/music/musicxml.js",
    entry: ["fflate.js", 'export { unzipSync } from "fflate";'],
    licences: ["LICENSE"],
  },
  {
    name: "fuse",
    package: "fuse.js",
    licence: "Apache-2.0",
    home: "https://www.fusejs.io/",
    use: "Finds songs in the library, typing mistakes included",
    importer: "js/finder.js",
    copy: [["fuse.js", "dist/fuse.basic.min.mjs"]],
    licences: ["LICENSE"],
  },
  {
    name: "tonal",
    package: "@tonaljs/chord-detect",
    licence: "MIT",
    home: "https://github.com/tonaljs/tonal",
    use: "Names the chord that was played",
    importer: "js/music/harmony.js",
    entry: ["chord-detect.js", 'export { detect } from "@tonaljs/chord-detect";'],
    licences: ["LICENSE"],
  },
  {
    name: "canvas-confetti",
    licence: "ISC",
    home: "https://github.com/catdad/canvas-confetti",
    use: "Star confetti",
    importer: "js/ui.js",
    copy: [["confetti.js", "dist/confetti.module.mjs"]],
    licences: ["LICENSE"],
  },
  {
    name: "pdfjs",
    package: "pdfjs-dist",
    licence: "Apache-2.0",
    home: "https://mozilla.github.io/pdf.js/",
    use: "Opens PDF sheet music",
    importer: "js/music/pictures.js",
    copy: [
      ["pdf.min.js", "build/pdf.min.js"],
      ["pdf.worker.min.js", "build/pdf.worker.min.js"],
    ],
    licences: ["LICENSE"],
  },
  ...["fredoka", "nunito"].map((name) => ({
    name: `font-${name}`,
    package: `@fontsource-variable/${name}`,
    licence: "OFL-1.1",
    home: `https://fontsource.org/fonts/${name}`,
    use: name === "fredoka" ? "The rounded letters of titles and buttons" : "The letters of longer text",
    importer: "css/fonts.css",
    copy: [[`${name}.woff2`, `files/${name}-latin-wght-normal.woff2`]],
    licences: ["LICENSE"],
  })),
];

/** fft.js ships its licence only at the end of its README. */
function fftLicence() {
  const readme = readFileSync(from("fft.js/README.md"), "utf8");
  return readme.slice(readme.indexOf("#### LICENSE")).replace("#### LICENSE", "fft.js licence").trim() + "\n";
}

const rows = [];
rmSync(to(""), { recursive: true, force: true });

for (const library of LIBRARIES) {
  const source = library.package || library.name;
  const version = versionOf(source);
  mkdirSync(to(library.name), { recursive: true });

  if (library.entry) {
    const [file, contents] = library.entry;
    const also = (library.bundles || []).map((name) => ` with ${name} ${versionOf(name)}`).join("");
    await build({
      absWorkingDir: ROOT,
      stdin: { contents, resolveDir: ROOT, sourcefile: "entry.js" },
      outfile: to(`${library.name}/${file}`),
      bundle: true,
      format: "esm",
      platform: "browser",
      target: "es2022",
      minify: false,
      legalComments: "inline",
      banner: {
        js: `// ${source} ${version}${also}. ${library.licence} licence, see the files beside this one.\n// Built by scripts/vendor.mjs. Do not edit.`,
      },
    });
  }
  for (const [file, path] of library.copy || []) {
    copyFileSync(from(`${source}/${path}`), to(`${library.name}/${file}`));
  }
  for (const file of library.licences) copyFileSync(from(`${source}/${file}`), to(`${library.name}/${file}`));
  if (library.bundles?.includes("fft.js"))
    writeFileSync(to(`${library.name}/LICENSE-fft.js.txt`), fftLicence());

  for (const [file] of library.entry ? [library.entry] : library.copy) {
    const path = `${library.name}/${file}`;
    const hash = createHash("sha256")
      .update(readFileSync(to(path)))
      .digest("hex");
    const also = (library.bundles || []).map((name) => `, with ${name} ${versionOf(name)}`).join("");
    rows.push(
      `| ${source} | ${version}${also} | ${library.licence} | ${library.home} | ${library.use} | \`${library.importer}\` | \`${path}\` | \`${hash}\` |`,
    );
  }
}

writeFileSync(
  to("README.md"),
  `# Vendored libraries

Pinned copies of open-source libraries, served with the app so that it needs no build step and no other site.
This folder is written by \`scripts/vendor.mjs\`. Do not edit it by hand.

To check or update: change the exact version in \`package.json\`, then run \`npm install\`, \`npm run vendor\` and \`npm test\`.
Running \`npm run vendor\` with unchanged versions must leave this folder unchanged.

| Library | Version | Licence | Homepage | Used for | Imported by | File | sha256 |
| ------- | ------- | ------- | -------- | -------- | ----------- | ---- | ------ |
${rows.join("\n")}

The built files (pitchy, midi-file, fflate, tonal) hold only what the app imports, as one readable module each.
canvas-confetti, Fuse.js, PDF.js and the fonts are copied byte for byte as published (Fuse.js and PDF.js are published minified).

The app loads only the chord finder of [Tonal](https://github.com/tonaljs/tonal). The whole of it is a development
dependency: \`tests/theory-tonal.test.js\` uses it to cross-check our scales and chords.

## What we wrote ourselves, and why

- ABC reader: [abcjs](https://www.abcjs.net/) is far larger than we need.
- MusicXML reader: we only need melody lines, read with the browser's own XML parser.
- Notation drawing: children need coloured note heads and letter chips.
- Sheet music scanner: we know of no small scanner that runs in the browser.
`,
);
