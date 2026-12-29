import { gereedschap } from "./bouwer.js";

// ============================================================
//  DE PLATTEGROND
//  noord = -z, zuid = +z, west = -x, oost = +x, y 0 = de vloer
//
//      +-------------------- muur ---------------------+
//      |        gang achter de cellen (geheim)         |
//      |     [cel][cel][cel][JIJ][cel][cel][cel] |poli-|
//   ===riool   ------ gang met de hendels ------  tie- |
//      |     [cel][cel][cel][cel][cel][cel][cel] |kamer|
//      |                                               |
//      |                 binnenplaats                  |
//      +--------------------[POORT]--------------------+
// ============================================================

export const GEBIED = { x1: -42, z1: -38, x2: 42, z2: 38 };
export const MUUR = { x1: -32, z1: -32, x2: 37, z2: 31 };
export const HOOG = 18;
const KOLOMMEN = [-18, -12, -6, 0, 6, 12, 18];

/** Alle cellen. Jij krijgt nummer 3, een tweede speler 2, een derde 4. */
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
export const SPELERCELLEN = [3, 2, 4];

/** Zwakke muren die niet bij een cel horen. */
export const ZWAK = [];
for (const y of [1, 2]) for (const z of [-23, -22]) ZWAK.push([21, y, z]);       // geheime gang -> politiekamer
for (const y of [-2, -1]) for (const z of [-17, -16]) ZWAK.push([-32, y, z]);    // riool -> buiten

export const KLUIS = [28, 1, -12];
export const POORT = { x1: 1, x2: 3, y1: 1, y2: 4, z: 31 };

/** Waar de politie staat. toren = blijft boven en kijkt rond. */
export const AGENTEN = [
    // gang met de cellen
    { p: [-17, 1, -11] }, { p: [-6, 1, -10] }, { p: [7, 1, -12] }, { p: [17, 1, -11] },
    // politiekamer
    { p: [25, 1, -17], s: "directeur" }, { p: [24, 1, -5] },
    // binnenplaats
    { p: [-26, 1, -10] }, { p: [-18, 1, 9] }, { p: [-6, 1, 20] }, { p: [10, 1, 8] },
    { p: [16, 1, 22] }, { p: [33, 1, -8] }, { p: [5, 1, -28] },
    // de poort
    { p: [-2, 1, 28] }, { p: [6, 1, 28] },
    // het riool
    { p: [-29, -2, -10] },
    // de torens
    { p: [-29, 10, -29], toren: true }, { p: [34, 10, -29], toren: true },
    { p: [-29, 10, 28], toren: true }, { p: [34, 10, 28], toren: true }
];
/** Boeven die mogen luchten op de binnenplaats. */
export const LUCHTEN = [[-14, 1, 14], [-10, 1, 6], [4, 1, 14], [20, 1, 12], [26, 1, 20]];

