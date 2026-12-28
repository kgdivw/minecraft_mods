import { gereedschap } from "./bouwer.js";

// ============================================================
//  DE BOUWTEKENING VAN HET KASTEEL
//
//  Een pillager mansion (donker eikenhout, berkenhout, hoog
//  dak) MIDDEN IN een kasteel (gracht, muren, torens, poort).
//
//  o = het midden van de poort, y = de vloer.
//      z kleiner <- de weg naar het dorp (daar komt de vijand)
//      z  0..60  -> binnen de kasteelmuur
//      z 24..56  -> de mansion
//
//  Mansion, beneden:                boven:
//    x -22..-9  | troonzaal | 9..22    links:  slaapkamer
//    ENCHANTERS |  (twee    | WAPENS   rechts: schatkamer
//    EETZAAL    |  hoog)    | GENEZER
// ============================================================

export const GEBIED = { x1: -40, z1: -30, x2: 40, z2: 68 };
export const HOOG = 42;

export function plekken(o) {
    const p = (x, y, z) => ({ x: o.x + x + 0.5, y: o.y + y, z: o.z + z + 0.5 });
    const b = (x, y, z) => ({ x: o.x + x, y: o.y + y, z: o.z + z });
    const wetborden = [];
    // Drie naast elkaar, twee rijen, op de linkermuur van de troonzaal.
    for (const y of [4, 3]) for (const z of [44, 46, 48]) wetborden.push(b(-7, y, z));
    return {
        poort: p(0, 1, -8),
        plein: p(0, 1, 12),
        troon: p(0, 1, 46),
        aanvalStart: [p(-8, 1, -26), p(0, 1, -27), p(8, 1, -26), p(-4, 1, -24), p(4, 1, -24)],
        wetborden: wetborden,
        midden: p(0, 1, 30),
        // Waar iedereen thuishoort. Meer soldaten dan plekken? Dan opnieuw vooraan.
        posten: {
            tovenaar: [p(-15, 1, 31), p(-12, 1, 35), p(-18, 1, 34)],
            genezer: [p(15, 1, 47), p(12, 1, 50)],
            nar: [p(4, 1, 40)],
            wachter: [p(-4, 1, 46), p(4, 1, 46), p(-3, 1, 21), p(3, 1, 21), p(-3, 1, 4), p(3, 1, 4)],
            schutter: [p(-14, 1, 10), p(14, 1, 10), p(-8, 1, 6), p(8, 1, 6), p(-18, 1, 14), p(18, 1, 14)],
            bijlvechter: [p(-10, 1, 18), p(10, 1, 18), p(-6, 1, 15), p(6, 1, 15), p(15, 1, 32)],
            reus: [p(-22, 1, 8), p(22, 1, 8)]
        }
    };
}

