"""Maakt alle json-bestanden en texturen van de mod "Villager Koning".

    BP/entities      acht soorten dorpelingen (vrienden) en vier soorten pillagers met hun ravager (vijand)
    BP/items         koningsmantel, scepter en koningszwaard
    RP/entity        hoe ze eruitzien
    RP/models        het villager-model (met neus en jas), de wapens en de koningsmantel
    RP/animations    lopen, slaan, richten, buigen en dansen
    RP/textures      alle plaatjes

De spelregels zelf (javascript) staan in BP/scripts en worden met de hand geschreven.
Draaien:  python scripts/generate_villager_mod.py
"""

import json
import os
import random

from PIL import Image, ImageDraw

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "villager_koning")

BP_KOP = "7a69a05f-96e4-4bed-82c8-2e952feb5073"
BP_DATA = "11c70d2c-4fce-489c-8351-487e1d55440a"
BP_SCRIPT = "120cf372-ba1b-4f7c-a91b-1f5187601d72"
RP_KOP = "5070afc0-e816-446e-8ef3-f8ab9ffbc584"
RP_RES = "7b48e610-17b6-4410-84ee-ed36bbfc96cd"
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
    "boer": dict(naam="Boer", rijk=True, wapen="hooivork", hp=28, slag=5, snel=0.33,
                 huid=HUID, jas=(112, 82, 52), hemd=(86, 62, 40), broek=(70, 52, 36), haar=(196, 164, 82), hoed=True),
    "boogschutter": dict(naam="Boogschutter", rijk=True, wapen="kruisboog", hp=28, slag=4, snel=0.32, schiet=True,
                         huid=HUID, jas=(60, 104, 54), hemd=(112, 82, 52), broek=(66, 60, 44), haar=(80, 54, 34)),
    "ridder": dict(naam="Dorpsridder", rijk=True, wapen="schild", hp=50, slag=7, snel=0.31, helm=(196, 200, 208),
                   huid=HUID, jas=(176, 180, 190), hemd=(52, 92, 176), broek=(96, 98, 108), haar=(80, 54, 34)),
    "smid": dict(naam="Smid", rijk=True, wapen="hamer", hp=40, slag=9, snel=0.31,
                 huid=HUID, jas=(58, 54, 56), hemd=(150, 78, 44), broek=(66, 56, 50), haar=(44, 34, 30)),
    "bibliothecaris": dict(naam="Bibliothecaris", rijk=True, wapen="staf", hp=30, slag=3, snel=0.3, muts=(168, 40, 48),
                           huid=HUID, jas=(232, 226, 212), hemd=(214, 176, 62), broek=(110, 90, 70), haar=(220, 220, 224)),
    "genezer": dict(naam="Genezer", rijk=True, wapen="staf", hp=30, slag=2, snel=0.3, muts=(226, 226, 230),
                    huid=HUID, jas=(124, 62, 150), hemd=(226, 226, 230), broek=(84, 48, 100), haar=(120, 84, 52)),
    "golem": dict(naam="IJzeren Golem", rijk=True, wapen="golem", hp=120, slag=13, snel=0.27,
                  jas=(206, 200, 190), hemd=(52, 140, 74)),
    "nar": dict(naam="Hofnar", rijk=True, wapen="geen", hp=24, slag=2, snel=0.38, muts=(206, 44, 54),
                huid=HUID, jas=(206, 44, 54), hemd=(240, 200, 60), broek=(48, 92, 176), haar=(80, 54, 34)),
    # ---- de pillagers ----
    "bijlvechter": dict(naam="Bijlvechter", rijk=False, wapen="bijl", hp=16, slag=2, snel=0.28,
                        huid=GRIJS, jas=(38, 44, 50), hemd=(70, 84, 88), broek=(36, 34, 38), haar=(44, 48, 52)),
    "schutter": dict(naam="Pillager", rijk=False, wapen="kruisboog", hp=18, slag=2, snel=0.27, schiet=True,
                     huid=GRIJS, jas=(74, 60, 52), hemd=(92, 40, 44), broek=(50, 58, 74), haar=(60, 62, 66)),
    "wachter": dict(naam="Pillager-Wachter", rijk=False, wapen="schild", hp=32, slag=5, snel=0.27, helm=(92, 96, 106),
                    huid=GRIJS, jas=(92, 98, 108), hemd=(140, 30, 36), broek=(60, 62, 70), haar=(60, 62, 66)),
    "pillagerkoning": dict(naam="De Pillager Koning", rijk=False, wapen="bijl", hp=130, slag=9, snel=0.25, schaal=1.6, kroon=True,
                           huid=GRIJS, jas=(140, 24, 34), hemd=(70, 40, 90), broek=(30, 30, 40), haar=(44, 48, 52)),
    "beest": dict(naam="Ravager", rijk=False, wapen="beest", hp=100, slag=10, snel=0.25,
                  jas=(112, 110, 106), hemd=(140, 30, 36)),
}

