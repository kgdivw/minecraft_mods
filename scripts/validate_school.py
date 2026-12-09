"""Controleert de mod "Speedrun School" zonder Minecraft.

    - alle .json-bestanden moeten echt json zijn
    - de javascript moet kloppende haakjes hebben (er staat geen node op
      deze machine, dus strippen we strings en commentaar en tellen we zelf)
    - elke blok("naam") in school.js moet in het PALET staan
    - elke bordMuur/bordGrond-kant moet bestaan
    - bordjes hebben hoogstens 4 regels en passen op een bord (15 tekens)
    - de UUID's mogen niet botsen met die van de andere mods
"""

import io
import json
import os
import re
import sys

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
MOD = os.path.join(BASE, "speedrun_school")
MAX_REGEL = 15

fouten = []
gezien = []


def zeg(ok, tekst):
    gezien.append(("ok  " if ok else "FOUT") + "  " + tekst)
    if not ok:
        fouten.append(tekst)


def json_check():
    for root, _, files in os.walk(MOD):
        for f in sorted(files):
            if f.endswith(".json"):
                pad = os.path.join(root, f)
                try:
                    json.load(io.open(pad, encoding="utf-8"))
                    zeg(True, "json leest: " + os.path.relpath(pad, BASE))
                except Exception as e:
                    zeg(False, "json kapot: %s (%s)" % (os.path.relpath(pad, BASE), e))


def strip_js(s):
    """Haalt strings, regexes en commentaar eruit, zodat haakjes tellen klopt."""
    uit = []
    i = 0
    n = len(s)
    while i < n:
        c = s[i]
        if c == "/" and i + 1 < n and s[i + 1] == "/":
            while i < n and s[i] != "\n":
                i += 1
        elif c == "/" and i + 1 < n and s[i + 1] == "*":
            i += 2
            while i + 1 < n and not (s[i] == "*" and s[i + 1] == "/"):
                i += 1
            i += 2
        elif c in "\"'`":
            quote = c
            i += 1
            while i < n:
                if s[i] == "\\":
                    i += 2
                    continue
                if s[i] == quote:
                    i += 1
                    break
                i += 1
            uit.append('""')
        else:
            uit.append(c)
            i += 1
    return "".join(uit)


def haakjes(pad):
    s = strip_js(io.open(pad, encoding="utf-8").read())
    paren = {")": "(", "]": "[", "}": "{"}
    stapel = []
    regel = 1
    for ch in s:
        if ch == "\n":
            regel += 1
        elif ch in "([{":
            stapel.append((ch, regel))
        elif ch in ")]}":
            if not stapel or stapel[-1][0] != paren[ch]:
                zeg(False, "%s: haakje '%s' klopt niet op regel %d"
                    % (os.path.basename(pad), ch, regel))
                return
            stapel.pop()
    if stapel:
        zeg(False, "%s: %d haakje(s) niet gesloten (eerste op regel %d)"
            % (os.path.basename(pad), len(stapel), stapel[0][1]))
    else:
        zeg(True, "%s: haakjes kloppen" % os.path.basename(pad))


def echte_parse(pad):
    """Als esprima er is (pip install esprima) lezen we de javascript echt in."""
    try:
        import esprima
    except ImportError:
        return
    try:
        esprima.parseModule(io.open(pad, encoding="utf-8").read())
        zeg(True, "%s: esprima leest het foutloos" % os.path.basename(pad))
    except Exception as e:
        zeg(False, "%s: javascript-fout: %s" % (os.path.basename(pad), e))


