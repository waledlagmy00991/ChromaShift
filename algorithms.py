import random


def generate_keys(password, length, salt):
    rng = random.Random(password + salt)
    return rng.randbytes(length)


def generate_shifts(password, count, limit, salt):
    rng = random.Random(password + salt)
    return [rng.randrange(limit) for _ in range(count)]


def round_key(password, round_index):
    return f"{password}:r{round_index}"


def shift_rows(pixels, width, height, row_shifts, reverse=False):
    output = bytearray(len(pixels))
    row_size = width * 3
    for y in range(height):
        step = (row_shifts[y] % width) * 3
        if reverse:
            step = (row_size - step) % row_size
        start = y * row_size
        row = pixels[start : start + row_size]
        output[start : start + row_size] = row[row_size - step :] + row[: row_size - step]
    return output


def shift_columns(pixels, width, height, col_shifts, reverse=False):
    output = bytearray(len(pixels))
    row_size = width * 3
    for x in range(width):
        shift = -col_shifts[x] if reverse else col_shifts[x]
        col = x * 3
        for y in range(height):
            new_y = (y + shift) % height
            src = y * row_size + col
            dst = new_y * row_size + col
            output[dst : dst + 3] = pixels[src : src + 3]
    return output


def encrypt_transposition(pixels, width, height, password):
    row_shifts = generate_shifts(password, height, width, "rows")
    col_shifts = generate_shifts(password, width, height, "cols")
    after_rows = shift_rows(pixels, width, height, row_shifts, False)
    return shift_columns(after_rows, width, height, col_shifts, False)


def decrypt_transposition(pixels, width, height, password):
    row_shifts = generate_shifts(password, height, width, "rows")
    col_shifts = generate_shifts(password, width, height, "cols")
    after_cols = shift_columns(pixels, width, height, col_shifts, True)
    return shift_rows(after_cols, width, height, row_shifts, True)


def feistel_mix(a, b, key):
    return ((a * 31) ^ (b * 17) ^ (key * 13)) & 255


def encrypt_feistel(pixels, password):
    keys = generate_keys(password, len(pixels), "feistel")
    output = bytearray(len(pixels))
    for i in range(0, len(pixels), 3):
        r, g, b = pixels[i], pixels[i + 1], pixels[i + 2]
        r1 = (r + feistel_mix(g, b, keys[i])) & 255
        g1 = (g + feistel_mix(r1, b, keys[i + 1])) & 255
        b1 = (b + feistel_mix(r1, g1, keys[i + 2])) & 255
        output[i], output[i + 1], output[i + 2] = r1, g1, b1
    return output


def decrypt_feistel(pixels, password):
    keys = generate_keys(password, len(pixels), "feistel")
    output = bytearray(len(pixels))
    for i in range(0, len(pixels), 3):
        r1, g1, b1 = pixels[i], pixels[i + 1], pixels[i + 2]
        b = (b1 - feistel_mix(r1, g1, keys[i + 2])) & 255
        g = (g1 - feistel_mix(r1, b, keys[i + 1])) & 255
        r = (r1 - feistel_mix(g, b, keys[i])) & 255
        output[i], output[i + 1], output[i + 2] = r, g, b
    return output


def rotate_left_3(value):
    return ((value << 3) | (value >> 5)) & 255


def encrypt_boomerang_forward(pixels, password):
    data = bytearray(pixels)
    keys = generate_keys(password, len(data), "boomerang")
    prev = generate_keys(password, 2, "iv")[0]
    for i in range(len(data)):
        mask = rotate_left_3(prev) ^ keys[i]
        prev = (data[i] + mask) & 255
        data[i] = prev
    return data


def encrypt_boomerang_backward(pixels, password):
    data = bytearray(pixels)
    total = len(data)
    keys = generate_keys(password, total, "boomerang")
    nxt = generate_keys(password, 2, "iv")[1]
    for i in range(total - 1, -1, -1):
        mask = rotate_left_3(nxt) ^ keys[total - 1 - i]
        nxt = (data[i] + mask) & 255
        data[i] = nxt
    return data


def encrypt_boomerang(pixels, password):
    wave_one = encrypt_boomerang_forward(pixels, password)
    return encrypt_boomerang_backward(wave_one, password)


def decrypt_boomerang_backward(pixels, password):
    data = bytearray(pixels)
    total = len(data)
    keys = generate_keys(password, total, "boomerang")
    iv = generate_keys(password, 2, "iv")[1]
    for i in range(total):
        nxt = iv if i == total - 1 else data[i + 1]
        mask = rotate_left_3(nxt) ^ keys[total - 1 - i]
        data[i] = (data[i] - mask) & 255
    return data


def decrypt_boomerang_forward(pixels, password):
    data = bytearray(pixels)
    total = len(data)
    keys = generate_keys(password, total, "boomerang")
    iv = generate_keys(password, 2, "iv")[0]
    for i in range(total - 1, -1, -1):
        prev = iv if i == 0 else data[i - 1]
        mask = rotate_left_3(prev) ^ keys[i]
        data[i] = (data[i] - mask) & 255
    return data


def decrypt_boomerang(pixels, password):
    undo_wave_two = decrypt_boomerang_backward(pixels, password)
    return decrypt_boomerang_forward(undo_wave_two, password)


def encrypt_round(pixels, width, height, key, mode):
    if mode == "transposition":
        return encrypt_transposition(pixels, width, height, key)
    if mode == "autokey":
        after_feistel = encrypt_feistel(pixels, key)
        return encrypt_boomerang(after_feistel, key)
    stage_one = encrypt_transposition(pixels, width, height, key)
    stage_two = encrypt_feistel(stage_one, key)
    return encrypt_boomerang(stage_two, key)


def decrypt_round(pixels, width, height, key, mode):
    if mode == "transposition":
        return decrypt_transposition(pixels, width, height, key)
    if mode == "autokey":
        undo_boomerang = decrypt_boomerang(pixels, key)
        return decrypt_feistel(undo_boomerang, key)
    undo_stage_three = decrypt_boomerang(pixels, key)
    undo_stage_two = decrypt_feistel(undo_stage_three, key)
    return decrypt_transposition(undo_stage_two, width, height, key)


def encrypt_image(pixels, width, height, password, mode="boomerang", rounds=1):
    current = bytearray(pixels)
    for r in range(rounds):
        current = encrypt_round(current, width, height, round_key(password, r), mode)
    return current


def decrypt_image(pixels, width, height, password, mode="boomerang", rounds=1):
    current = bytearray(pixels)
    for r in range(rounds - 1, -1, -1):
        current = decrypt_round(current, width, height, round_key(password, r), mode)
    return current
