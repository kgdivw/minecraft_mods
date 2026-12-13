import json, os, sys

MOD = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "kanon_mod")


def schrijf(pad, data):
    pad = os.path.join(MOD, pad)
    os.makedirs(os.path.dirname(pad), exist_ok=True)
    with open(pad, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, indent=4, ensure_ascii=False)
        f.write("\n")


def item(naam, stapel, glint=False):
    comp = {
        "minecraft:max_stack_size": stapel,
        "minecraft:icon": {"texture": "kanon_" + naam},
        "minecraft:display_name": {"value": "item.kanon:%s.name" % naam},
        "minecraft:use_modifiers": {"use_duration": 0.1, "movement_modifier": 1.0},
    }
    if glint:
        comp["minecraft:glint"] = True
    schrijf("BP/items/%s.json" % naam, {
        "format_version": "1.20.50",
        "minecraft:item": {
            "description": {"identifier": "kanon:" + naam,
                            "menu_category": {"category": "items"}},
            "components": comp,
        },
    })


item("kanon", 4)
item("bom", 64)
item("lanceerknop", 1, glint=True)

schrijf("BP/recipes/bom.json", {
    "format_version": "1.20.0",
    "minecraft:recipe_shapeless": {
        "description": {"identifier": "kanon:recept_bom"},
        "tags": ["crafting_table"],
        "ingredients": [{"item": "minecraft:gunpowder"}, {"item": "minecraft:iron_ingot"}],
        "result": {"item": "kanon:bom", "count": 4},
    },
})
schrijf("BP/recipes/kanon.json", {
    "format_version": "1.20.0",
    "minecraft:recipe_shaped": {
        "description": {"identifier": "kanon:recept_kanon"},
        "tags": ["crafting_table"],
        "pattern": ["III", "IGI"],
        "key": {"I": {"item": "minecraft:iron_ingot"}, "G": {"item": "minecraft:gunpowder"}},
        "result": {"item": "kanon:kanon", "count": 1},
    },
})
schrijf("BP/recipes/lanceerknop.json", {
    "format_version": "1.20.0",
    "minecraft:recipe_shapeless": {
        "description": {"identifier": "kanon:recept_lanceerknop"},
        "tags": ["crafting_table"],
        "ingredients": [{"item": "minecraft:redstone"}, {"item": "minecraft:stone_button"}],
        "result": {"item": "kanon:lanceerknop", "count": 1},
    },
})

schrijf("RP/textures/item_texture.json", {
    "resource_pack_name": "Kanon Mod",
    "texture_name": "atlas.items",
    "texture_data": {
        "kanon_" + n: {"textures": "textures/items/" + n} for n in ("kanon", "bom", "lanceerknop")
    },
})

lang = (
    "entity.kanon:kanon.name=Kanon\n"
    "entity.kanon:bom_vlieg.name=Bom\n"
    "item.spawn_egg.entity.kanon:kanon.name=Spawn Kanon\n"
    "item.kanon:kanon.name=Kanon\n"
    "item.kanon:bom.name=Bom\n"
    "item.kanon:lanceerknop.name=LANCEERKNOP\n"
)
for taal in ("nl_NL", "en_US"):
    with open(os.path.join(MOD, "RP/texts/%s.lang" % taal), "w", encoding="utf-8", newline="\n") as f:
        f.write(lang)

# ---------- RP: client entities ----------
schrijf("RP/entity/kanon.entity.json", {
    "format_version": "1.10.0",
    "minecraft:client_entity": {
        "description": {
            "identifier": "kanon:kanon",
            "materials": {"default": "entity_alphatest"},
            "textures": {"default": "textures/entity/kanon"},
            "geometry": {"default": "geometry.kanon"},
            "render_controllers": ["controller.render.kanon"],
            "spawn_egg": {"base_color": "#3A3D42", "overlay_color": "#8A5A2B"},
            "animations": {"richten": "animation.kanon.richten"},
            "scripts": {"animate": ["richten"]},
        }
    },
})
schrijf("RP/entity/bom_vlieg.entity.json", {
    "format_version": "1.10.0",
    "minecraft:client_entity": {
        "description": {
            "identifier": "kanon:bom_vlieg",
            "materials": {"default": "entity_alphatest"},
            "textures": {"default": "textures/entity/bom"},
            "geometry": {"default": "geometry.kanon_bom"},
            "render_controllers": ["controller.render.default"],
            "animations": {"draaien": "animation.kanon.bom_draaien"},
            "scripts": {"animate": ["draaien"]},
        }
    },
})

