"""Tekent de meesters van de Speedrun School.

Elke meester is een gewone humanoid (64x64 skin, dezelfde indeling als een
Minecraft-speler) met een colbertje, overhemd, stropdas en een bril. Ze
verschillen alleen in de kleur van hun jasje en haar, zodat je ze uit elkaar
houdt: in het spel kiest `query.variant` welke skin een meester draagt.

    RP/textures/entity/meester_0.png ... meester_6.png
"""

import os

from PIL import Image, ImageDraw

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UIT = os.path.join(BASE, "speedrun_school", "RP", "textures", "entity")

HUID = [(224, 172, 128), (196, 140, 100), (150, 100, 70), (238, 192, 150),
        (176, 120, 84), (230, 180, 140), (120, 80, 56)]

# volgorde = de lokalen in school.js: bos, dorp, mijn, klas, nether, slaapkamer, arena
MEESTERS = [
    {"jas": (46, 110, 52), "haar": (92, 60, 32)},     # bos: groen
    {"jas": (176, 120, 40), "haar": (40, 30, 24)},    # dorp: oker
    {"jas": (90, 90, 96), "haar": (200, 200, 200)},   # mijn: grijs, grijze haren
    {"jas": (40, 70, 150), "haar": (70, 44, 24)},     # klas: blauw
    {"jas": (150, 34, 34), "haar": (20, 20, 20)},     # nether: rood
    {"jas": (140, 70, 150), "haar": (214, 170, 80)},  # slaapkamer: paars, blond
    {"jas": (40, 30, 60), "haar": (30, 20, 40)},      # arena: donkerpaars
]

BROEK = (52, 52, 64)
SCHOEN = (40, 30, 24)
HEMD = (236, 236, 240)
DAS = (190, 30, 40)
BRIL = (24, 24, 28)


def vak(d, x1, y1, x2, y2, kleur):
    d.rectangle([x1, y1, x2, y2], fill=kleur)


def donkerder(c, f=0.75):
    return tuple(int(v * f) for v in c[:3])


def meester(huid, jas, haar):
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # ---- hoofd ----
    vak(d, 8, 0, 15, 7, haar)              # bovenkant
    vak(d, 16, 0, 23, 7, huid)             # onderkant (kin)
    for x1 in (0, 8, 16, 24):              # rechts, voor, links, achter
        vak(d, x1, 8, x1 + 7, 15, huid)
    vak(d, 0, 8, 7, 10, haar)              # haar aan de zijkanten
    vak(d, 16, 8, 23, 10, haar)
    vak(d, 24, 8, 31, 13, haar)            # achterhoofd
    vak(d, 8, 8, 15, 9, haar)              # pony
    # bril
    vak(d, 9, 11, 10, 12, BRIL)
    vak(d, 13, 11, 14, 12, BRIL)
    d.point((11, 11), fill=BRIL)
    d.point((12, 11), fill=BRIL)
    d.point((9, 11), fill=(240, 240, 255))  # glimmetje
    d.point((13, 11), fill=(240, 240, 255))
    # mond
    vak(d, 10, 14, 13, 14, donkerder(huid, 0.6))

    # ---- lijf ----
    vak(d, 20, 16, 27, 19, jas)            # boven
    vak(d, 28, 16, 35, 19, jas)            # onder
    vak(d, 16, 20, 39, 31, jas)            # rechts/voor/links/achter
    vak(d, 22, 20, 25, 31, HEMD)           # overhemd voor
    vak(d, 23, 20, 24, 28, DAS)            # stropdas
    vak(d, 23, 29, 24, 29, donkerder(DAS))
    d.point((21, 24), fill=donkerder(jas, 0.55))   # knoopjes
    d.point((21, 27), fill=donkerder(jas, 0.55))

    # ---- armen (rechts en links, beide indelingen) ----
    for (bx, by) in ((40, 16), (32, 48)):
        vak(d, bx + 4, by, bx + 7, by + 3, jas)          # schouder
        vak(d, bx + 8, by, bx + 11, by + 3, huid)        # hand onderkant
        vak(d, bx, by + 4, bx + 15, by + 15, jas)        # mouw rondom
        vak(d, bx, by + 13, bx + 15, by + 15, huid)      # handen

    # ---- benen ----
    for (bx, by) in ((0, 16), (16, 48)):
        vak(d, bx + 4, by, bx + 7, by + 3, BROEK)
        vak(d, bx + 8, by, bx + 11, by + 3, SCHOEN)
        vak(d, bx, by + 4, bx + 15, by + 15, BROEK)
        vak(d, bx, by + 13, bx + 15, by + 15, SCHOEN)
    return img


def main():
    if not os.path.isdir(UIT):
        os.makedirs(UIT)
    for i, m in enumerate(MEESTERS):
        meester(HUID[i], m["jas"], m["haar"]).save(os.path.join(UIT, "meester_%d.png" % i))
    print("Gemaakt: %d meesters in %s" % (len(MEESTERS), os.path.normpath(UIT)))


if __name__ == "__main__":
    main()
