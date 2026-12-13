/* Reads JSON cases on stdin, writes JSON results on stdout.
   Used by parity_test.py to prove JS == Python byte-for-byte. */
"use strict";
const C = require("../assets/chroma-core.js");
let buf = "";
process.stdin.on("data", (d) => (buf += d));
process.stdin.on("end", () => {
  const cases = JSON.parse(buf);
  const out = cases.map((c) => {
    const pixels = new Uint8Array(Buffer.from(c.pixels_b64, "base64"));
    const enc = C.encryptImage(pixels, c.width, c.height, c.password, c.mode, c.rounds);
    const dec = C.decryptImage(enc, c.width, c.height, c.password, c.mode, c.rounds);
    let diff = 0;
    for (let i = 0; i < pixels.length; i++) if (dec[i] !== pixels[i]) diff++;
    return {
      name: c.name,
      cipher_b64: Buffer.from(enc).toString("base64"),
      decrypt_diff: diff,
      keys_b64: Buffer.from(C.generateKeys(c.password + ":r0", 37, "feistel")).toString("base64"),
      shifts: C.generateShifts(c.password + ":r0", 13, c.width, "rows"),
    };
  });
  process.stdout.write(JSON.stringify(out));
});
