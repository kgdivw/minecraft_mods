"""Tekent de plaatjes voor de mod "Speedrun School".

    RP/textures/items/school_lesboek.png   het lesboek (16x16)
    BP/pack_icon.png, RP/pack_icon.png     de icoontjes van de pakketten

Alles wordt met de hand getekend met PIL, zodat er geen plaatjes van buiten
nodig zijn.
"""

import os

from PIL import Image, ImageDraw

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
MOD = os.path.join(BASE, "speedrun_school")

LEEG = (0, 0, 0, 0)
OMLIJNING = (40, 28, 18, 255)
KAFT = (164, 42, 42, 255)
KAFT_LICHT = (205, 72, 60, 255)
PAPIER = (238, 232, 205, 255)
PAPIER_SCHADUW = (206, 198, 168, 255)
GOUD = (233, 186, 58, 255)


def lesboek():
    """Een dichtgeslagen boek met een gouden klokje erop."""
    img = Image.new("RGBA", (16, 16), LEEG)
    d = ImageDraw.Draw(img)

    # kaft
    d.rectangle([2, 1, 13, 14], fill=KAFT, outline=OMLIJNING)
    # rug
    d.rectangle([2, 1, 4, 14], fill=KAFT_LICHT, outline=OMLIJNING)
    # bladzijden
    d.rectangle([5, 2, 12, 13], fill=PAPIER)
    d.line([5, 13, 12, 13], fill=PAPIER_SCHADUW)
    d.line([12, 2, 12, 13], fill=PAPIER_SCHADUW)
    # lijntjes tekst
    for y in (4, 6, 8, 10):
        d.line([6, y, 10, y], fill=PAPIER_SCHADUW)
    # gouden klokje: het is tenslotte een speedrun-school
    d.ellipse([7, 5, 12, 10], fill=GOUD, outline=OMLIJNING)
    d.line([9, 7, 9, 8], fill=OMLIJNING)
    d.line([9, 8, 11, 8], fill=OMLIJNING)
    return img


def pak_icoon():
    """Een schoolgebouwtje met een draakje erboven."""
    img = Image.new("RGBA", (128, 128), (28, 32, 48, 255))
    d = ImageDraw.Draw(img)

    # lucht
    for y in range(0, 70):
        kleur = (28 + y // 3, 32 + y // 2, 60 + y, 255)
        d.line([0, y, 127, y], fill=kleur)
    # grond
    d.rectangle([0, 92, 127, 127], fill=(62, 120, 54, 255))
    d.rectangle([0, 92, 127, 96], fill=(84, 150, 70, 255))

    # schoolgebouw
    d.rectangle([24, 52, 104, 100], fill=(226, 226, 230, 255), outline=(150, 150, 158, 255))
    d.polygon([(18, 54), (64, 30), (110, 54)], fill=(118, 122, 134, 255))
    # deur
    d.rectangle([56, 76, 72, 100], fill=(120, 78, 44, 255), outline=(70, 44, 24, 255))
    # ramen
    for rx in (34, 50, 80, 96):
        d.rectangle([rx, 62, rx + 10, 72], fill=(126, 196, 232, 255), outline=(90, 140, 170, 255))
    # klok in de gevel
    d.ellipse([54, 36, 74, 52], fill=GOUD, outline=(70, 44, 24, 255))
    d.line([64, 44, 64, 39], fill=(70, 44, 24, 255), width=2)
    d.line([64, 44, 69, 45], fill=(70, 44, 24, 255), width=2)

    # draakje in de lucht
    d.polygon([(96, 18), (118, 10), (112, 26), (120, 34), (98, 30)], fill=(52, 30, 72, 255))
    d.polygon([(96, 18), (84, 22), (98, 30)], fill=(76, 44, 104, 255))
    d.point((110, 19), fill=(226, 90, 220, 255))
    return img


def main():
    items = os.path.join(MOD, "RP", "textures", "items")
    if not os.path.isdir(items):
        os.makedirs(items)
    lesboek().save(os.path.join(items, "school_lesboek.png"))
    icoon = pak_icoon()
    icoon.save(os.path.join(MOD, "BP", "pack_icon.png"))
    icoon.save(os.path.join(MOD, "RP", "pack_icon.png"))
    print("Gemaakt: lesboek + twee pack_icons in", os.path.normpath(MOD))


if __name__ == "__main__":
    main()