export function plan(o) {
    const g = gereedschap(o);
    const { vul, zet, muren } = g;
    const G = GEBIED, M = MUUR;

    // ---- grond en lucht ----
    vul(G.x1, 1, G.z1, G.x2, HOOG, G.z2, "lucht");
    vul(G.x1, -3, G.z1, G.x2, -1, G.z2, "aarde");
    vul(G.x1, 0, G.z1, G.x2, 0, G.z2, "gras");
    vul(M.x1, 0, M.z1, M.x2, 0, M.z2, "glad");

    // ---- het riool (onder de vloer) ----
    vul(-39, -3, -24, -18, -1, -8, "moskei");
    vul(-30, -2, -23, -19, -1, -22, "lucht");
    vul(-30, -2, -10, -19, -1, -9, "lucht");
    vul(-20, -2, -23, -19, -1, -9, "lucht");
    vul(-30, -2, -23, -29, -1, -9, "lucht");
    vul(-37, -2, -17, -31, -1, -16, "lucht");
    for (const p of [[-25, -22], [-29, -20], [-20, -14], [-25, -10], [-29, -12], [-35, -17]]) zet(p[0], -3, p[1], "licht");

    // ---- de buitenmuur ----
    muren(M.x1, M.z1, M.x2, M.z2, 1, 2, "diepsteen");
    muren(M.x1, M.z1, M.x2, M.z2, 3, 8, "steentjes");
    muren(M.x1, M.z1, M.x2, M.z2, 9, 9, "tralie");
    // de poort
    vul(0, 1, 31, 4, 6, 31, "diepsteen");
    vul(POORT.x1, POORT.y1, POORT.z, POORT.x2, POORT.y2, POORT.z, "tralie");
    vul(1, 0, 32, 3, 0, G.z2, "pad");
    g.bordMuur(5, 2, 30, "n", ["§lDE POORT", "Alleen open", "met de", "sleutel!"]);

    // ---- de torens ----
    for (const [x, z] of [[-29, -29], [34, -29], [-29, 28], [34, 28]]) {
        vul(x - 1, 1, z - 1, x + 1, 8, z + 1, "steentjes");
        vul(x - 2, 9, z - 2, x + 2, 9, z + 2, "diepsteen");
        muren(x - 2, z - 2, x + 2, z + 2, 10, 10, "tralie");
        for (const a of [-2, 2]) for (const b of [-2, 2]) vul(x + a, 10, z + b, x + a, 12, z + b, "eikhek");
        vul(x - 2, 13, z - 2, x + 2, 13, z + 2, "donker");
        zet(x, 13, z, "licht");
    }

    // ---- het gebouw ----
    vul(-21, 1, -24, 29, 5, 0, "steentjes");
    vul(-21, 6, -24, 29, 6, 0, "diepsteen");
    vul(-20, 1, -23, 20, 4, -22, "lucht");       // geheime gang
    vul(-20, 1, -13, 20, 5, -9, "lucht");        // gang met de cellen
    vul(22, 1, -23, 28, 5, -1, "lucht");         // politiekamer
    vul(21, 1, -12, 21, 3, -10, "lucht");
    vul(-21, 1, -12, -21, 3, -10, "lucht");
    vul(24, 1, 0, 26, 3, 0, "lucht");
    for (let x = -18; x <= 18; x += 6) zet(x, 6, -11, "licht");
    for (const x of [-17, -5, 7, 18]) zet(x, 0, -22, "licht");
    for (const z of [-20, -12, -4]) zet(25, 6, z, "licht");
    for (const p of [[-12, -23, 3], [3, -22, 4], [14, -23, 3], [-7, -22, 4]]) zet(p[0], p[2], p[1], "web");

    // ---- de cellen ----
    CELLEN.forEach((c, nr) => {
        const mijn = SPELERCELLEN.includes(nr);
        const x = c.x, achter = c.noord ? c.z1 : c.z2, naar = c.noord ? 1 : -1;
        vul(x - 2, 1, c.z1, x + 2, 4, c.z2, "lucht");
        zet(x, 5, c.midden[2], "licht");
        const bed = c.noord ? 2 : 0;
        zet(x - 2, 1, achter + naar, "bed", { direction: bed, head_piece_bit: false });
        zet(x - 2, 1, achter, "bed", { direction: bed, head_piece_bit: true });
        zet(c.oven[0], c.oven[1], c.oven[2], "oven", { "minecraft:cardinal_direction": c.noord ? "south" : "north" });
        zet(x + 2, 1, achter + naar * 2, "ketel");
        zet(x - 2, 2, c.deur[2], "tralie");
        if (mijn) {
            for (const z of c.zwak) zet(z[0], z[1], z[2], "zwak");
            g.bordMuur(x - 1, 3, -20, "z", ["Deze muur", "heeft barsten.", "Had ik maar een", "pikhouweel..."]);
        }
        // Deur en hendel: de deur zelf komt later (zie zetDeur in main.js).
        vul(x, 1, c.deur[2], x, 2, c.deur[2], "lucht");
        zet(c.hendel[0], c.hendel[1], c.hendel[2], "hendel", { lever_direction: c.hendelkant, open_bit: false });
        g.bordMuur(x + 1, 3, c.hendel[2], c.noord ? "z" : "n", ["§lCEL " + (nr + 1), "", "Hendel =", "deur open"]);
    });

    // ---- van de geheime gang naar het riool ----
    vul(-20, 0, -23, -20, 0, -23, "lucht");
    for (const y of [-2, -1, 0]) zet(-20, y, -23, "ladder", { facing_direction: 3 });
    g.bordMuur(-20, 2, -22, "o", ["§lRIOOL", "Bah, wat", "stinkt het", "hier!"]);
    // en aan de andere kant weer naar boven
    vul(-37, 0, -16, -37, 0, -16, "lucht");
    for (const y of [-2, -1, 0]) zet(-37, y, -16, "ladder", { facing_direction: 5 });
    for (const w of ZWAK) zet(w[0], w[1], w[2], "zwak");

    // ---- de politiekamer ----
    vul(22, 0, -23, 28, 0, -1, "donker");
    vul(24, 1, -19, 26, 1, -19, "donker");       // bureau van de directeur
    zet(25, 2, -19, "lantaarn");
    zet(28, 1, -22, "boeken"); zet(28, 2, -22, "boeken"); zet(28, 1, -21, "boeken"); zet(28, 2, -21, "boeken");
    vul(22, 1, -4, 22, 1, -2, "ton");
    zet(28, 1, -3, "werkbank"); zet(28, 1, -4, "taart");
    g.kist(KLUIS[0], KLUIS[1], KLUIS[2], [["gv:sleutel", 1], ["minecraft:bread", 3]]);
    g.bordMuur(28, 3, -12, "w", ["§lSLEUTELS", "Alleen voor", "de politie!", "Afblijven!"]);
    g.bordMuur(22, 3, -13, "o", ["§lPOLITIE", "Verboden", "voor", "boeven"]);

    // ---- de binnenplaats, met plekken om je te verstoppen ----
    for (let x = -26; x <= 34; x += 10) for (const z of [-28, 4, 14, 24]) zet(x, 0, z, "licht");
    for (const z of [-20, -8]) { zet(-27, 0, z, "licht"); zet(33, 0, z, "licht"); }
    for (const [x, z] of [[-22, 6], [-3, 9], [9, 17], [20, 5], [28, 14], [-12, 24], [12, 26], [-24, 18]]) {
        vul(x, 1, z, x + 2, 2, z + 1, "eik");
        zet(x, 3, z, "ton");
    }
    // basketbalveld
    vul(-12, 0, 12, -5, 0, 20, "oranje");
    muren(-12, 12, -5, 20, 0, 0, "witwol");
    vul(-13, 1, 16, -13, 4, 16, "donkerhek");
    vul(-13, 5, 15, -13, 6, 17, "witwol");
    // gewichten om sterk van te worden
    for (const x of [19, 23]) { zet(x, 1, 18, "ijzer"); zet(x + 2, 1, 18, "ijzer"); zet(x + 1, 1, 18, "donker"); }
    g.bordGrond(25, 1, 3, "z", ["§lLUCHTPLAATS", "Niet rennen,", "niet graven,", "niet ontsnappen"]);
    return g.ops;
}