def palet_check():
    pad = os.path.join(MOD, "BP", "scripts", "school.js")
    s = io.open(pad, encoding="utf-8").read()
    palet = set(re.findall(r"^\s{4}([a-z0-9_]+): \[", s, re.M))
    zeg(len(palet) > 20, "palet heeft %d blokken" % len(palet))

    # namen die als blok gebruikt worden: vul(...,"naam"), zet(...,"naam"), blok("naam")
    gebruikt = set()
    for m in re.finditer(r'\b(?:vul|zet)\([^;]*?"([a-z0-9_]+)"', s):
        gebruikt.add(m.group(1))
    for m in re.finditer(r'blok\("([a-z0-9_]+)"', s):
        gebruikt.add(m.group(1))
    # namen die uit een variabele komen (boom(...) geeft ze door) horen er ook bij
    onbekend = sorted(n for n in gebruikt if n not in palet)
    zeg(not onbekend, "alle gebruikte blokken staan in het palet"
        + ("" if not onbekend else " (mist: %s)" % ", ".join(onbekend)))


def borden_check():
    pad = os.path.join(MOD, "BP", "scripts", "school.js")
    s = io.open(pad, encoding="utf-8").read()
    kanten = set(re.findall(r'bord(?:Muur|Grond)\([^\[]*?"([a-z])"', s))
    zeg(kanten <= set("nzwo"), "bord-kanten kloppen: %s" % sorted(kanten))

    telaang = []
    aantal = 0
    for m in re.finditer(r'bord(?:Muur|Grond)\((?=[-0-9])[^\[]*\[(.*?)\]\);', s, re.S):
        aantal += 1
        regels = re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1))
        if len(regels) > 4 and "+" not in m.group(1):
            telaang.append("%d regels: %s" % (len(regels), regels[0]))
        for r in regels:
            kaal = re.sub("(\\\\u00a7|§).", "", r)
            if len(kaal) > MAX_REGEL:
                telaang.append('"%s" (%d tekens)' % (kaal, len(kaal)))
    zeg(aantal > 20, "aantal bordjes: %d" % aantal)
    zeg(not telaang, "alle bordregels passen op een bord"
        + ("" if not telaang else "\n      - " + "\n      - ".join(telaang)))


def uuid_check():
    eigen = []
    for soort in ("BP", "RP"):
        d = json.load(io.open(os.path.join(MOD, soort, "manifest.json"), encoding="utf-8"))
        eigen.append(d["header"]["uuid"])
        for m in d["modules"]:
            eigen.append(m["uuid"])
    zeg(len(set(eigen)) == len(eigen), "eigen UUID's zijn allemaal verschillend")

    andere = set()
    for naam in sorted(os.listdir(BASE)):
        map_pad = os.path.join(BASE, naam)
        if not os.path.isdir(map_pad) or naam in ("speedrun_school", ".git", ".github", ".claude", "build", "scripts"):
            continue
        for soort in ("BP", "RP"):
            mani = os.path.join(map_pad, soort, "manifest.json")
            if os.path.exists(mani):
                d = json.load(io.open(mani, encoding="utf-8"))
                andere.add(d["header"]["uuid"])
                for m in d.get("modules", []):
                    andere.add(m["uuid"])
    botsing = sorted(set(eigen) & andere)
    zeg(not botsing, "geen UUID botst met een andere mod"
        + ("" if not botsing else " (botst: %s)" % botsing))

    # de BP moet naar de RP wijzen
    bp = json.load(io.open(os.path.join(MOD, "BP", "manifest.json"), encoding="utf-8"))
    rp = json.load(io.open(os.path.join(MOD, "RP", "manifest.json"), encoding="utf-8"))
    deps = [d.get("uuid") for d in bp.get("dependencies", [])]
    zeg(rp["header"]["uuid"] in deps, "het gedragspakket vraagt om het texturenpakket")


def functies_check():
    maps = os.path.join(MOD, "BP", "functions")
    namen = set(f[:-11] for f in os.listdir(maps) if f.endswith(".mcfunction"))
    zeg(len(namen) >= 5, "mcfunctions: %s" % ", ".join(sorted(namen)))
    # elke functie zet een score die main.js ook echt leest
    main = io.open(os.path.join(MOD, "BP", "scripts", "main.js"), encoding="utf-8").read()
    for f in sorted(namen):
        tekst = io.open(os.path.join(maps, f + ".mcfunction"), encoding="utf-8").read()
        m = re.search(r"scoreboard players set (\w+) school_cmd", tekst)
        if not m:
            zeg(False, "%s zet geen school_cmd-score" % f)
            continue
        zeg('doe("%s")' % m.group(1) in main,
            "%s -> main.js luistert naar '%s'" % (f, m.group(1)))


