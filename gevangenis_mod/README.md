# Ontsnap uit de Gevangenis

Je wordt wakker in een cel met een bed en een oven. De ijzeren deur gaat alleen
open met de hendel aan de **buitenkant**. In de oven ligt een **ijzeren pikhouweel**.

## Zo ontsnap je
1. Pak het pikhouweel en hak de muur met barsten achter in je cel kapot.
2. Doe opdrachten. Elke opdracht geeft een sleutel.
3. Met **4 sleutels** gaat de poort in het zuiden open.

## De zeven opdrachten (kies er zelf vier)
| Opdracht | Wat moet je doen? |
| --- | --- |
| Sportzaal | Spring over het water naar het goud |
| Rood-Groen | Loop alleen over groene stroken, nooit over rode |
| Slapende Wachter | Sluip langs hem, anders wordt hij wakker |
| Riooldoolhof | Zoek het goud in het doolhof onder de cellen |
| Stroomhuis | Zet vier hendels goed; de code hangt in de kantine en is elke keer anders |
| Kantine | Breng Dikke Dirk drie koekjes uit de kisten op de binnenplaats |
| Politiekamer | Steel de sleutel, pas op voor de directeur |

Onderin beeld staat steeds waar je heen kunt en hoe ver het is.

## Politie en boeven
- Er zijn 24 agenten, met een directeur en torenwachters.
- Kijken ze naar je, dan heb je even tijd om weg te duiken. Sluipen helpt ook.
- In een opdrachtkamer ben je veilig (behalve in de politiekamer).
- Gepakt? Dan ga je terug naar je cel, maar je houdt je sleutels en je pikhouweel.
- Tik op boeven voor tips. Haal de hendel naast een celdeur over en die boef leidt de politie af.

## Commando's
- `/function gevangenis` opnieuw beginnen
- `/function gevangenis_hulp` welke opdrachten zijn er nog, en waar
- `/function gevangenis_bouw` een nieuwe gevangenis op de plek waar je staat (125 blokken breed)
- `/function gevangenis_test` zegt wat er wel en niet werkt

## Voor de bouwer
`python scripts/generate_gevangenis_mod.py` maakt de json-bestanden en plaatjes,
`python scripts/generate_gevangenis_wereld.py` maakt `build/Gevangenis.mcworld`.
