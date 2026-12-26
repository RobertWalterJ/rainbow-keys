/** Draws standard music notation as SVG. */
import { STAR, starFace } from "./stars.js";
import { GLYPH } from "../data/glyphs.js";
import { nameOf, colOf, onOf, isBlack } from "../music/pitch.js";

const INK = "#11373c";
const LINE_GAP = 10; // between staff lines
const STEP_HEIGHT = LINE_GAP / 2; // one staff position: a line or a space
const STAFF_HEIGHT = 4 * LINE_GAP;
const HEAD_RADIUS = 6.5;

// Note lengths (in quarter notes) that can be written as a single symbol, longest first.
const WRITTEN_LENGTHS = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.25];
const TRIPLET_LENGTHS = [2 / 3, 1 / 3, 1 / 6];
const DOTTED_LENGTHS = [3, 1.5, 0.75];

/** Breaks a length into lengths that can each be drawn as one symbol. */
function splitLength(length) {
  const triplet = TRIPLET_LENGTHS.find((value) => Math.abs(length - value) < 0.02);
  if (triplet !== undefined) return [triplet];

  const pieces = [];
  let left = length;
  while (left > 0.06) {
    const piece = WRITTEN_LENGTHS.find((value) => value <= left + 0.02) || left;
    pieces.push(piece);
    left -= piece;
  }
  return pieces;
}

// The bottom line of each staff (E4 and G2), counted in white keys from C0.
const BOTTOM_LINE = { treble: 30, bass: 18 };
const MIDDLE_C = 60;

/**
 * Which staff a key is written on, and at what pitch.
 *
 * "treble" writes the piano's lowest key as middle C. "bass" and "grand" write everything an octave lower, so the
 * middle red key is middle C: the left half of the piano belongs to the left hand and the bass clef.
 */
function placeKey(midi, clef = "treble") {
  if (clef === "treble") return { staff: "treble", written: midi };
  const written = midi - 12;
  return { staff: clef === "grand" && written >= MIDDLE_C ? "treble" : "bass", written };
}

/** Position on a staff, counted in lines and spaces. 0 is the bottom line. */
function staffStep(midi, flats, clef) {
  const { staff, written } = placeKey(midi, clef);
  const letter = nameOf(written, flats)[0];
  const octave = Math.floor(written / 12) - 1;
  return 7 * octave + "CDEFGAB".indexOf(letter) - BOTTOM_LINE[staff];
}

const stepY = (staffTop, step) => staffTop + STAFF_HEIGHT - step * STEP_HEIGHT;

const barLength = (time) => (4 * time[0]) / time[1];

/**
 * Cuts a run of notes into bars, splitting and tying notes where needed.
 *
 * Returns [{ b: bar number, p: pieces }]. Each piece has the note's index `i`, `m`, `d`,
 * its start time `t`, its start within the bar `at`, and `tied` (continues the piece before).
 */
export function layoutBars(song, notes, startTime) {
  const length = barLength(song.time);
  const bars = [];
  let time = startTime;

  notes.forEach((note, position) => {
    let remaining = note.d;
    let first = true;
    while (remaining > 0.02) {
      const number = Math.floor(time / length + 1e-4);
      const room = (number + 1) * length - time;
      const take = Math.min(remaining, room);

      let bar = bars[bars.length - 1];
      if (!bar || bar.b !== number) {
        bar = { b: number, p: [] };
        bars.push(bar);
      }

      for (const duration of splitLength(take)) {
        bar.p.push({
          i: note.i ?? position,
          m: note.m,
          d: duration,
          t: time,
          at: time - number * length,
          tied: !first && note.m !== null,
        });
        first = false;
        time += duration;
      }
      remaining -= take;
    }
  });
  return bars;
}

/* ---- measuring ---- */

/** Which accidental sign a note needs, given the accidentals already written in this bar. */
function accidentalSign(piece, mark, written) {
  const before = written[piece.staff + piece.step] || "";
  if (piece.tied || mark === before) return "";
  if (mark === "♯") return "sharp";
  if (mark === "♭") return "flat";
  return "nat";
}

