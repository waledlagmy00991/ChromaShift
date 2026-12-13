"""Prove the browser demo (assets/chroma-core.js) is byte-for-byte identical
to algorithms.py: same ciphertext, same key stream, same shifts, and a
zero-difference decrypt round-trip.

Usage:  python3 tests/parity_test.py        (requires Node.js on PATH)
"""
import base64
import json
import os
import random
import subprocess
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import algorithms  # noqa: E402

CASES = [
    # name, width, height, password, mode, rounds
    ("tiny-1x1", 1, 1, "pw", "boomerang", 1),
    ("tiny-2x2", 2, 2, "secret", "boomerang", 1),
    ("odd-3x5", 3, 5, "hunter2", "boomerang", 1),
    ("odd-17x11-transposition", 17, 11, "rubik", "transposition", 1),
    ("odd-17x11-autokey", 17, 11, "rubik", "autokey", 1),
    ("odd-31x7-full-r3", 31, 7, "correct horse", "boomerang", 3),
    ("64x48-full-r1", 64, 48, "ChromaShift!", "boomerang", 1),
    ("64x48-full-r3", 64, 48, "ChromaShift!", "boomerang", 3),
    ("64x48-transposition-r3", 64, 48, "ChromaShift!", "transposition", 3),
    ("64x48-autokey-r3", 64, 48, "ChromaShift!", "autokey", 3),
    ("unicode-password", 23, 19, "pässwörd-كلمة-سر", "boomerang", 2),
    ("empty-password", 9, 9, "", "boomerang", 1),
    ("long-password", 40, 30, "x" * 200, "boomerang", 1),
    ("wide-257x3", 257, 3, "wide", "boomerang", 1),
    ("tall-3x257", 3, 257, "tall", "boomerang", 1),
    ("128x96-full-r10", 128, 96, "ten rounds", "boomerang", 10),
]


def main():
    rng = random.Random(20261214)
    cases, expected = [], []
    for name, w, h, password, mode, rounds in CASES:
        pixels = bytearray(rng.randbytes(w * h * 3))
        cipher = algorithms.encrypt_image(pixels, w, h, password, mode, rounds)
        back = algorithms.decrypt_image(cipher, w, h, password, mode, rounds)
        assert back == pixels, f"Python round-trip failed: {name}"
        cases.append({
            "name": name, "width": w, "height": h, "password": password,
            "mode": mode, "rounds": rounds,
            "pixels_b64": base64.b64encode(bytes(pixels)).decode(),
        })
        expected.append({
            "cipher_b64": base64.b64encode(bytes(cipher)).decode(),
            "keys_b64": base64.b64encode(
                algorithms.generate_keys(password + ":r0", 37, "feistel")).decode(),
            "shifts": algorithms.generate_shifts(password + ":r0", 13, w, "rows"),
        })

    node_script = os.path.join(os.path.dirname(__file__), "parity_node.js")
    proc = subprocess.run(["node", node_script], input=json.dumps(cases),
                          capture_output=True, text=True)
    if proc.returncode != 0:
        print(proc.stderr)
        sys.exit(1)
    results = json.loads(proc.stdout)

    failures = 0
    for case, exp, got in zip(cases, expected, results):
        ok = (got["cipher_b64"] == exp["cipher_b64"]
              and got["keys_b64"] == exp["keys_b64"]
              and got["shifts"] == exp["shifts"]
              and got["decrypt_diff"] == 0)
        nbytes = case["width"] * case["height"] * 3
        print(f"{'PASS' if ok else 'FAIL'}  {case['name']:<28} "
              f"{case['width']}x{case['height']} mode={case['mode']} "
              f"rounds={case['rounds']} bytes={nbytes} decrypt_diff={got['decrypt_diff']}")
        failures += 0 if ok else 1
    print(f"\n{len(cases) - failures}/{len(cases)} cases byte-identical JS == Python")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
