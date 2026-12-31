"""Maakt alle json-bestanden en plaatjes van de mod "Ontsnap uit de Gevangenis".

De spelregels (javascript) staan in gevangenis_mod/BP/scripts en zijn met de hand geschreven.
Draaien:  python scripts/generate_gevangenis_mod.py
"""

import json
import os
import random

from PIL import Image, ImageDraw

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "gevangenis_mod")
BP_KOP = "0b0b2c57-6d0b-4f0e-9d53-6a0f6f7e11c4"
BP_DATA = "a5a1b0f3-3a5e-4f55-8d61-27f4b1c9d702"
BP_SCRIPT = "c41c8f8e-9f0d-4b7a-b1a6-5e20d3ac7b13"
RP_KOP = "7e8d5b16-20c4-4e9b-a3f7-91c6ee04fd58"
RP_RES = "d2f60c39-b847-4a1d-86e5-3b7a90f2ce61"
VERSIE = [1, 5, 0]
ENGINE = [1, 21, 0]

HUID = (214, 164, 128)
SOORTEN = {
    "agent": dict(naam="Agent", politie=True, huid=HUID, haar=(70, 46, 30), hemd=(44, 76, 150), broek=(26, 32, 56), pet=(24, 34, 74)),
    "directeur": dict(naam="De Directeur", politie=True, huid=(200, 150, 118), haar=(210, 210, 214), hemd=(40, 40, 46), broek=(30, 30, 34), pet=(130, 24, 30)),
    "boef": dict(naam="Boef", politie=False, huid=HUID, haar=(60, 40, 26), hemd=(236, 236, 232), broek=(236, 236, 232)),
    "boef_rood": dict(naam="Boef", politie=False, huid=(226, 180, 146), haar=(178, 74, 30), hemd=(236, 236, 232), broek=(236, 236, 232)),
    "boef_oud": dict(naam="Boef", politie=False, huid=(150, 104, 74), haar=(190, 190, 190), hemd=(236, 236, 232), broek=(236, 236, 232)),
}


def schrijf(pad, inhoud):
    vol = os.path.join(BASE, pad)
    os.makedirs(os.path.dirname(vol), exist_ok=True)
    with open(vol, "w", encoding="utf-8", newline="\n") as f:
        if isinstance(inhoud, str):
            f.write(inhoud)
        else:
            json.dump(inhoud, f, indent=2, ensure_ascii=False)
            f.write("\n")


def bewaar(img, pad):
    vol = os.path.join(BASE, pad)
    os.makedirs(os.path.dirname(vol), exist_ok=True)
    img.save(vol)


