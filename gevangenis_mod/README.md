# Ontsnap uit de Gevangenis

Je wordt wakker in een cel met een bed en een oven. De ijzeren deur gaat alleen
open met de hendel aan de **buitenkant**. In de oven ligt een **ijzeren pikhouweel**.

## Zo ontsnap je
1. Pak het pikhouweel en hak de muur met barsten achter in je cel kapot.
2. Doe opdrachten. Elke opdracht geeft een sleutel.
3. Met genoeg sleutels gaat de poort in het zuiden open: 4 op makkelijk, 6 op medium, 7 op hard.

## De zeven opdrachten (alleen op hard moet je ze allemaal doen)
| Opdracht | Wat moet je doen? |
| --- | --- |
| Sportzaal | Spring over het water naar het goud |
| Rood-Groen | Loop alleen over groene stroken, nooit over rode |
| Slapende Wachter | Sluip langs hem, anders wordt hij wakker |
| Riooldoolhof | Zoek het goud in het doolhof onder de cellen |
| Stroomhuis | Zet vier hendels goed; de code hangt in de kantine en is elke keer anders |
| Kantine | Breng Dikke Dirk koekjes uit de kisten op de binnenplaats |
| Politiekamer | Steel de sleutel, pas op voor de directeur |

Onderin beeld staat steeds waar je heen kunt en hoe ver het is.

## Makkelijk, medium of hard
Als je begint, krijg je een menu en kies je hoe moeilijk het wordt. Klik je het
menu weg, dan blijft het zoals het stond (de eerste keer: medium). Samen spelen?
Dan geldt de keuze voor iedereen. Elk niveau heeft zijn eigen record.

| | Makkelijk | Medium | Hard |
| --- | --- | --- | --- |
| Sleutels nodig | 4 | 6 | alle 7 |
| Koekjes voor Dikke Dirk | 3 | 5 | 7 |
| Politie ziet je tot | 10 blokken | 14 blokken | 18 blokken |
| Ze herkennen je | na bijna een seconde | heel snel | meteen |
| Ze zoeken je nog | 3 seconden | 6 seconden | 10 seconden |
| Rennen | rustig | snel | supersnel |
| Alarm | alleen politie in de buurt komt | alle agenten komen meteen naar je toe | alle agenten komen meteen naar je toe |
| Opdrachtkamers | altijd veilig | alleen als je niet gezocht wordt | alleen als je niet gezocht wordt |
| Gepakt | houweel en gat blijven | houweel weg, muur weer dicht | houweel weg, muur weer dicht |

Je sleutels houd je altijd. De politiekamer is nooit veilig.

## Politie en boeven
- Er zijn 24 agenten, met een directeur en torenwachters. Sluipen helpt.
- Soms breekt een boef zelf uit. Dan gaat de politie achter hem aan en brengt ze hem terug.
  Zolang ze hem najagen, letten die agenten minder op jou.
- Tik op boeven voor tips. Haal de hendel naast een celdeur over en die boef leidt de politie af.

## Commando's
- `/function gevangenis` opnieuw beginnen en kiezen hoe moeilijk het is
- `/function gevangenis_makkelijk`, `gevangenis_medium` of `gevangenis_hard` kiezen zonder menu
- `/function gevangenis_hulp` welke opdrachten zijn er nog, en waar
- `/function gevangenis_bouw` een nieuwe gevangenis op de plek waar je staat (125 blokken breed)
- `/function gevangenis_test` zegt wat er wel en niet werkt

## Voor de bouwer
`python scripts/generate_gevangenis_mod.py` maakt de json-bestanden en plaatjes,
`python scripts/generate_gevangenis_wereld.py` maakt `build/Gevangenis.mcworld`.
