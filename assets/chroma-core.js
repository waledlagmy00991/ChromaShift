/*
 * ChromaShift core — exact JavaScript port of algorithms.py.
 *
 * Byte-for-byte parity with CPython is the whole point of this file:
 *   random.Random(password + salt)          (seed version 2, str)
 *     -> a = (password + salt).encode()     (UTF-8)
 *     -> seed_int = int.from_bytes(a + sha512(a).digest())   (big-endian)
 *     -> MT19937 init_by_array over the little-endian 32-bit words of seed_int
 *   rng.randbytes(n)  == getrandbits(8*n).to_bytes(n, "little")
 *   rng.randrange(n)  == _randbelow(n): rejection sampling with
 *                        getrandbits(n.bit_length())
 * Verified against CPython by tests/parity_test.py (see README).
 */
"use strict";

/* ------------------------------------------------------------------ */
/* SHA-512 (synchronous, BigInt) — needed to reproduce CPython seeding */
/* ------------------------------------------------------------------ */
const SHA512_H=[0x6a09e667f3bcc908n,0xbb67ae8584caa73bn,0x3c6ef372fe94f82bn,0xa54ff53a5f1d36f1n,0x510e527fade682d1n,0x9b05688c2b3e6c1fn,0x1f83d9abfb41bd6bn,0x5be0cd19137e2179n];
const SHA512_K=[0x428a2f98d728ae22n,0x7137449123ef65cdn,0xb5c0fbcfec4d3b2fn,0xe9b5dba58189dbbcn,0x3956c25bf348b538n,0x59f111f1b605d019n,0x923f82a4af194f9bn,0xab1c5ed5da6d8118n,0xd807aa98a3030242n,0x12835b0145706fben,0x243185be4ee4b28cn,0x550c7dc3d5ffb4e2n,0x72be5d74f27b896fn,0x80deb1fe3b1696b1n,0x9bdc06a725c71235n,0xc19bf174cf692694n,0xe49b69c19ef14ad2n,0xefbe4786384f25e3n,0x0fc19dc68b8cd5b5n,0x240ca1cc77ac9c65n,0x2de92c6f592b0275n,0x4a7484aa6ea6e483n,0x5cb0a9dcbd41fbd4n,0x76f988da831153b5n,0x983e5152ee66dfabn,0xa831c66d2db43210n,0xb00327c898fb213fn,0xbf597fc7beef0ee4n,0xc6e00bf33da88fc2n,0xd5a79147930aa725n,0x06ca6351e003826fn,0x142929670a0e6e70n,0x27b70a8546d22ffcn,0x2e1b21385c26c926n,0x4d2c6dfc5ac42aedn,0x53380d139d95b3dfn,0x650a73548baf63den,0x766a0abb3c77b2a8n,0x81c2c92e47edaee6n,0x92722c851482353bn,0xa2bfe8a14cf10364n,0xa81a664bbc423001n,0xc24b8b70d0f89791n,0xc76c51a30654be30n,0xd192e819d6ef5218n,0xd69906245565a910n,0xf40e35855771202an,0x106aa07032bbd1b8n,0x19a4c116b8d2d0c8n,0x1e376c085141ab53n,0x2748774cdf8eeb99n,0x34b0bcb5e19b48a8n,0x391c0cb3c5c95a63n,0x4ed8aa4ae3418acbn,0x5b9cca4f7763e373n,0x682e6ff3d6b2b8a3n,0x748f82ee5defb2fcn,0x78a5636f43172f60n,0x84c87814a1f0ab72n,0x8cc702081a6439ecn,0x90befffa23631e28n,0xa4506cebde82bde9n,0xbef9a3f7b2c67915n,0xc67178f2e372532bn,0xca273eceea26619cn,0xd186b8c721c0c207n,0xeada7dd6cde0eb1en,0xf57d4f7fee6ed178n,0x06f067aa72176fban,0x0a637dc5a2c898a6n,0x113f9804bef90daen,0x1b710b35131c471bn,0x28db77f523047d84n,0x32caab7b40c72493n,0x3c9ebe0a15c9bebcn,0x431d67c49c100d4cn,0x4cc5d4becb3e42b6n,0x597f299cfc657e2an,0x5fcb6fab3ad6faecn,0x6c44198c4a475817n];
const M64 = (1n << 64n) - 1n;
function rotr64(x, n) { return ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M64; }

