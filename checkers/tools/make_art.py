#!/usr/bin/env python3
"""Generate the checkers piece drawings (pieces/*.svg) and app icons (icons/*.png).

Standard library only. Run from anywhere:  python3 checkers/tools/make_art.py [preview.png]

The pieces are defined once below as simple shapes on a 100x100 grid. Each is
written out as an SVG for the app, and rasterized by the tiny renderer at the
bottom for the icons (and an optional preview sheet to check the drawings).
"""
import os
import struct
import sys
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")

COLORS = {
    "b": {"top": "#3b3b3b", "edge": "#161616", "line": "#050505", "ring": "#707070"},
    "r": {"top": "#d9362b", "edge": "#9a1d15", "line": "#4f0e09", "ring": "#f28b80"},
}
GOLD, GOLD_LINE = "#f5c518", "#7a5600"

# ---------- shape helpers (all produce absolute M/L/C/Z path data) ----------


def f(n):
    return ("%.2f" % n).rstrip("0").rstrip(".")


def poly(*pts):
    return "M" + " L".join(f(x) + " " + f(y) for x, y in pts) + " Z"


def circle(cx, cy, r):
    k = r * 0.5523
    return (
        f"M{f(cx + r)} {f(cy)} "
        f"C{f(cx + r)} {f(cy + k)} {f(cx + k)} {f(cy + r)} {f(cx)} {f(cy + r)} "
        f"C{f(cx - k)} {f(cy + r)} {f(cx - r)} {f(cy + k)} {f(cx - r)} {f(cy)} "
        f"C{f(cx - r)} {f(cy - k)} {f(cx - k)} {f(cy - r)} {f(cx)} {f(cy - r)} "
        f"C{f(cx + k)} {f(cy - r)} {f(cx + r)} {f(cy - k)} {f(cx + r)} {f(cy)} Z"
    )


CROWN = poly((32, 58), (31, 38), (41, 47), (50, 32), (59, 47), (69, 38), (68, 58))


def shapes(color, kind):
    """(fill or None, stroke color or None, stroke width, path) in paint order."""
    c = COLORS[color]
    out = [
        (c["edge"], c["line"], 3, circle(50, 55, 40)),   # the checker's side
        (c["top"], c["line"], 3, circle(50, 47, 40)),    # its top
        (None, c["ring"], 3, circle(50, 47, 30)),
    ]
    if kind == "K":
        out.append((GOLD, GOLD_LINE, 2.6, CROWN))
        for x, y in ((31, 37), (50, 31), (69, 37)):
            out.append((GOLD, GOLD_LINE, 2, circle(x, y, 3.6)))
    else:
        out.append((None, c["ring"], 2.4, circle(50, 47, 19)))
    return out


def piece_svg(color, kind):
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">']
    for fill, line, width, d in shapes(color, kind):
        out.append(f'<path d="{d}" fill="{fill or "none"}" stroke="{line}" '
                   f'stroke-width="{f(width)}" stroke-linejoin="round"/>')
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
    tf = lambda pts: [(ox + x * scale, oy + y * scale) for x, y in pts]
    for fill, line, width, d in shapes(color, kind):
        for pts in parse_path(d):
            pts = tf(pts)
            if fill:
                cv.fill_poly(pts, hex_rgb(fill))
            cv.stroke(pts, width * scale, hex_rgb(line))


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
    """A 2x2 corner of the board with a red king in front."""
    S = size * ss
    cv = Canvas(S, S, LIGHT)
    half = S / 2
    cv.rect(half, 0, half, half, DARK)
    cv.rect(0, half, half, half, DARK)
    draw_piece(cv, "r", "K", S * 0.12, S * 0.1, S * 0.76 / 100)
    return cv.downsample(ss)


def make_preview(path, cell=96, ss=3):
    C = cell * ss
    cv = Canvas(C * 2, C * 2, LIGHT)
    for row, color in enumerate("br"):
        for col, kind in enumerate("MK"):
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
    for color in "br":
        for kind in "MK":
            with open(os.path.join(pdir, f"{color}{kind}.svg"), "w") as fh:
                fh.write(piece_svg(color, kind))
    for s in (180, 192, 512):
        w, h, raw = make_icon(s, ss=2 if s > 200 else 3)
        write_png(os.path.join(idir, f"icon-{s}.png"), w, h, raw)
    if len(sys.argv) > 1:
        make_preview(sys.argv[1])
    print("pieces/*.svg and icons/*.png written")