schrijf("RP/render_controllers/kanon.render_controllers.json", {
    "format_version": "1.10.0",
    "render_controllers": {
        "controller.render.kanon": {
            "geometry": "Geometry.default",
            "materials": [{"*": "Material.default"}],
            "textures": ["Texture.default"],
            "part_visibility": [
                {"*": True},
                {"bom_in_loop": "query.property('kanon:geladen')"},
            ],
        }
    },
})

# Loop omhoog = negatieve x-rotatie (zelfde als zombie-armen naar voren).
schrijf("RP/animations/kanon.animation.json", {
    "format_version": "1.8.0",
    "animations": {
        "animation.kanon.richten": {
            "loop": True,
            "bones": {
                "loop": {"rotation": ["-query.property('kanon:hoek')", 0, 0]}
            },
        },
        "animation.kanon.bom_draaien": {
            "loop": True,
            "bones": {
                "bom": {"rotation": ["query.life_time * 720", "query.life_time * 300", 0]}
            },
        },
    },
})


def kubus(origin, size, uv):
    return {"origin": origin, "size": size, "uv": uv}


schrijf("RP/models/entity/kanon.geo.json", {
    "format_version": "1.12.0",
    "minecraft:geometry": [{
        "description": {
            "identifier": "geometry.kanon",
            "texture_width": 128, "texture_height": 64,
            "visible_bounds_width": 4, "visible_bounds_height": 3,
            "visible_bounds_offset": [0, 1, 0],
        },
        "bones": [
            {"name": "kanon", "pivot": [0, 0, 0]},
            {"name": "onderstel", "parent": "kanon", "pivot": [0, 0, 0],
             "cubes": [kubus([-5, 4, -8], [10, 4, 16], [0, 0]),
                       kubus([-1, 1, 6], [2, 3, 6], [100, 24])]},
            {"name": "wielen", "parent": "kanon", "pivot": [0, 5, 0],
             "cubes": [kubus([5, 0, -5], [2, 10, 10], [56, 0]),
                       kubus([-7, 0, -5], [2, 10, 10], [56, 0]),
                       kubus([-7, 4, -1], [14, 2, 2], [84, 34])]},
            {"name": "loop", "parent": "kanon", "pivot": [0, 10, 0],
             "cubes": [kubus([-3, 7, -18], [6, 6, 24], [0, 24]),
                       kubus([-4, 6, -20], [8, 8, 2], [64, 24]),
                       kubus([-4, 6, 4], [8, 8, 3], [64, 40])]},
            {"name": "bom_in_loop", "parent": "loop", "pivot": [0, 10, 0],
             "cubes": [kubus([-2.5, 7.5, -22.5], [5, 5, 5], [88, 0])]},
        ],
    }],
})

schrijf("RP/models/entity/kanon_bom.geo.json", {
    "format_version": "1.12.0",
    "minecraft:geometry": [{
        "description": {
            "identifier": "geometry.kanon_bom",
            "texture_width": 32, "texture_height": 32,
            "visible_bounds_width": 2, "visible_bounds_height": 2,
            "visible_bounds_offset": [0, 0.5, 0],
        },
        "bones": [
            {"name": "bom", "pivot": [0, 4, 0],
             "cubes": [kubus([-4, 0, -4], [8, 8, 8], [0, 0]),
                       kubus([-1, 8, -1], [2, 3, 2], [0, 16])]},
        ],
    }],
})
print("klaar")
