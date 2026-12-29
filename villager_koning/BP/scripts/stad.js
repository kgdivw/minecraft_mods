import { gereedschap } from "./bouwer.js";

// ============================================================
//  DE BOUWTEKENING VAN JOUW DORP
//
//  Een dorp met een muur eromheen, akkers voor de poort en
//  achterin het paleis van de koning.
//
//  o = het midden van de poort, y = de grond.
//      z kleiner <- de weg naar het pillagerkamp (de vijand!)
//      z  0..62  -> binnen de muur
//      z 14..26  -> het plein met de fontein
//      z 40..58  -> het paleis
//
//    lege plek | SMID    | plein | BIBLIOTHEEK | lege plek
//    lege plek | BAKKER  |       | GENEZER     | lege plek
//    lege plek |  slaapkamer PALEIS schatkamer | lege plek
//    de wei                                      de tuin
// ============================================================

export const GEBIED = { x1: -40, z1: -30, x2: 40, z2: 68 };
export const HOOG = 36;

// Hier kun je huizen bijbouwen. De deur kijkt naar "kant".
export const KAVELS = [
    { x: -24, z: 9, kant: "z" }, { x: 24, z: 9, kant: "z" },
    { x: -24, z: 31, kant: "n" }, { x: 24, z: 31, kant: "n" },
    { x: -27, z: 46, kant: "n" }, { x: 27, z: 46, kant: "n" }
];

export function plekken(o) {
    const p = (x, y, z) => ({ x: o.x + x + 0.5, y: o.y + y, z: o.z + z + 0.5 });
    const b = (x, y, z) => ({ x: o.x + x, y: o.y + y, z: o.z + z });
    const wetborden = [];
    // Drie naast elkaar, twee rijen, op de linkermuur van de troonzaal.
    for (const y of [4, 3]) for (const z of [47, 49, 51]) wetborden.push(b(-7, y, z));
    return {
        poort: p(0, 1, -8),
        plein: p(0, 1, 11),
        aanvalStart: [p(-8, 1, -26), p(0, 1, -27), p(8, 1, -26), p(-4, 1, -24), p(4, 1, -24)],
        wetborden: wetborden,
        midden: p(0, 1, 28),
        weide: [p(-30, 1, 55), p(-27, 1, 57), p(-24, 1, 55), p(-28, 1, 54)],
        kavels: KAVELS.map((k) => p(k.x, 1, k.z)),
        // Waar iedereen thuishoort. Meer dorpelingen dan plekken? Dan opnieuw vooraan.
        posten: {
            boer: [p(-10, 1, 20), p(10, 1, 20), p(-5, 1, 34), p(5, 1, 34), p(-16, 1, 20), p(16, 1, 20)],
            boogschutter: [p(-8, 1, 16), p(8, 1, 16), p(-8, 1, 24), p(8, 1, 24), p(-20, 1, 20), p(20, 1, 20)],
            ridder: [p(-3, 1, 5), p(3, 1, 5), p(-3, 1, 50), p(3, 1, 50), p(-4, 1, 37), p(4, 1, 37)],
            smid: [p(-5, 1, 9), p(-5, 1, 12)],
            bibliothecaris: [p(5, 1, 9), p(5, 1, 7), p(5, 1, 12)],
            genezer: [p(5, 1, 31), p(5, 1, 28)],
            golem: [p(-12, 1, 17), p(12, 1, 17), p(-12, 1, 24), p(12, 1, 24)],
            nar: [p(4, 1, 46), p(-4, 1, 45)]
        }
    };
}

/** Van "zoveel opzij, zoveel naar buiten" naar x en z, voor elke kant van een huis. */
function langsKant(cx, cz, kant, langs, uit) {
    if (kant === "o") return [cx + uit, cz + langs];
    if (kant === "w") return [cx - uit, cz + langs];
    if (kant === "z") return [cx + langs, cz + uit];
    return [cx + langs, cz - uit];
}

const BLOEMEN = ["klaproos", "paardenbloem", "korenbloem"];

