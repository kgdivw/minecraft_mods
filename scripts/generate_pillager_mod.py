"""Maakt alle json-bestanden en texturen van de mod "Pillager Koning".

    BP/entities      zeven soorten pillagers (vrienden) en vier soorten dorpelingen en hun golem (vijand)
    BP/items         koningsmantel, scepter en koningsbijl
    RP/entity        hoe ze eruitzien
    RP/models        het pillager-model (met neus en jas), de wapens en de koningsmantel
    RP/animations    lopen, slaan, richten, buigen en dansen
    RP/textures      alle plaatjes

De spelregels zelf (javascript) staan in BP/scripts en worden met de hand geschreven.
Draaien:  python scripts/generate_pillager_mod.py
"""

import json
import os
import random

from PIL import Image, ImageDraw

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "pillager_koning")

BP_KOP = "f15d6302-4402-441b-832d-024adc6da577"
BP_DATA = "71bbd8f4-3c1c-4773-b1d5-84d6a2ceee8c"
BP_SCRIPT = "56db262c-3159-45ff-8e9f-5d0ee435af8d"
RP_KOP = "d9396491-b316-43b2-a804-6308b9106aaa"
RP_RES = "8e8bdb14-bfeb-41ba-a92d-d226ed8e1a0c"
VERSIE = [1, 0, 1]
ENGINE = [1, 21, 0]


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


# ============================================================
#  DE SOORTEN
#  wapen: welk model hij vasthoudt.  schiet: pijlen op afstand.
# ============================================================
GRIJS = (150, 158, 158)
HUID = (198, 150, 118)

SOORTEN = {
    # ---- jouw volk ----
    "schutter": dict(naam="Pillager", rijk=True, wapen="kruisboog", hp=28, slag=4, snel=0.32, schiet=True,
                     huid=GRIJS, jas=(74, 60, 52), hemd=(92, 40, 44), broek=(50, 58, 74), haar=(60, 62, 66)),
    "bijlvechter": dict(naam="Bijlvechter", rijk=True, wapen="bijl", hp=36, slag=8, snel=0.36,
                        huid=GRIJS, jas=(38, 44, 50), hemd=(70, 84, 88), broek=(36, 34, 38), haar=(44, 48, 52)),
    "tovenaar": dict(naam="Enchanter", rijk=True, wapen="staf", hp=30, slag=3, snel=0.3, muts=(86, 44, 130),
                     huid=GRIJS, jas=(74, 36, 112), hemd=(214, 176, 62), broek=(40, 26, 58), haar=(206, 206, 214)),
    "genezer": dict(naam="Genezer", rijk=True, wapen="staf", hp=30, slag=2, snel=0.3, muts=(226, 226, 230),
                    huid=GRIJS, jas=(224, 224, 228), hemd=(198, 48, 60), broek=(120, 120, 130), haar=(90, 70, 60)),
    "wachter": dict(naam="Kasteelwachter", rijk=True, wapen="schild", hp=50, slag=7, snel=0.3, helm=(120, 126, 136),
                    huid=GRIJS, jas=(92, 98, 108), hemd=(140, 30, 36), broek=(60, 62, 70), haar=(60, 62, 66)),
    "reus": dict(naam="Pillager-Reus", rijk=True, wapen="bijl", hp=120, slag=13, snel=0.27, schaal=1.7,
                 huid=(126, 142, 130), jas=(70, 48, 32), hemd=(52, 36, 26), broek=(44, 36, 32), haar=(34, 30, 28)),
    "nar": dict(naam="Hofnar", rijk=True, wapen="geen", hp=24, slag=2, snel=0.38, muts=(206, 44, 54),
                huid=GRIJS, jas=(206, 44, 54), hemd=(240, 200, 60), broek=(48, 92, 176), haar=(60, 62, 66)),
    # ---- het dorp ----
    "boer": dict(naam="Boze Boer", rijk=False, wapen="hooivork", hp=16, slag=2, snel=0.28,
                 huid=HUID, jas=(112, 82, 52), hemd=(86, 62, 40), broek=(70, 52, 36), haar=(196, 164, 82), hoed=True),
    "boogschutter": dict(naam="Dorpsschutter", rijk=False, wapen="kruisboog", hp=18, slag=2, snel=0.27, schiet=True,
                         huid=HUID, jas=(60, 104, 54), hemd=(112, 82, 52), broek=(66, 60, 44), haar=(80, 54, 34)),
    "dorpsridder": dict(naam="Dorpsridder", rijk=False, wapen="schild", hp=32, slag=5, snel=0.27, helm=(196, 200, 208),
                        huid=HUID, jas=(176, 180, 190), hemd=(52, 92, 176), broek=(96, 98, 108), haar=(80, 54, 34)),
    "burgemeester": dict(naam="De Burgemeester", rijk=False, wapen="bijl", hp=130, slag=9, snel=0.25, schaal=1.6,
                         huid=HUID, jas=(34, 40, 78), hemd=(232, 190, 52), broek=(30, 30, 40), haar=(230, 230, 230)),
    "dorpsgolem": dict(naam="Dorpsgolem", rijk=False, wapen="golem", hp=100, slag=10, snel=0.25,
                       jas=(206, 200, 190), hemd=(56, 96, 180)),
}

VIJAND_VAN_RIJK = ["pk_dorp", "monster"]


# ============================================================
#  GEDRAG
# ============================================================
def familie(naam, subject="other", anders=False):
    f = {"test": "is_family", "subject": subject, "value": naam}
    if anders:
        f["operator"] = "!="
    return f


def doelwit(families, afstand):
    doelen = []
    for fam in families:
        doelen.append({
            "filters": {"all_of": [familie(fam), familie("pk_rijk" if families is not DORP_DOEL else "pk_dorp", anders=True)]},
            "max_dist": afstand,
        })
    return {
        "priority": 2,
        "must_see": False,
        "reselect_targets": True,
        "within_radius": float(afstand),
        "entity_types": doelen,
    }