# ---------------- gedrag ----------------
def maak_entity(sid, s):
    politie = s["politie"]
    slenter = {"minecraft:behavior.random_stroll": {"priority": 7, "speed_multiplier": 0.8, "interval": 40, "xz_dist": 9, "y_dist": 1}}
    comp = {
        "minecraft:type_family": {"family": ["gv_politie" if politie else "gv_boef", "mob"]},
        "minecraft:collision_box": {"width": 0.6, "height": 1.9},
        "minecraft:health": {"value": 40, "max": 40},
        "minecraft:movement": {"value": 0.25},
        "minecraft:movement.basic": {},
        "minecraft:jump.static": {},
        "minecraft:physics": {},
        "minecraft:pushable": {"is_pushable": True, "is_pushable_by_piston": True},
        "minecraft:navigation.walk": {"avoid_water": True, "can_path_over_water": True, "avoid_damage_blocks": True},
        "minecraft:follow_range": {"value": 32, "max": 32},
        "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0, "breathes_water": True},
        "minecraft:nameable": {"always_show": False, "allow_name_tag_renaming": False},
        "minecraft:loot": {"table": "loot_tables/empty.json"},
        "minecraft:persistent": {},
        "minecraft:damage_sensor": {"triggers": [{"cause": "all", "deals_damage": False}]},
        # Zonder deze component telt een tik op de iPad niet als praten.
        "minecraft:interact": {"interactions": [{
            "on_interact": {"filters": {"test": "is_family", "subject": "other", "value": "player"}, "event": "gv:praat", "target": "self"},
            "interact_text": "Praten"}]},
        "minecraft:behavior.float": {"priority": 0},
        "minecraft:behavior.look_at_player": {"priority": 8, "look_distance": 5, "probability": 0.02},
        "minecraft:behavior.random_look_around": {"priority": 9},
    }
    # "wandel" gaat eruit voor wie moet stilstaan (torens).
    groepen = {"gv:niets": {}, "gv:wandel": slenter}
    events = {
        "minecraft:entity_spawned": {"add": {"component_groups": ["gv:wandel"]}},
        "gv:praat": {"add": {"component_groups": ["gv:niets"]}},
        "gv:toren": {"remove": {"component_groups": ["gv:wandel"]}},      # stil blijven staan
    }
    if politie:
        comp["minecraft:attack"] = {"damage": 1}
        groepen["gv:jacht"] = {
            "minecraft:behavior.melee_attack": {"priority": 2, "speed_multiplier": 1.05, "track_target": True},
            "minecraft:behavior.nearest_attackable_target": {
                "priority": 1, "must_see": False, "reselect_targets": True, "within_radius": 32.0,
                "entity_types": [
                    {"filters": {"test": "has_tag", "subject": "other", "value": tag}, "max_dist": 32}
                    for tag in ("gv_gezocht", "gv_vrij")]},
        }
        # Medium en hard: dezelfde jacht, maar sneller.
        # Bij alarm komt iedereen: ze vinden je door de hele gevangenis (128 blokken).
        for soort, snelheid in (("snel", 1.4), ("hard", 1.6)):
            doel = json.loads(json.dumps(groepen["gv:jacht"]["minecraft:behavior.nearest_attackable_target"]))
            doel["within_radius"] = 128.0
            for t in doel["entity_types"]:
                t["max_dist"] = 128
            groepen["gv:jacht_" + soort] = dict(groepen["gv:jacht"], **{
                "minecraft:follow_range": {"value": 128, "max": 128},
                "minecraft:behavior.nearest_attackable_target": doel,
                "minecraft:behavior.melee_attack": {"priority": 2, "speed_multiplier": snelheid, "track_target": True}})
            events["gv:jaag_" + soort] = {"add": {"component_groups": ["gv:jacht_" + soort]}}
        events["gv:jaag"] = {"add": {"component_groups": ["gv:jacht"]}}
        events["gv:rustig"] = {"remove": {"component_groups": ["gv:jacht", "gv:jacht_snel", "gv:jacht_hard"]}}
    else:
        groepen["gv:rennen"] = {
            # Langzamer dan de politie, ook op makkelijk (0.26): ze moeten hem snel pakken.
            "minecraft:movement": {"value": 0.2},
            "minecraft:behavior.random_stroll": {"priority": 1, "speed_multiplier": 1.0, "interval": 1, "xz_dist": 16, "y_dist": 1}}
        events["gv:los"] = {"remove": {"component_groups": ["gv:wandel"]}, "add": {"component_groups": ["gv:rennen"]}}
        events["gv:vast"] = {"remove": {"component_groups": ["gv:rennen"]}, "add": {"component_groups": ["gv:wandel"]}}
    schrijf("BP/entities/%s.json" % sid, {"format_version": "1.20.0", "minecraft:entity": {
        "description": {"identifier": "gv:" + sid, "is_spawnable": True, "is_summonable": True, "is_experimental": False},
        "component_groups": groepen, "components": comp, "events": events}})


def maak_client(sid, s):
    kleur = "#2C4C96" if s["politie"] else "#ECECE8"
    schrijf("RP/entity/%s.entity.json" % sid, {"format_version": "1.10.0", "minecraft:client_entity": {"description": {
        "identifier": "gv:" + sid,
        "materials": {"default": "entity_alphatest"},
        "textures": {"default": "textures/entity/gv_" + sid},
        "geometry": {"default": "geometry.gv_" + ("politie" if s["politie"] else "boef")},
        "render_controllers": ["controller.render.default"],
        "spawn_egg": {"base_color": kleur, "overlay_color": "#202020"},
        "animations": {a: "animation.gv." + a for a in ("lopen", "kijken", "slaan")},
        "scripts": {"animate": ["lopen", "kijken", "slaan"]}}}})


