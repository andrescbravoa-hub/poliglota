# -*- coding: utf-8 -*-
"""Genera los iconos PNG de la PWA. Ejecutar: python tools/make_icons.py"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "icons")
TEAL = (47, 184, 160, 255)
DARK = (15, 23, 32, 255)
BLUE = (58, 166, 216, 255)

FONTS = [
    r"C:\Windows\Fonts\segoeuib.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
    r"C:\Windows\Fonts\calibrib.ttf",
]


def font_at(size):
    for f in FONTS:
        if os.path.exists(f):
            try:
                return ImageFont.truetype(f, size)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_icon(size, pad_ratio=0.0):
    """pad_ratio > 0 deja margen seguro para iconos maskable."""
    ss = 4  # supersampling
    img = Image.new("RGBA", (size * ss, size * ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    S = size * ss
    pad = int(S * pad_ratio)
    box = (pad, pad, S - pad, S - pad)
    r = int((S - 2 * pad) * 0.22)
    d.rounded_rectangle(box, radius=r, fill=DARK)

    inner = S - 2 * pad
    # arco teal (portugues) y arco azul (ingles) formando un circulo partido
    cx, cy = S // 2, S // 2
    rad = int(inner * 0.31)
    wdt = int(inner * 0.075)
    d.arc([cx - rad, cy - rad, cx + rad, cy + rad], start=120, end=300, fill=TEAL, width=wdt)
    d.arc([cx - rad, cy - rad, cx + rad, cy + rad], start=300, end=120, fill=BLUE, width=wdt)

    f = font_at(int(inner * 0.34))
    txt = "PC"
    bb = d.textbbox((0, 0), txt, font=f)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    d.text((cx - tw / 2 - bb[0], cy - th / 2 - bb[1]), txt, font=f, fill=(232, 238, 244, 255))

    return img.resize((size, size), Image.LANCZOS)


def main():
    if not os.path.isdir(OUT):
        os.makedirs(OUT)
    for s in (192, 512):
        draw_icon(s, 0.0).save(os.path.join(OUT, "icon-%d.png" % s), optimize=True)
    draw_icon(512, 0.10).save(os.path.join(OUT, "icon-maskable-512.png"), optimize=True)
    for s, n in ((32, "favicon-32.png"), (180, "apple-touch-icon.png")):
        draw_icon(s, 0.0).save(os.path.join(OUT, n), optimize=True)
    for f in sorted(os.listdir(OUT)):
        print(f, os.path.getsize(os.path.join(OUT, f)), "bytes")


if __name__ == "__main__":
    main()