export function kasteelPlan(o) {
    const g = gereedschap(o);
    const { vul, zet, muren, trap, bordMuur, bordGrond, kist } = g;
    const G = GEBIED;

    // --------------------------------------------------
    //  1. DE GROND
    // --------------------------------------------------
    vul(G.x1, 1, G.z1, G.x2, HOOG, G.z2, "lucht");
    vul(G.x1, -6, G.z1, G.x2, -1, G.z2, "steen");
    vul(G.x1, 0, G.z1, G.x2, 0, G.z2, "gras");

    // gracht: een ring van water om de muur heen
    vul(-37, -3, -6, 37, 0, -2, "water");
    vul(-37, -3, 62, 37, 0, 66, "water");
    vul(-37, -3, -6, -33, 0, 66, "water");
    vul(33, -3, -6, 37, 0, 66, "water");

    // de weg en de brug
    vul(-2, 0, G.z1, 2, 0, -7, "pad");
    vul(-3, 0, -7, 3, 0, -1, "donker");
    for (const x of [-3, 3]) {
        vul(x, 1, -7, x, 1, -2, "donkerhek");
        zet(x, 2, -7, "lantaarn");
        zet(x, 2, -2, "lantaarn");
    }
    // fakkelpalen en bomen langs de weg
    for (const z of [-26, -19, -12]) {
        for (const x of [-5, 5]) {
            vul(x, 1, z, x, 2, z, "donkerhek");
            zet(x, 3, z, "lantaarn");
        }
    }
    for (const [x, z] of [[-14, -22], [15, -20], [-27, -15], [28, -14], [-33, -25], [34, -26]]) {
        vul(x, 1, z, x, 6, z, "donkerstam");
        vul(x - 2, 5, z - 2, x + 2, 6, z + 2, "blad");
        vul(x - 1, 7, z - 1, x + 1, 7, z + 1, "blad");
        vul(x, 1, z, x, 6, z, "donkerstam");
    }
    bordGrond(-4, 1, -10, "n", ["§lHET KASTEEL", "van de", "§4PILLAGER-", "§4KONING"]);

    // --------------------------------------------------
    //  2. DE KASTEELMUUR
    // --------------------------------------------------
    vul(-30, 0, 0, 30, 0, 60, "keien");
    vul(-27, 0, 3, 27, 0, 57, "gras");
    for (const [x1, z1, x2, z2] of [[-30, 0, 30, 2], [-30, 58, 30, 60], [-30, 0, -28, 60], [28, 0, 30, 60]]) {
        vul(x1, 1, z1, x2, 3, z2, "keien");
        vul(x1, 4, z1, x2, 9, z2, "steentjes");
    }
    // kantelen
    for (let i = -30; i <= 30; i += 2) {
        zet(i, 10, 0, "kantel");
        zet(i, 10, 60, "kantel");
        zet(-30, 10, i + 30, "kantel");
        zet(30, 10, i + 30, "kantel");
    }
    // schietgaten
    for (let i = -22; i <= 22; i += 4) {
        if (Math.abs(i) > 6) vul(i, 5, 0, i, 6, 0, "tralie");
        vul(-30, 5, i + 30, -30, 6, i + 30, "tralie");
        vul(30, 5, i + 30, 30, 6, i + 30, "tralie");
    }

    // --------------------------------------------------
    //  3. DE TORENS
    // --------------------------------------------------
    function toren(cx, cz, r, hoog) {
        vul(cx - r, 0, cz - r, cx + r, 4, cz + r, "keien");
        vul(cx - r, 5, cz - r, cx + r, hoog, cz + r, "steentjes");
        vul(cx - r + 1, 1, cz - r + 1, cx + r - 1, hoog - 1, cz + r - 1, "lucht");
        // houten kraag met kantelen
        vul(cx - r - 1, hoog, cz - r - 1, cx + r + 1, hoog, cz + r + 1, "donker");
        muren(cx - r - 1, cz - r - 1, cx + r + 1, cz + r + 1, hoog + 1, hoog + 1, "kantel");
        for (const dx of [-r, r]) for (const dz of [-r, r]) vul(cx + dx, hoog + 1, cz + dz, cx + dx, hoog + 3, cz + dz, "donkerstam");
        zet(cx, hoog + 1, cz, "glow");
        // spits dak
        let y = hoog + 4;
        for (let k = r + 1; k >= 0; k--) {
            vul(cx - k, y, cz - k, cx + k, y + (k < 2 ? 1 : 0), cz + k, "donker");
            y += k < 2 ? 2 : 1;
        }
        vul(cx, y, cz, cx, y + 2, cz, "donkerhek");
        vul(cx + 1, y + 1, cz, cx + 3, y + 2, cz, "zwartwol");
        // ramen
        for (const h of [6, 11]) {
            if (h + 1 >= hoog) continue;
            zet(cx - r, h, cz, "tralie");
            zet(cx + r, h, cz, "tralie");
            zet(cx, h, cz - r, "tralie");
            zet(cx, h, cz + r, "tralie");
        }
    }
    for (const cx of [-29, 29]) for (const cz of [1, 59]) toren(cx, cz, 4, 16);
    // de hoektorens zijn van binnen open naar het plein
    for (const sx of [-1, 1]) {
        vul(sx * 25, 1, 3, sx * 25, 3, 4, "lucht");
        vul(sx * 25, 1, 56, sx * 25, 3, 57, "lucht");
        zet(sx * 29, 1, 2, "glow");
        zet(sx * 29, 1, 58, "glow");
    }
    // de poort: twee torens met een doorgang
    toren(-7, 1, 3, 13);
    toren(7, 1, 3, 13);
    vul(-3, 1, 0, 3, 13, 2, "steentjes");
    vul(-3, 1, 0, 3, 6, 2, "lucht");
    vul(-2, 7, 0, 2, 7, 2, "lucht");
    vul(-3, 0, 0, 3, 0, 2, "donker");
    for (const x of [-2, 0, 2]) zet(x, 7, 1, "tralie");          // opgehaald valhek
    for (const x of [-3, -1, 1, 3]) zet(x, 14, 0, "kantel");
    for (const x of [-7, 7]) {                                    // vlaggen naast de poort
        vul(x - 1, 6, -3, x + 1, 10, -3, "zwartwol");
        vul(x, 7, -3, x, 9, -3, "roodwol");
        zet(x, 5, -3, "zwartwol");
    }

    // --------------------------------------------------
    //  4. HET PLEIN
    // --------------------------------------------------
    vul(-2, 0, 3, 2, 0, 23, "grind");
    vul(-20, 0, 11, 20, 0, 13, "grind");
    // schietbaan links
    for (const x of [-24, -21, -18]) {
        vul(x, 1, 20, x, 2, 20, "hooi");
        zet(x, 3, 20, "doel");
    }
    // kampvuur en bankjes rechts
    zet(20, 1, 17, "vuur");
    for (const [x, z, k] of [[18, 17, "w"], [22, 17, "o"], [20, 19, "z"]]) trap(x, 1, z, k);
    // karren en voorraad
    for (const [x, y, z] of [[-24, 1, 5], [-24, 2, 5], [-23, 1, 5], [24, 1, 5], [24, 1, 6]]) zet(x, y, z, "hooi");
    zet(23, 1, 5, "ton");
    for (const x of [-5, 5]) for (const z of [8, 18]) {
        vul(x, 1, z, x, 2, z, "donkerhek");
        zet(x, 3, z, "lantaarn");
    }

    // --------------------------------------------------
    //  5. DE MANSION
    // --------------------------------------------------
    vul(-22, 0, 24, 22, 0, 56, "donker");
    muren(-22, 24, 22, 56, 1, 2, "keien");
    muren(-22, 24, 22, 56, 3, 13, "berk");
    muren(-22, 24, 22, 56, 7, 7, "donker");
    // balken in de muur, net als bij een echte mansion
    for (const x of [-22, -17, -13, -8, 8, 13, 17, 22]) {
        for (const z of [24, 56]) vul(x, 1, z, x, 13, z, "donkerstam");
    }
    for (const z of [24, 32, 40, 48, 56]) {
        for (const x of [-22, 22]) vul(x, 1, z, x, 13, z, "donkerstam");
    }
    // ramen
    for (const y of [3, 9]) {
        for (const x of [-20, -11, 10, 19]) {
            for (const z of [24, 56]) vul(x, y, z, x + 1, y + 2, z, "glas");
        }
        for (const z of [27, 35, 43, 51]) {
            for (const x of [-22, 22]) vul(x, y, z, x, y + 2, z + 2, "glas");
        }
    }
    // binnenmuren en verdieping (de troonzaal is twee hoog)
    for (const s of [-1, 1]) {
        vul(s * 8, 1, 25, s * 8, 13, 55, "donker");
        vul(s * 9, 7, 25, s * 21, 7, 55, "donker");
        vul(s * 9, 1, 40, s * 21, 6, 40, "berk");
        vul(s * 8, 1, 31, s * 8, 4, 33, "lucht");                 // deuren naar de kamers
        vul(s * 8, 1, 49, s * 8, 4, 51, "lucht");
        vul(s * 14, 1, 40, s * 16, 4, 40, "lucht");
    }
    vul(-22, 14, 24, 22, 14, 56, "donker");

    // het dak: twee schuine kanten, met een spleet licht erin
    for (let k = 0; k <= 12; k++) {
        const y = 15 + Math.floor(k * 0.8);
        vul(-24 + k, y, 23 + k, 24 - k, y, 57 - k, k % 4 === 3 ? "diepsteen" : "donker");
        if (k < 12) vul(-22 + k, y, 25 + k, 22 - k, y, 55 - k, "lucht");
    }
    muren(-24, 23, 24, 57, 14, 14, "donker");
    for (const [x, z] of [[-14, 30], [14, 50]]) {                 // schoorstenen
        vul(x - 1, 15, z - 1, x + 1, 26, z + 1, "keien");
        zet(x, 27, z, "vuur");
    }

    // voorgevel: een hoge toren met het gezicht van een pillager
    vul(-7, 1, 22, 7, 24, 24, "donker");
    vul(-7, 1, 22, -7, 24, 22, "donkerstam");
    vul(7, 1, 22, 7, 24, 22, "donkerstam");
    muren(-7, 22, 7, 24, 25, 25, "kantel");
    vul(-3, 1, 22, 3, 6, 25, "lucht");
    for (const x of [-4, 4]) vul(x, 1, 21, x, 7, 21, "donkerstam");
    vul(-4, 7, 21, 4, 7, 21, "donkerstam");
    for (const x of [-3, 3]) zet(x, 6, 21, "lantaarn", { hanging: true });
    gezicht(-4, 9, 21);
    function gezicht(x0, y0, z) {
        // van boven naar beneden; z=zwart haar g=grijs w=wit o=oog n=neus m=mond
        const TEKENING = [
            ".kk.kk.kk",
            ".kkkkkkkk",
            "zzzzzzzzz",
            "zgggggggz",
            "gzzzgzzzg",
            "gwogggowg",
            "gggnnnggg",
            "gggnnnggg",
            "gggnnnggg",
            "ggmnnnmgg",
            "gggnnnggg",
            "gggnnnggg"
        ];
        const KLEUR = { z: "zwartwol", g: "grijswol", w: "witwol", o: "groenwol", n: "donkergrijswol", m: "zwartwol", k: "goud" };
        for (let r = 0; r < TEKENING.length; r++) {
            for (let c = 0; c < 9; c++) {
                const naam = KLEUR[TEKENING[r][c]];
                if (naam) zet(x0 + c, y0 + TEKENING.length - 1 - r, z, naam);
            }
        }
        vul(x0 + 3, y0, z - 1, x0 + 5, y0 + 5, z - 1, "donkergrijswol");   // de neus steekt uit
    }

    // --------------------------------------------------
    //  6. DE TROONZAAL
    // --------------------------------------------------
    vul(-7, 0, 25, 7, 0, 55, "diepsteen");
    vul(-1, 1, 25, 1, 1, 47, "tapijt");
    for (const z of [28, 34, 40, 46]) {
        for (const x of [-6, 6]) {
            vul(x, 1, z, x, 13, z, "donkerstam");
            zet(x, 10, z - 1, "lantaarn", { hanging: false });
            zet(x, 9, z - 1, "donkerhek");
        }
        zet(0, 13, z, "donkerhek");
        zet(0, 12, z, "licht");
        for (const x of [-7, 7]) {                                // vlaggen aan de muur
            vul(x, 7, z + 2, x, 11, z + 3, "roodwol");
            zet(x, 6, z + 2, "zwartwol");
            zet(x, 6, z + 3, "zwartwol");
        }
    }
    vul(-7, 6, 44, -7, 6, 49, "donker");                          // plankje boven de wetten
    // de troon
    vul(-4, 1, 50, 4, 1, 55, "diepsteen");
    vul(-3, 2, 52, 3, 2, 55, "diepsteen");
    for (let x = -2; x <= 2; x++) {
        trap(x, 1, 49, "z", "donkertrap");
        trap(x, 2, 51, "z", "donkertrap");
    }
    vul(-1, 3, 54, 1, 7, 54, "goud");
    vul(0, 4, 54, 0, 6, 54, "roodwol");
    zet(-1, 8, 54, "smaragd");
    zet(1, 8, 54, "smaragd");
    zet(-1, 3, 53, "goud");
    zet(1, 3, 53, "goud");
    trap(0, 3, 53, "z", "donkertrap");
    for (const x of [-3, 3]) {
        vul(x, 3, 54, x, 4, 54, "goud");
        zet(x, 5, 54, "glow");
    }
    // het wetboek aan de muur
    bordMuur(-7, 5, 46, "o", ["", "§l§4DE WETTEN", "§4van de koning", ""]);
    for (const y of [4, 3]) for (const z of [44, 46, 48]) bordMuur(-7, y, z, "o", ["", "", "", ""]);
    // wegwijzers
    bordMuur(-7, 5, 32, "o", ["", "§5ENCHANTERS", "betoverkamer", ""]);
    bordMuur(7, 5, 32, "w", ["", "§8WAPENKAMER", "trap naar de", "schatkamer"]);
    bordMuur(-7, 5, 50, "o", ["", "§6EETZAAL", "trap naar de", "slaapkamer"]);
    bordMuur(7, 5, 50, "w", ["", "§cGENEZERS", "word weer beter", ""]);

    // --------------------------------------------------
    //  7. DE KAMERS BENEDEN
    // --------------------------------------------------
    // ENCHANTERS: tovertafel tussen de boeken
    vul(-21, 0, 25, -9, 0, 39, "diepsteen");
    vul(-19, 1, 29, -14, 1, 35, "paarstapijt");
    vul(-18, 1, 25, -13, 4, 25, "boeken");
    vul(-21, 1, 38, -18, 4, 39, "boeken");
    vul(-21, 1, 31, -21, 2, 34, "boeken");
    vul(-16, 1, 30, -16, 1, 30, "tovertafel");
    for (const x of [-18, -14]) for (const z of [28, 32]) {
        zet(x, 1, z, "amethist");
        zet(x, 2, z, "lantaarn");
    }
    zet(-10, 1, 26, "brouwsel");
    zet(-10, 1, 38, "aambeeld");
    // EETZAAL
    vul(-19, 1, 46, -13, 1, 47, "donker");
    for (let x = -19; x <= -13; x += 2) {
        trap(x, 1, 45, "n");
        trap(x, 1, 48, "z");
    }
    zet(-18, 2, 46, "taart");
    zet(-14, 2, 47, "taart");
    zet(-16, 2, 46, "lantaarn");
    for (const x of [-20, -19, -18]) zet(x, 1, 41, "oven");
    zet(-17, 1, 41, "werkbank");
    kist(-12, 1, 41, [["minecraft:cooked_beef", 32], ["minecraft:bread", 32], ["minecraft:golden_apple", 6], ["minecraft:pumpkin_pie", 16]]);
    // WAPENKAMER
    vul(17, 1, 25, 20, 1, 25, "ton");
    zet(16, 1, 25, "aambeeld");
    zet(15, 1, 25, "werkbank");
    for (const z of [29, 33]) {
        vul(20, 1, z, 20, 2, z, "hooi");
        zet(20, 3, z, "doel");
    }
    kist(10, 1, 26, [["minecraft:iron_helmet", 1], ["minecraft:iron_leggings", 1], ["minecraft:iron_boots", 1],
        ["minecraft:crossbow", 1], ["minecraft:bow", 1], ["minecraft:arrow", 64], ["minecraft:arrow", 64], ["minecraft:shield", 1]]);
    // GENEZERS
    vul(9, 0, 41, 21, 0, 55, "berk");
    for (const z of [43, 46, 49]) {
        zet(19, 1, z, "bed", { direction: 3, head_piece_bit: false });
        zet(20, 1, z, "bed", { direction: 3, head_piece_bit: true });
    }
    zet(10, 1, 42, "ketel");
    zet(11, 1, 42, "brouwsel");
    kist(12, 1, 42, [["minecraft:golden_apple", 8], ["minecraft:honey_bottle", 8]]);
    // licht in alle kamers, beneden en boven
    for (const s of [-1, 1]) for (const x of [12, 18]) for (const z of [28, 36, 44, 52]) {
        zet(s * x, 7, z, "licht");
        zet(s * x, 14, z, "licht");
    }

    // --------------------------------------------------
    //  8. TRAPPEN NAAR BOVEN
    //  Links in de eetzaal, rechts in de wapenkamer. Ze lopen
    //  langs de buitenmuur; twee blokken breed, met een gat erboven.
    // --------------------------------------------------
    // links: tegen de achtermuur, van x=-10 naar x=-16
    for (let k = 0; k < 7; k++) {
        for (const z of [54, 55]) {
            if (k > 0) vul(-10 - k, 1, z, -10 - k, k, z, "donker");
            trap(-10 - k, k + 1, z, "w");
        }
    }
    vul(-15, 7, 54, -11, 7, 55, "lucht");
    vul(-15, 8, 53, -10, 8, 53, "donkerhek");
    // rechts: tegen de tussenmuur, van x=10 naar x=16
    for (let k = 0; k < 7; k++) {
        for (const z of [38, 39]) {
            if (k > 0) vul(10 + k, 1, z, 10 + k, k, z, "donker");
            trap(10 + k, k + 1, z, "o");
        }
    }
    // de doorgang in de tussenmuur zat onder de trap: die schuiven we op
    vul(14, 1, 40, 16, 4, 40, "berk");
    vul(18, 1, 40, 20, 4, 40, "lucht");
    vul(11, 7, 38, 15, 7, 39, "lucht");
    vul(10, 8, 37, 15, 8, 37, "donkerhek");
    vul(10, 8, 40, 15, 8, 40, "donkerhek");

    // --------------------------------------------------
    //  9. BOVEN
    // --------------------------------------------------
    // KONINGSSLAAPKAMER (links)
    vul(-19, 8, 28, -11, 8, 36, "tapijt");
    for (const x of [-16, -15]) {
        zet(x, 8, 25, "bed", { direction: 2, head_piece_bit: true });
        zet(x, 8, 26, "bed", { direction: 2, head_piece_bit: false });
    }
    for (const x of [-18, -13]) {
        vul(x, 8, 25, x, 11, 25, "donkerstam");
        zet(x, 12, 25, "lantaarn");
    }
    vul(-18, 12, 26, -13, 12, 27, "roodwol");
    kist(-20, 8, 25, [["minecraft:diamond_leggings", 1], ["minecraft:diamond_boots", 1], ["minecraft:ender_pearl", 8], ["minecraft:firework_rocket", 32]]);
    vul(-21, 8, 41, -21, 11, 47, "boeken");
    vul(-9, 8, 26, -9, 11, 32, "boeken");
    // SCHATKAMER (rechts)
    vul(12, 8, 44, 18, 8, 52, "paarstapijt");
    vul(20, 8, 54, 21, 9, 55, "goud");
    vul(17, 8, 55, 19, 8, 55, "goud");
    zet(21, 10, 55, "diamant");
    zet(20, 10, 55, "smaragd");
    vul(9, 8, 54, 10, 8, 55, "smaragd");
    zet(9, 9, 55, "goud");
    zet(15, 8, 48, "diamant");
    zet(15, 9, 48, "lantaarn");
    kist(13, 8, 55, [["minecraft:emerald", 24], ["minecraft:gold_ingot", 32], ["minecraft:diamond", 6]]);
    kist(15, 8, 55, [["minecraft:emerald", 8], ["minecraft:lapis_lazuli", 32], ["minecraft:experience_bottle", 16]]);
    bordMuur(20, 10, 41, "z", ["§l§6SCHATKAMER", "van de koning", "§4afblijven!", ""]);
    zet(20, 10, 40, "donker");

    return g.ops;
}
