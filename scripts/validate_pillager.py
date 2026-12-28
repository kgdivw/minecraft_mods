"""Controleert de mod "Pillager Koning" zonder Minecraft (pip install esprima)."""

import glob
import json
import os
import re
import sys

import esprima

BASE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MOD = os.path.join(BASE, "pillager_koning")
fouten = []


def eis(ok, tekst):
    print(("ok    " if ok else "FOUT  ") + tekst)
    if not ok:
        fouten.append(tekst)


def lees(pad):
    with open(os.path.join(MOD, pad), encoding="utf-8") as f:
        return f.read()


def uuids(mod):
    uit = []
    for m in glob.glob(os.path.join(mod, "?P", "manifest.json")):
        d = json.load(open(m, encoding="utf-8"))
        uit += [d["header"]["uuid"]] + [x["uuid"] for x in d["modules"]]
    return uit


def main():
    n = 0
    for pad in glob.glob(os.path.join(MOD, "**", "*.json"), recursive=True):
        json.load(open(pad, encoding="utf-8"))
        n += 1
    eis(n > 30, "%d json-bestanden lezen foutloos" % n)

    js = {}
    for naam in ("bouwer", "kasteel", "dorp", "volk", "wetten", "main"):
        js[naam] = lees("BP/scripts/%s.js" % naam)
        esprima.parseModule(js[naam])
    eis(True, "alle javascript leest foutloos")
    for naam, s in js.items():
        for namen, uit in re.findall(r'import \{(.*?)\} from "\./(\w+)\.js"', s):
            for w in namen.split(","):
                eis(re.search(r"export (function|const) %s\b" % w.strip(), js[uit]) is not None,
                    "%s.js haalt %s uit %s.js" % (naam, w.strip(), uit))

    palet = set(re.findall(r"^    (\w+): \[", js["bouwer"], re.M))
    for naam in ("kasteel", "dorp"):
        for aanroep in re.findall(r"\b(?:vul|zet|muren)\((.*?)\);", js[naam]):
            for w in re.findall(r'"([a-z]{2,})"', aanroep):
                eis(w in palet, "blok %s (%s.js) staat in het palet" % (w, naam)) if w not in palet else None
        for regels in re.findall(r"bord(?:Muur|Grond)\([^\[]*\[(.*?)\]\)", js[naam]):
            kaal = [re.sub("§.", "", r) for r in re.findall(r'"(.*?)"', regels)]
            if len(kaal) > 4 or max(map(len, kaal)) > 15:
                eis(False, "bord past niet: %s" % kaal)
    eis(True, "blokken en borden bekeken")

    volk = set(re.findall(r"^    (\w+): \{", js["volk"], re.M)) | set(re.findall(r'^    (\w+): "', js["volk"], re.M))
    gemaakt = {os.path.basename(p)[:-5] for p in glob.glob(os.path.join(MOD, "BP", "entities", "*.json"))}
    eis(volk == gemaakt, "volk.js en de entities kloppen met elkaar (%d soorten)" % len(gemaakt))
    lang = lees("RP/texts/nl_NL.lang")
    modellen = {}
    for p in glob.glob(os.path.join(MOD, "RP", "models", "entity", "*.json")):
        g = json.load(open(p, encoding="utf-8"))["minecraft:geometry"][0]
        modellen[g["description"]["identifier"]] = {b["name"] for b in g["bones"]}
    animaties = json.loads(lees("RP/animations/pk.animation.json"))["animations"]
    for s in sorted(gemaakt):
        c = json.loads(lees("RP/entity/%s.entity.json" % s))["minecraft:client_entity"]["description"]
        e = json.loads(lees("BP/entities/%s.json" % s))["minecraft:entity"]
        geo = c["geometry"]["default"]
        ok = c["identifier"] == e["description"]["identifier"] and geo in modellen \
            and os.path.exists(os.path.join(MOD, "RP", c["textures"]["default"] + ".png")) \
            and "entity.pk:%s.name=" % s in lang
        for a in c["animations"].values():
            ok = ok and a in animaties and set(animaties[a]["bones"]) <= modellen.get(geo, set())
        for ev in e["events"].values():
            for doe in ev.values():
                ok = ok and set(doe["component_groups"]) <= set(e["component_groups"])
        eis(ok, "pk:%s heeft model, plaatje, animaties, naam en events" % s)
    for ev in set(re.findall(r'"(pk:(?:ga|naar|word)_\w+)"', js["main"])):
        e = json.loads(lees("BP/entities/schutter.json"))["minecraft:entity"]
        eis(ev in e["events"], "event %s bestaat" % ev)

    atlas = json.loads(lees("RP/textures/item_texture.json"))["texture_data"]
    for i in ("scepter", "bijl", "mantel"):
        d = json.loads(lees("BP/items/%s.json" % i))["minecraft:item"]
        icoon = d["components"]["minecraft:icon"]["texture"]
        eis(icoon in atlas and os.path.exists(os.path.join(MOD, "RP", atlas[icoon]["textures"] + ".png"))
            and '"%s"' % d["description"]["identifier"] in js["main"], "item pk:%s klopt" % i)
    for f in glob.glob(os.path.join(MOD, "BP", "functions", "*.mcfunction")):
        score = re.search(r"players set (\w+) pk_cmd", open(f, encoding="utf-8").read()).group(1)
        eis('doe("%s"' % score in js["main"], "/function %s werkt" % os.path.basename(f)[:-11])

    eigen = uuids(MOD)
    andere = [u for m in os.listdir(BASE) if m not in ("pillager_koning", "build") for u in uuids(os.path.join(BASE, m))]
    eis(len(set(eigen)) == 5 and not set(eigen) & set(andere), "UUID's zijn uniek")
    bp = json.loads(lees("BP/manifest.json"))
    rp = json.loads(lees("RP/manifest.json"))
    eis(any(d.get("uuid") == rp["header"]["uuid"] for d in bp["dependencies"]), "gedrag vraagt om de texturen")

    print("\n%s" % ("%d PROBLEEM(EN)" % len(fouten) if fouten else "Alles ziet er goed uit."))
    sys.exit(1 if fouten else 0)


if __name__ == "__main__":
    main()
