// Bulk IBAN checksum validator (ISO 13616 mod-97), one pass over the bytes.
//
// Graded runs read the single file in /input and write the matching file
// in /output; with no /input directory the program reads stdin and writes
// stdout, which is how the public sample is tried by hand.
//
// Per line: spaces are skipped and letters upper-cased as they arrive.
// The first four characters are held back and fed into the checksum last,
// which is exactly the brief's "move the first four to the end" rotation
// without building a rotated string.  Digits feed one decimal digit,
// letters feed their two-digit value 10-35.  The running value is only
// reduced mod 97 once it passes 1e13, so the next step (at most x100+35,
// staying below 1.01e15) is still exact in a double and the expensive
// remainder operation runs a few times per line instead of per character.
// No BigInt, no regular expressions, no per-line string building: answers
// are references into a prebuilt table of the 27x27 possible answer lines
// (26x26 country codes plus XX), joined once at the end.

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";

// Byte classification: digit -> 0-9, letter (either case) -> 10-35,
// anything else -> -1.  A value >= 10 therefore also means "ASCII letter".
const VALUE = new Int8Array(256).fill(-1);
for (let d = 0; d <= 9; d++) VALUE[48 + d] = d;
for (let c = 0; c < 26; c++) {
  VALUE[65 + c] = 10 + c;
  VALUE[97 + c] = 10 + c;
}

// Every answer line that can occur, indexed by (first, second) letter
// number 0-25, with index 26 meaning the XX fallback.
const ANSWERS = [];
for (let a = 0; a < 27; a++) {
  for (let b = 0; b < 27; b++) {
    const cc = a === 26 || b === 26
      ? "XX"
      : String.fromCharCode(65 + a, 65 + b);
    ANSWERS.push(cc + " INVALID\n", cc + " VALID\n");
  }
}

function validate(buf) {
  const out = [];
  const len = buf.length;
  // Per-line state, reset at every LF.
  let pos = 0;        // non-space characters seen on this line
  let bad = false;    // pattern violation after the country code
  let ccIndex = 26 * 27 + 26; // XX until two leading letters prove otherwise
  let head0 = 0, head1 = 0, head2 = 0, head3 = 0; // first four values
  let acc = 0;        // running checksum value, reduced lazily

  const finishLine = () => {
    let valid = 0;
    if (!bad && pos >= 15 && pos <= 34 && ccIndex < 26 * 27) {
      // Feed the held-back first four characters: two letters (two
      // digits each), then the two check digits.
      acc = acc * 100 + head0;
      if (acc > 1e13) acc %= 97;
      acc = acc * 100 + head1;
      if (acc > 1e13) acc %= 97;
      acc = acc * 10 + head2;
      acc = acc * 10 + head3;
      if (acc % 97 === 1) valid = 1;
    }
    out.push(ANSWERS[ccIndex * 2 + valid]);
    pos = 0;
    bad = false;
    ccIndex = 26 * 27 + 26;
    acc = 0;
  };

  for (let i = 0; i < len; i++) {
    const byte = buf[i];
    if (byte === 10) { // LF: end of line
      finishLine();
      continue;
    }
    if (byte === 32) continue; // spaces are stripped
    const value = VALUE[byte];
    if (pos > 3) {
      // Body characters (the common case) feed the checksum at once;
      // characters past the 34 limit or after a violation cannot
      // change the verdict, so they are not fed.
      if (value < 0) {
        bad = true;
      } else if (!bad && pos < 35) {
        acc = value < 10 ? acc * 10 + value : acc * 100 + value;
        if (acc > 1e13) acc %= 97;
      }
    } else if (pos === 0) {
      head0 = value;
      if (value >= 10) ccIndex = (value - 10) * 27 + 26;
      else bad = true;
    } else if (pos === 1) {
      head1 = value;
      if (value >= 10 && ccIndex !== 26 * 27 + 26) {
        ccIndex = ccIndex - 26 + (value - 10);
      } else {
        // Fewer than two leading ASCII letters: XX, and never valid.
        ccIndex = 26 * 27 + 26;
        bad = true;
      }
    } else if (pos === 2) {
      head2 = value;
      if (value < 0 || value > 9) bad = true;
    } else {
      head3 = value;
      if (value < 0 || value > 9) bad = true;
    }
    pos++;
  }
  // A final line with no trailing LF still gets its answer; a trailing
  // LF (the graded format) starts no extra line, and an empty file has
  // no lines at all.
  if (len > 0 && buf[len - 1] !== 10) finishLine();
  return out.join("");
}

if (existsSync("/input")) {
  const name = readdirSync("/input")[0];
  const result = validate(readFileSync("/input/" + name));
  mkdirSync("/output", { recursive: true });
  const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
  writeFileSync("/output/" + outName, result);
} else {
  process.stdout.write(validate(readFileSync(0)));
}