/** Sets the staff position, accidental and natural width of every piece, and the width of the bar. */
function measureBar(bar, flats, clef) {
  const written = {};
  let staff;
  bar.width = 14;
  for (const piece of bar.p) {
    if (piece.m !== null) {
      piece.staff = placeKey(piece.m, clef).staff;
      piece.step = staffStep(piece.m, flats, clef);
      const mark = nameOf(piece.m, flats)[1] || "";
      piece.accidental = accidentalSign(piece, mark, written);
      written[piece.staff + piece.step] = mark;
    }
    piece.width = 12 + 10 * Math.sqrt(piece.d) + (piece.accidental ? 11 : 0);
    bar.width += piece.width;
  }
  // A rest belongs to the hand that was playing, or to the hand that plays next.
  staff = bar.p.find((piece) => piece.staff)?.staff || (clef === "bass" ? "bass" : "treble");
  for (const piece of bar.p) staff = piece.staff ||= staff;
}

/** Fills each line of music with as many bars as fit. */
function packLines(bars, pageWidth, leadWidth) {
  const lines = [];
  let line = null;
  for (const bar of bars) {
    if (!line || line.width + bar.width > pageWidth - 4) {
      line = { bars: [], width: leadWidth(lines.length === 0) };
      lines.push(line);
    }
    line.bars.push(bar);
    line.width += bar.width;
  }
  return lines;
}

/** How much to stretch a line so that it fills the page, and where its staff ends. */
function justifyLine(line, lead, pageWidth, isLast) {
  const free = pageWidth - 4 - line.width;
  const body = line.width - lead;
  // A short last line is only stretched a little, and its staff stops with the music.
  const stretch = isLast && free > body * 0.6 ? 1.15 : 1 + free / body;
  const end = isLast && stretch === 1.15 ? lead + body * stretch : pageWidth - 4;
  return { stretch, end };
}

function placePieces(bar, left, staffTops, stretch) {
  let cursor = left + 8 * stretch;
  for (const piece of bar.p) {
    piece.x = cursor + (piece.accidental ? 11 : 0) + 8;
    cursor += piece.width * stretch;
    if (piece.m !== null) piece.y = stepY(staffTops[piece.staff], piece.step);
  }
}

/* ---- drawing ---- */

function glyph(name, x, y) {
  return `<path d="${GLYPH[name][0]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" fill="${INK}"/>`;
}

function ellipse(x, y, radiusX, radiusY, rotation, fill, strokeWidth, edge) {
  const stroke = strokeWidth ? ` stroke="${edge}" stroke-width="${strokeWidth}"` : "";
  return `<ellipse transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotation})" rx="${radiusX}" ry="${radiusY}" fill="${fill}"${stroke}/>`;
}

// Engraved note heads: a tilted oval, solid for short notes, open for half notes, wide and open for whole notes.
function noteHead(x, y, kind, fill, edge) {
  const holeEdge = edge === fill ? 0 : 0.6;
  if (kind === "full") return ellipse(x, y, 6.6, 4.7, -22, fill, 0.9, edge);
  if (kind === "half") {
    return (
      ellipse(x, y, 6.6, 4.8, -22, fill, 0.9, edge) + ellipse(x, y, 5.2, 2.7, -32, "#fff", holeEdge, edge)
    );
  }
  return ellipse(x, y, 8.6, 5, 0, fill, 0.9, edge) + ellipse(x, y, 3, 4.1, -28, "#fff", holeEdge, edge);
}