DORP_DOEL = ["player", "pk_rijk"]


def maak_entity(sid, s):
    ident = "pk:" + sid
    rijk = s["rijk"]
    eigen = "pk_rijk" if rijk else "pk_dorp"
    schaal = s.get("schaal", 1.0)

    comp = {
        "minecraft:type_family": {"family": [eigen, "pk_" + sid, "mob"] + (["illager"] if rijk else [])},
        "minecraft:collision_box": {"width": round(0.6 * schaal, 2), "height": round(1.95 * schaal, 2)},
        "minecraft:health": {"value": s["hp"], "max": s["hp"]},
        "minecraft:attack": {"damage": s["slag"]},
        "minecraft:movement": {"value": s["snel"]},
        "minecraft:movement.basic": {},
        "minecraft:jump.static": {},
        "minecraft:can_climb": {},
        "minecraft:physics": {},
        "minecraft:pushable": {"is_pushable": True, "is_pushable_by_piston": True},
        "minecraft:navigation.walk": {
            "can_path_over_water": True, "avoid_water": True, "can_pass_doors": True,
            "can_open_doors": True, "avoid_damage_blocks": True,
        },
        "minecraft:follow_range": {"value": 48, "max": 48},
        "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0, "breathes_water": True},
        "minecraft:nameable": {"always_show": False, "allow_name_tag_renaming": True},
        "minecraft:loot": {"table": "loot_tables/empty.json"},
        "minecraft:behavior.float": {"priority": 0},
        "minecraft:behavior.look_at_player": {"priority": 8, "look_distance": 8, "probability": 0.1},
        "minecraft:behavior.random_look_around": {"priority": 9},
        "minecraft:behavior.random_stroll": {"priority": 7, "speed_multiplier": 0.7},
        # Vrienden doen elkaar geen pijn, ook niet met pijlen.
        "minecraft:damage_sensor": {"triggers": [
            {"on_damage": {"filters": familie(eigen)}, "deals_damage": False},
            {"cause": "fall", "deals_damage": False},
        ]},
    }
    if s["wapen"] == "golem":
        comp["minecraft:collision_box"] = {"width": 1.4, "height": 2.7}
        comp["minecraft:knockback_resistance"] = {"value": 1.0}
    if schaal != 1.0:
        comp["minecraft:scale"] = {"value": schaal}
        comp["minecraft:knockback_resistance"] = {"value": 0.8}

    if s.get("schiet"):
        comp["minecraft:shooter"] = {"def": "minecraft:arrow"}
        comp["minecraft:behavior.ranged_attack"] = {
            "priority": 3, "speed_multiplier": 1.0, "attack_radius": 14.0,
            "attack_interval_min": 1.5 if rijk else 2.5, "attack_interval_max": 2.5 if rijk else 4.0,
        }
    else:
        comp["minecraft:behavior.melee_attack"] = {
            "priority": 3, "speed_multiplier": 1.2, "track_target": True,
        }

    groepen, events = {}, {}
    if rijk:
        # De koning kan zijn eigen volk geen pijn doen (op een tablet is
        # tikken en slaan hetzelfde).
        comp["minecraft:damage_sensor"]["triggers"].insert(
            0, {"on_damage": {"filters": familie("player")}, "deals_damage": False})
        comp["minecraft:interact"] = {"interactions": [{
            "on_interact": {"filters": familie("player"), "event": "pk:praat", "target": "self"},
            "interact_text": "Praten",
        }]}
        comp["minecraft:tameable"] = {"probability": 0.0, "tame_items": ["minecraft:barrier"]}
        groepen = {
            "pk:gepraat": {},
            # vrede: alleen monsters. strijd: ook dorpen.
            "pk:vrede": {"minecraft:behavior.nearest_attackable_target": doelwit(VIJAND_VAN_RIJK, 20)},
            "pk:strijd": {"minecraft:behavior.nearest_attackable_target":
                          doelwit(VIJAND_VAN_RIJK + ["villager", "irongolem"], 32)},
            "pk:volgen": {"minecraft:behavior.follow_owner": {
                "priority": 5, "speed_multiplier": 1.3, "start_distance": 7, "stop_distance": 3}},
            "pk:wachten": {"minecraft:movement": {"value": 0.0}},
            "pk:soldaat": {"minecraft:persistent": {}},
            "pk:zwerver": {"minecraft:despawn": {"despawn_from_distance": {}}},
        }
        events = {
            "minecraft:entity_spawned": {"add": {"component_groups": ["pk:strijd"]}},
            "pk:praat": {"add": {"component_groups": ["pk:gepraat"]}},
            "pk:naar_vrede": {"remove": {"component_groups": ["pk:strijd"]}, "add": {"component_groups": ["pk:vrede"]}},
            "pk:naar_strijd": {"remove": {"component_groups": ["pk:vrede"]}, "add": {"component_groups": ["pk:strijd"]}},
            "pk:ga_volgen": {"remove": {"component_groups": ["pk:wachten"]}, "add": {"component_groups": ["pk:volgen"]}},
            "pk:ga_wachten": {"remove": {"component_groups": ["pk:volgen"]}, "add": {"component_groups": ["pk:wachten"]}},
            "pk:ga_vrij": {"remove": {"component_groups": ["pk:volgen", "pk:wachten"]}},
            "pk:word_soldaat": {"remove": {"component_groups": ["pk:zwerver"]}, "add": {"component_groups": ["pk:soldaat"]}},
            "pk:word_zwerver": {"add": {"component_groups": ["pk:zwerver"]}},
        }
    else:
        comp["minecraft:persistent"] = {}
        comp["minecraft:behavior.hurt_by_target"] = {"priority": 1}
        comp["minecraft:behavior.nearest_attackable_target"] = doelwit(DORP_DOEL, 48)

    d = {
        "format_version": "1.20.0",
        "minecraft:entity": {
            "description": {"identifier": ident, "is_spawnable": True, "is_summonable": True, "is_experimental": False},
            "component_groups": groepen,
            "components": comp,
            "events": events,
        },
    }
    schrijf("BP/entities/%s.json" % sid, d)

    # ---- hoe hij eruitziet ----
    animaties = {
        "lopen": "animation.pk.lopen",
        "kijken": "animation.pk.kijken",
        "slaan": "animation.pk.golemslaan" if s["wapen"] == "golem" else "animation.pk.slaan",
        "richten": "animation.pk.richten",
        "buigen": "animation.pk.buigen",
        "dansen": "animation.pk.dansen",
    }
    afspelen = ["lopen", "kijken", "slaan"]
    if s.get("schiet"):
        afspelen.append({"richten": "query.has_target"})
    schrijf("RP/entity/%s.entity.json" % sid, {
        "format_version": "1.10.0",
        "minecraft:client_entity": {"description": {
            "identifier": ident,
            "materials": {"default": "entity_alphatest"},
            "textures": {"default": "textures/entity/pk_" + sid},
            "geometry": {"default": "geometry.pk_" + model_naam(s)},
            "render_controllers": ["controller.render.default"],
            "spawn_egg": {"base_color": "#%02X%02X%02X" % s["jas"], "overlay_color": "#%02X%02X%02X" % s["hemd"]},
            "animations": animaties,
            "scripts": {"animate": afspelen},
        }},
    })


