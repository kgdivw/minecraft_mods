import { gereedschap } from "./bouwer.js";

// ============================================================
//  DE PLATTEGROND
//  noord = -z, zuid = +z, west = -x, oost = +x, y 0 = de vloer
//
//   +--------------------------- muur ----------------------------+
//   | [ SPORTZAAL ]      [ ROOD-GROEN ]      [ SLAPENDE WACHTER ] |
//   |        gang achter de cellen (geheim)                       |
//   |     [cel][cel][cel][cel][JIJ][cel][cel][cel][cel]  | poli-  |
//   |      ------- gang met de hendels ------------         tie-  |
//   |     [cel][cel][cel][cel][cel][cel][cel][cel][cel]  | kamer  |
//   |  (onder de cellen: het RIOOLDOOLHOF)                        |
//   | [STROOMHUIS]          binnenplaats             [ KANTINE ]  |
//   |                                                             |
//   +---------------------------[POORT]---------------------------+
// ============================================================

/** Hoort bij deze plattegrond. Een oudere gevangenis moet opnieuw gebouwd worden. */
export const BOUWVERSIE = 2;
export const GEBIED = { x1: -62, z1: -56, x2: 62, z2: 62 };
export const MUUR = { x1: -56, z1: -50, x2: 56, z2: 56 };
export const HOOG = 18;
const KOLOMMEN = [-30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30];

/** Alle cellen. Jij krijgt nummer 5, een tweede speler 4, een derde 6. */
export const CELLEN = [];
for (const c of KOLOMMEN) {
    CELLEN.push({
        x: c, noord: true, deur: [c, 1, -14], hendel: [c + 1, 2, -13], hendelkant: "south",
        midden: [c, 1, -17], oven: [c + 2, 1, -20], zwak: [[c, 1, -21], [c, 2, -21]],
        z1: -20, z2: -15
    });
}
for (const c of KOLOMMEN) {
    CELLEN.push({
        x: c, noord: false, deur: [c, 1, -8], hendel: [c + 1, 2, -9], hendelkant: "north",
        midden: [c, 1, -4], oven: [c + 2, 1, -1], zwak: [], z1: -7, z2: -1
    });
}
export const SPELERCELLEN = [5, 4, 6];
/** In deze cellen zit een boef (een paar cellen zijn leeg). */
export const BOEFCELLEN = CELLEN.map((c, nr) => nr).filter((nr) => nr !== SPELERCELLEN[0] && nr % 4 !== 3);

/** Zwakke muren aan de twee kanten van de geheime gang. */
export const ZWAK = [];
for (const x of [-33, 33]) for (const y of [1, 2]) for (const z of [-23, -22]) ZWAK.push([x, y, z]);

export const POORT = { x1: 1, x2: 3, y1: 1, y2: 4, z: 56 };

// ============================================================
//  DE OPDRACHTEN
//  bij   = waar de ingang is (daar wijst de wegwijzer heen)
//  doel  = het gouden blok waar je op moet staan
//  kamer = hier laat de politie je met rust
//  start = hier begin je opnieuw als het misgaat
// ============================================================
export const NODIG = 4;
export const OPDRACHTEN = {
    sport: { naam: "Sportzaal", uitleg: "spring over het water naar het goud", bij: [-46, 1, -30], doel: [-23, 0, -39], start: [-47, 1, -39], kamer: { x1: -49, x2: -21, z1: -45, z2: -32 } },
    vloer: { naam: "Rood-Groen", uitleg: "loop alleen over groen, nooit over rood", bij: [-11, 1, -30], doel: [12, 0, -39], start: [-12, 1, -39], kamer: { x1: -13, x2: 13, z1: -45, z2: -32 } },
    slaper: { naam: "Slapende Wachter", uitleg: "SLUIP langs hem naar het goud", bij: [23, 1, -30], doel: [47, 0, -39], start: [23, 1, -39], kamer: { x1: 21, x2: 49, z1: -45, z2: -32 } },
    riool: { naam: "Riooldoolhof", uitleg: "zoek het goud in het doolhof onder de grond", bij: [-10, 1, 4], doel: [-20, -3, -11], kamer: { x1: -33, x2: -9, z1: -24, z2: 3, onder: true } },
    stroom: { naam: "Stroomhuis", uitleg: "zet de 4 hendels goed; de code hangt in de kantine", bij: [-30, 1, 18], kamer: { x1: -49, x2: -32, z1: 13, z2: 23 } },
    honger: { naam: "Kantine", uitleg: "breng Dikke Dirk 3 koekjes uit de kisten op de binnenplaats", bij: [30, 1, 18], kamer: { x1: 32, x2: 49, z1: 13, z2: 23 } },
    kantoor: { naam: "Politiekamer", uitleg: "steel de sleutel van het goud, pas op voor de directeur", bij: [39, 1, 2], doel: [43, 0, -12] }
};
export const SLAPER = [44, 1, -42];
export const DIRK = [44, 1, 18];
/** Vanaf hier moet je sluipen in de kamer van de slapende wachter. */
export const STIL_VANAF = 29;
/** Het water van de sportzaal. */
export const BAD = { x1: -44, x2: -27 };
/** De gekleurde stroken: elk 2 breed, met 1 veilig blok ertussen. */
export const STROKEN = [-8, -5, -2, 1, 4, 7];
export const CODEHENDELS = [[-46, 2, 13], [-43, 2, 13], [-40, 2, 13], [-37, 2, 13]];
export const CODEBORD = [49, 2, 16];
export const KOEKKISTEN = [[-18, 1, 8], [14, 1, 10], [-28, 1, 34], [26, 1, 36], [0, 1, 40]];

