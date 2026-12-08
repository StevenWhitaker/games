#!/usr/bin/env python3
"""Generate the chess piece drawings (pieces/*.svg) and app icons (icons/*.png).

Standard library only. Run from anywhere:  python3 chess/tools/make_art.py [preview.png]

The pieces are defined once below as simple shapes on a 100x100 grid. Each is
written out as an SVG for the app, and rasterized by the tiny renderer at the
bottom for the icons (and an optional preview sheet to check the drawings).
"""
import math
import os
import struct
import sys
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")

STROKE = 3.2
COLORS = {
    "w": {"fill": "#fafaf4", "line": "#222222", "detail": "#222222"},
    "b": {"fill": "#353535", "line": "#0c0c0c", "detail": "#e6e6e6"},
}

# ---------- shape helpers (all produce absolute M/L/C/Z path data) ----------


def f(n):
    return ("%.2f" % n).rstrip("0").rstrip(".")


def poly(*pts):
    return "M" + " L".join(f(x) + " " + f(y) for x, y in pts) + " Z"


def rrect(x, y, w, h, r):
    k = r * 0.5523
    return (
        f"M{f(x + r)} {f(y)} L{f(x + w - r)} {f(y)} "
        f"C{f(x + w - r + k)} {f(y)} {f(x + w)} {f(y + r - k)} {f(x + w)} {f(y + r)} "
        f"L{f(x + w)} {f(y + h - r)} "
        f"C{f(x + w)} {f(y + h - r + k)} {f(x + w - r + k)} {f(y + h)} {f(x + w - r)} {f(y + h)} "
        f"L{f(x + r)} {f(y + h)} "
        f"C{f(x + r - k)} {f(y + h)} {f(x)} {f(y + h - r + k)} {f(x)} {f(y + h - r)} "
        f"L{f(x)} {f(y + r)} "
        f"C{f(x)} {f(y + r - k)} {f(x + r - k)} {f(y)} {f(x + r)} {f(y)} Z"
    )


def circle(cx, cy, r):
    k = r * 0.5523
    return (
        f"M{f(cx + r)} {f(cy)} "
        f"C{f(cx + r)} {f(cy + k)} {f(cx + k)} {f(cy + r)} {f(cx)} {f(cy + r)} "
        f"C{f(cx - k)} {f(cy + r)} {f(cx - r)} {f(cy + k)} {f(cx - r)} {f(cy)} "
        f"C{f(cx - r)} {f(cy - k)} {f(cx - k)} {f(cy - r)} {f(cx)} {f(cy - r)} "
        f"C{f(cx + k)} {f(cy - r)} {f(cx + r)} {f(cy - k)} {f(cx + r)} {f(cy)} Z"
    )


# Each piece: list of (role, path). role "body" = filled + outlined,
# "line" = a detail stroke, "dot" = a small filled detail.
BASE = rrect(21, 77, 58, 10, 3)