/** Een huis van (2r+1) bij (2r+1). De deur zit aan "kant". */
function huis(g, cx, cz, r, kant, s) {
    const { vul, zet, muren, bordMuur, kist } = g;
    vul(cx - r - 1, 1, cz - r - 1, cx + r + 1, 7 + r, cz + r + 1, "lucht");
    vul(cx - r, 0, cz - r, cx + r, 0, cz + r, "keien");
    vul(cx - r + 1, 0, cz - r + 1, cx + r - 1, 0, cz + r - 1, "spar");
    muren(cx - r, cz - r, cx + r, cz + r, 1, 1, "keien");
    muren(cx - r, cz - r, cx + r, cz + r, 2, 4, s.muur);
    for (const dx of [-r, r]) for (const dz of [-r, r]) vul(cx + dx, 1, cz + dz, cx + dx, 4, cz + dz, "eikstam");
    // het dak, van binnen hol
    for (let k = 0; k <= r + 1; k++) vul(cx - r - 1 + k, 5 + k, cz - r - 1, cx + r + 1 - k, 5 + k, cz + r + 1, s.dak);
    for (let k = 0; k < r; k++) vul(cx - r + 1 + k, 5 + k, cz - r + 1, cx + r - 1 - k, 5 + k, cz + r - 1, "lucht");
    zet(cx, 4 + r, cz, "glow");
    for (const k of ["n", "z", "o", "w"]) {
        if (k === kant) continue;
        const [x1, z1] = langsKant(cx, cz, k, -1, r), [x2, z2] = langsKant(cx, cz, k, 1, r);
        vul(x1, 2, z1, x2, 3, z2, "glas");
    }
    const [dx, dz] = langsKant(cx, cz, kant, 0, r);
    vul(dx, 1, dz, dx, 2, dz, "lucht");
    for (const l of [-2, 2]) {
        const [rx, rz] = langsKant(cx, cz, kant, l, r), [bx, bz] = langsKant(cx, cz, kant, l, r + 1);
        zet(rx, 2, rz, "glas");
        zet(bx, 0, bz, "gras");
        zet(bx, 1, bz, BLOEMEN[Math.abs(cx + cz + l) % 3]);
    }
    if (s.bord) {
        const [bx, bz] = langsKant(cx, cz, kant, 0, r + 1);
        bordMuur(bx, 3, bz, kant, s.bord);
    }
    for (const [x, y, z, naam, staten] of s.binnen || []) zet(cx + x, y, cz + z, naam, staten);
    if (s.kist) kist(cx + s.kist[0], 1, cz + s.kist[1], s.kist[2]);
}

const DAKKEN = ["spar", "roodsteen", "donker"];

/** Een nieuw huis op kavel nummer nr. */
function kavelHuis(g, nr) {
    const k = KAVELS[nr];
    // Het bed en de kist staan tegen de achterkant, dus niet bij de deur.
    const a = k.kant === "z" ? -1 : 1;
    huis(g, k.x, k.z, 3, k.kant, {
        muur: nr % 2 ? "berk" : "eik", dak: DAKKEN[nr % 3],
        bord: ["", "§lHUIS " + (nr + 1), "van het dorp", ""],
        binnen: [[-2, 1, 2 * a, "bed", { direction: 3, head_piece_bit: false }], [-1, 1, 2 * a, "bed", { direction: 3, head_piece_bit: true }], [2, 1, 0, "werkbank"]],
        kist: [2, 2 * a, [["minecraft:emerald", 4], ["minecraft:bread", 6], ["minecraft:cookie", 8]]]
    });
}

export function huisPlan(o, nr) {
    const g = gereedschap(o);
    kavelHuis(g, nr);
    return g.ops;
}