# ============================================================
#  HET MODEL (voor = -z, 16 pixels per blok)
# ============================================================
def model_naam(s):
    return s["wapen"] + ("_muts" if s.get("muts") else "") + ("_helm" if s.get("helm") else "") \
        + ("_hoed" if s.get("hoed") else "")


def doos(origin, size, uv, inflate=0.0, mirror=False):
    c = {"origin": origin, "size": size, "uv": uv}
    if inflate:
        c["inflate"] = inflate
    if mirror:
        c["mirror"] = True
    return c


WAPENS = {
    "geen": [],
    "bijl": [doos([-6.5, 11.5, -12], [1, 1, 16], [64, 28]),
             doos([-6.5, 8, -12], [1, 8, 5], [98, 28])],
    "kruisboog": [doos([-7, 12, -11], [2, 2, 11], [64, 28]),
                  doos([-12.5, 13, -10], [13, 1, 2], [92, 28])],
    "staf": [doos([-6.5, 0, -3.5], [1, 26, 1], [64, 28]),
             doos([-7.5, 26, -4.5], [3, 4, 3], [70, 28])],
    "hooivork": [doos([-6.5, 11.5, -10], [1, 1, 16], [64, 28]),
                 doos([-8.5, 11.5, -11], [5, 1, 1], [98, 28]),
                 doos([-8.5, 11.5, -16], [1, 1, 5], [98, 32]),
                 doos([-6.5, 11.5, -16], [1, 1, 5], [98, 32]),
                 doos([-4.5, 11.5, -16], [1, 1, 5], [98, 32])],
    "schild": [doos([-6.5, 11, -14], [1, 2, 12], [64, 28]),
               doos([-6.5, 10, -3], [1, 4, 1], [92, 28])],
}


def maak_golem():
    """De golem van het dorp: van ijzer, met een strohoed en een blauwe sjerp."""
    return [
        {"name": "heel", "pivot": [0, 0, 0]},
        {"name": "boven", "parent": "heel", "pivot": [0, 16, 0]},
        {"name": "body", "parent": "boven", "pivot": [0, 31, 0],
         "cubes": [doos([-9, 21, -6], [18, 12, 11], [0, 0]), doos([-4.5, 16, -3], [9, 5, 6], [0, 24], 0.5)]},
        {"name": "head", "parent": "boven", "pivot": [0, 33, -2],
         "cubes": [doos([-4, 33, -7.5], [8, 10, 8], [60, 0]), doos([-1, 32, -9.5], [2, 4, 2], [92, 0]),
                   doos([-6, 42, -9.5], [12, 1, 12], [78, 20]), doos([-4, 43, -7.5], [8, 4, 8], [78, 34])]},
        {"name": "rightArm", "parent": "boven", "pivot": [0, 31, 0],
         "cubes": [doos([-13, 3.5, -3], [4, 30, 6], [32, 24])]},
        {"name": "leftArm", "parent": "boven", "pivot": [0, 31, 0],
         "cubes": [doos([9, 3.5, -3], [4, 30, 6], [32, 24], 0, True)]},
        {"name": "rightLeg", "parent": "heel", "pivot": [-4, 13, 0],
         "cubes": [doos([-7.5, 0, -3], [6, 16, 5], [54, 24])]},
        {"name": "leftLeg", "parent": "heel", "pivot": [4, 13, 0],
         "cubes": [doos([1.5, 0, -3], [6, 16, 5], [54, 24], 0, True)]},
    ]