function sha512(bytes) {
  const H = SHA512_H.slice();
  const bitLen = BigInt(bytes.length) * 8n;
  const paddedLen = (((bytes.length + 17 + 127) >> 7) << 7);
  const msg = new Uint8Array(paddedLen);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  // 128-bit big-endian bit length in the last 16 bytes (high half is 0 here)
  for (let i = 0; i < 8; i++) msg[paddedLen - 1 - i] = Number((bitLen >> BigInt(8 * i)) & 0xffn);
  const w = new Array(80);
  for (let block = 0; block < paddedLen; block += 128) {
    for (let t = 0; t < 16; t++) {
      let v = 0n;
      for (let i = 0; i < 8; i++) v = (v << 8n) | BigInt(msg[block + t * 8 + i]);
      w[t] = v;
    }
    for (let t = 16; t < 80; t++) {
      const s0 = rotr64(w[t - 15], 1) ^ rotr64(w[t - 15], 8) ^ (w[t - 15] >> 7n);
      const s1 = rotr64(w[t - 2], 19) ^ rotr64(w[t - 2], 61) ^ (w[t - 2] >> 6n);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) & M64;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 80; t++) {
      const S1 = rotr64(e, 14) ^ rotr64(e, 18) ^ rotr64(e, 41);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA512_K[t] + w[t]) & M64;
      const S0 = rotr64(a, 28) ^ rotr64(a, 34) ^ rotr64(a, 39);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) & M64;
      h = g; g = f; f = e; e = (d + t1) & M64;
      d = c; c = b; b = a; a = (t1 + t2) & M64;
    }
    H[0] = (H[0] + a) & M64; H[1] = (H[1] + b) & M64;
    H[2] = (H[2] + c) & M64; H[3] = (H[3] + d) & M64;
    H[4] = (H[4] + e) & M64; H[5] = (H[5] + f) & M64;
    H[6] = (H[6] + g) & M64; H[7] = (H[7] + h) & M64;
  }
  const out = new Uint8Array(64);
  H.forEach((v, i) => { for (let j = 0; j < 8; j++) out[i * 8 + j] = Number((v >> BigInt(56 - 8 * j)) & 0xffn); });
  return out;
}

/* ------------------------------------------------------------------ */
/* MT19937 with CPython seeding (init_by_array)                        */
/* ------------------------------------------------------------------ */
class PyRandom {
  constructor(seedString) {
    const a = new TextEncoder().encode(seedString);
    const digest = sha512(a);
    const seedBytes = new Uint8Array(a.length + 64); // a + sha512(a), big-endian int
    seedBytes.set(a); seedBytes.set(digest, a.length);
    // int -> little-endian 32-bit key words (CPython _random seed for int)
    let start = 0;
    while (start < seedBytes.length - 1 && seedBytes[start] === 0) start++;
    const eff = seedBytes.subarray(start);
    const keyLen = Math.max(1, Math.ceil(eff.length / 4));
    const key = new Uint32Array(keyLen);
    for (let i = 0; i < eff.length; i++) {
      const fromEnd = eff.length - 1 - i; // byte position from LSB
      key[fromEnd >> 2] |= eff[i] << ((fromEnd & 3) * 8);
    }
    this.mt = new Uint32Array(624);
    this.index = 624;
    this._initByArray(key);
  }
  _initGenrand(s) {
    const mt = this.mt;
    mt[0] = s >>> 0;
    for (let i = 1; i < 624; i++) {
      mt[i] = (Math.imul(1812433253, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i) >>> 0;
    }
    this.index = 624;
  }
  _initByArray(key) {
    this._initGenrand(19650218);
    const mt = this.mt;
    let i = 1, j = 0;
    let k = Math.max(624, key.length);
    for (; k > 0; k--) {
      mt[i] = ((mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1664525)) + key[j] + j) >>> 0;
      i++; j++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; }
      if (j >= key.length) j = 0;
    }
    for (k = 623; k > 0; k--) {
      mt[i] = ((mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1566083941)) - i) >>> 0;
      i++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; }
    }
    mt[0] = 0x80000000;
    this.index = 624;
  }
  _genrandInt32() {
    const mt = this.mt;
    if (this.index >= 624) {
      const UPPER = 0x80000000, LOWER = 0x7fffffff, MATRIX_A = 0x9908b0df;
      for (let i = 0; i < 227; i++) {
        const y = (mt[i] & UPPER) | (mt[i + 1] & LOWER);
        mt[i] = (mt[i + 397] ^ (y >>> 1) ^ (y & 1 ? MATRIX_A : 0)) >>> 0;
      }
      for (let i = 227; i < 623; i++) {
        const y = (mt[i] & UPPER) | (mt[i + 1] & LOWER);
        mt[i] = (mt[i - 227] ^ (y >>> 1) ^ (y & 1 ? MATRIX_A : 0)) >>> 0;
      }
      const y = (mt[623] & UPPER) | (mt[0] & LOWER);
      mt[623] = (mt[396] ^ (y >>> 1) ^ (y & 1 ? MATRIX_A : 0)) >>> 0;
      this.index = 0;
    }
    let y = mt[this.index++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }
  /* CPython getrandbits(k) for k <= 32 */
  getrandbits(k) {
    if (k === 0) return 0;
    return this._genrandInt32() >>> (32 - k);
  }
  /* CPython randbytes(n) == getrandbits(8n).to_bytes(n, "little").
     Full 32-bit words come out little-endian; a trailing partial word is
     the TOP bytes of the last generated word (because getrandbits shifts
     the final word right by the excess bits). Reproduced exactly. */
  randbytes(n) {
    const out = new Uint8Array(n);
    const fullWords = Math.floor(n / 4);
    const rem = n % 4;
    const words = fullWords + (rem ? 1 : 0);
    for (let wI = 0; wI < words; wI++) {
      const word = this._genrandInt32();
      if (wI < fullWords) {
        const o = wI * 4;
        out[o] = word & 0xff; out[o + 1] = (word >>> 8) & 0xff;
        out[o + 2] = (word >>> 16) & 0xff; out[o + 3] = (word >>> 24) & 0xff;
      } else {
        const shifted = word >>> (32 - 8 * rem);
        const o = fullWords * 4;
        for (let j = 0; j < rem; j++) out[o + j] = (shifted >>> (8 * j)) & 0xff;
      }
    }
    return out;
  }
  /* CPython _randbelow_with_getrandbits + randrange(limit) */
  randrange(limit) {
    const k = limit.toString(2).length; // bit_length
    let r = this.getrandbits(k);
    while (r >= limit) r = this.getrandbits(k);
    return r;
  }
}

