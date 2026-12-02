"""Generates every icon asset programmatically: a neutral glyph (three rising bars inside a ring).
No letters, no ball, no logo, nothing that resembles a brand mark.

Run: python3 tools/make_icons.py   (needs Pillow)
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "assets", "images")
os.makedirs(OUT, exist_ok=True)

BG = (12, 15, 20)        # #0c0f14
RING = (51, 54, 64)      # #333640
GOLD = (245, 185, 66)    # #f5b942
S = 4096                 # draw big, downsample for clean edges


def glyph(color, ring_color, scale=1.0):
    """Transparent S x S canvas with the glyph centered. scale shrinks it toward the center (safe zones)."""
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = S / 2
    r = S * 0.40 * scale
    w = int(S * 0.035 * scale)
    if ring_color:
        d.ellipse([c - r, c - r, c + r, c + r], outline=ring_color, width=w)
    # three rising bars, bottoms aligned, rounded
    bw = S * 0.11 * scale
    gap = S * 0.045 * scale
    heights = [0.17, 0.29, 0.41]
    total = 3 * bw + 2 * gap
    x0 = c - total / 2
    base = c + S * 0.17 * scale
    for i, h in enumerate(heights):
        x = x0 + i * (bw + gap)
        top = base - S * h * scale
        d.rounded_rectangle([x, top, x + bw, base], radius=bw * 0.28, fill=color)
    return im


def down(im, size):
    return im.resize((size, size), Image.LANCZOS)


# iOS icon: opaque square, no alpha (App Store rejects alpha), the OS applies the corner mask
base = Image.new("RGBA", (S, S), BG + (255,))
base.alpha_composite(glyph(GOLD, RING))
down(base, 1024).convert("RGB").save(os.path.join(OUT, "icon.png"))

# Android adaptive: foreground inside the 66% safe zone, solid background, monochrome themed icon
down(glyph(GOLD, RING, 0.66), 1024).save(os.path.join(OUT, "android-icon-foreground.png"))
Image.new("RGB", (1024, 1024), BG).save(os.path.join(OUT, "android-icon-background.png"))
down(glyph((255, 255, 255, 255), (255, 255, 255, 255), 0.66), 1024).save(os.path.join(OUT, "android-icon-monochrome.png"))

# splash: glyph only, background color comes from app.json
down(glyph(GOLD, RING, 0.9), 1024).save(os.path.join(OUT, "splash-icon.png"))
print("icons written to", os.path.normpath(OUT))