def maak_model(s):
    if s["wapen"] == "golem":
        return maak_golem()
    hoofd = [doos([-4, 24, -4], [8, 10, 8], [0, 0]),
             doos([-1, 23, -6], [2, 4, 2], [24, 0])]
    if s.get("helm"):
        hoofd.append(doos([-4, 25.5, -4], [8, 9, 8], [32, 0], 0.6))
    if s.get("muts"):
        hoofd += [doos([-6, 32, -6], [12, 1, 12], [64, 0]),
                  doos([-4, 33, -4], [8, 4, 8], [64, 14]),
                  doos([-2, 37, -2], [4, 4, 4], [96, 14]),
                  doos([-1, 41, -1], [2, 3, 2], [112, 14])]
    if s.get("hoed"):
        hoofd += [doos([-7, 31.5, -7], [14, 1, 14], [64, 0]),
                  doos([-4, 32.5, -4], [8, 3, 8], [64, 15])]
    linkerarm = [doos([4, 12, -2], [4, 12, 4], [32, 20], 0, True)]
    if s["wapen"] == "schild":
        linkerarm.append(doos([1.5, 7, -4], [10, 14, 1], [64, 44]))

    bones = [
        {"name": "heel", "pivot": [0, 0, 0]},
        {"name": "boven", "parent": "heel", "pivot": [0, 12, 0]},
        {"name": "body", "parent": "boven", "pivot": [0, 24, 0],
         "cubes": [doos([-4, 12, -2], [8, 12, 4], [0, 20]),
                   doos([-4, 6, -2], [8, 18, 4], [0, 38], 0.4)]},
        {"name": "head", "parent": "boven", "pivot": [0, 24, 0], "cubes": hoofd},
        {"name": "rightArm", "parent": "boven", "pivot": [-5, 22, 0],
         "cubes": [doos([-8, 12, -2], [4, 12, 4], [32, 20])]},
        {"name": "leftArm", "parent": "boven", "pivot": [5, 22, 0], "cubes": linkerarm},
        {"name": "rightLeg", "parent": "heel", "pivot": [-2, 12, 0],
         "cubes": [doos([-4, 0, -2], [4, 12, 4], [48, 20])]},
        {"name": "leftLeg", "parent": "heel", "pivot": [2, 12, 0],
         "cubes": [doos([0, 0, -2], [4, 12, 4], [48, 20], 0, True)]},
    ]
    if WAPENS[s["wapen"]]:
        bones.append({"name": "wapen", "parent": "rightArm", "pivot": [-6, 12, -1],
                      "cubes": WAPENS[s["wapen"]]})
    return bones


def geo(ident, breed, hoog, bones, vb=(3, 4, 1.5)):
    return {"format_version": "1.16.0", "minecraft:geometry": [{
        "description": {"identifier": ident, "texture_width": breed, "texture_height": hoog,
                        "visible_bounds_width": vb[0], "visible_bounds_height": vb[1],
                        "visible_bounds_offset": [0, vb[2], 0]},
        "bones": bones}]}


# ============================================================
#  ANIMATIES
# ============================================================
def maak_animaties():
    zwaai = "math.cos(query.modified_distance_moved * 38.17) * query.modified_move_speed * %d"
    schrijf("RP/animations/pk.animation.json", {"format_version": "1.8.0", "animations": {
        "animation.pk.lopen": {"loop": True, "bones": {
            "rightLeg": {"rotation": [zwaai % 60, 0, 0]},
            "leftLeg": {"rotation": [zwaai % -60, 0, 0]},
            "rightArm": {"rotation": [zwaai % -35, 0, 0]},
            "leftArm": {"rotation": [zwaai % 35, 0, 0]},
        }},
        "animation.pk.kijken": {"loop": True, "bones": {
            "head": {"rotation": ["query.target_x_rotation", "query.target_y_rotation", 0]},
        }},
        "animation.pk.slaan": {"loop": True, "bones": {
            "rightArm": {"rotation": ["variable.attack_time > 0.0 ? -110 * math.sin(variable.attack_time * 180) : 0", 0, 0]},
        }},
        "animation.pk.golemslaan": {"loop": True, "bones": {
            arm: {"rotation": ["variable.attack_time > 0.0 ? -120 * math.sin(variable.attack_time * 180) : 0", 0, 0]}
            for arm in ("rightArm", "leftArm")}},
        "animation.pk.richten": {"loop": True, "bones": {
            "leftArm": {"rotation": [-75, 35, 0]},
        }},
        "animation.pk.buigen": {"loop": False, "animation_length": 2.0, "bones": {
            "boven": {"rotation": {"0.0": [0, 0, 0], "0.5": [45, 0, 0], "1.4": [45, 0, 0], "2.0": [0, 0, 0]}},
        }},
        "animation.pk.dansen": {"loop": False, "animation_length": 4.0, "bones": {
            "heel": {"position": [0, "math.abs(math.sin(query.anim_time * 360)) * 3", 0],
                     "rotation": [0, "query.anim_time * 180", 0]},
            "boven": {"rotation": [0, 0, "math.sin(query.anim_time * 360) * 12"]},
            "rightArm": {"rotation": ["-150 + math.sin(query.anim_time * 720) * 25", 0, 0]},
            "leftArm": {"rotation": ["-150 - math.sin(query.anim_time * 720) * 25", 0, 0]},
        }},
    }})


# ============================================================
#  TEXTUREN
# ============================================================
def maal(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3])


def vak(d, x, y, b, h, kleur):
    d.rectangle([x, y, x + b - 1, y + h - 1], fill=kleur)


def ruis(img, rnd, sterk=0.06):
    """Een beetje korrel, zodat het op Minecraft lijkt en niet op plastic."""
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if a:
                px[x, y] = maal((r, g, b), 1 + rnd.uniform(-sterk, sterk)) + (a,)


