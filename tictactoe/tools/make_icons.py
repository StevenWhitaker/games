#!/usr/bin/env python3
"""Generate the app icons (icons/icon-*.png) with only the standard library.

Run from the repository folder:  python3 tictactoe/tools/make_icons.py
"""
import math
import os
import struct
import zlib

BG = (255, 255, 255)
GRID = (201, 214, 234)
X_COL = (229, 57, 53)
O_COL = (31, 95, 209)
LINE = (27, 42, 65)

# Top row first. X has a diagonal three.
PATTERN = [
    "XO.",
    ".XO",
    "O.X",
]


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def render(size):
    margin = size * 0.10
    cell = (size - 2 * margin) / 3
    grid_w = size * 0.022
    mark_w = size * 0.045
    line_w = size * 0.035

    # Shapes as (kind, color, half-width, geometry), painted in order.
    shapes = []
    for k in (1, 2):
        g = margin + k * cell
        shapes.append(("seg", GRID, grid_w / 2, (g, margin * 0.7, g, size - margin * 0.7)))
        shapes.append(("seg", GRID, grid_w / 2, (margin * 0.7, g, size - margin * 0.7, g)))
    for row, line in enumerate(PATTERN):
        for col, ch in enumerate(line):
            cx = margin + (col + 0.5) * cell
            cy = margin + (row + 0.5) * cell
            r = cell * 0.30
            if ch == "X":
                shapes.append(("seg", X_COL, mark_w / 2, (cx - r, cy - r, cx + r, cy + r)))
                shapes.append(("seg", X_COL, mark_w / 2, (cx + r, cy - r, cx - r, cy + r)))
            elif ch == "O":
                shapes.append(("ring", O_COL, mark_w * 0.42, (cx, cy, r * 1.05)))
    a = margin + 0.5 * cell - cell * 0.2
    b = margin + 2.5 * cell + cell * 0.2
    shapes.append(("seg", LINE, line_w / 2, (a, a, b, b)))

    rows = []
    for y in range(size):
        out = bytearray([0])  # PNG filter: none
        py = y + 0.5
        for x in range(size):
            px = x + 0.5
            color = BG
            for kind, col, hw, g in shapes:
                if kind == "seg":
                    d = seg_dist(px, py, *g)
                else:
                    d = abs(math.hypot(px - g[0], py - g[1]) - g[2])
                t = min(1.0, max(0.0, hw - d + 0.5))  # anti-aliased edge
                if t > 0:
                    color = mix(color, col, t)
            out.extend(color)
        rows.append(bytes(out))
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