/** Waar de politie staat. toren = blijft boven en kijkt rond. */
export const AGENTEN = [
    // gang met de cellen
    { p: [-24, 1, -11] }, { p: [-3, 1, -10] }, { p: [22, 1, -12] },
    // politiekamer
    { p: [38, 1, -20], s: "directeur" }, { p: [36, 1, -6] },
    // om de gebouwen heen
    { p: [-38, 1, -12] }, { p: [-17, 1, -40] }, { p: [17, 1, -40] }, { p: [50, 1, -14] }, { p: [4, 1, -28] },
    // binnenplaats
    { p: [-27, 1, 8] }, { p: [22, 1, 7] }, { p: [-14, 1, 28] }, { p: [10, 1, 24] }, { p: [-40, 1, 34] },
    { p: [40, 1, 34] }, { p: [-22, 1, 46] }, { p: [24, 1, 48] },
    // de poort
    { p: [-6, 1, 50] }, { p: [11, 1, 50] },
    // de torens
    { p: [-53, 10, -47], toren: true }, { p: [53, 10, -47], toren: true },
    { p: [-53, 10, 53], toren: true }, { p: [53, 10, 53], toren: true }
];
/** Boeven die mogen luchten op de binnenplaats. */
export const LUCHTEN = [[-14, 1, 16], [-8, 1, 8], [8, 1, 16], [20, 1, 20], [-20, 1, 38], [16, 1, 40], [38, 1, 45], [-38, 1, 45]];

/**
 * Het riooldoolhof: 8 bij 9 vakjes van 2x2. Altijd hetzelfde doolhof (eigen
 * dobbelsteen), met extra doorgangen zodat je niet te lang verdwaalt.
 */
export function doolhof() {
    const B = 8, H = 9, gezien = new Set(["0,0"]), open = [], stapel = [[0, 0]];
    let zaad = 7;
    const dobbel = (n) => { zaad = (zaad * 1103515245 + 12345) % 2147483648; return Math.floor(zaad / 65536) % n; };
    const buren = ([i, j]) => [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < B && b < H);
    while (stapel.length) {
        const hier = stapel[stapel.length - 1];
        const nieuw = buren(hier).filter((b) => !gezien.has(b.join()));
        if (!nieuw.length) { stapel.pop(); continue; }
        const b = nieuw[dobbel(nieuw.length)];
        gezien.add(b.join());
        open.push([hier, b]);
        stapel.push(b);
    }
    for (let n = 0; n < 12; n++) {
        const a = [dobbel(B), dobbel(H)], opties = buren(a);
        open.push([a, opties[dobbel(opties.length)]]);
    }
    return { B, H, open };
}