def teken_golem(sid, s):
    img = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    ijzer, sjerp, stro, klimop = s["jas"], s["hemd"], (214, 180, 92), (86, 128, 60)
    donker = maal(ijzer, 0.72)
    # lijf 18x12x11 op (0,0): voorkant op (11,11)
    vak(d, 11, 0, 36, 11, ijzer)
    vak(d, 0, 11, 58, 12, ijzer)
    for i in range(12):                                         # schuine sjerp met een korenaar
        vak(d, 11 + i, 11 + i, 5, 1, sjerp)
    vak(d, 22, 14, 2, 6, (240, 214, 110))
    vak(d, 21, 15, 4, 1, (240, 214, 110))
    # heupen 9x5x6 op (0,24)
    vak(d, 6, 24, 18, 6, donker)
    vak(d, 0, 30, 30, 5, donker)
    # hoofd 8x10x8 op (60,0): voorkant op (68,8)
    vak(d, 68, 0, 16, 8, ijzer)
    vak(d, 60, 8, 32, 10, ijzer)
    vak(d, 69, 11, 6, 1, maal(ijzer, 0.45))
    vak(d, 69, 12, 2, 1, (200, 40, 40))
    vak(d, 73, 12, 2, 1, (200, 40, 40))
    vak(d, 92, 0, 8, 6, maal(ijzer, 0.82))
    # arm 4x30x6 op (32,24), been 6x16x5 op (54,24)
    vak(d, 38, 24, 8, 6, ijzer)
    vak(d, 32, 30, 20, 30, ijzer)
    vak(d, 32, 54, 20, 6, donker)
    vak(d, 59, 24, 12, 5, donker)
    vak(d, 54, 29, 22, 16, ijzer)
    vak(d, 54, 42, 22, 3, donker)
    # klimop en barstjes
    for x, y, h in ((13, 17, 6), (26, 11, 5), (40, 12, 9), (34, 31, 12), (45, 34, 9), (60, 33, 7), (72, 30, 8)):
        for i in range(h):
            d.point((x + (i // 2) % 2, y + i), fill=klimop)
    # strohoed
    vak(d, 78, 20, 48, 13, stro)
    vak(d, 78, 34, 32, 12, maal(stro, 1.06))
    vak(d, 78, 44, 32, 2, sjerp)
    ruis(img, random.Random(sid))
    return img


def teken_volk(sid, s):
    if s["wapen"] == "golem":
        return teken_golem(sid, s)
    img = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    huid, jas, hemd, broek, haar = s["huid"], s["jas"], s["hemd"], s["broek"], s["haar"]
    rijk = s["rijk"]

    # ---- hoofd: 8x10x8 op (0,0); voorkant op (8,8) ----
    vak(d, 8, 0, 8, 8, haar)
    vak(d, 16, 0, 8, 8, maal(huid, 0.8))
    vak(d, 0, 8, 32, 10, huid)
    vak(d, 0, 8, 8, 4, haar)
    vak(d, 16, 8, 8, 4, haar)
    vak(d, 24, 8, 8, 8, haar)
    vak(d, 8, 8, 8, 2, haar)
    vak(d, 9, 11, 6, 1, maal(haar if rijk else huid, 0.55))     # doorlopende wenkbrauw
    vak(d, 9, 12, 2, 1, (240, 240, 240))
    vak(d, 13, 12, 2, 1, (240, 240, 240))
    oog = (60, 140, 90) if rijk else (52, 120, 60)
    d.point((10, 12), fill=oog)
    d.point((13, 12), fill=oog)
    vak(d, 10, 16, 4, 1, maal(huid, 0.6))
    if sid == "burgemeester":
        vak(d, 9, 15, 6, 3, haar)                               # snor en sik
    if sid == "nar":
        vak(d, 9, 13, 1, 2, (206, 44, 54))
        vak(d, 14, 13, 1, 2, (206, 44, 54))
        vak(d, 9, 15, 6, 1, (206, 44, 54))
    # neus 2x4x2 op (24,0)
    vak(d, 24, 0, 8, 6, maal(huid, 0.88))

    # ---- helm 8x9x8 op (32,0) ----
    if s.get("helm"):
        h = s["helm"]
        vak(d, 40, 0, 8, 8, h)
        vak(d, 32, 8, 32, 9, h)
        vak(d, 32, 8, 32, 1, maal(h, 1.25))
        vak(d, 41, 11, 6, 6, (0, 0, 0, 0))                      # open aan de voorkant
        vak(d, 43, 9, 2, 1, hemd)

    # ---- lijf 8x12x4 op (0,20) ----
    vak(d, 4, 20, 16, 4, hemd)
    vak(d, 0, 24, 24, 12, hemd)
    vak(d, 4, 33, 8, 1, maal(hemd, 0.5))
    # ---- jas 8x18x4 op (0,38): voorkant (4,42) ----
    vak(d, 4, 38, 8, 4, jas)
    vak(d, 0, 42, 24, 18, jas)
    vak(d, 7, 42, 2, 18, (0, 0, 0, 0))                          # jas hangt open
    vak(d, 6, 42, 1, 18, maal(jas, 0.7))
    vak(d, 9, 42, 1, 18, maal(jas, 0.7))
    vak(d, 0, 59, 24, 1, maal(jas, 0.7))
    vak(d, 0, 51, 24, 1, maal(jas, 0.55))                       # riem
    vak(d, 7, 51, 2, 1, (220, 180, 60))
    if sid == "tovenaar":
        for x, y in ((5, 45), (10, 48), (5, 55), (11, 56), (14, 46), (17, 53), (21, 47), (1, 50)):
            d.point((x, y), fill=(250, 214, 90))
    if sid == "genezer":
        vak(d, 15, 47, 6, 2, (206, 40, 50))
        vak(d, 17, 45, 2, 6, (206, 40, 50))
        vak(d, 4, 45, 3, 1, (206, 40, 50))
        vak(d, 5, 44, 1, 3, (206, 40, 50))
    if sid == "nar":
        for y in range(42, 60):
            for x in range(0, 24):
                if img.getpixel((x, y))[3] and ((x // 2) + (y // 3)) % 2:
                    d.point((x, y), fill=(48, 92, 176))
    if sid == "burgemeester":
        vak(d, 5, 44, 1, 4, (240, 200, 60))
        vak(d, 10, 44, 1, 4, (240, 200, 60))
        vak(d, 5, 48, 2, 1, (240, 200, 60))
        vak(d, 9, 48, 2, 1, (240, 200, 60))
    if s["wapen"] == "schild":
        for y in range(43, 51, 2):                              # maliënkolder
            for x in range(0, 24, 2):
                if img.getpixel((x, y))[3]:
                    d.point((x, y), fill=maal(jas, 1.25))

    # ---- arm 4x12x4 op (32,20) en been op (48,20) ----
    vak(d, 36, 20, 4, 4, jas)
    vak(d, 40, 20, 4, 4, huid)
    vak(d, 32, 24, 16, 12, jas)
    vak(d, 32, 32, 16, 1, maal(jas, 0.6))
    vak(d, 32, 33, 16, 3, huid)
    vak(d, 52, 20, 4, 4, broek)
    vak(d, 56, 20, 4, 4, (40, 32, 28))
    vak(d, 48, 24, 16, 12, broek)
    vak(d, 48, 32, 16, 4, (46, 36, 30))

    # ---- muts of strohoed ----
    if s.get("muts"):
        m = s["muts"]
        vak(d, 64, 0, 48, 13, maal(m, 0.8))
        vak(d, 64, 14, 32, 12, m)
        vak(d, 64, 24, 32, 2, hemd)
        vak(d, 96, 14, 16, 8, maal(m, 1.1))
        vak(d, 112, 14, 8, 5, (250, 214, 90) if sid != "genezer" else (206, 40, 50))
    if s.get("hoed"):
        vak(d, 64, 0, 56, 15, (214, 180, 92))
        vak(d, 64, 15, 32, 11, (226, 194, 106))
        vak(d, 64, 25, 32, 1, (120, 60, 40))

    # ---- wapens (vanaf y=28 op de rechterhelft) ----
    hout, ijzer = (112, 80, 48), (206, 210, 216)
    w = s["wapen"]
    if w == "bijl":
        vak(d, 64, 28, 34, 17, hout)
        vak(d, 98, 28, 12, 13, ijzer)
        if sid == "burgemeester":
            vak(d, 98, 28, 12, 13, (244, 206, 70))
        if sid == "reus":
            vak(d, 98, 28, 12, 13, (120, 124, 130))
    elif w == "kruisboog":
        vak(d, 64, 28, 26, 13, hout)
        vak(d, 92, 28, 30, 3, maal(hout, 0.75))
    elif w == "staf":
        vak(d, 64, 28, 4, 27, hout)
        vak(d, 70, 28, 12, 7, (190, 90, 250) if sid == "tovenaar" else (110, 240, 130))
    elif w == "hooivork":
        vak(d, 64, 28, 34, 17, hout)
        vak(d, 98, 28, 12, 2, ijzer)
        vak(d, 98, 32, 12, 6, ijzer)
    elif w == "schild":
        vak(d, 64, 28, 26, 14, ijzer)
        vak(d, 92, 28, 4, 5, (200, 160, 60))
        kleur = (60, 56, 58) if rijk else (56, 96, 180)
        vak(d, 64, 44, 22, 15, kleur)
        rand = (200, 60, 60) if rijk else (240, 220, 120)
        d.rectangle([65, 45, 74, 58], outline=rand)
        if rijk:                                                # een pillager-gezicht op het schild
            vak(d, 67, 48, 6, 7, GRIJS)
            vak(d, 67, 50, 6, 1, (40, 44, 48))
            vak(d, 69, 51, 2, 5, maal(GRIJS, 0.7))
        else:                                                   # een korenaar
            vak(d, 69, 48, 2, 8, rand)
            vak(d, 67, 50, 6, 1, rand)

    ruis(img, random.Random(sid))
    return img


# ============================================================
#  DE KONINGSMANTEL (zo word JIJ een pillager)
# ============================================================
def maak_mantel():
    f_been = [0, 12, 0]
    bones = [
        {"name": "body", "pivot": [0, 24, 0], "cubes": [
            doos([-4, 12, -2], [8, 12, 4], [0, 20], 0.6),
            doos([-6, 3, 3.1], [12, 20, 1], [64, 0]),            # de rode cape
            doos([-6, 21.5, -3], [12, 3, 7], [64, 24], 0.2),     # witte bontkraag
        ]},
        {"name": "head", "parent": "body", "pivot": [0, 24, 0], "cubes": [
            doos([-4, 24, -4], [8, 8, 8], [0, 0], 0.75),
            doos([-1, 23, -6.6], [2, 4, 2], [24, 0]),
            doos([-4, 30.5, -4], [8, 5, 8], [32, 0], 1.1),       # de kroon
        ]},
        {"name": "rightarm", "parent": "body", "pivot": [-5, 22, 0],
         "cubes": [doos([-8, 12, -2], [4, 12, 4], [32, 20], 0.55)]},
        {"name": "leftarm", "parent": "body", "pivot": [5, 22, 0],
         "cubes": [doos([4, 12, -2], [4, 12, 4], [32, 20], 0.55, True)]},
        {"name": "rightleg", "parent": "body", "pivot": [-1.9] + f_been[1:],
         "cubes": [doos([-3.9, 0, -2], [4, 12, 4], [48, 20], 0.5)]},
        {"name": "leftleg", "parent": "body", "pivot": [1.9] + f_been[1:],
         "cubes": [doos([-0.1, 0, -2], [4, 12, 4], [48, 20], 0.5, True)]},
    ]
    schrijf("RP/models/entity/pk_mantel.geo.json", geo("geometry.pk_mantel", 128, 64, bones))
    schrijf("RP/attachables/mantel.json", {"format_version": "1.10.0", "minecraft:attachable": {"description": {
        "identifier": "pk:mantel",
        "materials": {"default": "entity_alphatest"},
        "textures": {"default": "textures/entity/pk_mantel"},
        "geometry": {"default": "geometry.pk_mantel"},
        "render_controllers": ["controller.render.default"],
    }}})

    img = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    goud, rood, bont = (246, 204, 64), (164, 28, 36), (238, 236, 230)
    haar = (52, 56, 60)
    vak(d, 8, 0, 8, 8, haar)
    vak(d, 16, 0, 8, 8, maal(GRIJS, 0.8))
    vak(d, 0, 8, 32, 8, GRIJS)
    vak(d, 0, 8, 8, 3, haar)
    vak(d, 16, 8, 16, 3, haar)
    vak(d, 8, 8, 8, 2, haar)
    vak(d, 9, 11, 6, 1, (44, 48, 52))
    vak(d, 9, 12, 2, 1, (240, 240, 240))
    vak(d, 13, 12, 2, 1, (240, 240, 240))
    d.point((10, 12), fill=(60, 140, 90))
    d.point((13, 12), fill=(60, 140, 90))
    vak(d, 10, 15, 4, 1, maal(GRIJS, 0.6))
    vak(d, 24, 0, 8, 6, maal(GRIJS, 0.88))
    # kroon 8x5x8 op (32,0): zijkanten vanaf y=8, met punten en edelstenen
    for x in range(32, 64):
        top = 8 if (x - 32) % 4 in (1, 2) else 10
        vak(d, x, top, 1, 13 - top, goud)
    for i, x in enumerate(range(33, 64, 4)):
        vak(d, x, 11, 2, 1, [(210, 40, 60), (60, 200, 110), (70, 130, 240)][i % 3])
    # lijf, armen, benen
    vak(d, 4, 20, 16, 4, rood)
    vak(d, 0, 24, 24, 12, (70, 40, 90))
    vak(d, 7, 24, 2, 12, goud)
    vak(d, 0, 33, 24, 1, (60, 40, 30))
    vak(d, 7, 33, 2, 1, (210, 40, 60))
    vak(d, 36, 20, 4, 4, rood)
    vak(d, 40, 20, 4, 4, GRIJS)
    vak(d, 32, 24, 16, 12, rood)
    vak(d, 32, 31, 16, 2, bont)
    vak(d, 32, 33, 16, 3, GRIJS)
    vak(d, 52, 20, 8, 4, (46, 36, 30))
    vak(d, 48, 24, 16, 12, (48, 42, 60))
    vak(d, 48, 31, 16, 5, (60, 40, 30))
    vak(d, 48, 31, 16, 1, goud)
    # cape 12x20x1 op (64,0) en kraag 12x3x7 op (64,24)
    vak(d, 64, 0, 26, 21, rood)
    vak(d, 64, 19, 26, 2, bont)
    for x, y in ((69, 19), (74, 20), (80, 19), (86, 20)):
        d.point((x, y), fill=(40, 40, 40))
    vak(d, 64, 24, 38, 10, bont)
    for x, y in ((73, 26), (80, 29), (68, 32), (77, 33), (90, 32), (97, 33)):
        d.point((x, y), fill=(40, 40, 40))
    ruis(img, random.Random("mantel"), 0.04)
    bewaar(img, "RP/textures/entity/pk_mantel.png")


# ============================================================
#  DE SPULLEN VAN DE KONING
# ============================================================
def pixels(regels, kleuren):
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y, r in enumerate(regels):
        for x, c in enumerate(r):
            if c in kleuren:
                img.putpixel((x, y), kleuren[c] + (255,))
    return img


def maak_items():
    k = {"g": (246, 204, 64), "G": (190, 140, 30), "r": (206, 40, 56), "R": (140, 22, 34), "e": (60, 214, 120),
         "h": (112, 80, 48), "H": (78, 54, 32), "i": (214, 218, 224), "I": (150, 156, 166), "w": (238, 236, 230)}
    scepter = pixels([
        "...........ee...",
        "..........eeee..",
        ".........geeeeg.",
        ".........geeeeg.",
        ".........gGeeGg.",
        "..........gggg..",
        ".........gGg....",
        "........gGg.....",
        ".......rRr......",
        "......gGg.......",
        ".....gGg........",
        "....gGg.........",
        "...rRr..........",
        "..gGg...........",
        ".ggg............",
        ".gg.............",
    ], k)
    bijl = pixels([
        "......iii.......",
        ".....iiiiig.....",
        "....iiiiiIgg....",
        "...iiiiiIIrgg...",
        "...iiiiIIgrrgi..",
        "...iiiIIg.ghiii.",
        "....iII...hHiii.",
        ".....I...hHiiii.",
        "........hH.iiI..",
        ".......hH...I...",
        "......hH........",
        ".....hH.........",
        "....gG..........",
        "...hH...........",
        "..gG............",
        ".gg.............",
    ], k)
    mantel = pixels([
        "....g..gg..g....",
        "....gg.gg.gg....",
        "....grgeegrg....",
        "....gggggggg....",
        "..wwwwwwwwwwww..",
        ".wwwwwwwwwwwwww.",
        ".rrrwwwwwwwwrrr.",
        ".rrrrrggggrrrrr.",
        ".rrRrrrrrrrrRrr.",
        ".rrRrrrrrrrrRrr.",
        ".ww.rrrrrrrr.ww.",
        "....rrRrrRrr....",
        "....rrRrrRrr....",
        "...rrrRrrRrrr...",
        "...wwwwwwwwww...",
        "...wwwwwwwwww...",
    ], k)
    for naam, img in (("scepter", scepter), ("bijl", bijl), ("mantel", mantel)):
        bewaar(img, "RP/textures/items/pk_%s.png" % naam)
    schrijf("RP/textures/item_texture.json", {
        "resource_pack_name": "pillager_koning", "texture_name": "atlas.items",
        "texture_data": {"pk_" + n: {"textures": "textures/items/pk_" + n} for n in ("scepter", "bijl", "mantel")}})

    def item(naam, extra, categorie="equipment"):
        comp = {"minecraft:max_stack_size": 1, "minecraft:icon": {"texture": "pk_" + naam},
                "minecraft:display_name": {"value": "item.pk:%s.name" % naam}}
        comp.update(extra)
        schrijf("BP/items/%s.json" % naam, {"format_version": "1.20.50", "minecraft:item": {
            "description": {"identifier": "pk:" + naam, "menu_category": {"category": categorie}},
            "components": comp}})

    item("scepter", {"minecraft:hand_equipped": True, "minecraft:glint": True}, "items")
    item("bijl", {"minecraft:hand_equipped": True, "minecraft:damage": 14,
                  "minecraft:enchantable": {"slot": "axe", "value": 15}})
    item("mantel", {"minecraft:hand_equipped": False,
                    "minecraft:wearable": {"slot": "slot.armor.chest", "protection": 8}})


# ============================================================
#  DE REST
# ============================================================
FUNCTIES = {
    "koning": ("kit", "Geeft je de spullen van de koning (mantel, scepter en bijl)."),
    "koning_kasteel": ("kasteel", "Brengt je naar je kasteel."),
    "koning_bouw": ("bouw", "Bouwt het kasteel opnieuw, op de plek waar jij staat."),
    "koning_aanval": ("aanval", "Trek meteen met je leger naar het dorp."),
    "koning_verdedig": ("verdedig", "Het dorp valt meteen je kasteel aan."),
    "koning_test": ("test", "Zelftest: zegt in de chat wat er wel en niet werkt."),
}


def maak_rest():
    schrijf("BP/manifest.json", {
        "format_version": 2,
        "header": {"name": "Pillager Koning Behavior Pack",
                   "description": "Jij bent de koning van de pillagers! Met een kasteel, een leger, enchanters, een dorp om tegen te vechten en een wetboek waarin jij alle regels maakt.",
                   "uuid": BP_KOP, "version": VERSIE, "min_engine_version": ENGINE},
        "modules": [{"type": "data", "uuid": BP_DATA, "version": VERSIE},
                    {"type": "script", "uuid": BP_SCRIPT, "version": VERSIE, "language": "javascript",
                     "entry": "scripts/main.js"}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.0.0"},
                         {"module_name": "@minecraft/server-ui", "version": "2.0.0"},
                         {"uuid": RP_KOP, "version": VERSIE}]})
    schrijf("RP/manifest.json", {
        "format_version": 2,
        "header": {"name": "Pillager Koning Resource Pack",
                   "description": "Hoe de pillagers, de dorpelingen en jouw koningsmantel eruitzien.",
                   "uuid": RP_KOP, "version": VERSIE, "min_engine_version": ENGINE},
        "modules": [{"type": "resources", "uuid": RP_RES, "version": VERSIE}]})
    schrijf("BP/loot_tables/empty.json", {"pools": []})
    for naam, (score, uitleg) in FUNCTIES.items():
        schrijf("BP/functions/%s.mcfunction" % naam,
                "# %s\nscoreboard objectives add pk_cmd dummy\nscoreboard players set %s pk_cmd 1\n" % (uitleg, score))

    regels = ["pack.name=Pillager Koning",
              "item.pk:scepter.name=Koningsscepter",
              "item.pk:bijl.name=Koningsbijl",
              "item.pk:mantel.name=Koningsmantel"]
    for sid, s in SOORTEN.items():
        regels.append("entity.pk:%s.name=%s" % (sid, s["naam"]))
        regels.append("item.spawn_egg.entity.pk:%s.name=%s" % (sid, s["naam"]))
    for taal in ("nl_NL", "en_US"):
        schrijf("RP/texts/%s.lang" % taal, "\n".join(regels) + "\n")
    schrijf("RP/texts/languages.json", ["en_US", "nl_NL"])


def maak_icoon():
    """Het pillager-gezicht met een kroon, 128x128."""
    klein = Image.new("RGBA", (32, 32), (58, 40, 78, 255))
    d = ImageDraw.Draw(klein)
    for y in range(32):
        d.line([0, y, 31, y], fill=maal((92, 58, 120), 1 - y / 60))
    goud = (246, 204, 64)
    vak(d, 9, 10, 14, 19, GRIJS)
    vak(d, 9, 10, 14, 3, (52, 56, 60))
    vak(d, 10, 16, 12, 2, (44, 48, 52))
    vak(d, 11, 18, 4, 2, (240, 240, 240))
    vak(d, 17, 18, 4, 2, (240, 240, 240))
    vak(d, 13, 18, 2, 2, (60, 140, 90))
    vak(d, 17, 18, 2, 2, (60, 140, 90))
    vak(d, 14, 19, 4, 7, maal(GRIJS, 0.8))
    vak(d, 12, 27, 8, 1, maal(GRIJS, 0.5))
    vak(d, 8, 7, 16, 4, goud)
    for x in (8, 13, 17, 22):
        vak(d, x, 3, 2, 4, goud)
    for x, c in ((10, (210, 40, 60)), (15, (60, 200, 110)), (20, (70, 130, 240))):
        vak(d, x, 8, 2, 2, c)
    groot = klein.resize((128, 128), Image.NEAREST)
    bewaar(groot, "BP/pack_icon.png")
    bewaar(groot, "RP/pack_icon.png")


def main():
    modellen = {}
    for sid, s in SOORTEN.items():
        maak_entity(sid, s)
        bewaar(teken_volk(sid, s), "RP/textures/entity/pk_%s.png" % sid)
        modellen[model_naam(s)] = maak_model(s)
    for naam, bones in modellen.items():
        schrijf("RP/models/entity/pk_%s.geo.json" % naam, geo("geometry.pk_" + naam, 128, 64, bones))
    maak_animaties()
    maak_mantel()
    maak_items()
    maak_rest()
    maak_icoon()
    print("Klaar: %d soorten, %d modellen" % (len(SOORTEN), len(modellen)))


if __name__ == "__main__":
    main()