# ---------------- model (voor = -z) ----------------
def doos(origin, size, uv, mirror=False):
    c = {"origin": origin, "size": size, "uv": uv}
    if mirror:
        c["mirror"] = True
    return c


def maak_model(politie):
    hoofd = [doos([-4, 24, -4], [8, 8, 8], [0, 0])]
    rechts = [doos([-8, 12, -2], [4, 12, 4], [40, 16])]
    if politie:
        hoofd += [doos([-4.5, 30, -4.5], [9, 3, 9], [64, 0]), doos([-4, 30, -7.5], [8, 1, 3], [64, 14])]
        rechts.append(doos([-6.5, 11.5, -10], [1, 1, 10], [64, 20]))      # wapenstok
    else:
        hoofd.append(doos([-4.5, 30, -4.5], [9, 3, 9], [64, 0]))          # boevenmutsje
    bones = [
        {"name": "body", "pivot": [0, 24, 0], "cubes": [doos([-4, 12, -2], [8, 12, 4], [16, 16])]},
        {"name": "head", "pivot": [0, 24, 0], "cubes": hoofd},
        {"name": "rightArm", "pivot": [-5, 22, 0], "cubes": rechts},
        {"name": "leftArm", "pivot": [5, 22, 0], "cubes": [doos([4, 12, -2], [4, 12, 4], [40, 16], True)]},
        {"name": "rightLeg", "pivot": [-2, 12, 0], "cubes": [doos([-4, 0, -2], [4, 12, 4], [0, 16])]},
        {"name": "leftLeg", "pivot": [2, 12, 0], "cubes": [doos([0, 0, -2], [4, 12, 4], [0, 16], True)]},
    ]
    naam = "gv_politie" if politie else "gv_boef"
    schrijf("RP/models/entity/%s.geo.json" % naam, {"format_version": "1.16.0", "minecraft:geometry": [{
        "description": {"identifier": "geometry." + naam, "texture_width": 128, "texture_height": 64,
                        "visible_bounds_width": 2, "visible_bounds_height": 3, "visible_bounds_offset": [0, 1.2, 0]},
        "bones": bones}]})


def maak_animaties():
    zwaai = "math.cos(query.modified_distance_moved * 38.17) * query.modified_move_speed * %d"
    schrijf("RP/animations/gv.animation.json", {"format_version": "1.8.0", "animations": {
        "animation.gv.lopen": {"loop": True, "bones": {
            "rightLeg": {"rotation": [zwaai % 60, 0, 0]}, "leftLeg": {"rotation": [zwaai % -60, 0, 0]},
            "rightArm": {"rotation": [zwaai % -35, 0, 0]}, "leftArm": {"rotation": [zwaai % 35, 0, 0]}}},
        "animation.gv.kijken": {"loop": True, "bones": {
            "head": {"rotation": ["query.target_x_rotation", "query.target_y_rotation", 0]}}},
        "animation.gv.slaan": {"loop": True, "bones": {
            "rightArm": {"rotation": ["variable.attack_time > 0.0 ? -110 * math.sin(variable.attack_time * 180) : 0", 0, 0]}}}}})


# ---------------- plaatjes ----------------
def maal(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3])


def vak(d, x, y, b, h, kleur):
    d.rectangle([x, y, x + b - 1, y + h - 1], fill=kleur)