export function plan(o) {
    const g = gereedschap(o);
    const { vul, zet, muren } = g;
    const G = GEBIED, M = MUUR;

    // ---- grond en lucht ----
    vul(G.x1, 1, G.z1, G.x2, HOOG, G.z2, "lucht");
    vul(G.x1, -3, G.z1, G.x2, -1, G.z2, "aarde");
    vul(G.x1, 0, G.z1, G.x2, 0, G.z2, "gras");
    vul(M.x1, 0, M.z1, M.x2, 0, 6, "glad");
    vul(M.x1, 0, 7, M.x1 + 3, 0, M.z2, "glad");
    vul(-2, 0, 7, 6, 0, M.z2, "glad");           // de weg naar de poort
    vul(-31, 0, 17, 31, 0, 19, "glad");          // de weg tussen stroomhuis en kantine

    // ---- het riooldoolhof (onder de vloer) ----
    vul(-34, -3, -25, -8, -1, 4, "moskei");
    const d = doolhof(), vx = (i) => -32 + 3 * i, vz = (j) => -23 + 3 * j;
    for (let i = 0; i < d.B; i++) for (let j = 0; j < d.H; j++) {
        vul(vx(i), -2, vz(j), vx(i) + 1, -1, vz(j) + 1, "lucht");
        if ((i + j) % 2 === 0) zet(vx(i), -3, vz(j), "licht");
    }
    for (const [[a, b], [c, e]] of d.open) {
        vul(Math.min(vx(a), vx(c)), -2, Math.min(vz(b), vz(e)), Math.max(vx(a), vx(c)) + 1, -1, Math.max(vz(b), vz(e)) + 1, "lucht");
    }

    // ---- de buitenmuur ----
    muren(M.x1, M.z1, M.x2, M.z2, 1, 2, "diepsteen");
    muren(M.x1, M.z1, M.x2, M.z2, 3, 8, "steentjes");
    muren(M.x1, M.z1, M.x2, M.z2, 9, 9, "tralie");
    vul(0, 1, 56, 4, 6, 56, "diepsteen");
    vul(POORT.x1, POORT.y1, POORT.z, POORT.x2, POORT.y2, POORT.z, "tralie");
    vul(1, 0, 57, 3, 0, G.z2, "pad");
    g.bordMuur(5, 2, 55, "n", ["§lDE POORT", "Alleen open", "met " + NODIG, "sleutels!"]);
    g.bordMuur(-1, 2, 55, "n", ["Er zijn " + Object.keys(OPDRACHTEN).length, "opdrachten.", "Kies er zelf", NODIG + " uit!"]);

    // ---- de torens ----
    for (const [x, z] of [[-53, -47], [53, -47], [-53, 53], [53, 53]]) {
        vul(x - 1, 1, z - 1, x + 1, 8, z + 1, "steentjes");
        vul(x - 2, 9, z - 2, x + 2, 9, z + 2, "diepsteen");
        muren(x - 2, z - 2, x + 2, z + 2, 10, 10, "tralie");
        for (const a of [-2, 2]) for (const b of [-2, 2]) vul(x + a, 10, z + b, x + a, 12, z + b, "eikhek");
        vul(x - 2, 13, z - 2, x + 2, 13, z + 2, "donker");
        zet(x, 13, z, "licht");
    }

    // ---- het celgebouw ----
    vul(-33, 1, -24, 45, 5, 0, "steentjes");
    vul(-33, 6, -24, 45, 6, 0, "diepsteen");
    vul(-32, 1, -23, 32, 4, -22, "lucht");       // geheime gang
    vul(-32, 1, -13, 32, 5, -9, "lucht");        // gang met de cellen
    vul(34, 1, -23, 44, 5, -1, "lucht");         // politiekamer
    vul(33, 1, -12, 33, 3, -10, "lucht");
    vul(-33, 1, -12, -33, 3, -10, "lucht");
    vul(38, 1, 0, 40, 3, 0, "lucht");
    for (let x = -30; x <= 30; x += 6) zet(x, 6, -11, "licht");
    for (let x = -27; x <= 29; x += 8) zet(x, 0, -22, "licht");
    for (const x of [37, 42]) for (const z of [-20, -12, -4]) zet(x, 6, z, "licht");
    for (const p of [[-19, -23, 3], [9, -22, 4], [21, -23, 3], [-7, -22, 4]]) zet(p[0], p[2], p[1], "web");

    // ---- de cellen ----
    CELLEN.forEach((c, nr) => {
        const x = c.x, achter = c.noord ? c.z1 : c.z2, naar = c.noord ? 1 : -1;
        vul(x - 2, 1, c.z1, x + 2, 4, c.z2, "lucht");
        zet(x, 5, c.midden[2], "licht");
        const bed = c.noord ? 2 : 0;
        zet(x - 2, 1, achter + naar, "bed", { direction: bed, head_piece_bit: false });
        zet(x - 2, 1, achter, "bed", { direction: bed, head_piece_bit: true });
        zet(c.oven[0], c.oven[1], c.oven[2], "oven", { "minecraft:cardinal_direction": c.noord ? "south" : "north" });
        zet(x + 2, 1, achter + naar * 2, "ketel");
        zet(x - 2, 2, c.deur[2], "tralie");
        if (SPELERCELLEN.includes(nr)) {
            for (const z of c.zwak) zet(z[0], z[1], z[2], "zwak");
            g.bordMuur(x - 1, 3, -20, "z", ["Deze muur", "heeft barsten.", "Pak het houweel", "uit de oven!"]);
        }
        // Deur en hendel: de deur zelf komt later (zie zetDeur in main.js).
        vul(x, 1, c.deur[2], x, 2, c.deur[2], "lucht");
        zet(c.hendel[0], c.hendel[1], c.hendel[2], "hendel", { lever_direction: c.hendelkant, open_bit: false });
        g.bordMuur(x + 1, 3, c.hendel[2], c.noord ? "z" : "n", ["§lCEL " + (nr + 1), "", "Hendel =", "deur open"]);
    });

    // ---- de twee ingangen van het riool ----
    zet(-32, 0, -23, "lucht");
    for (const y of [-2, -1, 0]) zet(-32, y, -23, "ladder", { facing_direction: 3 });
    g.bordMuur(-31, 2, -23, "z", ["§lRIOOL", "Zoek het goud", "in het", "doolhof!"]);
    zet(-10, 0, 2, "lucht");
    for (const y of [-2, -1, 0]) zet(-10, y, 2, "ladder", { facing_direction: 2 });
    g.bordGrond(-8, 1, 3, "z", ["§lRIOOL", "Zoek het goud", "in het", "doolhof!"]);
    for (const w of ZWAK) zet(w[0], w[1], w[2], "zwak");

    // ---- de politiekamer ----
    vul(34, 0, -23, 44, 0, -1, "donker");
    vul(37, 1, -18, 39, 1, -18, "donker");       // bureau van de directeur
    zet(38, 2, -18, "lantaarn");
    vul(44, 1, -22, 44, 2, -20, "boeken");
    vul(34, 1, -4, 34, 1, -2, "ton");
    vul(40, 1, -9, 41, 2, -9, "boeken");         // iets om achter te schuilen
    zet(44, 1, -3, "werkbank"); zet(44, 1, -4, "taart");
    g.bordMuur(44, 3, -12, "w", ["§lSLEUTELS", "Alleen voor", "de politie!", "Afblijven!"]);
    g.bordMuur(38, 4, 1, "z", ["§lPOLITIEKAMER", "Verboden", "voor", "boeven"]);

    // ---- opdracht: de sportzaal ----
    const huis = (x1, z1, x2, z2, muur, vloer) => {
        vul(x1, 1, z1, x2, 6, z2, muur);
        vul(x1 + 1, 1, z1 + 1, x2 - 1, 5, z2 - 1, "lucht");
        vul(x1 + 1, 0, z1 + 1, x2 - 1, 0, z2 - 1, vloer);
        for (let x = x1 + 4; x < x2; x += 6) for (let z = z1 + 3; z < z2; z += 5) zet(x, 6, z, "licht");
    };
    huis(-50, -46, -20, -32, "berk", "eik");
    vul(-47, 1, -32, -45, 3, -32, "lucht");
    vul(BAD.x1, 0, -45, BAD.x2, 0, -33, "lucht");
    vul(BAD.x1, -1, -45, BAD.x2, -1, -33, "water");
    [[-42, -40], [-38, -39], [-34, -40], [-30, -38]].forEach(([x, z], i) => vul(x, 0, z, x + 1, 0, z + 1, i % 2 ? "roodwol" : "groenwol"));
    g.bordMuur(-48, 2, -31, "z", ["§lSPORTZAAL", "Spring naar", "het goud.", "Niet vallen!"]);

    // ---- opdracht: rood-groen ----
    huis(-14, -46, 14, -32, "grijswol", "witwol");
    vul(-12, 1, -32, -10, 3, -32, "lucht");
    for (const x of STROKEN) vul(x, 0, -45, x + 1, 0, -33, "limoen");
    g.bordMuur(-13, 2, -31, "z", ["§lROOD-GROEN", "Groen = lopen", "Rood = stop!", ""]);

    // ---- opdracht: de slapende wachter ----
    huis(20, -46, 50, -32, "donker", "eik");
    vul(22, 1, -32, 24, 3, -32, "lucht");
    vul(STIL_VANAF, 0, -45, 49, 0, -33, "grijswol");
    vul(STIL_VANAF, 0, -45, STIL_VANAF, 0, -33, "roodwol");
    for (const x of [33, 38]) { vul(x, 1, -45, x, 2, -41, "boeken"); vul(x + 2, 1, -37, x + 2, 2, -33, "boeken"); }
    zet(45, 1, -43, "bed", { direction: 2, head_piece_bit: false });
    zet(45, 1, -44, "bed", { direction: 2, head_piece_bit: true });
    g.bordMuur(21, 2, -31, "z", ["§lSSST!", "Hier slaapt", "een wachter.", "SLUIPEN!"]);

    // ---- opdracht: het stroomhuis ----
    huis(-50, 12, -32, 24, "diepsteen", "glad");
    vul(-32, 1, 17, -32, 3, 19, "lucht");
    CODEHENDELS.forEach((h, i) => {
        zet(h[0], h[1], h[2], "hendel", { lever_direction: "south", open_bit: false });
        zet(h[0], 4, 12, "roodwol");
        g.bordMuur(h[0], 3, 13, "z", ["§lHENDEL " + (i + 1), "groen = AAN", "rood = UIT", ""]);
    });
    g.bordMuur(-31, 2, 16, "o", ["§lSTROOMHUIS", "De code hangt", "in de kantine", "(overkant)"]);

    // ---- opdracht: de kantine ----
    huis(32, 12, 50, 24, "eik", "berk");
    vul(32, 1, 17, 32, 3, 19, "lucht");
    for (const x of [36, 40]) for (const z of [15, 21]) { vul(x, 1, z, x + 1, 1, z, "donker"); zet(x - 1, 1, z, "ton"); }
    zet(48, 1, 13, "oven"); zet(47, 1, 13, "werkbank"); zet(46, 1, 13, "taart");
    g.bordMuur(CODEBORD[0], CODEBORD[1], CODEBORD[2], "w", ["§lCODE", "", "", ""]);
    g.bordMuur(31, 2, 16, "w", ["§lKANTINE", "Dikke Dirk", "wil 3 koekjes", "uit de kisten"]);
    KOEKKISTEN.forEach((k) => {
        g.kist(k[0], k[1], k[2], [["minecraft:cookie", 1]]);
        zet(k[0], 0, k[2], "licht");
    });

    // ---- de gouden blokken ----
    for (const id in OPDRACHTEN) { const p = OPDRACHTEN[id].doel; if (p) zet(p[0], p[1], p[2], "goud"); }

    // ---- de binnenplaats, met plekken om je te verstoppen ----
    for (let x = -48; x <= 48; x += 12) for (const z of [-28, 8, 28, 38, 48]) if (Math.abs(x) > 1 || z < 0) zet(x, 0, z, "licht");
    for (const z of [6, 16, 26, 36, 46]) { zet(-2, 0, z, "licht"); zet(6, 0, z, "licht"); }
    for (const z of [-20, -8]) { zet(-45, 0, z, "licht"); zet(50, 0, z, "licht"); }
    for (const [x, z] of [[-26, 12], [-12, 11], [10, 12], [24, 11], [-9, 24], [11, 30], [28, 28], [-28, 28], [-46, 30],
        [44, 30], [-34, 42], [34, 41], [-12, 48], [14, 46], [-46, 48], [44, 49], [-44, -26], [-20, -28], [15, -28], [46, -26], [-42, -6], [51, -5]]) {
        vul(x, 1, z, x + 2, 2, z + 1, "eik");
        zet(x, 3, z, "ton");
    }
    // heggen en bomen
    for (const [x, z] of [[-24, 22], [14, 22], [-40, 38], [30, 45], [-18, 42], [18, 34]]) vul(x, 1, z, x + 6, 2, z, "blad", { persistent_bit: true });
    for (const [x, z] of [[-44, 40], [40, 38], [-30, 50], [30, 51], [-14, 36], [22, 42]]) {
        vul(x - 2, 4, z - 2, x + 2, 5, z + 2, "blad", { persistent_bit: true });
        vul(x - 1, 6, z - 1, x + 1, 6, z + 1, "blad", { persistent_bit: true });
        vul(x, 1, z, x, 5, z, "eikstam");
    }
    // basketbalveld
    vul(-26, 0, 30, -15, 0, 36, "oranje");
    muren(-26, 30, -15, 36, 0, 0, "witwol");
    vul(-27, 1, 33, -27, 4, 33, "donkerhek");
    vul(-27, 5, 32, -27, 6, 34, "witwol");
    // gewichten om sterk van te worden
    for (const x of [19, 23]) { zet(x, 1, 31, "ijzer"); zet(x + 2, 1, 31, "ijzer"); zet(x + 1, 1, 31, "donker"); }
    g.bordGrond(8, 1, 21, "w", ["§lWEGWIJZER", "West: stroom", "Oost: kantine", "Zuid: poort"]);
    return g.ops;
}
