# Speedrun School

Je spawnt in de wereld en er staat **meteen** een megagrote speedrun-school voor je
neus. Daar leer je alles wat je moet kunnen om de Ender Draak zo snel mogelijk te
verslaan — en achter de school ligt de arena waar je het echt gaat doen, met de klok
mee op je scherm.

## Zo start je

De makkelijkste manier: open **`SpeedrunSchool.mcworld`**. Dat is een kant-en-klare
wereld waar het gedragspakket en het texturenpakket al in zitten en al aanstaan.
Openen en spelen; zodra je spawnt bouwt de school zichzelf (dat duurt een paar
seconden, blijf even staan).

Liever in je eigen wereld? Importeer dan `SpeedrunSchool.mcaddon` en zet in je
wereldinstellingen allebei de pakketten aan. Cheats moeten aan staan voor de
`/function`-commando's. Experimenten zijn **niet** nodig: de mod draait op de
stabiele Script API (`@minecraft/server` 2.0.0).

## De school

Je komt binnen op het voorplein en loopt zo de gang in. Links en rechts zitten zes
lokalen:

| Lokaal | Wat je er doet |
| --- | --- |
| **Bos** (links voor) | Bomen met een glazen dak erboven. Hak hout, pak de bijl uit de kist. |
| **Dorp** (links midden) | Vier huisjes met bedden en kisten, een put en een akker met tarwe, wortels en aardappels. |
| **Mijn** (links achter) | Een echte mijngang vol kolen, ijzer, goud, redstone en diamant. Met lava en een bak water om obsidiaan te maken. |
| **Klas** (rechts voor) | Het schoolbord met **het drakenplan in 12 stappen**, plus schoolbankjes. |
| **Nether** (rechts midden) | Een nether-fort hoekje met een obsidiaan portaal dat jij zelf mag aansteken, goud om mee te ruilen en lava achter tralies. |
| **Slaapkamer** (rechts achter) | Vijf bedden, een kist vol eten, het kluisje (twee tonnen) en het scorebord met de snelste tijden. |

In elk lokaal staat een **meester** (Bas, Dirk, Mo, Kees, Nico en Sam) die je tikt
voor uitleg over dat lokaal. Meester Kees in de klas legt het hele drakenplan uit.

Helemaal achteraan ligt de **arena**: 69 bij 55 blokken en 34 hoog, helemaal van
end-steen en obsidiaan. Daar staat de startknop van de speedrun en meester Ruben,
die de klok bijhoudt.

## De speedrun

Tik op de knop op het obsidiaan zuiltje net binnen de arena (of kies
*Start de speedrun* in je lesboek, of bij meester Ruben):

1. Al je spullen gaan in je kluisje in de slaapkamer (je lesboek houd je).
2. Je wordt ergens in de **gewone wereld** neergezet, 300 tot 600 blokken van
   school, met lege handen. Net als een nieuwe wereld.
3. Er wordt afgeteld: 3 - 2 - 1 - GO! De klok loopt op je scherm.
4. Hout, ijzer, Nether, blazes, ogen van ender, stronghold, de End...
5. Versla de Ender Draak in de End: dan stopt de klok en komt je tijd op het
   scorebord naast de bedden. De vijf snelste tijden blijven staan.

Ga je dood? Dan loopt de klok door, net als bij een echte speedrun. Sluit je de
wereld af, dan pauzeert de klok en loopt hij verder als je terugkomt. Stoppen kan
met je lesboek.

**Oefenen tegen de draak**: kies *Oefen tegen de draak* in je lesboek. Dan krijg je
een zwaard, boog en eten en komt er een oefendraak in de arena. Dat telt niet mee
voor het scorebord.

## Het lesboek

In je rugzak zit een **Lesboek**. Tik ermee voor het menu:

- Breng me naar school
- Start de speedrun / Stop mijn speedrun
- Oefen tegen de draak
- Snelste tijden
- Het drakenplan (de 12 stappen)
- Waar is welk lokaal? (de plattegrond)

## Een oudere school

Staat de school al in je wereld van een eerdere versie? Dan wordt hij vanzelf op
dezelfde plek verbouwd zodra je de wereld opent. De kisten in de school worden
daarbij opnieuw gevuld; de tijden op het scorebord blijven bewaard.

## Commando's

| Commando | Wat het doet |
| --- | --- |
| `/function school` | Teleporteert je naar het voorplein |
| `/function school_race` | Start meteen een speedrun |
| `/function school_scores` | Zet de snelste tijden in de chat |
| `/function school_bouw` | Bouwt de school opnieuw, op de plek waar jij staat |
| `/function school_test` | Zelftest: zegt of alles draait en wat er klaarstaat |

Werkt er iets niet zoals je verwacht? Doe `/function school_test` — dat vertelt of
het gedragspakket draait, waar de school staat, of het schrijven op bordjes lukt en
wat de laatste foutmelding was.

## Hoe het in elkaar zit

- `BP/scripts/school.js` — de bouwtekening. Alle maten, blokken en bordjes staan
  daarin, en de school wordt in stukjes gebouwd (een paar duizend blokken per tik)
  zodat het spel niet vastloopt. Elk blok heeft reserve-namen, want Bedrock
  hernoemt blokken nog wel eens.
- `BP/scripts/main.js` — het spel: de speedrun-klok, het kluisje, de oefendraak, het
  scorebord, de meesters en het menu.
- `BP/scripts/meesters.js` — wat elke meester vertelt.
- `BP/entities/meester.json` + `RP/entity/meester.entity.json` — de meester zelf:
  staat stil, kan niet stuk, en kiest zijn kleur met `query.variant`.
- `scripts/generate_school_meesters.py` — tekent de zeven meester-skins.
- `BP/functions/*.mcfunction` — de commando's. Die zetten een score die `main.js`
  uitleest (een mcfunction kan geen script aanroepen).
- `scripts/generate_school_texturen.py` — tekent het lesboek en de pakket-icoontjes.
- `scripts/generate_school_wereld.py` — maakt `build/SpeedrunSchool.mcworld`.
- `scripts/validate_school.py` — controleert de hele mod zonder Minecraft: json,
  haakjes in de javascript, blokken uit het palet, of de bordteksten op een bord
  passen en of de UUID's niet botsen met de andere mods.
