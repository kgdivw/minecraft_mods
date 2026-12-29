# Pillager Koning

Jij bent een pillager. Nee, beter: jij bent **de koning van de pillagers**! Je woont in
een pillager mansion die ook een echt kasteel is. Alle pillagers zijn vriendelijk tegen
jou, en jij maakt alle regels.

## Zo start je

De makkelijkste manier: open **`PillagerKoning.mcworld`**. Daar zitten de twee pakketten
al in en ze staan al aan. Zodra je spawnt bouwen ze jouw kasteel. Blijf even staan!

Liever in je eigen wereld? Importeer `PillagerKoning.mcaddon` en zet allebei de pakketten
aan. **Let op:** het kasteel komt op de plek waar jij staat en is 81 bij 99 blokken, dus
ga niet naast je eigen huis staan. Experimenten zijn niet nodig.

## Wat je krijgt

| Ding | Wat het doet |
| --- | --- |
| **Koningsscepter** | Tik ermee in de lucht of op het gras voor het koningsmenu |
| **Koningsmantel** | Zo zie je eruit als pillager met een kroon, en je wordt sterk |
| **Koningsbijl** | Een heel harde bijl (de enchanters kunnen hem betoveren) |

## Jouw volk

Tik op een pillager om te praten.

| Wie | Wat hij kan |
| --- | --- |
| Pillager | Schiet met een kruisboog |
| Bijlvechter | Rent vooraan met zijn bijl |
| Enchanter | Gooit toverkracht en betovert jouw spullen (3 smaragden) |
| Genezer | Maakt jou en je leger beter |
| Kasteelwachter | Bewaakt het kasteel met een schild |
| Pillager-Reus | GROOT. STERK. |
| Hofnar | Vertelt moppen en danst |

De gewone pillagers van Minecraft (bij een buitenpost bijvoorbeeld) worden ook
vriendelijk. Je kunt ze vragen of ze bij je leger komen.

## De wetten

Scepter -> *Wetten maken*. De wetten hangen op borden in de troonzaal.

- **Vaste wetten:** oorlog of vrede, wie er naar jouw kasteel komt, belasting, buigen, feest, gratis eten, monsters
  verboden, dag en nacht, spullen houden als je doodgaat, en hoe sterk jij bent.
- **Eigen wetten:** typ zelf wat je wilt! Zit er een toverwoord in, dan gebeurt het echt:
  springen, dansen, rennen, cadeau, taart, vuurwerk, stil, buigen of licht.

Let op je volk: van te veel belasting worden ze boos, van feest en eten blij. Een blij
volk vecht harder.

## Vechten met het dorp

Soms komt er een verkenner: het dorp wil aanvallen! Jij kiest: zelf aanvallen, het
kasteel verdedigen, of vrede kopen met 10 smaragden. Zelf beginnen kan ook
altijd met je scepter: *Val het dorp aan* (jij gaat naar hen) of *Laat het dorp hier
komen* (zij komen naar jou). Versla de golven dorpelingen en dan de Burgemeester. Elke keer dat je het dorp
verslaat wordt het sterker, en krijg jij een grotere schat. Met smaragden koop je
nieuwe soldaten. Gevallen soldaten worden vanzelf weer beter.

**Golems:** vanaf niveau 10 heeft het dorp eigen golems die in elke golf meevechten. Eerst
een, vanaf niveau 13 twee en vanaf niveau 16 drie.

**Jij kiest wie er naar je kasteel komt** (Scepter -> *Wetten maken* -> *Vaste wetten*):
niemand, alleen dorpelingen, of dorpelingen en hun golems. Kies je de golems, dan komt er
ook onder niveau 10 al eentje mee.

## Commando's

- `/function koning` geeft je spullen opnieuw
- `/function koning_kasteel` brengt je naar huis
- `/function koning_bouw` bouwt het kasteel op de plek waar je staat
- `/function koning_aanval` en `/function koning_verdedig` starten een gevecht
- `/function koning_test` vertelt of alles werkt

## Voor de bouwers

`python scripts/generate_pillager_mod.py` maakt alle json-bestanden en plaatjes. De regels
staan in `BP/scripts`: `volk.js` (wie er zijn en wat ze zeggen), `wetten.js`, `kasteel.js`,
`dorp.js` en `main.js`. Controleren: `python scripts/validate_pillager.py`.
