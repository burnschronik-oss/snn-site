#!/usr/bin/env python3
"""Compute CSS shape-outside polygons for transparent spot art (Style #1 articles).

Usage:  python3 scripts/compute-art-shape.py            (all PNG/WebP files in assets/images/articles/spot/)
        python3 scripts/compute-art-shape.py path.png   (just that file)

Reads each image's alpha channel, traces its silhouette every 2% of the height and writes
content/art-shapes.json as { "images/articles/spot/name.png": { "sha1": "...", "polygon": "polygon(...)" } }.
scripts/build.js reads that file at build time (it never needs Pillow). A new spot image needs this script run once,
and the JSON committed with the image. If an entry is missing or stale the build warns and falls back to a plain
rectangle wrap, so a forgotten run never breaks the page.
Needs Pillow (pip install pillow).
"""
import hashlib, json, os, sys
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SPOT = os.path.join(ROOT, "assets", "images", "articles", "spot")
OUT = os.path.join(ROOT, "content", "art-shapes.json")
THRESHOLD = 40   # alpha above this counts as "ink"
STEP = 2.0       # percent of the height between traced rows


def polygon_for(path):
    im = Image.open(path).convert("RGBA")
    w, h = im.size
    alpha = im.getchannel("A")
    px = alpha.load()
    left, right = [], []
    y = 0.0
    while y <= 100.0 + 1e-9:
        y0 = min(h - 1, int(h * y / 100.0))
        y1 = min(h - 1, int(h * min(100.0, y + STEP) / 100.0))
        xs = [x for yy in range(y0, y1 + 1) for x in range(w) if px[x, yy] > THRESHOLD]
        if xs:
            left.append((min(xs) / w * 100.0, y))
            right.append((max(xs) / w * 100.0, y))
        y += STEP
    if len(left) < 3:
        return None
    pts = left + right[::-1]
    return "polygon(" + ",".join("%.1f%% %.1f%%" % p for p in pts) + ")"


def main():
    files = sys.argv[1:]
    if not files and os.path.isdir(SPOT):
        files = [os.path.join(SPOT, n) for n in sorted(os.listdir(SPOT)) if n.lower().endswith((".png", ".webp"))]
    data = {}
    if os.path.exists(OUT):
        with open(OUT) as f:
            data = json.load(f)
    for path in files:
        path = os.path.abspath(path)
        rel = os.path.relpath(path, os.path.join(ROOT, "assets")).replace(os.sep, "/")
        with open(path, "rb") as f:
            sha = hashlib.sha1(f.read()).hexdigest()
        poly = polygon_for(path)
        if not poly:
            print("no silhouette found in", rel)
            continue
        data[rel] = {"sha1": sha, "polygon": poly}
        print("shape for", rel, "(%d bytes of CSS)" % len(poly))
    with open(OUT, "w") as f:
        json.dump(dict(sorted(data.items())), f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
