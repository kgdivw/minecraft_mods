# Kanon Mod

Een **kanon** dat **bommen** afschiet. Je mikt met **lijntjes** en schiet met een
grote rode **LANCEERKNOP**.

## Zo werkt het

1. Kom de wereld in: je krijgt meteen een **kanon**, **16 bommen** en de
   **LANCEERKNOP**.
2. Klik met het **kanon** in je hand: het kanon staat voor je neus.
3. **Tik op het kanon** (of gebruik een **bom** vlak naast het kanon): de bom gaat erin
   (je ziet hem in de loop). De bom mag ook gewoon in je rugzak zitten.
4. Nu komen er **groene lijntjes** uit het kanon. Die laten precies zien waar de bom
   heen vliegt. Bij het vurige rondje landt hij.
   Kijk ergens anders heen en het kanon draait mee: omhoog kijken = hoger schieten.
5. Druk op de **LANCEERKNOP** en de bom vliegt over de lijntjes. **BOEM!**

## Extra

- **Kracht wisselen:** sluipen + lanceerknop gebruiken (zacht, normaal, heel ver).
- **Kanon oppakken:** sluipen + op het kanon tikken.
- **Meer bommen maken:** 1 buskruit + 1 ijzer = 4 bommen.
- **Kanon maken:** 5 ijzer + 1 buskruit (`III` / `IBI`).
- **Lanceerknop maken:** 1 redstone + 1 stenen knop.
- **Nieuwe spullen:** `/function kanon` (met cheats aan).
- De bom ontploft net zo hard als TNT, en ook als hij een mob raakt.

## Installeren

Open `KanonMod.mcaddon` (dubbelklikken opent Minecraft). Lukt dat niet op tablet?
Installeer dan eerst `KanonModTexturen.mcpack` en daarna `KanonModGedrag.mcpack`.
Zet in je wereld-instellingen het gedrags- en het resource pack aan.
Er zijn geen experimenten nodig ("Beta APIs" mag uit).

## Voor de bouwer

- Plaatjes: `python scripts/generate_kanon_textures.py`
- Items, recepten, modellen en animaties: `python scripts/generate_kanon_mod.py`
- Alles wat het kanon doet staat in [BP/scripts/main.js](BP/scripts/main.js).
  De lijntjes en de echte vlucht gebruiken dezelfde som (`vliegEenTik`), dus de
  bom landt altijd waar de lijntjes eindigen.
