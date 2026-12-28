// ============================================================
//  HET WETBOEK
//
//  Twee soorten wetten:
//   1. VASTE WETTEN: een lijst waar je uit kiest. "gevoel" zegt
//      hoeveel blijer (+) of bozer (-) je volk ervan wordt.
//   2. EIGEN WETTEN: die typ je zelf, wat je maar wilt! Staat er
//      een TOVERWOORD in, dan gebeurt het ook echt.
// ============================================================

export const WETTEN = [
    { id: "oorlog", naam: "Vechten met het dorp", keuzes: ["Nooit, het is vrede", "Soms", "Vaak"], standaard: 1, gevoel: [5, 0, -10], bord: ["Vrede met het dorp", "Soms oorlog", "Vaak oorlog"] },
    { id: "bezoek", naam: "Wie komt er naar jouw kasteel om te vechten", keuzes: ["Niemand", "Alleen dorpelingen", "Dorpelingen EN hun golems"], standaard: 1, gevoel: [5, 0, -5], bord: ["Niemand valt ons kasteel aan", "Dorpelingen mogen komen", "Dorpelingen en golems komen"] },
    { id: "belasting", naam: "Belasting (smaragden voor jou)", keuzes: ["Geen", "Een beetje", "Heel veel"], standaard: 1, gevoel: [10, 0, -35], bord: ["Geen belasting", "Beetje belasting", "HEEL VEEL belasting"] },
    { id: "groeten", naam: "Als de koning langsloopt", keuzes: ["Doe maar gewoon", "Iedereen buigt"], standaard: 1, gevoel: [5, 0], bord: ["Buigen hoeft niet", "Buig voor de koning"] },
    { id: "feest", naam: "Feest", keuzes: ["Verboden", "Elke avond feest!"], standaard: 1, gevoel: [-20, 15], bord: ["Feest verboden", "Elke avond feest"] },
    { id: "eten", naam: "Eten in het kasteel", keuzes: ["Zelf regelen", "Gratis voor iedereen"], standaard: 0, gevoel: [0, 15], bord: ["Zelf eten regelen", "Eten is gratis"] },
    { id: "monsters", naam: "Monsters in het kasteel", keuzes: ["Mogen binnen", "Verboden"], standaard: 1, gevoel: [-15, 0], bord: ["Monsters mogen binnen", "Monsters verboden"] },
    { id: "tijd", naam: "Dag en nacht", keuzes: ["Gewoon", "Altijd dag", "Altijd nacht"], standaard: 0, gevoel: [0, 5, -5], bord: ["Dag en nacht", "Altijd dag", "Altijd nacht"] },
    { id: "spullen", naam: "Spullen als je doodgaat", keuzes: ["Ben je kwijt", "Mag je houden"], standaard: 1, gevoel: [0, 0], bord: ["Dood? Spullen kwijt", "Dood? Spullen houden"] },
    { id: "kracht", naam: "Hoe sterk is de koning", keuzes: ["Gewoon", "Sterk", "SUPERSTERK"], standaard: 1, gevoel: [0, 0, 0], bord: ["Koning is gewoon", "Koning is sterk", "Koning: SUPERSTERK"] }
];

// Zit een van deze stukjes in je eigen wet? Dan doet hij echt iets.
export const TOVERWOORDEN = [
    { id: "spring", stukjes: ["spring", "hup", "huppel"], uitleg: "springen: je pillagers springen de hele tijd" },
    { id: "dans", stukjes: ["dans", "disco", "swing"], uitleg: "dansen: ze dansen om je heen" },
    { id: "ren", stukjes: ["ren", "snel", "hard lopen"], uitleg: "rennen of snel: jij en je volk worden snel" },
    { id: "cadeau", stukjes: ["cadeau", "kado", "geschenk"], uitleg: "cadeau: af en toe krijg je een cadeautje" },
    { id: "taart", stukjes: ["taart", "koek", "snoep"], uitleg: "taart of koek: je krijgt lekkers" },
    { id: "vuurwerk", stukjes: ["vuurwerk"], uitleg: "vuurwerk: boven het kasteel" },
    { id: "stil", stukjes: ["stil", "mond dicht", "niet praten"], uitleg: "stil: niemand praat meer in de chat" },
    { id: "buig", stukjes: ["buig", "kniel"], uitleg: "buigen: ze buigen steeds voor je" },
    { id: "zicht", stukjes: ["donker", "lamp", "licht"], uitleg: "licht: jij kunt zien in het donker" }
];

export const MAX_EIGEN = 6;
export const MAX_LETTERS = 52;

export function standaardWetten() {
    const w = {};
    for (const wet of WETTEN) w[wet.id] = wet.standaard;
    return w;
}

/** Maakt een getypte wet netjes: geen kleurcodes, geen enters, niet te lang. */
export function maakNetjes(tekst) {
    return String(tekst || "").replace(/§./g, "").replace(/\s+/g, " ").trim().substring(0, MAX_LETTERS).trim();
}

/** Welke toverwoorden zitten er in deze wet? Alleen aan het begin van een woord. */
export function toverIn(tekst) {
    const t = " " + tekst.toLowerCase().replace(/[^a-z0-9]+/g, " ");
    return TOVERWOORDEN.filter((w) => w.stukjes.some((s) => t.includes(" " + s))).map((w) => w.id);
}

/** Verdeelt tekst over maximaal vier regels van een bordje. */
export function opBord(tekst, breed) {
    const max = breed || 15;
    const regels = [];
    let regel = "";
    for (let woord of tekst.split(" ")) {
        while (woord.length > max) {
            if (regel) { regels.push(regel); regel = ""; }
            regels.push(woord.substring(0, max));
            woord = woord.substring(max);
        }
        if (!regel) regel = woord;
        else if (regel.length + 1 + woord.length <= max) regel += " " + woord;
        else { regels.push(regel); regel = woord; }
    }
    if (regel) regels.push(regel);
    if (regels.length > 4) {
        regels.length = 4;
        regels[3] = regels[3].substring(0, max - 2) + "..";
    }
    while (regels.length < 4) {
        if (regels.length % 2) regels.unshift(""); else regels.push("");
    }
    return regels;
}

/** Hoe blij is het volk (0..100)? */
export function humeur(wetten, eigen, bonus) {
    let h = 60 + (bonus || 0) + Math.min(10, eigen.length * 3);
    for (const wet of WETTEN) h += wet.gevoel[wetten[wet.id]] || 0;
    return Math.max(0, Math.min(100, Math.round(h)));
}

export function humeurTekst(h) {
    if (h >= 80) return "§adolblij";
    if (h >= 55) return "§2tevreden";
    if (h >= 30) return "§emopperig";
    return "§cboos";
}