def teken(sid, s):
    img = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    huid, haar, hemd, broek = s["huid"], s["haar"], s["hemd"], s["broek"]
    zwart = (28, 28, 32)
    # hoofd: voorkant op (8,8)
    vak(d, 8, 0, 8, 8, haar)
    vak(d, 16, 0, 8, 8, maal(huid, 0.8))
    vak(d, 0, 8, 32, 8, huid)
    vak(d, 0, 8, 8, 4, haar)
    vak(d, 16, 8, 8, 4, haar)
    vak(d, 24, 8, 8, 6, haar)
    vak(d, 8, 8, 8, 2, haar)
    for x in (9, 13):
        vak(d, x, 12, 2, 1, (244, 244, 244))
    d.point((10, 12), fill=(50, 80, 140))
    d.point((13, 12), fill=(50, 80, 140))
    vak(d, 11, 13, 2, 1, maal(huid, 0.85))
    vak(d, 10, 14, 4, 1, maal(huid, 0.6))
    if sid == "directeur":
        vak(d, 9, 13, 6, 1, haar)
    if sid == "boef_oud":
        vak(d, 8, 14, 8, 2, haar)
        vak(d, 10, 14, 4, 1, maal(huid, 0.6))
    if sid == "boef":
        for x in range(8, 16, 2):
            d.point((x, 15), fill=maal(huid, 0.7))
    # been (0,16), lijf (16,16), arm (40,16)
    vak(d, 4, 16, 8, 4, broek)
    vak(d, 0, 20, 16, 12, broek)
    vak(d, 20, 16, 16, 4, hemd)
    vak(d, 16, 20, 24, 12, hemd)
    vak(d, 44, 16, 8, 4, hemd)
    vak(d, 40, 20, 16, 12, hemd)
    if s["politie"]:
        goud = (244, 204, 72)
        vak(d, 16, 29, 24, 2, zwart)                 # riem met gesp
        vak(d, 23, 29, 2, 2, goud)
        vak(d, 23, 20, 2, 8, zwart if sid == "agent" else (170, 30, 36))
        vak(d, 25, 22, 2, 2, goud)                   # penning
        vak(d, 34, 22, 4, 3, (236, 236, 236))        # wit vlak op de rug
        vak(d, 40, 20, 16, 1, goud)
        vak(d, 40, 30, 16, 2, huid)
    else:
        for y in range(20, 32, 4):                   # zwarte strepen
            for x, b in ((0, 16), (16, 24), (40, 16)):
                vak(d, x, y + 2, b, 2, zwart)
        vak(d, 22, 22, 4, 2, (240, 150, 40))         # nummer
        vak(d, 40, 30, 16, 2, huid)
    vak(d, 0, 30, 16, 2, zwart)
    # pet of mutsje 9x3x9 op (64,0), klep 8x1x3 op (64,14)
    pet = s.get("pet")
    if pet:
        vak(d, 64, 0, 36, 12, pet)
        vak(d, 64, 11, 36, 1, zwart)
        vak(d, 76, 9, 3, 2, (244, 204, 72))
        vak(d, 64, 14, 22, 4, zwart)
        vak(d, 64, 20, 22, 11, zwart)
    else:
        vak(d, 64, 0, 36, 12, (236, 236, 232))
        vak(d, 64, 10, 36, 1, zwart)
        vak(d, 73, 3, 9, 2, zwart)
    rnd, px = random.Random(sid), img.load()
    for y in range(64):
        for x in range(128):
            if px[x, y][3]:
                px[x, y] = maal(px[x, y], 1 + rnd.uniform(-0.05, 0.05)) + (255,)
    bewaar(img, "RP/textures/entity/gv_%s.png" % sid)


def maak_sleutel():
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    regels = ["................", "..gggg..........", ".gGGGGg.........", ".gG..Gg.........", ".gG..Gg.........", ".gGGGGgg........",
              "..ggggGgg.......", "......gGgg......", ".......gGgg.....", "........gGgg....", ".........gGgg...", "........ggGgg...",
              "........g.gGgg..", "...........gGg..", "..........ggg...", "..........g....."]
    for y, r in enumerate(regels):
        for x, c in enumerate(r):
            if c != ".":
                img.putpixel((x, y), {"g": (250, 210, 70, 255), "G": (190, 140, 30, 255)}[c])
    bewaar(img, "RP/textures/items/gv_sleutel.png")
    schrijf("RP/textures/item_texture.json", {"resource_pack_name": "gevangenis_mod", "texture_name": "atlas.items",
                                              "texture_data": {"gv_sleutel": {"textures": "textures/items/gv_sleutel"}}})
    schrijf("BP/items/sleutel.json", {"format_version": "1.20.50", "minecraft:item": {
        "description": {"identifier": "gv:sleutel", "menu_category": {"category": "items"}},
        "components": {"minecraft:max_stack_size": 16, "minecraft:icon": {"texture": "gv_sleutel"},
                       "minecraft:display_name": {"value": "item.gv:sleutel.name"}, "minecraft:glint": True}}})


