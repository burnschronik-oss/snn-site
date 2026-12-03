#!/usr/bin/env python3
"""Export an article image for The Stoner Post.

Usage: python3 scripts/export-article-image.py <generated.jpg|png> <slug> [outdir]

Writes <outdir>/<slug>-hero.webp (1600x900) and <outdir>/<slug>-og.jpg (1200x630),
each under 250 KB. outdir defaults to assets/images/articles. Needs Pillow.
The site build never runs this file.
"""
import os
import sys

from PIL import Image, ImageFilter

if len(sys.argv) < 3:
    sys.exit(__doc__)
src, slug = sys.argv[1], sys.argv[2]
out = sys.argv[3] if len(sys.argv) > 3 else "assets/images/articles"
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert("RGB")

hero = im.resize((1600, 900), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
hero_path = os.path.join(out, f"{slug}-hero.webp")
for q in (82, 78, 74, 70, 65, 60, 55, 50):
    hero.save(hero_path, "WEBP", quality=q, method=6)
    if os.path.getsize(hero_path) < 245 * 1024:
        break

w, h = im.size
ch = round(w / 1200 * 630)  # center crop to the social ratio; keep the subject in the middle 90% of the height
top = (h - ch) // 2
og = im.crop((0, top, w, top + ch)).resize((1200, 630), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.0, 50, 2))
og_path = os.path.join(out, f"{slug}-og.jpg")
for q in (85, 80, 75, 70, 65, 60, 55, 50):
    og.save(og_path, "JPEG", quality=q, optimize=True, progressive=True)
    if os.path.getsize(og_path) < 245 * 1024:
        break

print(f"{hero_path} {os.path.getsize(hero_path) // 1024} KB; {og_path} {os.path.getsize(og_path) // 1024} KB")
