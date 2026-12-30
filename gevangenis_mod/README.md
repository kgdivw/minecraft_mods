# Ontsnap uit de Gevangenis

Je wordt wakker in een cel met een bed en een oven. De ijzeren deur gaat alleen
open met de hendel aan de **buitenkant**. In de oven ligt een **ijzeren pikhouweel**.

## Zo ontsnap je
1. Pak het pikhouweel en hak de muur met barsten achter in je cel kapot.
2. Doe opdrachten. Elke opdracht geeft een sleutel.
3. Met **6 sleutels** gaat de poort in het zuiden open (4 op makkelijk).

## De zeven opdrachten (je hoeft ze niet allemaal te doen)
| Opdracht | Wat moet je doen? |
| --- | --- |
| Sportzaal | Spring over het water naar het goud |
| Rood-Groen | Loop alleen over groene stroken, nooit over rode |
| Slapende Wachter | Sluip langs hem, anders wordt hij wakker |
| Riooldoolhof | Zoek het goud in het doolhof onder de cellen |
| Stroomhuis | Zet vier hendels goed; de code hangt in de kantine en is elke keer anders |
| Kantine | Breng Dikke Dirk vijf koekjes (drie op makkelijk) uit de kisten op de binnenplaats |
| Politiekamer | Steel de sleutel, pas op voor de directeur |

Onderin beeld staat steeds waar je heen kunt en hoe ver het is.

## Moeilijk of makkelijk
De mod staat standaard op **moeilijk**. Wisselen begint een nieuw spel.

| | Moeilijk | Makkelijk |
| --- | --- | --- |
| Sleutels nodig | 6 | 4 |
| Politie ziet je tot | 14 blokken | 10 blokken |
| Ze zoeken je nog | 6 seconden | 3 seconden |
| Rennen | snel | rustig |
| Opdrachtkamers | alleen veilig als je niet gezocht wordt | altijd veilig |
| Gepakt | houweel weg, muur weer dicht | houweel en gat blijven |

Je sleutels houd je altijd. De politiekamer is nooit veilig.

## Politie en boeven
- Er zijn 24 agenten, met een directeur en torenwachters. Sluipen helpt.
- Tik op boeven voor tips. Haal de hendel naast een celdeur over en die boef leidt de politie af.

## Commando's
- `/function gevangenis` opnieuw beginnen
- `/function gevangenis_moeilijk` en `/function gevangenis_makkelijk` kies hoe moeilijk het is
- `/function gevangenis_hulp` welke opdrachten zijn er nog, en waar
- `/function gevangenis_bouw` een nieuwe gevangenis op de plek waar je staat (125 blokken breed)
- `/function gevangenis_test` zegt wat er wel en niet werkt

## Voor de bouwer
`python scripts/generate_gevangenis_mod.py` maakt de json-bestanden en plaatjes,
`python scripts/generate_gevangenis_wereld.py` maakt `build/Gevangenis.mcworld`.
