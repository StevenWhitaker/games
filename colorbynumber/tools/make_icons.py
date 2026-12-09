#!/usr/bin/env python3
"""Generate the app icons (icons/icon-*.png) with only the standard library.

Run:  python3 colorbynumber/tools/make_icons.py
A little pixel-art heart on a white card, half colored in: the cells still to
color are pale gray with their numbers on them.
"""
import os
import struct
import zlib

BG_TOP = (214, 228, 250)
BG_BOTTOM = (188, 208, 242)
CARD = (255, 255, 255)
GRID = (205, 212, 226)
PALE = (232, 235, 241)
DIGIT = (92, 100, 120)
COLORS = {"r": (229, 57, 53), "p": (255, 138, 128), "d": (150, 25, 40), "w": (255, 255, 255)}
NUMBERS = {"r": "1", "p": "2", "d": "3"}

# The heart, 8 x 7 cells. Upper-case letters are still to be colored (shown pale with a number).
ART = [
    ".dd..dd.",
    "drrddrRD",
    "drwrrRRD",
    "dprrRRRD",
    ".drrRRD.",
    "..drRD..",
    "...dD...",
]

# 3 x 5 digits.
FONT = {
    "1": ["010", "110", "010", "010", "111"],
    "2": ["110", "001", "010", "100", "111"],
    "3": ["110", "001", "010", "001", "110"],
}


def mix(a, b, t):
    t = min(1.0, max(0.0, t))
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def inside_round_rect(px, py, x0, y0, x1, y1, r):
    cx = min(max(px, x0 + r), x1 - r)
    cy = min(max(py, y0 + r), y1 - r)
    return (px - cx) ** 2 + (py - cy) ** 2 <= r * r


def shade(px, py):
    """Colour at a point in unit coordinates."""
    color = mix(BG_TOP, BG_BOTTOM, py)
    if not inside_round_rect(px, py, 0.1, 0.12, 0.9, 0.88, 0.08):
        return color
    cols, rows = len(ART[0]), len(ART)
    cell = 0.7 / cols
    gx0, gy0 = 0.15, 0.5 - rows * cell / 2
    cx, cy = (px - gx0) / cell, (py - gy0) / cell
    if not (0 <= cx < cols and 0 <= cy < rows):
        return CARD
    i, j = int(cx), int(cy)
    k = ART[j][i]
    fx, fy = cx - i, cy - j
    if k == ".":
        return CARD
    if k.islower():
        return COLORS[k]
    # Still to color: pale, with a thin grid line and its number.
    if fx < 0.05 or fy < 0.05 or fx > 0.95 or fy > 0.95:
        return GRID
    glyph = FONT[NUMBERS[k.lower()]]
    gx, gy = (fx - 0.27) / 0.46 * 3, (fy - 0.2) / 0.6 * 5
    if 0 <= gx < 3 and 0 <= gy < 5 and glyph[int(gy)][int(gx)] == "1":
        return DIGIT
    return PALE


def render(size, ss=3):
    rows = []
    for y in range(size):
        line = bytearray([0])  # PNG filter: none
        for x in range(size):
            acc = [0.0, 0.0, 0.0]
            for j in range(ss):
                for i in range(ss):
                    c = shade((x + (i + 0.5) / ss) / size, (y + (j + 0.5) / ss) / size)
                    for k in range(3):
                        acc[k] += c[k]
            line.extend(round(v / (ss * ss)) for v in acc)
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
    for s in (180, 192, 512):
        write_png(os.path.join(out, f"icon-{s}.png"), s, render(s))
        print(f"icons/icon-{s}.png")
