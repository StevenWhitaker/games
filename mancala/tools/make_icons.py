#!/usr/bin/env python3
"""Generate the app icons (icons/icon-*.png) with only the standard library.

Run:  python3 mancala/tools/make_icons.py
A close-up of a wooden board: two rows of three pits holding colored stones.
"""
import math
import os
import struct
import zlib

WOOD_TOP = (217, 163, 106)
WOOD_BOTTOM = (185, 124, 67)
HOLE = (122, 75, 36)
HOLE_EDGE = (82, 48, 18)
STONES = [(229, 57, 53), (30, 136, 229), (67, 160, 71), (253, 216, 53), (142, 36, 170), (251, 140, 0)]

# Pits as (cx, cy, rx, ry) in unit coordinates, and the stones in each as
# (dx, dy, color index) relative to the pit centre, in units of the pit's rx.
PITS = []
for row in range(2):
    for col in range(3):
        PITS.append((0.19 + col * 0.31, 0.29 + row * 0.42, 0.125, 0.17))
STONE_SETS = [
    [(-0.35, -0.3, 0), (0.35, -0.2, 1), (0.0, 0.35, 3)],
    [(0.0, -0.4, 2), (-0.4, 0.2, 5), (0.4, 0.3, 4), (0.0, 0.75, 0)],
    [(0.0, 0.0, 1), (0.1, -0.7, 3)],
    [(-0.3, -0.3, 4), (0.35, 0.0, 0), (-0.2, 0.45, 2)],
    [(0.0, -0.1, 5)],
    [(-0.35, -0.45, 3), (0.35, -0.3, 2), (-0.3, 0.3, 1), (0.35, 0.45, 5), (0.0, 0.0, 0)],
]
STONE_R = 0.34  # in units of the pit's rx


def mix(a, b, t):
    t = min(1.0, max(0.0, t))
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def shade(px, py):
    """Colour at a point in unit coordinates."""
    color = mix(WOOD_TOP, WOOD_BOTTOM, py)
    for (cx, cy, rx, ry), stones in zip(PITS, STONE_SETS):
        e = ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2
        if e > 1.0:
            continue
        # The hole: darker towards its upper rim (light comes from above).
        color = mix(HOLE, HOLE_EDGE, max(0.0, (cy - py) / ry) * 0.8 + e * 0.2)
        # Draw the lowest stones last so they overlap the ones behind.
        for dx, dy, ci in sorted(stones, key=lambda s: s[1]):
            sx, sy, sr = cx + dx * rx, cy + dy * rx, STONE_R * rx
            d = math.hypot(px - sx, py - sy)
            if d <= sr:
                base = STONES[ci]
                # Shine near the upper left, darker towards the lower right.
                hx, hy = sx - sr * 0.35, sy - sr * 0.4
                shine = max(0.0, 1 - math.hypot(px - hx, py - hy) / (sr * 0.55))
                dark = max(0.0, ((px - sx) + (py - sy)) / (2 * sr))
                color = mix(mix(base, (0, 0, 0), dark * 0.35), (255, 255, 255), shine * 0.7)
        break
    return color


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