PIECES = {
    "P": [
        ("body", BASE),
        ("body", "M50 19 C57 19 62 24 62 31 C62 36 59 40 55 42 L60 42 C62 42 63 43 63 45 "
                 "C63 47 62 48 60 48 L58 48 C59 59 64 67 71 77 L29 77 C36 67 41 59 42 48 "
                 "L40 48 C38 48 37 47 37 45 C37 43 38 42 40 42 L45 42 C41 40 38 36 38 31 "
                 "C38 24 43 19 50 19 Z"),
    ],
    "R": [
        ("body", poly((27, 31), (27, 14), (37, 14), (37, 21), (45, 21), (45, 14), (55, 14),
                      (55, 21), (63, 21), (63, 14), (73, 14), (73, 31))),
        ("body", poly((34, 68), (36, 37), (64, 37), (66, 68))),
        ("body", rrect(28, 31, 44, 7, 2)),
        ("body", rrect(26, 68, 48, 9, 2)),
        ("body", BASE),
    ],
    "N": [
        ("body", "M70 77 C74 61 78 45 72 31 C69 25 65 21 60 19 L58 8 L52 17 "
                 "C44 18 34 26 28 36 L22 48 C20 53 24 58 29 56 L36 52 "
                 "C40 51 44 50 46 48 C44 58 37 67 32 77 Z"),
        ("body", BASE),
        ("dot", circle(44, 30, 2.8)),
        ("dot", circle(26.5, 50, 1.6)),
        ("line", "M65 25 C71 37 71 57 66 72"),
    ],
    "B": [
        ("body", "M40 66 C40 71 36 74 31 77 L69 77 C64 74 60 71 60 66 Z"),
        ("body", "M50 18 C38 27 33 39 35 50 C36 56 38 59 40 61 L60 61 C62 59 64 56 65 50 "
                 "C67 39 62 27 50 18 Z"),
        ("body", rrect(33, 60, 34, 7, 3)),
        ("body", circle(50, 13, 5)),
        ("body", BASE),
        ("line", "M55 31 L46 43"),
    ],
    "Q": [
        ("body", "M30 77 C31 66 34 56 36 47 L64 47 C66 56 69 66 70 77 Z"),
        ("body", poly((33, 47), (24, 22), (37, 35), (38, 16), (46, 34), (50, 13), (54, 34),
                      (62, 16), (63, 35), (76, 22), (67, 47))),
        ("body", circle(24, 21, 4)),
        ("body", circle(38, 15, 4)),
        ("body", circle(50, 11, 4)),
        ("body", circle(62, 15, 4)),
        ("body", circle(76, 21, 4)),
        ("body", rrect(32, 44, 36, 7, 3)),
        ("body", rrect(30, 70, 40, 7, 3)),
        ("body", BASE),
    ],
    "K": [
        ("body", "M47 5 L53 5 L53 12 L60 12 L60 18 L53 18 L53 27 L47 27 L47 18 L40 18 "
                 "L40 12 L47 12 Z"),
        ("body", "M31 77 C32 66 35 56 38 48 L62 48 C65 56 68 66 69 77 Z"),
        ("body", "M33 48 C30 36 36 27 50 27 C64 27 70 36 67 48 Z"),
        ("body", rrect(32, 45, 36, 7, 3)),
        ("body", rrect(30, 70, 40, 7, 3)),
        ("body", BASE),
        ("line", "M41 38 C46 35 54 35 59 38"),
    ],
}


def piece_svg(color, kind):
    c = COLORS[color]
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">']
    for role, d in PIECES[kind]:
        if role == "body":
            out.append(f'<path d="{d}" fill="{c["fill"]}" stroke="{c["line"]}" '
                       f'stroke-width="{STROKE}" stroke-linejoin="round"/>')
        elif role == "dot":
            out.append(f'<path d="{d}" fill="{c["detail"]}"/>')
        else:
            out.append(f'<path d="{d}" fill="none" stroke="{c["detail"]}" '
                       f'stroke-width="{STROKE * 0.8}" stroke-linecap="round"/>')
    out.append("</svg>")
    return "".join(out)


# ---------- tiny rasterizer for the PNGs ----------


def parse_path(d):
    """Return a list of closed/open polylines (lists of points) from M/L/C/Z data."""
    toks = d.replace(",", " ")
    for ch in "MLCZ":
        toks = toks.replace(ch, f" {ch} ")
    toks = toks.split()
    polys, cur, i = [], [], 0
    pos = (0.0, 0.0)
    closed = []
    while i < len(toks):
        t = toks[i]
        if t == "M":
            if cur:
                polys.append(cur)
                closed.append(False)
            pos = (float(toks[i + 1]), float(toks[i + 2]))
            cur = [pos]
            i += 3
        elif t == "L":
            pos = (float(toks[i + 1]), float(toks[i + 2]))
            cur.append(pos)
            i += 3
        elif t == "C":
            p1 = (float(toks[i + 1]), float(toks[i + 2]))
            p2 = (float(toks[i + 3]), float(toks[i + 4]))
            p3 = (float(toks[i + 5]), float(toks[i + 6]))
            p0 = pos
            for s in range(1, 13):
                u = s / 12
                a, b, c, e = (1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3
                cur.append((a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0],
                            a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1]))
            pos = p3
            i += 7
        elif t == "Z":
            if cur:
                cur.append(cur[0])
                polys.append(cur)
                closed.append(True)
            cur = []
            i += 1
        else:
            i += 1
    if cur:
        polys.append(cur)
        closed.append(False)
    return polys


