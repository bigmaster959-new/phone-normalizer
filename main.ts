// Fastest Phone Normalizer: one pass over the input bytes, one line at a
// time, answers written into a preallocated output buffer. No strings
// are built per line; digits are collected in a small fixed array and
// the calling-code table is a flat lookup indexed by the code's value.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + "/" + name);

// Table of the 46 calling codes, packed per code value:
// bits 0-1 code length, bit 2 trunk-0 flag, bits 3+ national-length mask
// (bit 3+len set when that length is allowed).
const T = new Int32Array(1000);
function add(code, trunk, lens) {
  let v = String(code).length | (trunk ? 4 : 0);
  for (const l of lens) v |= 1 << (3 + l);
  T[code] = v;
}
add(1, 0, [10]); add(20, 1, [8, 9, 10]); add(27, 1, [9]); add(30, 0, [10]);
add(31, 1, [9]); add(32, 1, [8, 9]); add(33, 1, [9]); add(34, 0, [9]);
add(39, 0, [6, 7, 8, 9, 10, 11]); add(40, 1, [9]); add(41, 1, [9]);
add(44, 1, [9, 10]); add(45, 0, [8]); add(46, 1, [7, 8, 9]); add(47, 0, [8]);
add(48, 0, [9]); add(49, 1, [6, 7, 8, 9, 10, 11]); add(51, 1, [8, 9]);
add(52, 0, [10]); add(55, 1, [10, 11]); add(56, 0, [9]); add(60, 1, [8, 9, 10]);
add(61, 1, [9]); add(64, 1, [8, 9, 10]); add(65, 0, [8]); add(66, 1, [8, 9]);
add(81, 1, [9, 10]); add(82, 1, [8, 9, 10]); add(84, 1, [9, 10]);
add(86, 1, [10, 11]); add(90, 1, [10]); add(91, 1, [10]); add(92, 1, [9, 10]);
add(94, 1, [9]); add(212, 1, [9]); add(234, 1, [8, 10]); add(254, 1, [9]);
add(351, 0, [9]); add(353, 1, [7, 8, 9]); add(380, 1, [9]); add(420, 0, [9]);
add(852, 0, [8]); add(886, 1, [8, 9]); add(966, 1, [9]); add(971, 1, [8, 9]);
add(972, 1, [8, 9]);

const out = Buffer.alloc(buf.length * 8 + 64);
let op = 0;
const dig = new Uint8Array(64);

// Is the tail buf[s..e) a valid extension? Marker (x, ext, ext.,
// extension, #, any case), blanks, 1-6 digits, blanks, end.
function tailOk(s, e) {
  let i = s;
  const c = buf[i] | 32; // lowercase for letters; '#' stays '#'
  if (buf[i] === 35) {
    i++;
  } else if (c === 120) { // x
    i++;
  } else if (c === 101) { // e: ext, ext. or extension
    if (i + 2 >= e || (buf[i + 1] | 32) !== 120 || (buf[i + 2] | 32) !== 116)
      return false;
    i += 3;
    if (i < e && buf[i] === 46) i++; // ext.
    else if (i + 5 < e + 1 && i + 6 <= e &&
      (buf[i] | 32) === 101 && (buf[i + 1] | 32) === 110 &&
      (buf[i + 2] | 32) === 115 && (buf[i + 3] | 32) === 105 &&
      (buf[i + 4] | 32) === 111 && (buf[i + 5] | 32) === 110) i += 6;
  } else return false;
  while (i < e && (buf[i] === 32 || buf[i] === 9)) i++;
  let n = 0;
  while (i < e && buf[i] >= 48 && buf[i] <= 57) { i++; n++; }
  if (n < 1 || n > 6) return false;
  while (i < e && (buf[i] === 32 || buf[i] === 9)) i++;
  return i === e;
}

function invalid() {
  out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65;
  out[op++] = 76; out[op++] = 73; out[op++] = 68; out[op++] = 10;
}

// One line buf[s..e) (CR already stripped).
function line(s, e) {
  let n = 0, plus = 0, bad = 0;
  for (let i = s; i < e; i++) {
    const c = buf[i];
    if (c >= 48 && c <= 57) dig[n++] = c - 48;
    else if (c === 43) { if (plus || n) bad = 1; plus = 1; }
    else if (c === 32 || c === 9 || c === 45 || c === 46 || c === 47 ||
             c === 40 || c === 41) { /* noise */ }
    else if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 35) {
      if (!tailOk(i, e)) bad = 1;
      break;
    } else bad = 1;
  }
  if (bad || n === 0) return invalid();

  let st = 0;
  if (!plus) {
    if (n >= 2 && dig[0] === 0 && dig[1] === 0) st = 2;
    else if (n >= 3 && dig[0] === 0 && dig[1] === 1 && dig[2] === 1) st = 3;
    else if (dig[0] === 0) return invalid();
    else if (n === 10 && dig[0] >= 2) {
      out[op++] = 43; out[op++] = 49;
      for (let i = 0; i < 10; i++) out[op++] = dig[i] + 48;
      out[op++] = 10;
      return;
    }
  }
  if (st >= n || dig[st] === 0) return invalid(); // no code begins with 0
  // Calling code: 1, else a two-digit code, else a three-digit code.
  let info = 0, code = 0;
  if (dig[st] === 1) { code = 1; info = T[1]; }
  else if (st + 1 < n && T[dig[st] * 10 + dig[st + 1]]) {
    code = dig[st] * 10 + dig[st + 1]; info = T[code];
  } else if (st + 2 < n && T[dig[st] * 100 + dig[st + 1] * 10 + dig[st + 2]]) {
    code = dig[st] * 100 + dig[st + 1] * 10 + dig[st + 2]; info = T[code];
  } else return invalid();

  let ns = st + (info & 3);
  if ((info & 4) && ns < n && dig[ns] === 0) ns++; // drop one trunk 0
  const len = n - ns;
  if (!(info & (1 << (3 + len)))) return invalid();
  if (code !== 39 && dig[ns] === 0) return invalid(); // Italy keeps its 0
  if (code === 1 && dig[ns] < 2) return invalid();

  out[op++] = 43;
  for (let i = st; i < st + (info & 3); i++) out[op++] = dig[i] + 48;
  for (let i = ns; i < n; i++) out[op++] = dig[i] + 48;
  out[op++] = 10;
}

let start = 0;
for (let i = 0; i < buf.length; i++) {
  if (buf[i] === 10) {
    let e = i;
    if (e > start && buf[e - 1] === 13) e--;
    line(start, e);
    start = i + 1;
  }
}
writeFileSync(outDir + "/" + name.replace(/\.in$/, ".out"), out.subarray(0, op));
