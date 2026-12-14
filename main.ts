// Top-10 word frequency for lowercase a-z words separated by whitespace
// (spaces, tabs, CRs, LFs). Reads the single /input/<id>.in file and writes
// /output/<id>.out; argv paths override both for local testing.
//
// One pass over the raw bytes with an open-addressing hash table, so no
// string is allocated per occurrence. A word of up to ten letters is packed
// losslessly into a base-32 number (5 bits per letter, sentinel leading 1),
// which makes duplicate checks a single numeric comparison and gives the
// table hash directly. Longer words continue a 32-bit hash over their tail
// and are verified byte-for-byte, so collisions never merge distinct words.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

let inPath;
let outPath;
if (process.argv[2]) {
  inPath = process.argv[2];
  outPath = process.argv[3] || null;
} else {
  const name = readdirSync('/input').find((f) => f.endsWith('.in'));
  inPath = '/input/' + name;
  outPath = '/output/' + name.slice(0, -3) + '.out';
}

const buf = readFileSync(inPath);
const n = buf.length;

// Table sized from the input length; grows by rehashing past 70% load.
let cap = 4096;
while (cap < n / 12 && cap < 262144) cap <<= 1;
let mask = cap - 1;
let starts = new Int32Array(cap); // byte offset of first occurrence
let lens = new Int32Array(cap);
let cnts = new Uint32Array(cap); // 0 marks an empty slot
let keys = new Float64Array(cap); // packed word when len <= 10, else 0
let occupied = new Int32Array(cap); // slot indices in insertion order
let distinct = 0;

function grow() {
  const oldStarts = starts;
  const oldLens = lens;
  const oldCnts = cnts;
  const oldKeys = keys;
  const oldOccupied = occupied;
  cap <<= 1;
  mask = cap - 1;
  starts = new Int32Array(cap);
  lens = new Int32Array(cap);
  cnts = new Uint32Array(cap);
  keys = new Float64Array(cap);
  occupied = new Int32Array(cap);
  for (let j = 0; j < distinct; j++) {
    const os = oldOccupied[j];
    const len = oldLens[os];
    const start = oldStarts[os];
    let h;
    if (len <= 10) {
      const key = oldKeys[os];
      h = Math.imul(key | 0, 2654435761) ^ Math.imul((key / 4294967296) | 0, 3266489917);
    } else {
      let key = 1;
      for (let k = 0; k < 10; k++) key = key * 32 + (buf[start + k] - 96);
      h = Math.imul(key | 0, 2654435761) ^ Math.imul((key / 4294967296) | 0, 3266489917);
      for (let k = 10; k < len; k++) h = Math.imul(h, 33) ^ buf[start + k];
    }
    let idx = h & mask;
    while (cnts[idx] !== 0) idx = (idx + 1) & mask;
    starts[idx] = start;
    lens[idx] = len;
    cnts[idx] = oldCnts[os];
    keys[idx] = oldKeys[os];
    occupied[j] = idx;
  }
}

let i = 0;
while (i < n) {
  while (i < n && buf[i] < 97) i++; // whitespace bytes are all below 'a'
  if (i >= n) break;
  const start = i;
  let key = 1;
  let len = 0;
  while (len < 10 && i < n) {
    const c = buf[i];
    if (c < 97) break;
    key = key * 32 + (c - 96);
    len++;
    i++;
  }
  let h = Math.imul(key | 0, 2654435761) ^ Math.imul((key / 4294967296) | 0, 3266489917);
  if (i < n && buf[i] >= 97) {
    // Long word: hash the tail; identity is checked byte-for-byte below.
    while (i < n) {
      const c = buf[i];
      if (c < 97) break;
      h = Math.imul(h, 33) ^ c;
      i++;
    }
    len = i - start;
  }

  let idx = h & mask;
  for (;;) {
    if (cnts[idx] === 0) {
      if (distinct + 1 > cap * 0.7) {
        grow();
        idx = h & mask;
        continue;
      }
      starts[idx] = start;
      lens[idx] = len;
      cnts[idx] = 1;
      keys[idx] = len <= 10 ? key : 0;
      occupied[distinct++] = idx;
      break;
    }
    if (lens[idx] === len) {
      if (len <= 10) {
        if (keys[idx] === key) {
          cnts[idx]++;
          break;
        }
      } else {
        const st = starts[idx];
        let eq = true;
        for (let k = 0; k < len; k++) {
          if (buf[st + k] !== buf[start + k]) {
            eq = false;
            break;
          }
        }
        if (eq) {
          cnts[idx]++;
          break;
        }
      }
    }
    idx = (idx + 1) & mask;
  }
}

// Keep only the best ten distinct words: count descending, word ascending.
// Counts are compared first, so word bytes are only read on ties.
function wordCmp(a, b) {
  const la = lens[a];
  const lb = lens[b];
  const sa = starts[a];
  const sb = starts[b];
  const m = la < lb ? la : lb;
  for (let k = 0; k < m; k++) {
    const d = buf[sa + k] - buf[sb + k];
    if (d !== 0) return d;
  }
  return la - lb;
}

const top = [];
for (let j = 0; j < distinct; j++) {
  const idx = occupied[j];
  const count = cnts[idx];
  if (top.length === 10) {
    const worst = top[9];
    const worstCount = cnts[worst];
    if (count < worstCount) continue;
    if (count === worstCount && wordCmp(idx, worst) > 0) continue;
  }
  let pos = top.length < 10 ? top.length : 9;
  while (pos > 0) {
    const prev = top[pos - 1];
    const prevCount = cnts[prev];
    if (prevCount > count) break;
    if (prevCount === count && wordCmp(prev, idx) < 0) break;
    pos--;
  }
  top.splice(pos, 0, idx);
  if (top.length > 10) top.length = 10;
}

let out = '';
for (let k = 0; k < top.length; k++) {
  const idx = top[k];
  out += buf.toString('latin1', starts[idx], starts[idx] + lens[idx]) + ' ' + cnts[idx] + '\n';
}
if (outPath) writeFileSync(outPath, out);
else process.stdout.write(out);