/* ------------------------------------------------------------------ */
/* algorithms.py — line-for-line port                                  */
/* ------------------------------------------------------------------ */
function generateKeys(password, length, salt) {
  return new PyRandom(password + salt).randbytes(length);
}
function generateShifts(password, count, limit, salt) {
  const rng = new PyRandom(password + salt);
  const out = new Array(count);
  for (let i = 0; i < count; i++) out[i] = rng.randrange(limit);
  return out;
}
function roundKey(password, roundIndex) { return `${password}:r${roundIndex}`; }

function shiftRows(pixels, width, height, rowShifts, reverse = false) {
  const output = new Uint8Array(pixels.length);
  const rowSize = width * 3;
  for (let y = 0; y < height; y++) {
    let step = (rowShifts[y] % width) * 3;
    if (reverse) step = (rowSize - step) % rowSize;
    const start = y * rowSize;
    // output row = row[rowSize-step:] + row[:rowSize-step]
    output.set(pixels.subarray(start + rowSize - step, start + rowSize), start);
    output.set(pixels.subarray(start, start + rowSize - step), start + step);
  }
  return output;
}
function shiftColumns(pixels, width, height, colShifts, reverse = false) {
  const output = new Uint8Array(pixels.length);
  const rowSize = width * 3;
  for (let x = 0; x < width; x++) {
    const shift = reverse ? -colShifts[x] : colShifts[x];
    const col = x * 3;
    for (let y = 0; y < height; y++) {
      const newY = (((y + shift) % height) + height) % height;
      const src = y * rowSize + col, dst = newY * rowSize + col;
      output[dst] = pixels[src]; output[dst + 1] = pixels[src + 1]; output[dst + 2] = pixels[src + 2];
    }
  }
  return output;
}
function encryptTransposition(pixels, width, height, password) {
  const rowShifts = generateShifts(password, height, width, "rows");
  const colShifts = generateShifts(password, width, height, "cols");
  return shiftColumns(shiftRows(pixels, width, height, rowShifts, false), width, height, colShifts, false);
}
function decryptTransposition(pixels, width, height, password) {
  const rowShifts = generateShifts(password, height, width, "rows");
  const colShifts = generateShifts(password, width, height, "cols");
  return shiftRows(shiftColumns(pixels, width, height, colShifts, true), width, height, rowShifts, true);
}
function feistelMix(a, b, key) { return ((a * 31) ^ (b * 17) ^ (key * 13)) & 255; }
function encryptFeistel(pixels, password) {
  const keys = generateKeys(password, pixels.length, "feistel");
  const output = new Uint8Array(pixels.length);
  for (let i = 0; i < pixels.length; i += 3) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const r1 = (r + feistelMix(g, b, keys[i])) & 255;
    const g1 = (g + feistelMix(r1, b, keys[i + 1])) & 255;
    const b1 = (b + feistelMix(r1, g1, keys[i + 2])) & 255;
    output[i] = r1; output[i + 1] = g1; output[i + 2] = b1;
  }
  return output;
}
function decryptFeistel(pixels, password) {
  const keys = generateKeys(password, pixels.length, "feistel");
  const output = new Uint8Array(pixels.length);
  for (let i = 0; i < pixels.length; i += 3) {
    const r1 = pixels[i], g1 = pixels[i + 1], b1 = pixels[i + 2];
    const b = (b1 - feistelMix(r1, g1, keys[i + 2])) & 255;
    const g = (g1 - feistelMix(r1, b, keys[i + 1])) & 255;
    const r = (r1 - feistelMix(g, b, keys[i])) & 255;
    output[i] = r; output[i + 1] = g; output[i + 2] = b;
  }
  return output;
}
function rotateLeft3(v) { return ((v << 3) | (v >> 5)) & 255; }
function encryptBoomerangForward(pixels, password) {
  const data = new Uint8Array(pixels);
  const keys = generateKeys(password, data.length, "boomerang");
  let prev = generateKeys(password, 2, "iv")[0];
  for (let i = 0; i < data.length; i++) {
    const mask = rotateLeft3(prev) ^ keys[i];
    prev = (data[i] + mask) & 255;
    data[i] = prev;
  }
  return data;
}
function encryptBoomerangBackward(pixels, password) {
  const data = new Uint8Array(pixels);
  const total = data.length;
  const keys = generateKeys(password, total, "boomerang");
  let nxt = generateKeys(password, 2, "iv")[1];
  for (let i = total - 1; i >= 0; i--) {
    const mask = rotateLeft3(nxt) ^ keys[total - 1 - i];
    nxt = (data[i] + mask) & 255;
    data[i] = nxt;
  }
  return data;
}
function encryptBoomerang(pixels, password) {
  return encryptBoomerangBackward(encryptBoomerangForward(pixels, password), password);
}
function decryptBoomerangBackward(pixels, password) {
  const data = new Uint8Array(pixels);
  const total = data.length;
  const keys = generateKeys(password, total, "boomerang");
  const iv = generateKeys(password, 2, "iv")[1];
  for (let i = 0; i < total; i++) {
    const nxt = i === total - 1 ? iv : data[i + 1];
    const mask = rotateLeft3(nxt) ^ keys[total - 1 - i];
    data[i] = (data[i] - mask) & 255;
  }
  return data;
}
function decryptBoomerangForward(pixels, password) {
  const data = new Uint8Array(pixels);
  const total = data.length;
  const keys = generateKeys(password, total, "boomerang");
  const iv = generateKeys(password, 2, "iv")[0];
  for (let i = total - 1; i >= 0; i--) {
    const prev = i === 0 ? iv : data[i - 1];
    const mask = rotateLeft3(prev) ^ keys[i];
    data[i] = (data[i] - mask) & 255;
  }
  return data;
}
function decryptBoomerang(pixels, password) {
  return decryptBoomerangForward(decryptBoomerangBackward(pixels, password), password);
}
/* mode: "transposition" | "autokey" | anything else = full cipher
   (algorithms.py calls the full mode "boomerang"; the demo labels it "full") */