VIJAND_VAN_RIJK = ["vk_rovers", "monster"]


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
            "filters": {"all_of": [familie(fam), familie("vk_rijk" if families is not ROVER_DOEL else "vk_rovers", anders=True)]},
            "max_dist": afstand,
        })
    return {
        "priority": 2,
        "must_see": False,
        "reselect_targets": True,
        "within_radius": float(afstand),
        "entity_types": doelen,
    }


ROVER_DOEL = ["player", "vk_rijk"]


def maak_entity(sid, s):
    ident = "vk:" + sid
    rijk = s["rijk"]
    eigen = "vk_rijk" if rijk else "vk_rovers"
    schaal = s.get("schaal", 1.0)

    comp = {
        "minecraft:type_family": {"family": [eigen, "vk_" + sid, "mob"] + (["villager"] if rijk else ["illager"])},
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
    if s["wapen"] == "beest":
        comp["minecraft:collision_box"] = {"width": 1.6, "height": 2.1}
        comp["minecraft:knockback_resistance"] = {"value": 0.8}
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
            "on_interact": {"filters": familie("player"), "event": "vk:praat", "target": "self"},
            "interact_text": "Praten",
        }]}
        comp["minecraft:tameable"] = {"probability": 0.0, "tame_items": ["minecraft:barrier"]}
        groepen = {
            "vk:gepraat": {},
            # vrede: alleen monsters. strijd: ook pillagers die ver weg staan.
            "vk:vrede": {"minecraft:behavior.nearest_attackable_target": doelwit(VIJAND_VAN_RIJK, 20)},
            "vk:strijd": {"minecraft:behavior.nearest_attackable_target":
                          doelwit(VIJAND_VAN_RIJK + ["illager"], 32)},
            "vk:volgen": {"minecraft:behavior.follow_owner": {
                "priority": 5, "speed_multiplier": 1.3, "start_distance": 7, "stop_distance": 3}},
            "vk:wachten": {"minecraft:movement": {"value": 0.0}},
            "vk:soldaat": {"minecraft:persistent": {}},
        }
        events = {
            "minecraft:entity_spawned": {"add": {"component_groups": ["vk:strijd"]}},
            "vk:praat": {"add": {"component_groups": ["vk:gepraat"]}},
            "vk:naar_vrede": {"remove": {"component_groups": ["vk:strijd"]}, "add": {"component_groups": ["vk:vrede"]}},
            "vk:naar_strijd": {"remove": {"component_groups": ["vk:vrede"]}, "add": {"component_groups": ["vk:strijd"]}},
            "vk:ga_volgen": {"remove": {"component_groups": ["vk:wachten"]}, "add": {"component_groups": ["vk:volgen"]}},
            "vk:ga_wachten": {"remove": {"component_groups": ["vk:volgen"]}, "add": {"component_groups": ["vk:wachten"]}},
            "vk:ga_vrij": {"remove": {"component_groups": ["vk:volgen", "vk:wachten"]}},
            "vk:word_soldaat": {"add": {"component_groups": ["vk:soldaat"]}},
        }
    else:
        comp["minecraft:persistent"] = {}
        comp["minecraft:behavior.hurt_by_target"] = {"priority": 1}
        comp["minecraft:behavior.nearest_attackable_target"] = doelwit(ROVER_DOEL, 48)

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
        "lopen": "animation.vk.lopen",
        "kijken": "animation.vk.kijken",
        "slaan": {"golem": "animation.vk.golemslaan", "beest": "animation.vk.beestslaan"}.get(s["wapen"], "animation.vk.slaan"),
        "richten": "animation.vk.richten",
        "buigen": "animation.vk.buigen",
        "dansen": "animation.vk.dansen",
    }
    afspelen = ["lopen", "kijken", "slaan"]
    if s.get("schiet"):
        afspelen.append({"richten": "query.has_target"})
    schrijf("RP/entity/%s.entity.json" % sid, {
        "format_version": "1.10.0",
        "minecraft:client_entity": {"description": {
            "identifier": ident,
            "materials": {"default": "entity_alphatest"},
            "textures": {"default": "textures/entity/vk_" + sid},
            "geometry": {"default": "geometry.vk_" + model_naam(s)},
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
        + ("_hoed" if s.get("hoed") else "") + ("_kroon" if s.get("kroon") else "")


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
    "hamer": [doos([-6.5, 11.5, -10], [1, 1, 14], [64, 28]),
              doos([-8, 9.5, -13], [4, 5, 4], [98, 28])],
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
    """De golem van jouw dorp: van ijzer, met een strohoed en een groene sjerp."""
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


def maak_beest():
    """De ravager. Zijn voorpoten heten "arm", dan werken de gewone animaties."""
    return [
        {"name": "heel", "pivot": [0, 0, 0]},
        {"name": "boven", "parent": "heel", "pivot": [0, 12, 0]},
        {"name": "body", "parent": "boven", "pivot": [0, 18, 0],
         "cubes": [doos([-7, 11, -9], [14, 14, 22], [0, 0])]},
        {"name": "head", "parent": "boven", "pivot": [0, 19, -9],
         "cubes": [doos([-6, 11, -20], [12, 14, 11], [74, 0]), doos([-1.5, 12, -22], [3, 6, 2], [74, 26]),
                   doos([-8, 21, -17], [2, 8, 2], [86, 26]), doos([6, 21, -17], [2, 8, 2], [86, 26], 0, True)]},
        {"name": "rightArm", "parent": "heel", "pivot": [-4.5, 12, -5.5],
         "cubes": [doos([-7, 0, -8], [5, 12, 5], [0, 38])]},
        {"name": "leftArm", "parent": "heel", "pivot": [4.5, 12, -5.5],
         "cubes": [doos([2, 0, -8], [5, 12, 5], [0, 38], 0, True)]},
        {"name": "rightLeg", "parent": "heel", "pivot": [-4.5, 12, 9.5],
         "cubes": [doos([-7, 0, 7], [5, 12, 5], [0, 38])]},
        {"name": "leftLeg", "parent": "heel", "pivot": [4.5, 12, 9.5],
         "cubes": [doos([2, 0, 7], [5, 12, 5], [0, 38], 0, True)]},
    ]


def maak_model(s):
    if s["wapen"] == "beest":
        return maak_beest()
    if s["wapen"] == "golem":
        return maak_golem()
    hoofd = [doos([-4, 24, -4], [8, 10, 8], [0, 0]),
             doos([-1, 23, -6], [2, 4, 2], [24, 0])]
    if s.get("helm"):
        hoofd.append(doos([-4, 25.5, -4], [8, 9, 8], [32, 0], 0.6))
    if s.get("kroon"):
        hoofd.append(doos([-4, 32, -4], [8, 5, 8], [32, 0], 0.6))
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
    schrijf("RP/animations/vk.animation.json", {"format_version": "1.8.0", "animations": {
        "animation.vk.lopen": {"loop": True, "bones": {
            "rightLeg": {"rotation": [zwaai % 60, 0, 0]},
            "leftLeg": {"rotation": [zwaai % -60, 0, 0]},
            "rightArm": {"rotation": [zwaai % -35, 0, 0]},
            "leftArm": {"rotation": [zwaai % 35, 0, 0]},
        }},
        "animation.vk.kijken": {"loop": True, "bones": {
            "head": {"rotation": ["query.target_x_rotation", "query.target_y_rotation", 0]},
        }},
        "animation.vk.slaan": {"loop": True, "bones": {
            "rightArm": {"rotation": ["variable.attack_time > 0.0 ? -110 * math.sin(variable.attack_time * 180) : 0", 0, 0]},
        }},
        "animation.vk.golemslaan": {"loop": True, "bones": {
            arm: {"rotation": ["variable.attack_time > 0.0 ? -120 * math.sin(variable.attack_time * 180) : 0", 0, 0]}
            for arm in ("rightArm", "leftArm")}},
        "animation.vk.draaien": {"loop": True, "bones": {
            "zwaard": {"rotation": [0, "query.anim_time * 1080", 0]},
        }},
        "animation.vk.beestslaan": {"loop": True, "bones": {
            "head": {"rotation": ["variable.attack_time > 0.0 ? -40 * math.sin(variable.attack_time * 180) : 0", 0, 0]},
        }},
        "animation.vk.richten": {"loop": True, "bones": {
            "leftArm": {"rotation": [-75, 35, 0]},
        }},
        "animation.vk.buigen": {"loop": False, "animation_length": 2.0, "bones": {
            "boven": {"rotation": {"0.0": [0, 0, 0], "0.5": [45, 0, 0], "1.4": [45, 0, 0], "2.0": [0, 0, 0]}},
        }},
        "animation.vk.dansen": {"loop": False, "animation_length": 4.0, "bones": {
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


def teken_beest(sid, s):
    img = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    vacht, deken = s["jas"], s["hemd"]
    donker = maal(vacht, 0.62)
    # lijf 14x14x22 op (0,0): bovenkant op (22,0), zijkanten vanaf y=22
    vak(d, 22, 0, 14, 22, vacht)
    vak(d, 36, 0, 14, 22, donker)
    vak(d, 0, 22, 72, 14, vacht)
    vak(d, 0, 32, 72, 4, donker)
    vak(d, 22, 6, 14, 10, deken)                                # het zadeldek
    for x in (6, 42):
        vak(d, x, 22, 10, 8, deken)
        vak(d, x, 30, 10, 1, (220, 180, 60))
    # kop 12x14x11 op (74,0): voorkant op (85,11)
    vak(d, 85, 0, 24, 11, vacht)
    vak(d, 74, 11, 46, 14, vacht)
    vak(d, 85, 11, 12, 3, donker)
    vak(d, 86, 15, 3, 2, (230, 230, 220))
    vak(d, 93, 15, 3, 2, (230, 230, 220))
    vak(d, 88, 15, 1, 2, (190, 40, 40))
    vak(d, 93, 15, 1, 2, (190, 40, 40))
    vak(d, 86, 14, 3, 1, (50, 46, 44))
    vak(d, 93, 14, 3, 1, (50, 46, 44))
    vak(d, 86, 21, 10, 3, (60, 30, 34))                         # de bek
    for x in range(86, 96, 2):
        d.point((x, 21), fill=(236, 230, 210))
    vak(d, 74, 26, 10, 8, maal(vacht, 0.8))                     # neus
    vak(d, 86, 26, 8, 10, (206, 196, 170))                      # hoorns
    # poot 5x12x5 op (0,38)
    vak(d, 5, 38, 10, 5, donker)
    vak(d, 0, 43, 20, 12, vacht)
    vak(d, 0, 52, 20, 3, donker)
    ruis(img, random.Random(sid))
    return img


def teken_kroon(d, goud=(246, 204, 64)):
    """Kroon 8x5x8 op (32,0): zijkanten vanaf y=8, met punten en edelstenen."""
    for x in range(32, 64):
        top = 8 if (x - 32) % 4 in (1, 2) else 10
        vak(d, x, top, 1, 13 - top, goud)
    for i, x in enumerate(range(33, 64, 4)):
        vak(d, x, 11, 2, 1, [(210, 40, 60), (60, 200, 110), (70, 130, 240)][i % 3])


def teken_volk(sid, s):
    if s["wapen"] == "beest":
        return teken_beest(sid, s)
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
    vak(d, 9, 11, 6, 1, maal(huid if rijk else haar, 0.55))     # doorlopende wenkbrauw
    vak(d, 9, 12, 2, 1, (240, 240, 240))
    vak(d, 13, 12, 2, 1, (240, 240, 240))
    oog = (52, 130, 60) if rijk else (60, 140, 90)
    d.point((10, 12), fill=oog)
    d.point((13, 12), fill=oog)
    vak(d, 10, 16, 4, 1, maal(huid, 0.6))
    if s.get("kroon"):
        teken_kroon(d)
    if sid == "smid":
        vak(d, 9, 15, 6, 3, haar)                               # snor en sik
        vak(d, 24, 8, 8, 10, haar)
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
    if sid == "smid":                                           # een leren schort
        vak(d, 6, 46, 4, 14, (150, 96, 54))
    if sid == "bibliothecaris":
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
    if sid == "pillagerkoning":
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
        if sid == "pillagerkoning":
            vak(d, 98, 28, 12, 13, (244, 206, 70))
    elif w == "hamer":
        vak(d, 64, 28, 30, 15, hout)
        vak(d, 98, 28, 16, 9, (128, 132, 140))
        vak(d, 98, 32, 16, 1, maal(ijzer, 0.9))
    elif w == "kruisboog":
        vak(d, 64, 28, 26, 13, hout)
        vak(d, 92, 28, 30, 3, maal(hout, 0.75))
    elif w == "staf":
        vak(d, 64, 28, 4, 27, hout)
        vak(d, 70, 28, 12, 7, (190, 90, 250) if sid == "bibliothecaris" else (110, 240, 130))
    elif w == "hooivork":
        vak(d, 64, 28, 34, 17, hout)
        vak(d, 98, 28, 12, 2, ijzer)
        vak(d, 98, 32, 12, 6, ijzer)
    elif w == "schild":
        vak(d, 64, 28, 26, 14, ijzer)
        vak(d, 92, 28, 4, 5, (200, 160, 60))
        kleur = (52, 140, 74) if rijk else (60, 56, 58)
        vak(d, 64, 44, 22, 15, kleur)
        rand = (240, 220, 120) if rijk else (200, 60, 60)
        d.rectangle([65, 45, 74, 58], outline=rand)
        if not rijk:                                            # een pillager-gezicht op het schild
            vak(d, 67, 48, 6, 7, GRIJS)
            vak(d, 67, 50, 6, 1, (40, 44, 48))
            vak(d, 69, 51, 2, 5, maal(GRIJS, 0.7))
        else:                                                   # een korenaar
            vak(d, 69, 48, 2, 8, rand)
            vak(d, 67, 50, 6, 1, rand)

    ruis(img, random.Random(sid))
    return img


# ============================================================
#  DE KONINGSMANTEL (zo word JIJ een villager)
# ============================================================
def maak_mantel():
    f_been = [0, 12, 0]
    bones = [
        {"name": "body", "pivot": [0, 24, 0], "cubes": [
            doos([-4, 12, -2], [8, 12, 4], [0, 20], 0.6),
            doos([-6, 3, 3.1], [12, 20, 1], [64, 0]),            # de groene cape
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
    schrijf("RP/models/entity/vk_mantel.geo.json", geo("geometry.vk_mantel", 128, 64, bones))
    schrijf("RP/attachables/mantel.json", {"format_version": "1.10.0", "minecraft:attachable": {"description": {
        "identifier": "vk:mantel",
        "materials": {"default": "entity_alphatest"},
        "textures": {"default": "textures/entity/vk_mantel"},
        "geometry": {"default": "geometry.vk_mantel"},
        "render_controllers": ["controller.render.default"],
    }}})

    img = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    goud, rood, bont = (246, 204, 64), (34, 122, 62), (238, 236, 230)
    haar = maal(HUID, 0.92)
    vak(d, 8, 0, 8, 8, haar)
    vak(d, 16, 0, 8, 8, maal(HUID, 0.8))
    vak(d, 0, 8, 32, 8, HUID)
    vak(d, 0, 8, 8, 3, haar)
    vak(d, 16, 8, 16, 3, haar)
    vak(d, 8, 8, 8, 2, haar)
    vak(d, 9, 11, 6, 1, (84, 56, 36))
    vak(d, 9, 12, 2, 1, (240, 240, 240))
    vak(d, 13, 12, 2, 1, (240, 240, 240))
    d.point((10, 12), fill=(60, 140, 90))
    d.point((13, 12), fill=(60, 140, 90))
    vak(d, 10, 15, 4, 1, maal(HUID, 0.6))
    vak(d, 24, 0, 8, 6, maal(HUID, 0.88))
    teken_kroon(d)
    # lijf, armen, benen
    vak(d, 4, 20, 16, 4, rood)
    vak(d, 0, 24, 24, 12, (112, 78, 50))
    vak(d, 7, 24, 2, 12, goud)
    vak(d, 0, 33, 24, 1, (60, 40, 30))
    vak(d, 7, 33, 2, 1, (60, 214, 120))
    vak(d, 36, 20, 4, 4, rood)
    vak(d, 40, 20, 4, 4, HUID)
    vak(d, 32, 24, 16, 12, rood)
    vak(d, 32, 31, 16, 2, bont)
    vak(d, 32, 33, 16, 3, HUID)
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
    bewaar(img, "RP/textures/entity/vk_mantel.png")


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
    k = {"g": (246, 204, 64), "G": (190, 140, 30), "r": (44, 150, 78), "R": (26, 98, 52), "e": (60, 214, 120), "E": (32, 150, 84),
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
    zwaard = pixels([
        ".............eee",
        "............eEEe",
        "...........eEwe.",
        "..........eEwe..",
        ".........eEwe...",
        "........eEwe....",
        ".......eEwe.....",
        "..g...eEwe......",
        "..gg.eEwe.......",
        "...ggEwe........",
        "....ggg.........",
        "...hHggg........",
        "..hH...gg.......",
        ".gH.............",
        "ggg.............",
        ".g..............",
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
    for naam, img in (("scepter", scepter), ("zwaard", zwaard), ("mantel", mantel)):
        bewaar(img, "RP/textures/items/vk_%s.png" % naam)
    schrijf("RP/textures/item_texture.json", {
        "resource_pack_name": "villager_koning", "texture_name": "atlas.items",
        "texture_data": {"vk_" + n: {"textures": "textures/items/vk_" + n} for n in ("scepter", "zwaard", "mantel")}})

    def item(naam, extra, categorie="equipment"):
        comp = {"minecraft:max_stack_size": 1, "minecraft:icon": {"texture": "vk_" + naam},
                "minecraft:display_name": {"value": "item.vk:%s.name" % naam}}
        comp.update(extra)
        schrijf("BP/items/%s.json" % naam, {"format_version": "1.20.50", "minecraft:item": {
            "description": {"identifier": "vk:" + naam, "menu_category": {"category": categorie}},
            "components": comp}})

    item("scepter", {"minecraft:hand_equipped": True, "minecraft:glint": True}, "items")
    item("zwaard", {"minecraft:hand_equipped": True, "minecraft:damage": 14,
                    "minecraft:enchantable": {"slot": "sword", "value": 15}})
    item("mantel", {"minecraft:hand_equipped": False,
                    "minecraft:wearable": {"slot": "slot.armor.chest", "protection": 8}})


def maak_gooizwaard():
    """Het zwaard dat door de lucht draait. Het script (gooiZwaard) laat het vliegen."""
    schrijf("BP/entities/gooizwaard.json", {"format_version": "1.20.0", "minecraft:entity": {
        "description": {"identifier": "vk:gooizwaard", "is_spawnable": False, "is_summonable": True, "is_experimental": False},
        "component_groups": {},
        "components": {
            "minecraft:type_family": {"family": ["vk_ding"]},
            "minecraft:collision_box": {"width": 0.2, "height": 0.2},
            "minecraft:health": {"value": 1, "max": 1},
            "minecraft:physics": {"has_gravity": False, "has_collision": False},
            "minecraft:pushable": {"is_pushable": False, "is_pushable_by_piston": False},
            "minecraft:damage_sensor": {"triggers": [{"cause": "all", "deals_damage": False}]},
            "minecraft:loot": {"table": "loot_tables/empty.json"},
        },
        "events": {}}})
    schrijf("RP/entity/gooizwaard.entity.json", {"format_version": "1.10.0", "minecraft:client_entity": {"description": {
        "identifier": "vk:gooizwaard",
        "materials": {"default": "entity_alphatest"},
        "textures": {"default": "textures/entity/vk_gooizwaard"},
        "geometry": {"default": "geometry.vk_gooizwaard"},
        "render_controllers": ["controller.render.default"],
        "animations": {"draaien": "animation.vk.draaien"},
        "scripts": {"animate": ["draaien"]}}}})
    schrijf("RP/models/entity/vk_gooizwaard.geo.json", geo("geometry.vk_gooizwaard", 64, 32, [
        {"name": "zwaard", "pivot": [0, 1, 0], "cubes": [
            doos([-1.5, 0.5, -16], [3, 1, 18], [0, 0]),          # de kling
            doos([-4, 0, 2], [8, 2, 2], [0, 20]),
            doos([-0.5, 0.5, 4], [1, 1, 5], [44, 0]),
            doos([-1, 0, 9], [2, 2, 2], [44, 8]),
        ]}], (4, 2, 0)))
    img = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    vak(d, 0, 0, 42, 19, (60, 214, 120))
    vak(d, 19, 0, 1, 18, (190, 250, 210))                       # een glimmende streep
    vak(d, 0, 20, 20, 4, (246, 204, 64))
    vak(d, 44, 0, 12, 6, (112, 80, 48))
    vak(d, 44, 8, 8, 4, (246, 204, 64))
    ruis(img, random.Random("gooizwaard"), 0.04)
    bewaar(img, "RP/textures/entity/vk_gooizwaard.png")


# ============================================================
#  DE REST
# ============================================================
FUNCTIES = {
    "villager": ("kit", "Geeft je de spullen van de koning (mantel, scepter en zwaard)."),
    "villager_thuis": ("dorp", "Brengt je naar je dorp."),
    "villager_bouw": ("bouw", "Bouwt het dorp opnieuw, op de plek waar jij staat."),
    "villager_aanval": ("aanval", "Trek meteen met je volk naar het pillagerkamp."),
    "villager_verdedig": ("verdedig", "De pillagers vallen meteen je dorp aan."),
    "villager_test": ("test", "Zelftest: zegt in de chat wat er wel en niet werkt."),
}


def maak_rest():
    schrijf("BP/manifest.json", {
        "format_version": 2,
        "header": {"name": "Villager Koning Behavior Pack",
                   "description": "Jij bent de koning van de villagers! Met een eigen dorp en paleis, golems, ruilen, huizen bouwen, pillagers om tegen te vechten en een wetboek waarin jij alle regels maakt.",
                   "uuid": BP_KOP, "version": VERSIE, "min_engine_version": ENGINE},
        "modules": [{"type": "data", "uuid": BP_DATA, "version": VERSIE},
                    {"type": "script", "uuid": BP_SCRIPT, "version": VERSIE, "language": "javascript",
                     "entry": "scripts/main.js"}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.0.0"},
                         {"module_name": "@minecraft/server-ui", "version": "2.0.0"},
                         {"uuid": RP_KOP, "version": VERSIE}]})
    schrijf("RP/manifest.json", {
        "format_version": 2,
        "header": {"name": "Villager Koning Resource Pack",
                   "description": "Hoe de dorpelingen, de pillagers en jouw koningsmantel eruitzien.",
                   "uuid": RP_KOP, "version": VERSIE, "min_engine_version": ENGINE},
        "modules": [{"type": "resources", "uuid": RP_RES, "version": VERSIE}]})
    schrijf("BP/loot_tables/empty.json", {"pools": []})
    for naam, (score, uitleg) in FUNCTIES.items():
        schrijf("BP/functions/%s.mcfunction" % naam,
                "# %s\nscoreboard objectives add vk_cmd dummy\nscoreboard players set %s vk_cmd 1\n" % (uitleg, score))

    regels = ["pack.name=Villager Koning",
              "item.vk:scepter.name=Koningsscepter",
              "item.vk:zwaard.name=Koningszwaard",
              "item.vk:mantel.name=Koningsmantel"]
    for sid, s in SOORTEN.items():
        regels.append("entity.vk:%s.name=%s" % (sid, s["naam"]))
        regels.append("item.spawn_egg.entity.vk:%s.name=%s" % (sid, s["naam"]))
    regels.append("entity.vk:gooizwaard.name=Vliegend Koningszwaard")
    for taal in ("nl_NL", "en_US"):
        schrijf("RP/texts/%s.lang" % taal, "\n".join(regels) + "\n")
    schrijf("RP/texts/languages.json", ["en_US", "nl_NL"])


def maak_icoon():
    """Het villager-gezicht met een kroon, 128x128."""
    klein = Image.new("RGBA", (32, 32), (40, 90, 50, 255))
    d = ImageDraw.Draw(klein)
    for y in range(32):
        d.line([0, y, 31, y], fill=maal((74, 160, 88), 1 - y / 60))
    goud = (246, 204, 64)
    vak(d, 9, 10, 14, 19, HUID)
    vak(d, 10, 16, 12, 2, (84, 56, 36))
    vak(d, 11, 18, 4, 2, (240, 240, 240))
    vak(d, 17, 18, 4, 2, (240, 240, 240))
    vak(d, 13, 18, 2, 2, (60, 140, 90))
    vak(d, 17, 18, 2, 2, (60, 140, 90))
    vak(d, 14, 19, 4, 7, maal(HUID, 0.8))
    vak(d, 12, 27, 8, 1, maal(HUID, 0.5))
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
        bewaar(teken_volk(sid, s), "RP/textures/entity/vk_%s.png" % sid)
        modellen[model_naam(s)] = maak_model(s)
    for naam, bones in modellen.items():
        schrijf("RP/models/entity/vk_%s.geo.json" % naam, geo("geometry.vk_" + naam, 128, 64, bones))
    maak_animaties()
    maak_mantel()
    maak_items()
    maak_gooizwaard()
    maak_rest()
    maak_icoon()
    print("Klaar: %d soorten, %d modellen" % (len(SOORTEN), len(modellen)))


if __name__ == "__main__":
    main()
