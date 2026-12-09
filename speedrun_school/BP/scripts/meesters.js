// ============================================================
//  DE MEESTERS VAN DE SPEEDRUN SCHOOL
//
//  In elk lokaal staat een meester. Tik op hem (of geef hem een
//  tikje) en hij legt uit wat je in dat lokaal leert.
//  De volgorde hoort bij de lokalen in school.js:
//    0 bos, 1 dorp, 2 mijn, 3 klas, 4 nether, 5 slaapkamer, 6 arena
// ============================================================

export const MEESTERS = [
    {
        naam: "Meester Bas",
        titel: "Het bos-lokaal",
        tekst:
            "Hoi! Ik ben meester Bas en ik leer je alles over HOUT.\n\n" +
            "§lHoe hak je een boom om?§r\n" +
            "Houd je vinger op de stam tot hij breekt. Begin onderaan en werk naar boven.\n\n" +
            "§lWat maak je ervan?§r\n" +
            "1 stam = 4 planken.\n" +
            "4 planken in een vierkantje = een werkbank.\n" +
            "2 planken boven elkaar = 4 stokken.\n" +
            "3 planken + 2 stokken = een houten pikhouweel.\n\n" +
            "§lSpeedrun-tip§r\n" +
            "Hak 3 of 4 bomen om, niet meer. Maak meteen een bijl, dan gaat hakken veel sneller. " +
            "Hout dat je over hebt neem je mee: in de Nether groeien geen gewone bomen!"
    },
    {
        naam: "Meester Dirk",
        titel: "Het dorp-lokaal",
        tekst:
            "Welkom in het dorp! Ik ben meester Dirk.\n\n" +
            "Een dorp is een schatkist voor speedrunners. Je vindt er:\n\n" +
            "§lEten§r - op de akkers groeien tarwe, wortels en aardappels. " +
            "Hooibalen geven je 9 tarwe = 3 broden.\n" +
            "§lBedden§r - slaap erin en je spawnt daar als je doodgaat.\n" +
            "§lKisten§r - bij de smid ligt vaak ijzer, soms zelfs diamant of obsidiaan!\n\n" +
            "§lSpeedrun-tip§r\n" +
            "Zie je een dorp? Loop even langs de kisten en pak brood mee. " +
            "Dat scheelt je een hoop tijd die je anders kwijt bent aan dieren zoeken.\n\n" +
            "§lGeheime tip§r\n" +
            "In de End ONTPLOFT een bed als je erin wilt slapen. " +
            "Echte speedrunners gebruiken dat als bom tegen de draak... maar pas op, jij staat er ook vlakbij!"
    },
    {
        naam: "Meester Mo",
        titel: "Het mijn-lokaal",
        tekst:
            "Hallo mijnwerkers! Ik ben meester Mo.\n\n" +
            "§lWat vind je waar?§r\n" +
            "Kolen: overal in steen, vaak hoog in bergen.\n" +
            "IJzer: in grotten en ravijnen. Bak het in de oven.\n" +
            "Diamant: heel diep, onder hoogte -50.\n\n" +
            "§lWat maak je van ijzer?§r\n" +
            "3 ijzer = een emmer. De belangrijkste spullen van je speedrun!\n" +
            "Daarna: een ijzeren pikhouweel, een zwaard en een schild.\n\n" +
            "§lObsidiaan§r\n" +
            "Giet water op stilstaande lava, dan krijg je obsidiaan. " +
            "Hakken lukt ALLEEN met een diamanten pikhouweel.\n" +
            "Speedrunners hakken het niet: ze gieten het portaal op zijn plek, laagje voor laagje, met een emmer water en lava. " +
            "Probeer het maar bij de lava hier!"
    },
    {
        naam: "Meester Kees",
        titel: "Het klaslokaal",
        tekst:
            "Goedemorgen klas! Ik ben meester Kees. Vandaag: hoe versla je de Ender Draak zo snel mogelijk?\n\n" +
            "§l1. Hout§r - 3 of 4 bomen. Werkbank, pikhouweel, bijl.\n" +
            "§l2. Steen§r - stenen gereedschap en een oven.\n" +
            "§l3. Eten§r - koeien, varkens, of brood uit een dorp.\n" +
            "§l4. IJzer§r - minstens 3 voor een emmer.\n" +
            "§l5. Obsidiaan§r - water op lava. Of zoek een kapot ruine-portaal.\n" +
            "§l6. Nether§r - portaal bouwen, aansteken met vuursteen en staal.\n" +
            "§l7. Fort§r - zoek het donkere nether-fort van nether-stenen.\n" +
            "§l8. Blazes§r - versla er 7: je hebt 6 a 7 staafjes nodig.\n" +
            "§l9. Parels§r - draag goud en gooi goudstaven naar piglins. Je wilt 12 tot 16 ender parels.\n" +
            "§l10. Ogen§r - blaze poeder + ender parel = oog van ender.\n" +
            "§l11. Stronghold§r - terug naar de gewone wereld, gooi een oog omhoog en loop hem achterna. " +
            "Waar hij de grond in duikt, graaf je naar beneden.\n" +
            "§l12. De draak§r - vul het portaal met ogen, spring erin. " +
            "Schiet de kristallen op de torens stuk en sla de draak op zijn kop als hij op het portaal landt.\n\n" +
            "Huiswerk: oefen alles in de lokalen. Succes!"
    },
    {
        naam: "Meester Nico",
        titel: "Het nether-lokaal",
        tekst:
            "Pas op, het is hier heet! Ik ben meester Nico.\n\n" +
            "§lHet portaal§r\n" +
            "Bouw een raam van obsidiaan: 4 breed en 5 hoog. De hoeken mogen weg, dan heb je 10 blokken nodig. " +
            "Steek het aan met vuursteen en staal. In de kist hier ligt alles klaar!\n\n" +
            "§lPiglins§r\n" +
            "Draag minstens 1 stuk goud (gouden laarzen bijvoorbeeld), anders vallen ze je aan. " +
            "Gooi een goudstaaf naar een piglin en hij geeft je iets terug. Soms ender parels!\n\n" +
            "§lBlazes§r\n" +
            "Die vliegen in het nether-fort en schieten vuurballen. " +
            "Verstop je achter een muurtje en sla ze als ze dichtbij komen.\n\n" +
            "§lPAS OP§r\n" +
            "Water verdampt in de Nether, dus daar helpt je emmer niet. " +
            "En ga NOOIT in een bed slapen in de Nether: het ontploft!"
    },
    {
        naam: "Meester Sam",
        titel: "De slaapkamer",
        tekst:
            "Welterusten! Ik ben meester Sam en dit is jullie slaapkamer.\n\n" +
            "§lVijf bedden§r\n" +
            "Er zijn vijf bedden, zodat je vrienden ook kunnen blijven slapen. " +
            "Slaap in een bed en je begint hier weer als je doodgaat.\n\n" +
            "§lDe kist§r\n" +
            "In de kist naast het bed ligt eten om te overleven.\n\n" +
            "§lHet scorebord§r\n" +
            "Op het zwarte bord staan de vijf snelste speedruns. Kun jij erop komen?\n\n" +
            "§lHet kluisje§r\n" +
            "Begin je een speedrun? Dan gaan al je spullen in de twee tonnen naast de bedden. " +
            "Na de race haal je ze hier gewoon weer op."
    },
    {
        naam: "Meester Ruben",
        titel: "De speedrun",
        tekst:
            "Hallo kampioen! Ik ben meester Ruben en ik houd de klok bij.\n\n" +
            "§lZo werkt een speedrun§r\n" +
            "1. Tik op de knop hier naast mij.\n" +
            "2. Al je spullen gaan in je kluisje in de slaapkamer.\n" +
            "3. Je begint ergens in de GEWONE wereld, met lege handen. Net als een echte nieuwe wereld!\n" +
            "4. De klok gaat lopen.\n" +
            "5. Hout, ijzer, Nether, ogen, stronghold... doe alles wat meester Kees heeft uitgelegd.\n" +
            "6. Versla de Ender Draak in de End: dan stopt de klok.\n\n" +
            "Ga je dood? Dan loopt de klok gewoon door, dus wees voorzichtig.\n" +
            "Wil je stoppen? Dat kan met je lesboek.\n\n" +
            "§lOefenen§r\n" +
            "Wil je eerst oefenen tegen de draak? Kies \"Oefen tegen de draak\" in je lesboek. " +
            "Dan komt hij hier in de arena. Dat telt niet mee voor het scorebord."
    }
];