function encryptRound(pixels, width, height, key, mode) {
  if (mode === "transposition") return encryptTransposition(pixels, width, height, key);
  if (mode === "autokey") return encryptBoomerang(encryptFeistel(pixels, key), key);
  return encryptBoomerang(encryptFeistel(encryptTransposition(pixels, width, height, key), key), key);
}
function decryptRound(pixels, width, height, key, mode) {
  if (mode === "transposition") return decryptTransposition(pixels, width, height, key);
  if (mode === "autokey") return decryptFeistel(decryptBoomerang(pixels, key), key);
  return decryptTransposition(decryptFeistel(decryptBoomerang(pixels, key), key), width, height, key);
}
function encryptImage(pixels, width, height, password, mode = "boomerang", rounds = 1) {
  let current = new Uint8Array(pixels);
  for (let r = 0; r < rounds; r++) current = encryptRound(current, width, height, roundKey(password, r), mode);
  return current;
}
function decryptImage(pixels, width, height, password, mode = "boomerang", rounds = 1) {
  let current = new Uint8Array(pixels);
  for (let r = rounds - 1; r >= 0; r--) current = decryptRound(current, width, height, roundKey(password, r), mode);
  return current;
}
/* Stage snapshots of the first round, for the demo's preview strip.
   Mirrors image_handler.run_encrypt_pipeline / run_decrypt_pipeline. */
