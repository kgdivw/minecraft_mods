// ============================================================
//  JOUW VOLK: welke dorpelingen er zijn, hoe ze heten, wat ze
//  zeggen en wat ze ruilen. Hier kun je makkelijk zelf iets bij
//  verzinnen!
//
//  ruil: [wat jij geeft, hoeveel, wat jij krijgt, hoeveel, tekst]
// ============================================================

const S = "minecraft:emerald";

export const VOLK = {
    boer: {
        naam: "Boer", prijs: 4, start: 4,
        over: "Ik zorg voor de akkers. En met mijn hooivork prik ik pillagers in hun broek!",
        zinnen: ["Hrrmm! Dag, majesteit!", "De wortels groeien goed dit jaar.", "Heeft u mijn kip gezien?", "Van hard werken krijg je honger."],
        ruil: [
            ["minecraft:wheat", 10, S, 1, "10 tarwe voor 1 smaragd"],
            ["minecraft:carrot", 10, S, 1, "10 wortels voor 1 smaragd"],
            [S, 1, "minecraft:bread", 6, "1 smaragd voor 6 broden"],
            [S, 2, "minecraft:golden_carrot", 4, "2 smaragden voor 4 gouden wortels"]
        ]
    },
    boogschutter: {
        naam: "Boogschutter", prijs: 6, start: 3,
        over: "Ik schiet op iedereen die ons dorp pijn wil doen.",
        zinnen: ["Ik hou de poort in de gaten.", "Mijn pijlen zijn extra scherp vandaag.", "Ik raakte net een pompoen op honderd stappen!", "Hrrm, zag ik daar een pillager?"],
        ruil: [
            ["minecraft:stick", 16, S, 1, "16 stokken voor 1 smaragd"],
            [S, 1, "minecraft:arrow", 16, "1 smaragd voor 16 pijlen"],
            [S, 3, "minecraft:bow", 1, "3 smaragden voor een boog"]
        ]
    },
    ridder: {
        naam: "Dorpsridder", prijs: 8, start: 4,
        over: "Ik bewaak het dorp. Niemand komt langs mijn schild.",
        zinnen: ["Alles is veilig, mijn koning.", "Halt! O, u bent het. Loop maar door!", "Er kwam vandaag alleen een kip langs.", "Voor het dorp!"]
    },
    smid: {
        naam: "Smid", prijs: 10, start: 1,
        over: "Ik maak zwaarden en schilden. Is er iets bijna kapot? Hou het in je hand en vraag het mij!",
        zinnen: ["Tik, tik, tik! Heet ijzer!", "Pas op, dat is nog warm.", "Uw zwaard kan wel een poetsbeurt gebruiken.", "Ik ben zo sterk als een golem. Bijna dan."],
        ruil: [
            ["minecraft:iron_ingot", 4, S, 1, "4 ijzer voor 1 smaragd"],
            [S, 4, "minecraft:iron_sword", 1, "4 smaragden voor een ijzeren zwaard"],
            [S, 4, "minecraft:shield", 1, "4 smaragden voor een schild"],
            [S, 14, "minecraft:diamond_pickaxe", 1, "14 smaragden voor een diamanten houweel"]
        ]
    },
    bibliothecaris: {
        naam: "Bibliothecaris", prijs: 10, start: 2,
        over: "Ik ken elke spreuk uit elk boek. Ik kan jouw spullen betoveren! Hou iets in je hand en vraag het mij.",
        zinnen: ["Sssst! Hier wordt gelezen.", "In dit boek staat dat u gaat winnen.", "Hokus pokus, hrrmm!", "Mijn toverboek ging net vanzelf open..."],
        ruil: [
            ["minecraft:paper", 12, S, 1, "12 papier voor 1 smaragd"],
            [S, 3, "minecraft:experience_bottle", 4, "3 smaragden voor 4 toverflesjes"],
            [S, 1, "minecraft:book", 3, "1 smaragd voor 3 boeken"]
        ]
    },
    genezer: {
        naam: "Genezer", prijs: 8, start: 1,
        over: "Ik maak iedereen in de buurt weer beter, ook tijdens een gevecht.",
        zinnen: ["Heeft u ergens pijn, majesteit?", "Een appel per dag houdt de zombies weg.", "Ik heb een drankje voor u gebrouwen.", "Goed uw soep opeten, hoor!"],
        ruil: [
            ["minecraft:rotten_flesh", 16, S, 1, "16 rot vlees voor 1 smaragd (bah!)"],
            [S, 3, "minecraft:golden_apple", 1, "3 smaragden voor een gouden appel"]
        ]
    },
    golem: {
        naam: "IJzeren Golem", prijs: 20, start: 1,
        over: "GOLEM BESCHERMT DORP. GOLEM VINDT BLOEMEN MOOI.",
        zinnen: ["GOLEM BLIJ. KONING IS ER.", "PILLAGER STOUT. GOLEM GOOIT PILLAGER.", "GOLEM MOE? NEE. GOLEM IS IJZER.", "KIJK. BLOEMETJE."]
    },
    nar: {
        naam: "Hofnar", prijs: 5, start: 1,
        over: "Ik maak grapjes en ik dans. Vraag maar om een mop!",
        zinnen: ["Tadaa! Daar is de koning!", "Hihi, uw kroon staat scheef. Grapje!", "Zal ik een dansje doen?", "Ik kan jongleren met drie creepers!"]
    }
};

// Deze pillagers vallen je aan.
export const ROVERS = {
    schutter: "Pillager",
    bijlvechter: "Bijlvechter",
    wachter: "Pillager-Wachter",
    pillagerkoning: "De Pillager Koning",
    beest: "Ravager"
};

// Wie kan er in de kooi van het pillagerkamp zitten?
export const GEVANGENEN = ["boer", "boer", "boogschutter", "ridder", "smid", "genezer"];

export const MOPPEN = [
    "Waarom is een creeper nooit boos? Omdat hij anders ontploft!",
    "Wat zegt een skelet op een feestje? Ik heb niemand om mee te dansen!",
    "Waarom heeft een villager zo'n grote neus? Omdat hij hem overal in steekt!",
    "Wat is groen en springt van boom naar boom? Een slijmblok op vakantie!",
    "Waarom kan een enderman niet tegen regen? Hij is zijn paraplu vergeten in de End!",
    "Wat eet een ijzeren golem als ontbijt? Schroefjes met melk!",
    "Wat zegt een villager als hij ja bedoelt? Hrrmm. En als hij nee bedoelt? Hrrmm!",
    "Waarom verliezen pillagers altijd met verstoppertje? Ze nemen hun vlag mee!"
];

export const VOORNAMEN = [
    "Teun", "Mientje", "Harm", "Truus", "Bertus", "Fien", "Koen", "Saar", "Willem", "Toos", "Job", "Lotte", "Piet", "Greet", "Gijs",
    "Noor", "Klaas", "Bep", "Siem", "Roos", "Dirk", "Jet", "Huib", "Mies", "Wout", "Tine", "Joost", "Neeltje", "Krelis", "Dora"
];
