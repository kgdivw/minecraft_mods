"""Bouwt build/VillagerKoning.mcworld: een nieuwe wereld waar de mod al in en aan staat.

De level.dat komt uit generate_school_wereld.py; hier vullen we alleen onze eigen
naam en pakketten in.
"""

import json
import os
import zipfile

import generate_school_wereld as wereld

MOD = os.path.join(wereld.BASE, "villager_koning")
UIT = os.path.join(wereld.BASE, "build", "VillagerKoning.mcworld")
wereld.WERELD_NAAM = "Villager Koning"


def main():
    level = wereld.maak_level_dat()
    wereld.controleer(level)
    os.makedirs(os.path.dirname(UIT), exist_ok=True)
    with zipfile.ZipFile(UIT, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("level.dat", level)
        zf.writestr("levelname.txt", wereld.WERELD_NAAM)
        for soort, lijst, map_naam in (("BP", "world_behavior_packs.json", "behavior_packs/VillagerKoningGedrag"),
                                       ("RP", "world_resource_packs.json", "resource_packs/VillagerKoningTexturen")):
            uuid, versie = wereld.pak_uuid(os.path.join(MOD, soort, "manifest.json"))
            zf.writestr(lijst, json.dumps([{"pack_id": uuid, "version": versie}], indent=4))
            wereld.voeg_map_toe(zf, os.path.join(MOD, soort), map_naam)
        zf.writestr(zipfile.ZipInfo("db/"), b"")
    print("Gemaakt:", os.path.normpath(UIT), os.path.getsize(UIT), "bytes")


if __name__ == "__main__":
    main()