def losse_eindjes():
    main = io.open(os.path.join(MOD, "BP", "scripts", "main.js"), encoding="utf-8").read()
    school = io.open(os.path.join(MOD, "BP", "scripts", "school.js"), encoding="utf-8").read()
    for naam in re.findall(r"import \{([^}]*)\} from \"\./school\.js\"", main)[0].split(","):
        naam = naam.strip()
        zeg(("export function " + naam) in school or ("export const " + naam) in school,
            "school.js exporteert '%s'" % naam)
    meesters = io.open(os.path.join(MOD, "BP", "scripts", "meesters.js"), encoding="utf-8").read()
    zeg("export const MEESTERS" in meesters, "meesters.js exporteert MEESTERS")
    aantal_meesters = meesters.count("naam: \"Meester")
    plekjes = len(re.findall(r"\{ lokaal: \d", school))
    zeg(aantal_meesters == plekjes == 7, "7 meesters met uitleg en 7 plekjes in de school (%d/%d)" % (aantal_meesters, plekjes))
    ent = json.load(io.open(os.path.join(MOD, "BP", "entities", "meester.json"), encoding="utf-8"))
    events = ent["minecraft:entity"]["events"]
    for i in range(plekjes):
        zeg(("school:kleur_%d" % i) in events, "meester heeft event school:kleur_%d" % i)
    rc = json.load(io.open(os.path.join(MOD, "RP", "render_controllers", "meester.render_controllers.json"), encoding="utf-8"))
    huiden = rc["render_controllers"]["controller.render.school_meester"]["arrays"]["textures"]["Array.skins"]
    client = json.load(io.open(os.path.join(MOD, "RP", "entity", "meester.entity.json"), encoding="utf-8"))
    tex = client["minecraft:client_entity"]["description"]["textures"]
    for h in huiden:
        sleutel = h.split(".")[1]
        zeg(sleutel in tex and os.path.exists(os.path.join(MOD, "RP", tex[sleutel] + ".png")),
            "meester-skin %s bestaat" % sleutel)
    # het item dat main.js uitdeelt moet echt bestaan
    item = json.load(io.open(os.path.join(MOD, "BP", "items", "lesboek.json"), encoding="utf-8"))
    ident = item["minecraft:item"]["description"]["identifier"]
    zeg(('"' + ident + '"') in main, "main.js gebruikt het item %s" % ident)
    tex = item["minecraft:item"]["components"]["minecraft:icon"]["texture"]
    atlas = json.load(io.open(os.path.join(MOD, "RP", "textures", "item_texture.json"), encoding="utf-8"))
    zeg(tex in atlas["texture_data"], "de textuur '%s' staat in item_texture.json" % tex)
    png = os.path.join(MOD, "RP", atlas["texture_data"][tex]["textures"] + ".png")
    zeg(os.path.exists(png), "het plaatje %s bestaat" % os.path.relpath(png, BASE))
    for soort in ("BP", "RP"):
        zeg(os.path.exists(os.path.join(MOD, soort, "pack_icon.png")), "%s/pack_icon.png bestaat" % soort)


def main():
    json_check()
    for f in ("main.js", "school.js", "meesters.js"):
        haakjes(os.path.join(MOD, "BP", "scripts", f))
        echte_parse(os.path.join(MOD, "BP", "scripts", f))
    palet_check()
    borden_check()
    uuid_check()
    functies_check()
    losse_eindjes()

    for r in gezien:
        print(r)
    print("")
    if fouten:
        print("%d PROBLEEM(EN):" % len(fouten))
        for f in fouten:
            print("  - " + f)
        sys.exit(1)
    print("Alles ziet er goed uit (%d controles)." % len(gezien))


if __name__ == "__main__":
    main()
