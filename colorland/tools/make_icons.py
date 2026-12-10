#!/usr/bin/env python3
"""Generate the app icons (icons/icon-*.png) with only the standard library.

A rainbow over a row of colored path squares. Run from the repo folder:
  python3 colorland/tools/make_icons.py
"""
import math
import os
import struct
import zlib

BG_TOP = (230, 243, 255)
BG_BOTTOM = (253, 246, 236)
RAINBOW = [(229, 57, 53), (251, 140, 0), (253, 216, 53), (67, 160, 71), (30, 136, 229), (142, 36, 170)]
ROAD = (255, 250, 240)
ROAD_EDGE = (229, 210, 174)
STAR = (255, 226, 122)
STAR_EDGE = (245, 180, 0)
SS = 3  # supersampling per axis


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def in_star(x, y, cx, cy, ro, ri):
    """Point-in-polygon test for a 5-point star."""
    pts = []
    for i in range(10):
        r = ri if i % 2 else ro
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    inside = False
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def color_at(u, v):
    """u, v in 0..1 (icon space)."""
    c = mix(BG_TOP, BG_BOTTOM, v)
    # Rainbow arch centered low.
    cx, cy = 0.5, 0.70
    d = math.hypot(u - cx, v - cy)
    if v <= cy:
        band = (0.44 - d) / 0.045
        if 0 <= band < 6:
            c = RAINBOW[int(band)]
    # Star under the arch.
    if in_star(u, v, 0.5, 0.56, 0.13, 0.055):
        c = STAR
    elif in_star(u, v, 0.5, 0.56, 0.145, 0.066):
        c = STAR_EDGE
    # Road band along the bottom with colored squares.
    if 0.75 <= v <= 0.93:
        c = ROAD_EDGE if v < 0.765 or v > 0.915 else ROAD
        for i, col in enumerate(RAINBOW):
            x0 = 0.07 + i * 0.148
            if x0 <= u <= x0 + 0.12 and 0.78 <= v <= 0.90:
                # rounded square corners
                rx = min(u - x0, x0 + 0.12 - u)
                ry = min(v - 0.78, 0.90 - v)
                r = 0.025
                if rx < r and ry < r and math.hypot(r - rx, r - ry) > r:
                    continue
                c = col
    return c


def render(size):
    rows = []
    for y in range(size):
        line = bytearray([0])  # PNG filter: none
        for x in range(size):
            acc = [0.0, 0.0, 0.0]
            for sy in range(SS):
                for sx in range(SS):
                    col = color_at((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size)
                    for k in range(3):
                        acc[k] += col[k]
            line.extend(round(a / (SS * SS)) for a in acc)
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