function encryptStages(pixels, width, height, password, mode, rounds) {
  const stages = [{ label: "Original", data: new Uint8Array(pixels) }];
  let current = new Uint8Array(pixels);
  for (let r = 0; r < rounds; r++) {
    const key = roundKey(password, r);
    const last = r === rounds - 1;
    if (mode !== "autokey") {
      current = encryptTransposition(current, width, height, key);
      if (r === 0) stages.push({ label: "Transposition", data: current });
    }
    if (mode !== "transposition") {
      current = encryptFeistel(current, key);
      if (r === 0) stages.push({ label: "Feistel", data: current });
      current = encryptBoomerang(current, key);
      if (r === 0) stages.push({ label: "Boomerang", data: current });
    }
    if (last && rounds > 1) stages.push({ label: `Result · ${rounds} rounds`, data: current });
  }
  if (rounds === 1) stages.push({ label: "Result", data: current });
  return { stages, result: current };
}
function decryptStages(pixels, width, height, password, mode, rounds) {
  const stages = [{ label: "Encrypted", data: new Uint8Array(pixels) }];
  let current = new Uint8Array(pixels);
  for (let r = rounds - 1; r >= 0; r--) {
    const key = roundKey(password, r);
    const first = r === rounds - 1;
    if (mode !== "transposition") {
      current = decryptBoomerang(current, key);
      if (first) stages.push({ label: "Undo boomerang", data: current });
      current = decryptFeistel(current, key);
      if (first) stages.push({ label: "Undo Feistel", data: current });
    }
    if (mode !== "autokey") {
      current = decryptTransposition(current, width, height, key);
      if (first) stages.push({ label: "Undo transposition", data: current });
    }
    if (r === 0 && rounds > 1) stages.push({ label: `Result · ${rounds} rounds`, data: current });
  }
  if (rounds === 1) stages.push({ label: "Result", data: current });
  return { stages, result: current };
}
/* image_handler.measure_metrics */
function measureMetrics(before, after) {
  const totalBytes = after.length, totalPixels = totalBytes / 3;
  const counts = new Array(256).fill(0);
  let changed = 0, intensityDiff = 0;
  for (let i = 0; i < totalBytes; i += 3) {
    counts[after[i]]++; counts[after[i + 1]]++; counts[after[i + 2]]++;
    if (before[i] !== after[i] || before[i + 1] !== after[i + 1] || before[i + 2] !== after[i + 2]) changed++;
    intensityDiff += Math.abs(before[i] - after[i]) + Math.abs(before[i + 1] - after[i + 1]) + Math.abs(before[i + 2] - after[i + 2]);
  }
  let entropy = 0;
  for (const c of counts) if (c) { const p = c / totalBytes; entropy -= p * Math.log2(p); }
  return {
    entropy: Math.round(entropy * 10000) / 10000,
    npcr: Math.round((changed / totalPixels) * 10000) / 100,
    uaci: Math.round((intensityDiff / (totalBytes * 255)) * 10000) / 100,
  };
}

const ChromaShift = {
  PyRandom, sha512, generateKeys, generateShifts, roundKey,
  shiftRows, shiftColumns, encryptTransposition, decryptTransposition,
  feistelMix, encryptFeistel, decryptFeistel, rotateLeft3,
  encryptBoomerangForward, encryptBoomerangBackward, encryptBoomerang,
  decryptBoomerangBackward, decryptBoomerangForward, decryptBoomerang,
  encryptRound, decryptRound, encryptImage, decryptImage,
  encryptStages, decryptStages, measureMetrics,
};
if (typeof module !== "undefined" && module.exports) module.exports = ChromaShift;
if (typeof window !== "undefined") window.ChromaShift = ChromaShift;