def maak_icoon():
    """Een boef achter de tralies."""
    img = Image.new("RGBA", (32, 32), (70, 74, 84, 255))
    d = ImageDraw.Draw(img)
    vak(d, 9, 9, 14, 14, HUID)
    vak(d, 8, 5, 16, 5, (236, 236, 232))
    vak(d, 8, 7, 16, 1, (28, 28, 32))
    for x in (11, 17):
        vak(d, x, 14, 4, 2, (244, 244, 244))
        vak(d, x + 1, 14, 2, 2, (50, 80, 140))
    vak(d, 12, 19, 8, 1, maal(HUID, 0.55))
    for y in range(23, 32):
        vak(d, 5, y, 22, 1, (236, 236, 232) if (y // 2) % 2 else (28, 28, 32))
    for x in (2, 9, 21, 28):
        vak(d, x, 0, 2, 32, (176, 182, 192))
        vak(d, x + 1, 0, 1, 32, (112, 118, 130))
    img = img.resize((128, 128), Image.NEAREST)
    bewaar(img, "BP/pack_icon.png")
    bewaar(img, "RP/pack_icon.png")


FUNCTIES = {"gevangenis": ("start", "Opnieuw beginnen: iedereen terug in de cel en kiezen hoe moeilijk het is."),
            "gevangenis_bouw": ("bouw", "Bouwt een nieuwe gevangenis op de plek waar jij staat."),
            "gevangenis_makkelijk": ("makkelijk", "Makkelijke stand: 4 sleutels en rustige politie."),
            "gevangenis_medium": ("medium", "Medium: 6 sleutels en snelle politie."),
            "gevangenis_hard": ("hard", "Hard: alle 7 sleutels en supersnelle politie."),
            "gevangenis_hulp": ("hulp", "Laat zien welke opdrachten er nog zijn en waar."),
            "gevangenis_test": ("test", "Zelftest: zegt in de chat wat er wel en niet werkt.")}


def maak_rest():
    schrijf("BP/manifest.json", {
        "format_version": 2,
        "header": {"name": "Ontsnap uit de Gevangenis Behavior Pack",
                   "description": "Je zit in de gevangenis! Pak het pikhouweel, doe de opdrachten, ontwijk de politie en ontsnap.",
                   "uuid": BP_KOP, "version": VERSIE, "min_engine_version": ENGINE},
        "modules": [{"type": "data", "uuid": BP_DATA, "version": VERSIE},
                    {"type": "script", "uuid": BP_SCRIPT, "version": VERSIE, "language": "javascript", "entry": "scripts/main.js"}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.0.0"},
                         {"module_name": "@minecraft/server-ui", "version": "2.0.0"}, {"uuid": RP_KOP, "version": VERSIE}]})
    schrijf("RP/manifest.json", {
        "format_version": 2,
        "header": {"name": "Ontsnap uit de Gevangenis Resource Pack", "description": "Hoe de politie en de boeven eruitzien.",
                   "uuid": RP_KOP, "version": VERSIE, "min_engine_version": ENGINE},
        "modules": [{"type": "resources", "uuid": RP_RES, "version": VERSIE}]})
    schrijf("BP/loot_tables/empty.json", {"pools": []})
    for naam, (score, uitleg) in FUNCTIES.items():
        schrijf("BP/functions/%s.mcfunction" % naam,
                "# %s\nscoreboard objectives add gv_cmd dummy\nscoreboard players set %s gv_cmd 1\n" % (uitleg, score))
    regels = ["pack.name=Ontsnap uit de Gevangenis", "item.gv:sleutel.name=Sleutel voor de poort"]
    for sid, s in SOORTEN.items():
        regels += ["entity.gv:%s.name=%s" % (sid, s["naam"]), "item.spawn_egg.entity.gv:%s.name=%s" % (sid, s["naam"])]
    for taal in ("nl_NL", "en_US"):
        schrijf("RP/texts/%s.lang" % taal, "\n".join(regels) + "\n")
    schrijf("RP/texts/languages.json", ["en_US", "nl_NL"])


def main():
    for sid, s in SOORTEN.items():
        maak_entity(sid, s)
        maak_client(sid, s)
        teken(sid, s)
    maak_model(True)
    maak_model(False)
    maak_animaties()
    maak_sleutel()
    maak_icoon()
    maak_rest()
    print("Klaar: %d soorten" % len(SOORTEN))


if __name__ == "__main__":
    main()
