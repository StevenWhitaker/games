#!/usr/bin/env python3
"""Generate the app icons (icons/icon-*.png) with only the standard library.

Run from the project folder:  python3 tools/make_icons.py
"""
import math
import os
import struct
import zlib

BG = (31, 95, 209)        # board blue
HOLE = (234, 241, 251)    # empty hole (page background)
RIM = (15, 63, 150)
RED = (229, 57, 53)
RED_DARK = (183, 28, 28)
YEL = (247, 197, 30)
YEL_DARK = (201, 151, 0)

# Top row first. R = red, Y = yellow, . = empty. Red has a diagonal four.
PATTERN = [
    "...R",
    "..RY",
    ".RYY",
    "RYRY",
]


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def render(size):
    n = len(PATTERN)
    margin = size * 0.07
    cell = (size - 2 * margin) / n
    hole_r = cell * 0.40
    centers = []
    for row, line in enumerate(PATTERN):
        for col, ch in enumerate(line):
            cx = margin + (col + 0.5) * cell
            cy = margin + (row + 0.5) * cell
            centers.append((cx, cy, ch))

    rows = []
    for y in range(size):
        line = bytearray([0])  # PNG filter: none
        py = y + 0.5
        for x in range(size):
            px = x + 0.5
            color = BG
            for cx, cy, ch in centers:
                d = math.hypot(px - cx, py - cy)
                if d > hole_r + 1.5:
                    continue
                # rim ring just outside the hole
                rim_w = max(1.0, size / 90)
                t_rim = min(1.0, max(0.0, hole_r + rim_w - d))
                color = mix(color, RIM, t_rim)
                t = min(1.0, max(0.0, hole_r - d + 0.5))  # anti-aliased edge
                if ch == "R":
                    inner = RED_DARK if hole_r * 0.5 < d < hole_r * 0.62 else RED
                elif ch == "Y":
                    inner = YEL_DARK if hole_r * 0.5 < d < hole_r * 0.62 else YEL
                else:
                    inner = HOLE
                color = mix(color, inner, t)
                break
            line.extend(color)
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
