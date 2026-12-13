# ChromaShift: Password-Based Image Encryption

**Live demo:** https://waledlagmy00991.github.io/ChromaShift/
**Repository:** https://github.com/waledlagmy00991/ChromaShift

![ChromaShift live demo](docs/demo-screenshot.png)

ChromaShift is a password-based image cipher built for a university Security
project. It encrypts an image's raw RGB pixels through three chained stages,
each keyed by the password, and decrypts back to the original **pixel for
pixel** (zero differing bytes). The same cipher exists twice in this
repository — a Python reference implementation with a local studio UI, and a
100% client-side JavaScript port powering the live demo — and the two produce
**byte-for-byte identical ciphertext** for the same image, password, mode and
round count (proven by `tests/parity_test.py`).

## The three stages

| # | Stage | What it does |
|---|-------|--------------|
| 1 | **Transposition** | Every row is cyclically shifted horizontally and every column vertically, by password-derived amounts (`random.Random(password + "rows"/"cols")`). Pixel values are untouched; positions are scrambled. |
| 2 | **Feistel** | Each pixel's R, G, B channels are mixed against each other and a password-derived key stream in a Feistel-style ladder: `R' = R + mix(G, B, k₀)`, `G' = G + mix(R', B, k₁)`, `B' = B + mix(R', G', k₂)` (all mod 256). |
| 3 | **Boomerang autokey** | A keyed autokey wave runs forward over the byte stream (`cᵢ = pᵢ + rotl₃(cᵢ₋₁) ⊕ kᵢ`), then a second wave runs backward — so a change anywhere avalanches in both directions. |

Each round uses its own derived key (`password:r0`, `password:r1`, …), so
multiple rounds never repeat the same key stream.

| Original | Transposition | Feistel | Encrypted (full cipher) |
|----------|---------------|---------|-------------------------|
| ![Original](docs/stage-original.png) | ![Transposition](docs/stage-transposition.png) | ![Feistel](docs/stage-feistel.png) | ![Encrypted](docs/stage-encrypted.png) |

## Modes and rounds

| Mode | Stages applied | `algorithms.py` name |
|------|----------------|----------------------|
| **Full cipher** | Transposition → Feistel → Boomerang | `"boomerang"` (default) |
| **Feistel + Boomerang** | Feistel → Boomerang | `"autokey"` |
| **Transposition only** | Transposition | `"transposition"` |

Rounds: 1–10, each round re-keyed as above. Decryption runs the rounds and
stages in exact reverse.

## Measured results

Measured on a 512 × 384 test image, full cipher, 1 round (reproduced with
`image_handler.measure_metrics`; the project brief reported entropy 7.9996):

| Metric | Result | Ideal |
|--------|--------|-------|
| Shannon entropy of ciphertext | **7.9997 / 8** | 8 |
| Pixels changed (NPCR) | **100.00 %** | ≈ 99.61 % |
| UACI | **31.68 %** | ≈ 33.46 % |
| Decrypt difference | **0 bytes** | 0 |
| Avalanche (last pixel R + 1) | **100.00 %** of pixels change, UACI 33.58 % | — |

Transposition alone keeps the original histogram (entropy 7.4957 on the same
image) — it is the Feistel and boomerang stages that flatten the distribution.

## Run it locally (Python studio)

Requires Python 3 only — no third-party packages.

```bash
python server.py
```

This serves the original studio UI (`ui/`) at http://127.0.0.1:8000 with
stage-by-stage visualisation, an avalanche test and an end-to-end simulation,
backed by `/api/encrypt`, `/api/decrypt`, `/api/avalanche` and `/api/e2e`.

## Live demo (browser, no server)

Open https://waledlagmy00991.github.io/ChromaShift/ — or simply open
`index.html` from disk. Encryption runs entirely on your device; no image is
uploaded anywhere. Images larger than 1024 px on the longest side are
downscaled first (the cipher is exact on the processed pixels), and results
download as PNG. An image encrypted in the demo decrypts in Python and vice
versa, given the same password, mode and rounds.

### How the JavaScript port matches Python exactly

All key material comes from CPython's `random.Random(password + salt)`. The
demo reimplements that seeding faithfully in `assets/chroma-core.js`:

1. `a = (password + salt).encode()` (UTF-8)
2. `seed = int.from_bytes(a + sha512(a).digest())` — synchronous SHA-512 in JS
3. MT19937 `init_by_array` over the seed's little-endian 32-bit words
4. `randbytes(n)` as `getrandbits(8n).to_bytes(n, "little")`, and
   `randrange(n)` as CPython's rejection sampling with `getrandbits(bit_length)`

Verify it yourself (needs Node.js):

```bash
python3 tests/parity_test.py
# 16/16 cases byte-identical JS == Python
```

Cases cover 1×1 up to 128×96 (including odd sizes like 17×11 and 257×3), all
three modes, 1/2/3/10 rounds, and empty, long and Unicode passwords — checking
ciphertext, key stream, shift sequences and a zero-difference decrypt.

## Repository structure

```
ChromaShift/
├── index.html            # live demo (GitHub Pages, served from root)
├── assets/
│   ├── chroma-core.js    # exact JS port of algorithms.py (+ SHA-512/MT19937)
│   ├── demo.js           # demo UI logic (upload, stages, metrics, download)
│   └── demo.css          # demo styling
├── algorithms.py         # the cipher: transposition, Feistel, boomerang, rounds
├── image_handler.py      # pipelines, metrics (entropy/NPCR/UACI), avalanche, E2E
├── server.py             # local studio server (python server.py)
├── ui/                   # original local studio front-end
├── tests/
│   ├── parity_test.py    # JS == Python byte-for-byte proof
│   └── parity_node.js
└── docs/                 # stage images, demo screenshot, QR codes
```

## Team

- Waleed
- Youssef Ashraf
- Youssef Abu Basha
- Mahmoud Haroun

## Honest note

ChromaShift is an **educational cipher**, designed to demonstrate
transposition, Feistel mixing and autokey diffusion for a Security course
project. Its key stream is Python's Mersenne Twister seeded from the password,
which is not a cryptographic PRNG, and the construction has not been
cryptanalysed. **Do not use it to protect real data** — use AES-GCM or another
audited standard for that.
