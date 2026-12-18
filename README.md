# Bulk IBAN Checksum Validator

[![contest](https://make.fun/badge/contest/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg?repo=feifei123111/micros43-iban)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![live rank](https://make.fun/badge/rank/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg?repo=feifei123111/micros43-iban)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard)
[![live reward](https://make.fun/badge/reward/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg?repo=feifei123111/micros43-iban)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard)

Entry for the make.fun contest
[Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
(`u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9`).

## Approach

`main.ts` (Node.js 22, standard library only, plain JavaScript) reads
the single file in `/input` and writes one answer line per input line
to the matching file in `/output`; with no `/input` directory it reads
stdin and writes stdout for hand-testing the public sample. Note the
rules require `main.ts`, not the `main.mjs` the brief names.

One pass over the raw bytes, no string building per line:

- a 256-entry table classifies each byte: digit -> 0-9, letter of
  either case -> 10-35, anything else -> -1 (so non-ASCII bytes and
  punctuation are pattern violations, and a value >= 10 also means
  "ASCII letter" for the country-code check);
- spaces are skipped as they arrive; the first four characters are
  held back and fed into the checksum last, which is exactly the
  brief's rotation without building a rotated string;
- digits feed one decimal digit, letters feed their two-digit value;
  the running value is reduced mod 97 only once it passes 1e13, so
  the next step (at most x100+35, below 1.01e15) stays exact in a
  double and the remainder operation runs a few times per line
  instead of per character — no BigInt, no regular expressions;
- answers are references into a prebuilt table of every possible
  answer line (26x26 country codes plus XX, VALID and INVALID),
  joined once at the end.

Empty lines and space-only lines answer `XX INVALID`; a line whose
first two non-space characters are not both ASCII letters answers
`XX INVALID`; validity is exactly length 15-34, the brief's pattern,
and mod-97 equal to 1, with no country list checked.

## Local measurements

- All three public examples match the reference output exactly,
  including `p1-practice` (95,189 lines).
- A differential test against an independent Python reference
  (BigInt-style exact arithmetic) over 619 generated lines — valid
  IBANs in compact/grouped/lowercase/spaced layouts, single-character
  mutations, empty and space-only lines, non-ASCII leading letters,
  `[`/`{` edge bytes, lengths 14/15/34/35, letter in the check
  digits — matches on every line.
- The 95,189-line practice file runs in roughly 0.43 s per process
  locally including Node startup (about 0.16 s of that is an empty
  Node process on this shared machine), well inside the 1.9 s cap.
