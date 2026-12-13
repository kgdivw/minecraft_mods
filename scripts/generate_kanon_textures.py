"""Genereert alle plaatjes voor de Kanon Mod.

- textures/entity/kanon.png (128x64): houten onderstel, wielen, ijzeren loop
- textures/entity/bom.png   (32x32):  zwarte bom met lont
- textures/items/*.png      (16x16):  kanon, bom en de rode LANCEERKNOP
- pack_icon.png             (64x64)

De UV-vakken hieronder horen bij RP/models/entity/kanon.geo.json
(box-uv: een kubus w*h*d op (u,v) beslaat 2*(d+w) breed en d+h hoog).
"""

import os
import random

from PIL import Image, ImageDraw

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "kanon_mod")
random.seed(7)

HOUT = (138, 90, 43)
HOUT_DONKER = (92, 58, 28)
IJZER = (62, 66, 72)
IJZER_LICHT = (110, 116, 124)
IJZER_DONKER = (34, 36, 40)
ZWART = (24, 24, 28)
GLANS = (90, 92, 100)
LONT = (200, 180, 120)
VONK = (255, 190, 40)
ROOD = (220, 30, 30)
ROOD_LICHT = (255, 100, 90)
ROOD_DONKER = (130, 10, 10)


def ruis(d, x1, y1, x2, y2, kleur, sterkte=12):
    for x in range(x1, x2):
        for y in range(y1, y2):
            r = random.randint(-sterkte, sterkte)
            d.point((x, y), fill=tuple(max(0, min(255, c + r)) for c in kleur) + (255,))


def box(d, u, v, w, h, dd, kleur, sterkte=12):
    """Vult het hele box-uv-vak van een kubus."""
    ruis(d, u + dd, v, u + dd + 2 * w, v + dd, kleur, sterkte)          # boven + onder
    ruis(d, u, v + dd, u + 2 * (dd + w), v + dd + h, kleur, sterkte)    # zijkanten


def kanon_texture():
    img = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # onderstel (hout) 10x4x16 op (0,0)
    box(d, 0, 0, 10, 4, 16, HOUT)
    for y in (3, 7, 11):                      # planken-naden bovenop
        d.line([(16, y), (25, y)], fill=HOUT_DONKER)
    # staart (hout) 2x3x6 op (100,24)
    box(d, 100, 24, 2, 3, 6, HOUT_DONKER)
    # wielen 2x10x10 op (56,0): donker hout met ijzeren band
    box(d, 56, 0, 2, 10, 10, HOUT_DONKER)
    for (x1, y1) in ((56, 10), (68, 10)):     # de twee grote zijvlakken
        d.rectangle([x1, y1, x1 + 9, y1 + 9], outline=IJZER)
        d.line([(x1, y1 + 4), (x1 + 9, y1 + 4)], fill=HOUT)   # spaken
        d.line([(x1 + 4, y1), (x1 + 4, y1 + 9)], fill=HOUT)
        d.rectangle([x1 + 4, y1 + 4, x1 + 5, y1 + 5], fill=IJZER)
    # as 14x2x2 op (84,34)
    box(d, 84, 34, 14, 2, 2, IJZER_DONKER, 6)
    # loop 6x6x24 op (0,24): ijzer met lichte glimstreep en ringen
    box(d, 0, 24, 6, 6, 24, IJZER, 8)
    for x in range(0, 60, 2):
        d.point((x, 50), fill=IJZER_LICHT + (255,))
    for x in (30, 40):                        # ringen rond de loop
        d.line([(x, 48), (x, 53)], fill=IJZER_DONKER)
    # mond-ring 8x8x2 op (64,24) en achterkant 8x8x3 op (64,40)
    box(d, 64, 24, 8, 8, 2, IJZER_LICHT, 8)
    d.rectangle([66 + 2, 26 + 2, 66 + 5, 26 + 5], fill=ZWART)   # het gat
    box(d, 64, 40, 8, 8, 3, IJZER_DONKER, 8)
    # bom in de loop 5x5x5 op (88,0)
    box(d, 88, 0, 5, 5, 5, ZWART, 4)
    d.point((94, 6), fill=GLANS)
    return img


def bom_texture():
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    box(d, 0, 0, 8, 8, 8, ZWART, 5)
    for (x, y) in ((10, 10), (11, 10), (10, 11), (26, 10), (27, 10)):
        d.point((x, y), fill=GLANS)
    box(d, 0, 16, 2, 3, 2, LONT, 10)
    d.rectangle([2, 16, 3, 17], fill=VONK)
    return img


def icoon_bom():
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([2, 4, 13, 15], fill=ZWART)
    d.ellipse([4, 6, 6, 8], fill=GLANS)
    d.rectangle([7, 2, 8, 4], fill=IJZER_LICHT)
    d.line([(9, 2), (11, 0)], fill=LONT)
    d.point((12, 0), fill=VONK)
    d.point((11, 1), fill=VONK)
    return img


def icoon_kanon():
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.polygon([(3, 10), (13, 3), (15, 6), (5, 13)], fill=IJZER)       # schuine loop
    d.line([(4, 11), (13, 4)], fill=IJZER_LICHT)
    d.rectangle([12, 2, 15, 6], outline=IJZER_DONKER)
    d.rectangle([1, 11, 11, 12], fill=HOUT)                            # onderstel
    d.ellipse([2, 9, 8, 15], fill=HOUT_DONKER, outline=IJZER_DONKER)   # wiel
    d.point((5, 12), fill=IJZER)
    return img


def icoon_knop():
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([1, 9, 14, 14], fill=IJZER, outline=IJZER_DONKER)      # kastje
    d.line([(2, 13), (13, 13)], fill=(240, 200, 30))                    # geel-zwart randje
    for x in range(2, 14, 3):
        d.point((x, 13), fill=ZWART)
    d.ellipse([3, 3, 12, 11], fill=ROOD_DONKER)                         # grote rode knop
    d.ellipse([3, 2, 12, 9], fill=ROOD)
    d.ellipse([5, 3, 7, 5], fill=ROOD_LICHT)
    return img


def pack_icon():
    img = Image.new("RGBA", (64, 64), (120, 190, 240, 255))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 50, 63, 63], fill=(90, 170, 60))
    # stippellijn (de mikleiding)
    for i in range(12):
        t = i / 11.0
        x = 22 + t * 38
        y = 26 - 40 * t + 44 * t * t
        d.rectangle([x, y, x + 1, y + 1], fill=(120, 255, 120))
    groot = icoon_kanon().resize((48, 48), Image.NEAREST)
    img.alpha_composite(groot, (0, 14))
    knop = icoon_knop().resize((24, 24), Image.NEAREST)
    img.alpha_composite(knop, (40, 38))
    return img


def bewaar(img, pad):
    pad = os.path.join(BASE, pad)
    os.makedirs(os.path.dirname(pad), exist_ok=True)
    img.save(pad)
    print("geschreven:", os.path.relpath(pad, BASE))


if __name__ == "__main__":
    bewaar(kanon_texture(), "RP/textures/entity/kanon.png")
    bewaar(bom_texture(), "RP/textures/entity/bom.png")
    bewaar(icoon_bom(), "RP/textures/items/bom.png")
    bewaar(icoon_kanon(), "RP/textures/items/kanon.png")
    bewaar(icoon_knop(), "RP/textures/items/lanceerknop.png")
    icon = pack_icon()
    bewaar(icon, "RP/pack_icon.png")
    bewaar(icon, "BP/pack_icon.png")
