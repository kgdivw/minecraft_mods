# Villager Koning

Jij hoort bij de villagers. Nee, beter: jij bent **de koning van de villagers**! Je woont
in een paleis in je eigen dorp, met een muur eromheen. De pillagers zijn de vijand. Dit is
het spiegelbeeld van de mod *Pillager Koning*.

## Zo start je

De makkelijkste manier: open **`VillagerKoning.mcworld`**. Daar zitten de twee pakketten
al in en ze staan al aan. Zodra je spawnt wordt jouw dorp gebouwd. Blijf even staan!

Liever in je eigen wereld? Importeer `VillagerKoning.mcaddon` en zet allebei de pakketten
aan. **Let op:** het dorp komt op de plek waar jij staat en is 81 bij 99 blokken, dus ga
niet naast je eigen huis staan. Experimenten zijn niet nodig.

Zet *Villager Koning* en *Pillager Koning* niet samen in een wereld: dan bouwen ze
allebei op dezelfde plek.

## Wat je krijgt

| Ding | Wat het doet |
| --- | --- |
| **Koningsscepter** | Tik ermee in de lucht of op het gras voor het koningsmenu |
| **Koningsmantel** | Zo zie je eruit als villager met een kroon, en je wordt sterk |
| **Koningszwaard** | Een heel sterk zwaard van smaragd. In een gevecht kun je ermee gooien! |
| **Dorpsbel** | Staat op het plein. Tik erop en iedereen komt naar je toe |

## Jouw volk

Tik op een dorpeling om te praten.

| Wie | Wat hij kan |
| --- | --- |
| Boer | Prikt met zijn hooivork en ruilt tarwe, wortels en brood |
| Boogschutter | Schiet op pillagers en ruilt pijlen en bogen |
| Dorpsridder | Bewaakt het dorp met een schild |
| Smid | Maakt je spullen weer heel (2 smaragden) en verkoopt zwaarden en schilden |
| Bibliothecaris | Gooit toverkracht en betovert jouw spullen (3 smaragden) |
| Genezer | Maakt jou en je volk beter |
| IJzeren Golem | GROOT. STERK. Geeft bloemen |
| Hofnar | Vertelt moppen en danst |

## Je dorp groter maken

In het begin passen er 20 dorpelingen in je dorp. Met je scepter bouw je nieuwe huizen
(15 smaragden). Er is plek voor zes huizen, en in elk huis wonen er drie dorpelingen
bij. Nieuwe dorpelingen koop je met smaragden, of je bevrijdt ze uit het pillagerkamp.

## De wetten

Scepter -> *Wetten maken*. De wetten hangen op borden in de troonzaal.

- **Vaste wetten:** oorlog of vrede, wie er naar jouw dorp komt, belasting, buigen, feest,
  gratis eten, monsters verboden, dag en nacht, spullen houden als je doodgaat, en hoe
  sterk jij bent.
- **Eigen wetten:** typ zelf wat je wilt! Zit er een toverwoord in, dan gebeurt het echt:
  springen, dansen, rennen, cadeau, taart, vuurwerk, stil, buigen of licht.

Let op je volk: van te veel belasting worden ze boos, van feest en eten blij. Een blij
volk vecht harder.

## Vechten met de pillagers

Soms komt er een verkenner: de pillagers komen eraan! Jij kiest: zelf aanvallen, het dorp
verdedigen, of vrede kopen met 10 smaragden. Zelf beginnen kan ook altijd met je scepter:
*Val het pillagerkamp aan* of *Laat de pillagers hier komen*. Versla de golven en dan **de
Pillager Koning**.

**Zwaard gooien:** hou in een gevecht je Koningszwaard vast en gebruik het (lang drukken op
een tablet, rechtermuisknop op een computer). Het vliegt draaiend weg, raakt alle pillagers
op zijn weg en komt vanzelf terug. Dat kan als zij bij jou komen en ook in hun kamp.

Win je in hun kamp, dan gaat de kooi open: de gevangen dorpeling komt bij jou wonen. Het
kamp wordt elke keer sterker, en jouw schat groter. Vanaf niveau 10 vechten er ravagers
mee. Gevallen dorpelingen worden vanzelf weer beter.

## Commando's

- `/function villager` geeft je spullen opnieuw
- `/function villager_thuis` brengt je naar huis
- `/function villager_bouw` bouwt het dorp op de plek waar je staat
- `/function villager_aanval` en `/function villager_verdedig` starten een gevecht
- `/function villager_test` vertelt of alles werkt

## Voor de bouwers

`python scripts/generate_villager_mod.py` maakt alle json-bestanden en plaatjes. De regels
staan in `BP/scripts`: `volk.js` (wie er zijn, wat ze zeggen en ruilen), `wetten.js`,
`stad.js` (jouw dorp), `kamp.js` (het pillagerkamp) en `main.js`. Controleren:
`python scripts/validate_villager.py`.
