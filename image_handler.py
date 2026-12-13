import base64
import math
import secrets
import string
import time
import algorithms


def clamp_rounds(value):
    try:
        num = int(value)
    except (TypeError, ValueError):
        return 1
    return max(1, min(10, num))


def decode_rgb(encoded_text):
    return bytearray(base64.b64decode(encoded_text))


def encode_rgb(pixel_bytes):
    return base64.b64encode(bytes(pixel_bytes)).decode("ascii")


def measure_metrics(before_bytes, after_bytes):
    total_bytes = len(after_bytes)
    total_pixels = total_bytes // 3
    counts = [0] * 256
    changed_pixels = 0
    intensity_diff = 0

    for i in range(0, total_bytes, 3):
        r1, g1, b1 = before_bytes[i], before_bytes[i + 1], before_bytes[i + 2]
        r2, g2, b2 = after_bytes[i], after_bytes[i + 1], after_bytes[i + 2]
        counts[r2] += 1
        counts[g2] += 1
        counts[b2] += 1
        if r1 != r2 or g1 != g2 or b1 != b2:
            changed_pixels += 1
        intensity_diff += abs(r1 - r2) + abs(g1 - g2) + abs(b1 - b2)

    entropy = 0.0
    for count in counts:
        if count:
            prob = count / total_bytes
            entropy -= prob * math.log2(prob)

    return {
        "entropy": round(entropy, 4),
        "npcr": round((changed_pixels / total_pixels) * 100.0, 2),
        "uaci": round((intensity_diff / (total_bytes * 255.0)) * 100.0, 2),
    }


def run_encrypt_pipeline(encoded_rgb, width, height, password, mode, rounds=1):
    rounds = clamp_rounds(rounds)
    original = decode_rgb(encoded_rgb)
    start_time = time.perf_counter()

    round_frames = []
    current = original

    for r in range(rounds):
        rkey = algorithms.round_key(password, r)
        stages = {"round": r + 1}

        if mode in ("transposition", "boomerang"):
            row_shifts = algorithms.generate_shifts(rkey, height, width, "rows")
            col_shifts = algorithms.generate_shifts(rkey, width, height, "cols")
            after_rows = algorithms.shift_rows(current, width, height, row_shifts, False)
            after_cols = algorithms.shift_columns(after_rows, width, height, col_shifts, False)
            stages["rowShifts"] = row_shifts
            stages["colShifts"] = col_shifts
            stages["afterRows"] = encode_rgb(after_rows)
            stages["afterTransposition"] = encode_rgb(after_cols)
            current = after_cols

        if mode in ("autokey", "boomerang"):
            after_feistel = algorithms.encrypt_feistel(current, rkey)
            after_forward = algorithms.encrypt_boomerang_forward(after_feistel, rkey)
            after_backward = algorithms.encrypt_boomerang_backward(after_forward, rkey)
            stages["afterFeistel"] = encode_rgb(after_feistel)
            stages["afterForward"] = encode_rgb(after_forward)
            stages["afterBoomerang"] = encode_rgb(after_backward)
            current = after_backward

        stages["end"] = encode_rgb(current)
        round_frames.append(stages)

    elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 1)
    metrics = measure_metrics(original, current)

    return {
        "final": encode_rgb(current),
        "rounds": rounds,
        "roundFrames": round_frames,
        "metrics": metrics,
        "elapsedMs": elapsed_ms,
    }


def run_decrypt_pipeline(encoded_rgb, width, height, password, mode, rounds=1):
    rounds = clamp_rounds(rounds)
    encrypted = decode_rgb(encoded_rgb)
    start_time = time.perf_counter()

    round_frames = []
    current = encrypted

    for r in range(rounds - 1, -1, -1):
        rkey = algorithms.round_key(password, r)
        stages = {"round": r + 1}

        if mode in ("autokey", "boomerang"):
            undo_backward = algorithms.decrypt_boomerang_backward(current, rkey)
            undo_forward = algorithms.decrypt_boomerang_forward(undo_backward, rkey)
            undo_feistel = algorithms.decrypt_feistel(undo_forward, rkey)
            stages["undoBackward"] = encode_rgb(undo_backward)
            stages["undoForward"] = encode_rgb(undo_forward)
            stages["undoFeistel"] = encode_rgb(undo_feistel)
            current = undo_feistel

        if mode in ("transposition", "boomerang"):
            row_shifts = algorithms.generate_shifts(rkey, height, width, "rows")
            col_shifts = algorithms.generate_shifts(rkey, width, height, "cols")
            undo_cols = algorithms.shift_columns(current, width, height, col_shifts, True)
            undo_rows = algorithms.shift_rows(undo_cols, width, height, row_shifts, True)
            stages["rowShifts"] = row_shifts
            stages["colShifts"] = col_shifts
            stages["undoCols"] = encode_rgb(undo_cols)
            stages["undoTransposition"] = encode_rgb(undo_rows)
            current = undo_rows

        stages["end"] = encode_rgb(current)
        round_frames.append(stages)

    elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 1)
    metrics = measure_metrics(encrypted, current)

    return {
        "final": encode_rgb(current),
        "rounds": rounds,
        "roundFrames": round_frames,
        "metrics": metrics,
        "elapsedMs": elapsed_ms,
    }


def run_avalanche_test(encoded_rgb, width, height, password, mode, rounds=1):
    rounds = clamp_rounds(rounds)
    original = decode_rgb(encoded_rgb)
    modified = bytearray(original)
    modified[-3] = (modified[-3] + 1) & 255

    cipher_a = algorithms.encrypt_image(original, width, height, password, mode, rounds)
    cipher_b = algorithms.encrypt_image(modified, width, height, password, mode, rounds)

    diff = bytearray(len(cipher_a))
    for i in range(len(cipher_a)):
        delta = abs(cipher_a[i] - cipher_b[i]) * 2
        diff[i] = 255 if delta > 255 else delta

    metrics = measure_metrics(cipher_a, cipher_b)
    return {
        "cipherA": encode_rgb(cipher_a),
        "cipherB": encode_rgb(cipher_b),
        "diff": encode_rgb(diff),
        "metrics": metrics,
    }


def run_e2e_simulation(encoded_rgb, width, height, rounds=1):
    rounds = clamp_rounds(rounds)
    original = decode_rgb(encoded_rgb)
    alphabet = string.ascii_letters + string.digits + "-_"
    media_key = "".join(secrets.choice(alphabet) for _ in range(16))

    encrypted = algorithms.encrypt_image(original, width, height, media_key, "boomerang", rounds)
    decrypted = algorithms.decrypt_image(encrypted, width, height, media_key, "boomerang", rounds)
    errors = sum(1 for a, b in zip(original, decrypted) if a != b)

    return {
        "mediaKey": media_key,
        "rounds": rounds,
        "encrypted": encode_rgb(encrypted),
        "decrypted": encode_rgb(decrypted),
        "errors": errors,
    }