const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="1.900" fill="${INK}"/>`;

/** A bar line. In a grand staff it runs through both staves. */
function barLine(x, staffTops, width) {
  const tops = Object.values(staffTops);
  return `<path d="M${x} ${Math.min(...tops)}V${Math.max(...tops) + STAFF_HEIGHT}" stroke="${INK}" stroke-width="${width}"/>`;
}

function staffLines(staffTop, end, start = 2) {
  let svg = "";
  for (let i = 0; i < 5; i++) {
    svg += `<path d="M${start} ${staffTop + i * LINE_GAP}H${end}" stroke="${INK}" stroke-width="1" opacity=".75"/>`;
  }
  return svg;
}

function timeSignature(time, staffTop) {
  const digits = (value) => [...String(value)].map((digit, i) => glyph("t" + digit, 36 + i * 17, 0)).join("");
  const upper = `<g transform="translate(0 ${staffTop + 10})">${digits(time[0])}</g>`;
  const lower = `<g transform="translate(0 ${staffTop + 30})">${digits(time[1])}</g>`;
  return upper + lower;
}

/** The curly brace that joins the two staves of piano music. */
function brace(top, bottom) {
  const stretch = (bottom - top) / 40; // the outline is 40 units tall
  return `<path d="${GLYPH.brace[0]}" transform="translate(1 ${top}) scale(${(7 / GLYPH.brace[1]).toFixed(2)} ${stretch.toFixed(3)})" fill="${INK}"/>`;
}

/** Runs of two or more notes shorter than a quarter that fall inside the same beat. */
function beamGroups(pieces, beat) {
  const beatOf = (piece) => Math.floor((piece.at + 1e-3) / beat);
  const beamable = (piece) => piece.m !== null && piece.d < 1;
  const groups = [];
  for (let i = 0; i < pieces.length; i++) {
    if (!beamable(pieces[i])) continue;
    const group = [pieces[i]];
    const groupBeat = beatOf(pieces[i]);
    while (
      pieces[i + 1] &&
      beamable(pieces[i + 1]) &&
      pieces[i + 1].staff === pieces[i].staff &&
      beatOf(pieces[i + 1]) === groupBeat
    ) {
      group.push(pieces[++i]);
    }
    if (group.length > 1) groups.push(group);
  }
  return groups;
}

/** Draws the beam (and second beam) of a group, and tells its notes where their stems end. */
function drawBeam(group) {
  const up = group.reduce((total, piece) => total + piece.step, 0) / group.length < 4;
  const heights = group.map((piece) => piece.y);
  const beamY = up ? Math.min(...heights) - 31 : Math.max(...heights) + 31;
  const stemX = (piece) => piece.x + (up ? HEAD_RADIUS - 0.6 : -HEAD_RADIUS + 0.6);
  const thickness = up ? 5 : -5;
  const block = (from, to, y) => `<path d="M${from} ${y}H${to}v${thickness}H${from}Z" fill="${INK}"/>`;

  for (const piece of group) {
    piece.up = up;
    piece.stemEnd = beamY;
  }

  let svg = block(stemX(group[0]) - 0.6, stemX(group[group.length - 1]) + 0.6, beamY);

  const isSixteenth = (piece) => Boolean(piece) && piece.d <= 0.4;
  const secondY = beamY + (up ? 7.5 : -7.5);
  group.forEach((piece, i) => {
    if (piece.d > 0.4) return;
    const next = group[i + 1];
    const previous = group[i - 1];
    if (isSixteenth(next)) {
      svg += block(stemX(piece), stemX(next), secondY);
    } else if (!isSixteenth(previous)) {
      // A lone sixteenth gets a stub, pointing back if anything comes before it.
      svg += block(stemX(piece), stemX(piece) + (previous ? -8 : 8), secondY);
    }
  });
  return svg;
}

function restGlyph(length, fullBar) {
  if (length >= 4 || length >= fullBar - 0.02) return "r1";
  if (length >= 2) return "r2";
  if (length >= 0.9) return "r4";
  if (length >= 0.32) return "r8";
  return "r16";
}

function drawRest(piece, staffTop, labelY, fullBar, options) {
  const name = restGlyph(piece.d, fullBar);
  let svg = glyph(name, piece.x - 5, staffTop + (name === "r1" ? 10 : 20));
  if (DOTTED_LENGTHS.includes(piece.d) && piece.d < fullBar) svg += dot(piece.x + 9, staffTop + 15);
  if (options.letters) svg += sleepyStar(piece.x, labelY + 7.5);
  return svg;
}

/** Where a note has its letter, a rest has a sleeping star: nothing to play, just wait. */
function sleepyStar(x, y) {
  return `<g class="nap" transform="translate(${x} ${y}) scale(.95)"><path d="${STAR}" fill="#dfe6f5" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/>${starFace("asleep", INK)}</g>`;
}

/** Short lines for notes above or below the staff. */
function ledgerLines(piece, staffTop) {
  const ledger = (step) =>
    `<path d="M${piece.x - HEAD_RADIUS - 4} ${stepY(staffTop, step)}H${piece.x + HEAD_RADIUS + 4}" stroke="${INK}" stroke-width="1.300"/>`;
  let svg = "";
  for (let step = -2; step >= piece.step; step -= 2) svg += ledger(step);
  for (let step = 10; step <= piece.step; step += 2) svg += ledger(step);
  return svg;
}

/** The stem, plus a flag for a quick note that is not beamed. */
function stem(piece) {
  const x = piece.x + (piece.up ? HEAD_RADIUS - 0.6 : -HEAD_RADIUS + 0.6);
  const end = piece.stemEnd ?? piece.y + (piece.up ? -33 : 33);
  let svg = `<path d="M${x} ${piece.y + (piece.up ? -1.5 : 1.5)}V${end}" stroke="${INK}" stroke-width="1.300"/>`;
  if (piece.stemEnd === undefined && piece.d < 0.9) {
    const flag = (piece.d < 0.32 ? "flag16" : "flag") + (piece.up ? "U" : "D");
    svg += glyph(flag, x - 0.6, end);
  }
  return svg;
}

/** The note name in a small rounded box under the staff. */
function letterLabel(piece, y, flats, colour) {
  const name = nameOf(piece.m, flats);
  const wide = Boolean(name[1]);
  const background = colour ? colOf(piece.m) : "#fff";
  const textColour = colour ? onOf(piece.m) : INK;
  return `<rect x="${piece.x - (wide ? 9 : 7.5)}" y="${y}" width="${wide ? 18 : 15}" height="15" rx="5" fill="${background}"/><text x="${piece.x}" y="${y + 11.4}" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="600" font-size="${wide ? 10 : 12}" fill="${textColour}">${name}</text>`;
}

function headKind(length) {
  if (length >= 3.9) return "whole";
  if (length >= 1.99) return "half";
  return "full";
}

function drawNote(piece, staffTop, labelY, flats, options) {
  const fill = options.colour ? colOf(piece.m) : INK;
  const edge = options.colour && !isBlack(piece.m) ? INK : fill;

  let svg = ledgerLines(piece, staffTop);
  if (piece.d < 3.9) svg += stem(piece);
  svg += noteHead(piece.x, piece.y, headKind(piece.d), fill, edge);
  if (options.letters && !piece.tied) svg += letterLabel(piece, labelY, flats, options.colour);
  if (piece.accidental) svg += glyph(piece.accidental, piece.x - HEAD_RADIUS - 11, piece.y);
  if (DOTTED_LENGTHS.includes(piece.d)) {
    // A dot for a note on a line moves up into the space.
    svg += dot(piece.x + HEAD_RADIUS + 5, piece.y - (piece.step % 2 ? 0 : 4));
  }
  return svg;
}

function tieArc(fromX, toX, y, direction) {
  const middle = (fromX + toX) / 2;
  const end = y + 9 * direction;
  return `<path d="M${fromX} ${end}Q${middle} ${y + 17 * direction} ${toX} ${end}Q${middle} ${y + 14 * direction} ${fromX} ${end}" fill="${INK}"/>`;
}

/** Joins a tied note to the one before, in two halves if the line breaks between them. */
function drawTie(from, piece, lineIndex, pageWidth) {
  const direction = piece.up ? 1 : -1;
  if (from.line === lineIndex) return tieArc(from.x + 3, piece.x - 3, piece.y, direction);
  return (
    tieArc(from.x + 3, pageWidth - 5, from.y, direction) +
    tieArc(piece.x - 24, piece.x - 3, piece.y, direction)
  );
}

/** Wraps a symbol so the player can highlight it (halo) and tap it (clear rectangle). */
function noteGroup(piece, lineTop, lineHeight, content) {
  return `<g class="g" data-i="${piece.i}"><rect class="halo" x="${piece.x - 14}" y="${lineTop + 6}" width="28" height="${lineHeight - 12}" rx="12" fill="#8adfdc" opacity="0" style="mix-blend-mode:multiply"/><rect x="${piece.x - 13}" y="${lineTop}" width="26" height="${lineHeight}" fill="#0000"/>${content}</g>`;
}

/**
 * Vertical room for every line of music, chosen so the highest and lowest notes fit.
 * `tops` and `labels` give each staff's top line and where its letters start, measured from the top of the line.
 */
function lineMetrics(notes, flats, clef, letters) {
  const tops = {};
  const labels = {};
  let height = 0;
  for (const staff of clef === "grand" ? ["treble", "bass"] : [clef]) {
    const steps = notes
      .filter((note) => note.m !== null && placeKey(note.m, clef).staff === staff)
      .map((note) => staffStep(note.m, flats, clef));
    const highest = Math.max(0, ...steps);
    const lowest = Math.min(8, ...steps);
    tops[staff] = height + Math.max(26, highest * STEP_HEIGHT - STAFF_HEIGHT + 26);
    labels[staff] = tops[staff] + STAFF_HEIGHT + Math.max(22, -lowest * STEP_HEIGHT + 14);
    height = labels[staff] + (letters ? 26 : 12);
  }
  return { tops, labels, height };
}

/**
 * Sheet music for a run of notes, as an SVG string.
 *
 * @param {object} song uses `time` and `flats`
 * @param {Array} notes the notes to draw
 * @param {number} startTime when the first note starts, in quarter notes
 * @param {object} options
 *   width (pixels), scale, colour (coloured heads), letters (names underneath),
 *   meter (time signature), only (no bar lines, for a single note),
 *   clef ("treble", "bass" or "grand" for both staves)
 */
export function staffSVG(song, notes, startTime, options) {
  const scale = options.scale || 1.7;
  const pageWidth = Math.max(150, options.width / scale);
  const flats = song.flats;
  const fullBar = barLength(song.time);
  const compound = song.time[1] === 8 && song.time[0] % 3 === 0;
  const beat = compound ? 1.5 : 1;
  // Room for the clef, and for the time signature on the first line.
  const clef = options.clef || "treble";
  const clefX = clef === "grand" ? 14 : 6;
  const leadWidth = (first) => clefX + 34 + (first && options.meter ? 22 : 0);

  const bars = layoutBars(song, notes, startTime);
  for (const bar of bars) measureBar(bar, flats, clef);
  const lines = packLines(bars, pageWidth, leadWidth);
  const { tops, labels, height } = lineMetrics(notes, flats, clef, options.letters);

  let svg = "";
  let tieFrom = null;

  lines.forEach((line, lineIndex) => {
    const lineTop = lineIndex * height;
    const staffTops = {};
    for (const staff in tops) staffTops[staff] = lineTop + tops[staff];
    const isFirst = lineIndex === 0;
    const isLast = lineIndex === lines.length - 1;
    const lead = leadWidth(isFirst);
    const { stretch, end } = justifyLine(line, lead, pageWidth, isLast);

    for (const [staff, staffTop] of Object.entries(staffTops)) {
      svg += staffLines(staffTop, end, clef === "grand" ? 10 : 2);
      svg += staff === "bass" ? glyph("fClef", clefX, staffTop + 10) : glyph("gClef", clefX, staffTop + 30);
      if (isFirst && options.meter)
        svg += `<g transform="translate(${clefX - 6} 0)">${timeSignature(song.time, staffTop)}</g>`;
    }
    if (clef === "grand") {
      svg += brace(staffTops.treble, staffTops.bass + STAFF_HEIGHT) + barLine(10, staffTops, 1.3);
    }

    let x = lead;
    for (const bar of line.bars) {
      placePieces(bar, x, staffTops, stretch);
      for (const piece of bar.p) piece.up = piece.m !== null && piece.step < 4;
      // Beams are worked out first because they set stem direction and length.
      const beams = beamGroups(bar.p, beat).map(drawBeam).join("");

      for (const piece of bar.p) {
        const staffTop = staffTops[piece.staff];
        const labelY = lineTop + labels[piece.staff];
        let symbol;
        if (piece.m === null) {
          symbol = drawRest(piece, staffTop, labelY, fullBar, options);
        } else {
          symbol = drawNote(piece, staffTop, labelY, flats, options);
          if (piece.tied && tieFrom) svg += drawTie(tieFrom, piece, lineIndex, pageWidth);
          tieFrom = { x: piece.x, y: piece.y, line: lineIndex };
        }
        svg += noteGroup(piece, lineTop, height, symbol);
      }

      svg += beams;
      // The hand that has nothing to play in this bar gets a whole-bar rest.
      for (const [staff, staffTop] of Object.entries(staffTops)) {
        if (!options.only && !bar.p.some((piece) => piece.staff === staff)) {
          svg += glyph("r1", x + (bar.width * stretch) / 2 - 5, staffTop + 10);
        }
      }
      x += bar.width * stretch;
      if (!options.only) svg += barLine(x.toFixed(1), staffTops, "1.300");
    }

    // The thin and thick lines that end a piece.
    if (isLast && !options.only) svg += barLine(x - 5, staffTops, 1) + barLine(x - 1, staffTops, 4);
  });

  return `<svg viewBox="0 0 ${pageWidth} ${lines.length * height}" role="img" aria-label="Sheet music">${svg}</svg>`;
}

/** A single quarter note on its own staff, for the flash cards. */
export function oneNote(midi, colour, letters, clef = "treble", scale = clef === "grand" ? 2 : 3) {
  const svg = staffSVG({ time: [4, 4] }, [{ m: midi, d: 1 }], 0, {
    width: 105 * scale,
    scale,
    colour,
    letters,
    clef,
    only: true,
  });
  // Crop the page to just past the note.
  return svg.replace(/viewBox="0 0 [\d.]+/, 'viewBox="0 0 92');
}

/** One note shape with no staff, for buttons that choose a length. */
export function noteSymbol(length) {
  const piece = { x: 14, y: 36, d: length, up: true, step: 0 };
  const parts = (length < 3.9 ? stem(piece) : "") + noteHead(piece.x, piece.y, headKind(length), INK, INK);
  return `<svg viewBox="0 0 34 44" aria-hidden="true">${parts}</svg>`;
}
