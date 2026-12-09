#!/usr/bin/env python3
"""Generate the app icons (icons/icon-*.png) with only the standard library.

Run from the project folder:  python3 tools/make_icons.py
"""
import math
import os
import struct
import zlib

BG = (0x1B, 0x18, 0x38)  # the well (WELL in app.js)
COLORS = {         # same palette as app.js
    "I": (0xEF, 0x5A, 0x5A), "O": (0x3D, 0x8E, 0xF0), "T": (0xF2, 0xA5, 0x31),
    "S": (0x9A, 0x5B, 0xD6), "Z": (0x31, 0xB5, 0x7A), "J": (0xEC, 0x6A, 0xA8),
    "L": (0x20, 0xB3, 0xC2),
}

# Top row first. A T falling toward the gap in a stack. Touching cells with the
# same letter are one piece and are drawn joined, like in the game.
PATTERN = [
    "......",
    "..TTT.",
    "...T..",
    "L.....",
    "LZZ.OO",
    "LLZZOO",
]


def shade(c, amt):
    if amt >= 0:
        return tuple(round(v + (255 - v) * amt) for v in c)
    return tuple(round(v * (1 + amt)) for v in c)


SAMPLES = 4  # per pixel side: anti-aliasing by supersampling


def occupied(row, col):
    n = len(PATTERN)
    return 0 <= row < n and 0 <= col < n and PATTERN[row][col] != "."


def same(row, col, dr, dc):
    return occupied(row + dr, col + dc) and PATTERN[row + dr][col + dc] == PATTERN[row][col]


def in_piece(lx, ly, s, letter):
    """Is the point (lx, ly) (px from the grid's corner) inside piece `letter`'s
    shape? Same geometry as addShape() in app.js: gap round the outside only,
    rounded outside corners, notched inside corners."""
    col, row = int(lx // s), int(ly // s)
    if not occupied(row, col) or PATTERN[row][col] != letter:
        return False
    x, y = lx - col * s, ly - row * s
    g, r = s * 0.06, s * 0.2
    u, rt, d, l = same(row, col, -1, 0), same(row, col, 0, 1), same(row, col, 1, 0), same(row, col, 0, -1)
    x0, x1 = (0 if l else g), s - (0 if rt else g)
    y0, y1 = (0 if u else g), s - (0 if d else g)
    if not (x0 <= x < x1 and y0 <= y < y1):
        return False
    corners = [  # (side a, side b, diagonal, near-corner test, corner centre for rounding)
        (u, l, same(row, col, -1, -1), x < x0 + r and y < y0 + r, (x0 + r, y0 + r), x < g and y < g),
        (u, rt, same(row, col, -1, 1), x > x1 - r and y < y0 + r, (x1 - r, y0 + r), x > s - g and y < g),
        (d, rt, same(row, col, 1, 1), x > x1 - r and y > y1 - r, (x1 - r, y1 - r), x > s - g and y > s - g),
        (d, l, same(row, col, 1, -1), x < x0 + r and y > y1 - r, (x0 + r, y1 - r), x < g and y > s - g),
    ]
    for a, b, diag, near, centre, in_notch in corners:
        if not a and not b and near and math.hypot(x - centre[0], y - centre[1]) > r:
            return False
        if a and b and not diag and in_notch:
            return False
    return True


def sample(lx, ly, s):
    """Colour at a point: dark lip along bottom edges, light bevel along top edges."""
    col, row = int(lx // s), int(ly // s)
    if not occupied(row, col):
        return BG
    letter = PATTERN[row][col]
    if not in_piece(lx, ly, s, letter):
        return BG
    base = COLORS[letter]
    if not in_piece(lx, ly + s * 0.1, s, letter):
        return shade(base, -0.32)
    if not in_piece(lx, ly - s * 0.09, s, letter):
        return shade(base, 0.28)
    return base


def render(size):
    n = len(PATTERN)
    margin = size * 0.1
    s = (size - 2 * margin) / n
    rows = []
    for y in range(size):
        line = bytearray([0])  # PNG filter: none
        for x in range(size):
            acc = [0, 0, 0]
            for sy in range(SAMPLES):
                for sx in range(SAMPLES):
                    c = sample(x + (sx + 0.5) / SAMPLES - margin, y + (sy + 0.5) / SAMPLES - margin, s)
                    acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2]
            line.extend(round(v / SAMPLES ** 2) for v in acc)
        rows.append(bytes(line))
    return b"".join(rows)


def write_png(path, size, raw):
    def chunk(kind, data):
        c = struct.pack(">I", len(data)) + kind + data
        return c + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw, 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "icons")
    os.makedirs(out, exist_ok=True)
    for size in (180, 192, 512):
        write_png(os.path.join(out, f"icon-{size}.png"), size, render(size))
        print(f"icons/icon-{size}.png")