export function stadPlan(o, huizen) {
    const g = gereedschap(o);
    const { vul, zet, muren, trap, bordMuur, bordGrond, kist } = g;
    const G = GEBIED;

    function boom(x, z) {
        vul(x - 2, 4, z - 2, x + 2, 5, z + 2, "eikblad");
        vul(x - 1, 6, z - 1, x + 1, 7, z + 1, "eikblad");
        vul(x, 1, z, x, 5, z, "eikstam");
    }
    function lantaarnpaal(x, z) {
        vul(x, 1, z, x, 2, z, "eikhek");
        zet(x, 3, z, "lantaarn");
    }

    // --------------------------------------------------
    //  1. DE GROND EN DE AKKERS
    // --------------------------------------------------
    vul(G.x1, 1, G.z1, G.x2, HOOG, G.z2, "lucht");
    vul(G.x1, -6, G.z1, G.x2, -1, G.z2, "aarde");
    vul(G.x1, 0, G.z1, G.x2, 0, G.z2, "gras");
    vul(-2, 0, G.z1, 2, 0, 1, "pad");
    const gewassen = [[-28, "tarwe"], [-17, "wortel"], [17, "aardappel"], [28, "tarwe"]];
    for (const [cx, gewas] of gewassen) {
        vul(cx - 4, 0, -24, cx + 4, 0, -7, "akker", { moisturized_amount: 7 });
        vul(cx - 4, 1, -24, cx + 4, 1, -7, gewas, { growth: 7 });
        vul(cx, 1, -24, cx, 1, -7, "lucht");
        vul(cx, 0, -24, cx, 0, -7, "water");
    }
    // vogelverschrikkers tussen de akkers
    for (const x of [-22, 23]) {
        vul(x, 1, -15, x, 2, -15, "eikhek");
        zet(x, 3, -15, "hooi");
        zet(x, 4, -15, "pompoen");
    }
    for (const z of [-26, -18, -10]) for (const x of [-5, 5]) lantaarnpaal(x, z);
    for (const [x, z] of [[-37, -20], [37, -22], [-10, -14], [10, -20], [-37, -6], [37, -8]]) boom(x, z);
    bordGrond(-4, 1, -8, "n", ["§lHET DORP", "van de", "§2VILLAGER-", "§2KONING"]);

    // --------------------------------------------------
    //  2. DE MUUR, DE TORENS EN DE POORT
    // --------------------------------------------------
    for (const e of [0, 1]) {
        muren(-36 + e, e, 36 - e, 62 - e, 0, 2, "keien");
        muren(-36 + e, e, 36 - e, 62 - e, 3, 5, "steentjes");
    }
    for (let i = -36; i <= 36; i += 2) for (const z of [0, 62]) zet(i, 6, z, "kantel");
    for (let z = 0; z <= 62; z += 2) for (const x of [-36, 36]) zet(x, 6, z, "kantel");

    function toren(cx, cz, r, hoog, dak) {
        vul(cx - r, 0, cz - r, cx + r, 3, cz + r, "keien");
        vul(cx - r, 4, cz - r, cx + r, hoog, cz + r, "steentjes");
        vul(cx - r - 1, hoog + 1, cz - r - 1, cx + r + 1, hoog + 1, cz + r + 1, "spar");
        muren(cx - r - 1, cz - r - 1, cx + r + 1, cz + r + 1, hoog + 2, hoog + 2, "eikhek");
        for (const dx of [-r, r]) for (const dz of [-r, r]) vul(cx + dx, hoog + 2, cz + dz, cx + dx, hoog + 4, cz + dz, "eikstam");
        zet(cx, hoog + 2, cz, "glow");
        for (let k = r + 1; k >= 0; k--) vul(cx - k, hoog + 5 + (r + 1 - k), cz - k, cx + k, hoog + 5 + (r + 1 - k), cz + k, dak);
        zet(cx, hoog + 7 + r, cz, "lantaarn");
    }
    for (const cx of [-34, 34]) for (const cz of [2, 60]) toren(cx, cz, 3, 9, "roodsteen");
    toren(-6, 1, 2, 9, "turquoise");
    toren(6, 1, 2, 9, "turquoise");
    vul(-3, 1, 0, 3, 9, 1, "steentjes");
    vul(-2, 1, 0, 2, 5, 1, "lucht");
    vul(-1, 6, 0, 1, 6, 1, "lucht");
    vul(-2, 0, 0, 2, 0, 1, "spar");
    for (const x of [-3, -1, 1, 3]) zet(x, 10, 0, "kantel");
    zet(0, 8, -1, "smaragd");
    for (const x of [-6, 6]) {                                    // groene vlaggen naast de poort
        vul(x - 1, 5, -2, x + 1, 8, -2, "groenwol");
        zet(x, 7, -2, "goud");
        zet(x, 4, -2, "groenwol");
    }

    // --------------------------------------------------
    //  3. DE WEGEN EN HET PLEIN
    // --------------------------------------------------
    vul(-2, 0, 2, 2, 0, 40, "pad");
    vul(-31, 0, 19, 31, 0, 21, "pad");
    vul(-6, 0, 14, 6, 0, 26, "steentjes");
    for (const s of [-1, 1]) {
        vul(s * 24, 0, 13, s * 24, 0, 27, "pad");
        vul(s * 31, 0, 21, s * 31, 0, 41, "pad");
        vul(s * 27, 0, 41, s * 31, 0, 42, "pad");
        vul(s * 3, 0, 9, s * 7, 0, 9, "pad");
        vul(s * 3, 0, 31, s * 7, 0, 31, "pad");
    }
    // de fontein
    vul(-3, 1, 17, 3, 1, 23, "steentjes");
    vul(-2, 0, 18, 2, 0, 22, "steentjes");
    vul(-2, 1, 18, 2, 1, 22, "water");
    vul(0, 1, 20, 0, 3, 20, "kwarts");
    zet(0, 4, 20, "smaragd");
    for (const x of [-3, 3]) for (const z of [17, 23]) zet(x, 2, z, "lantaarn");
    // de dorpsbel
    zet(4, 1, 14, "steentjes");
    zet(4, 2, 14, "bel", { attachment: "standing", direction: 0 });
    bordGrond(5, 1, 14, "n", ["§lDORPSBEL", "tik erop en", "iedereen komt", "naar je toe!"]);
    // marktkraampjes op het plein
    for (const [s, kleur] of [[-1, "roodwol"], [1, "geelwol"]]) {
        for (const z of [25, 28]) for (const x of [9, 13]) vul(s * x, 1, z, s * x, 3, z, "eikhek");
        vul(s * 9, 4, 25, s * 13, 4, 28, "witwol");
        for (const x of [9, 11, 13]) vul(s * x, 4, 25, s * x, 4, 28, kleur);
        zet(s * 10, 1, 27, "ton");
        zet(s * 11, 1, 27, "hooi");
        zet(s * 12, 1, 27, "pompoen");
    }
    for (const x of [-4, 4]) for (const z of [4, 36]) lantaarnpaal(x, z);
    for (const s of [-1, 1]) {
        lantaarnpaal(s * 18, 18);
        lantaarnpaal(s * 28, 22);
        boom(s * 13, 38);
        boom(s * 30, 26);
    }

    // --------------------------------------------------
    //  4. DE WERKPLAATSEN
    // --------------------------------------------------
    huis(g, -12, 9, 4, "o", {
        muur: "steentjes", dak: "donker", bord: ["", "§8§lSMEDERIJ", "alles weer heel", ""],
        binnen: [[-3, 1, -3, "smidoven"], [-2, 1, -3, "oven"], [-1, 1, -3, "aambeeld"], [-3, 1, 0, "slijpsteen"], [-3, 1, 2, "werkbank"], [0, 1, 3, "ijzer"]],
        kist: [-3, 3, [["minecraft:iron_helmet", 1], ["minecraft:iron_leggings", 1], ["minecraft:iron_boots", 1], ["minecraft:shield", 1], ["minecraft:iron_ingot", 8]]]
    });
    huis(g, 12, 9, 4, "w", {
        muur: "berk", dak: "turquoise", bord: ["", "§5§lBIBLIOTHEEK", "betoveren", ""],
        binnen: [[3, 1, -3, "boeken"], [3, 2, -3, "boeken"], [2, 1, -3, "boeken"], [2, 2, -3, "boeken"], [1, 1, -3, "boeken"], [1, 2, -3, "boeken"],
            [3, 1, 3, "boeken"], [3, 2, 3, "boeken"], [2, 1, 3, "boeken"], [2, 2, 3, "boeken"], [2, 1, 0, "tovertafel"], [-1, 1, -3, "lessenaar"]],
        kist: [0, 3, [["minecraft:book", 6], ["minecraft:lapis_lazuli", 16], ["minecraft:experience_bottle", 8]]]
    });
    huis(g, -12, 31, 4, "o", {
        muur: "eik", dak: "roodsteen", bord: ["", "§6§lBAKKER", "vers brood", ""],
        binnen: [[-3, 1, -3, "oven"], [-2, 1, -3, "oven"], [-1, 1, -3, "rookoven"], [-3, 1, 0, "hooi"], [0, 1, 3, "ton"], [1, 1, 3, "ton"], [0, 1, 0, "eik"], [0, 2, 0, "taart"]],
        kist: [-3, 3, [["minecraft:bread", 32], ["minecraft:cooked_beef", 16], ["minecraft:pumpkin_pie", 8], ["minecraft:cookie", 16]]]
    });
    huis(g, 12, 31, 4, "w", {
        muur: "kwarts", dak: "roodsteen", bord: ["", "§c§lGENEZER", "word weer beter", ""],
        binnen: [[2, 1, -3, "bed", { direction: 3, head_piece_bit: false }], [3, 1, -3, "bed", { direction: 3, head_piece_bit: true }],
            [2, 1, -1, "bed", { direction: 3, head_piece_bit: false }], [3, 1, -1, "bed", { direction: 3, head_piece_bit: true }], [3, 1, 3, "brouwsel"], [2, 1, 3, "ketel"]],
        kist: [0, 3, [["minecraft:golden_apple", 6], ["minecraft:honey_bottle", 8]]]
    });

    // --------------------------------------------------
    //  5. DE KAVELS: hier komen nieuwe huizen
    // --------------------------------------------------
    KAVELS.forEach((k, nr) => {
        if (nr < huizen) { kavelHuis(g, nr); return; }
        muren(k.x - 3, k.z - 3, k.x + 3, k.z + 3, 0, 0, "grind");
        for (const x of [-3, 3]) for (const z of [-3, 3]) zet(k.x + x, 1, k.z + z, "eikhek");
        bordGrond(k.x, 1, k.z, k.kant, ["§lBOUWGROND", "tik met je", "scepter voor", "een nieuw huis"]);
    });

    // --------------------------------------------------
    //  6. DE WEI EN DE TUIN
    // --------------------------------------------------
    muren(-33, 52, -21, 59, 1, 1, "eikhek");
    vul(-32, 0, 58, -30, 0, 58, "water");
    zet(-22, 1, 58, "hooi");
    zet(-23, 1, 58, "hooi");
    zet(-22, 2, 58, "hooi");
    for (let x = 22; x <= 32; x += 2) {
        for (let z = 53; z <= 58; z += 1) zet(x, 1, z, BLOEMEN[((x / 2) + z) % 3]);
    }
    trap(27, 1, 51, "z", "eiktrap");
    trap(26, 1, 51, "z", "eiktrap");

    // --------------------------------------------------
    //  7. HET PALEIS
    // --------------------------------------------------
    // de twee vleugels
    for (const s of [-1, 1]) {
        vul(s * 8, 0, 42, s * 18, 0, 56, "spar");
        muren(s * 8, 42, s * 18, 56, 1, 1, "steentjes");
        muren(s * 8, 42, s * 18, 56, 2, 6, "kwarts");
        for (const z of [42, 49, 56]) vul(s * 18, 1, z, s * 18, 6, z, "eikstam");
        for (const z of [45, 52]) vul(s * 18, 3, z - 1, s * 18, 4, z + 1, "glas");
        for (const z of [42, 56]) vul(s * 12, 3, z, s * 14, 4, z, "glas");
        for (let k = 0; k <= 5; k++) vul(s * 8, 7 + k, 41 + k, s * (19 - k), 7 + k, 57 - k, "turquoise");
        for (const z of [46, 52]) zet(s * 13, 7, z, "licht");
    }
    // de troonzaal
    vul(-8, 0, 40, 8, 0, 58, "steentjes");
    muren(-8, 40, 8, 58, 1, 1, "steentjes");
    muren(-8, 40, 8, 58, 2, 11, "kwarts");
    vul(-7, 1, 41, 7, 11, 57, "lucht");
    for (const x of [-8, 8]) for (const z of [46, 52, 58]) vul(x, 1, z, x, 11, z, "eikstam");
    for (const x of [-8, 8]) for (const z of [43, 49, 55]) vul(x, 8, z - 1, x, 10, z + 1, "glas");
    for (let k = 0; k <= 9; k++) vul(-9 + k, 12 + k, 39, 9 - k, 12 + k, 59, "turquoise");
    vul(-2, 7, 58, 2, 9, 58, "glas");
    // torentjes aan de voorkant
    for (const x of [-9, 9]) {
        vul(x - 1, 0, 39, x + 1, 15, 41, "steentjes");
        for (let k = 0; k <= 2; k++) vul(x - 2 + k, 16 + k * 2, 38 + k, x + 2 - k, 17 + k * 2, 42 - k, "turquoise");
        vul(x, 22, 40, x, 23, 40, "eikhek");
        vul(x + 1, 23, 40, x + 2, 23, 40, "groenwol");
    }
    // de deur, met een smaragd erboven
    vul(-2, 1, 40, 2, 4, 40, "lucht");
    vul(-1, 5, 40, 1, 5, 40, "lucht");
    for (const x of [-3, 3]) {
        vul(x, 1, 39, x, 5, 39, "eikstam");
        zet(x, 6, 39, "lantaarn");
    }
    vul(-1, 8, 40, 1, 10, 40, "goud");
    zet(0, 9, 40, "smaragd");
    zet(-4, 8, 40, "glas");
    zet(4, 8, 40, "glas");
    // de tapijt en de lampen
    vul(-1, 1, 41, 1, 1, 51, "groentapijt");
    for (const z of [44, 49, 54]) zet(0, 11, z, "licht");
    for (const z of [44, 49, 54]) for (const x of [-5, 5]) zet(x, 11, z, "licht");
    // de troon
    vul(-4, 1, 53, 4, 1, 57, "kwarts");
    for (let x = -2; x <= 2; x++) trap(x, 1, 52, "z", "eiktrap");
    vul(-1, 2, 56, 1, 6, 56, "goud");
    vul(0, 3, 56, 0, 5, 56, "groenwol");
    zet(0, 6, 56, "smaragd");
    trap(0, 2, 55, "z", "eiktrap");
    zet(-1, 2, 55, "goud");
    zet(1, 2, 55, "goud");
    for (const x of [-4, 4]) {
        vul(x, 2, 56, x, 3, 56, "hooi");
        zet(x, 4, 56, "lantaarn");
    }
    // deuren naar de vleugels
    for (const s of [-1, 1]) vul(s * 8, 1, 43, s * 8, 3, 44, "lucht");
    bordMuur(-7, 4, 43, "o", ["", "§1SLAAPKAMER", "van de koning", ""]);
    bordMuur(7, 4, 43, "w", ["", "§6SCHATKAMER", "van het dorp", ""]);
    // het wetboek aan de muur
    bordMuur(-7, 5, 49, "o", ["", "§l§2DE WETTEN", "§2van de koning", ""]);
    for (const y of [4, 3]) for (const z of [47, 49, 51]) bordMuur(-7, y, z, "o", ["", "", "", ""]);

    // SLAAPKAMER (links)
    vul(-16, 1, 46, -11, 1, 52, "groentapijt");
    for (const z of [48, 49]) {
        zet(-16, 1, z, "bed", { direction: 1, head_piece_bit: false });
        zet(-17, 1, z, "bed", { direction: 1, head_piece_bit: true });
    }
    for (const z of [47, 50]) {
        zet(-17, 1, z, "eikstam");
        zet(-17, 2, z, "lantaarn");
    }
    vul(-16, 1, 55, -12, 3, 55, "boeken");
    kist(-10, 1, 55, [["minecraft:diamond_leggings", 1], ["minecraft:diamond_boots", 1], ["minecraft:ender_pearl", 8], ["minecraft:firework_rocket", 32]]);
    // SCHATKAMER (rechts)
    vul(16, 1, 54, 17, 2, 55, "goud");
    vul(14, 1, 55, 15, 1, 55, "goud");
    zet(17, 3, 55, "diamant");
    vul(17, 1, 43, 17, 2, 44, "smaragd");
    zet(17, 1, 48, "smaragd");
    kist(12, 1, 55, [["minecraft:emerald", 24], ["minecraft:gold_ingot", 24], ["minecraft:diamond", 5]]);
    kist(10, 1, 55, [["minecraft:emerald", 8], ["minecraft:lapis_lazuli", 32], ["minecraft:experience_bottle", 16]]);

    return g.ops;
}