class Canvas:
    def __init__(self, w, h, bg):
        self.w, self.h = w, h
        self.px = [list(bg) for _ in range(w * h)]

    def fill_poly(self, pts, color):
        ys = [p[1] for p in pts]
        y0, y1 = max(0, int(min(ys))), min(self.h - 1, int(max(ys)) + 1)
        for y in range(y0, y1 + 1):
            sy = y + 0.5
            xs = []
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                if (ay <= sy < by) or (by <= sy < ay):
                    xs.append(ax + (sy - ay) * (bx - ax) / (by - ay))
            xs.sort()
            for a, b in zip(xs[0::2], xs[1::2]):
                for x in range(max(0, int(a + 0.5)), min(self.w, int(b + 0.5))):
                    self.px[y * self.w + x] = list(color)

    def stroke(self, pts, width, color):
        r = width / 2
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            x0, x1 = int(min(ax, bx) - r), int(max(ax, bx) + r) + 1
            y0, y1 = int(min(ay, by) - r), int(max(ay, by) + r) + 1
            dx, dy = bx - ax, by - ay
            ll = dx * dx + dy * dy or 1e-9
            for y in range(max(0, y0), min(self.h, y1 + 1)):
                for x in range(max(0, x0), min(self.w, x1 + 1)):
                    px, py = x + 0.5, y + 0.5
                    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / ll))
                    qx, qy = ax + t * dx - px, ay + t * dy - py
                    if qx * qx + qy * qy <= r * r:
                        self.px[y * self.w + x] = list(color)

    def rect(self, x, y, w, h, color):
        for yy in range(max(0, int(y)), min(self.h, int(y + h))):
            for xx in range(max(0, int(x)), min(self.w, int(x + w))):
                self.px[yy * self.w + xx] = list(color)

    def downsample(self, k):
        w, h = self.w // k, self.h // k
        rows = []
        for y in range(h):
            row = bytearray([0])
            for x in range(w):
                acc = [0, 0, 0]
                for yy in range(k):
                    base = (y * k + yy) * self.w + x * k
                    for xx in range(k):
                        p = self.px[base + xx]
                        acc[0] += p[0]; acc[1] += p[1]; acc[2] += p[2]
                n = k * k
                row.extend((acc[0] // n, acc[1] // n, acc[2] // n))
            rows.append(bytes(row))
        return w, h, b"".join(rows)


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def draw_piece(cv, color, kind, ox, oy, scale):
    c = COLORS[color]
    tf = lambda pts: [(ox + x * scale, oy + y * scale) for x, y in pts]
    for role, d in PIECES[kind]:
        for pts in parse_path(d):
            pts = tf(pts)
            if role in ("body", "dot"):
                cv.fill_poly(pts, hex_rgb(c["fill"] if role == "body" else c["detail"]))
            if role == "body":
                cv.stroke(pts, STROKE * scale, hex_rgb(c["line"]))
            elif role == "line":
                cv.stroke(pts, STROKE * 0.8 * scale, hex_rgb(c["detail"]))


def write_png(path, w, h, raw):
    def chunk(kind, data):
        c = struct.pack(">I", len(data)) + kind + data
        return c + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as fh:
        fh.write(png)


LIGHT, DARK = hex_rgb("#f0d9b5"), hex_rgb("#b58863")


def make_icon(size, ss=3):
    """A 2x2 corner of the board with a white knight in front."""
    S = size * ss
    cv = Canvas(S, S, LIGHT)
    half = S / 2
    cv.rect(half, 0, half, half, DARK)
    cv.rect(0, half, half, half, DARK)
    draw_piece(cv, "w", "N", S * 0.12, S * 0.1, S * 0.76 / 100)
    return cv.downsample(ss)


def make_preview(path, cell=96, ss=3):
    kinds = "KQRBNP"
    C = cell * ss
    cv = Canvas(C * 6, C * 2, LIGHT)
    for row, color in enumerate("wb"):
        for col, kind in enumerate(kinds):
            if (row + col) % 2:
                cv.rect(col * C, row * C, C, C, DARK)
            draw_piece(cv, color, kind, col * C, row * C, C / 100)
    w, h, raw = cv.downsample(ss)
    write_png(path, w, h, raw)


if __name__ == "__main__":
    pdir = os.path.join(ROOT, "pieces")
    idir = os.path.join(ROOT, "icons")
    os.makedirs(pdir, exist_ok=True)
    os.makedirs(idir, exist_ok=True)
    for color in "wb":
        for kind in PIECES:
            with open(os.path.join(pdir, f"{color}{kind}.svg"), "w") as fh:
                fh.write(piece_svg(color, kind))
    for s in (180, 192, 512):
        w, h, raw = make_icon(s, ss=2 if s > 200 else 3)
        write_png(os.path.join(idir, f"icon-{s}.png"), w, h, raw)
    if len(sys.argv) > 1:
        make_preview(sys.argv[1])
    print("pieces/*.svg and icons/*.png written")
