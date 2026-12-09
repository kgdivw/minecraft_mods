import { BlockPermutation, BlockVolume, ItemStack } from "@minecraft/server";

// ============================================================
//  DE BOUWTEKENING VAN DE SPEEDRUN SCHOOL
//
//  Dit bestand weet ALLEEN hoe de school eruitziet. Het spel
//  zelf (de klok, de draak, de scores) staat in main.js.
//
//  De school staat altijd op dezelfde plek ten opzichte van de
//  oorsprong o = {x, y, z}: dat is het midden van het voorplein
//  en y is de hoogte van de vloer.
//
//      z kleiner  <- voorplein (daar kom je binnen)
//      z groter   -> gang, lokalen, en helemaal achteraan
//                    de drakenarena
//
//  Plattegrond (van boven gezien):
//
//      x -36 ............ -7 | gang | 7 ............ 36
//      z   3..21   BOS        |      |   KLAS
//      z  23..41   DORP       |      |   NETHER
//      z  43..61   MIJN       |      |   SLAAPKAMER
//      z  64..118          D R A K E N A R E N A
// ============================================================

// Hoog dit op als de school er anders uit gaat zien: bestaande werelden
// verbouwen hun school dan vanzelf op dezelfde plek.
export const BOUW_VERSIE = 2;

// ---- maten ----
const SX1 = -36, SX2 = 36;      // buitenmuren van de school (x)
const SZ1 = 2, SZ2 = 62;        // buitenmuren van de school (z)
const MUURHOOG = 9;             // binnenhoogte van de school
const PLAFOND = 10;             // op deze hoogte ligt het plafond
const LX1 = -35, LX2 = -8;      // binnenkant linker lokalen
const RX1 = 8, RX2 = 35;        // binnenkant rechter lokalen
const RIJ = [[3, 21], [23, 41], [43, 61]];   // de drie rijen lokalen (z)
const AX1 = -34, AX2 = 34;      // arena (x)
const AZ1 = 64, AZ2 = 118;      // arena (z)
const AHOOG = 34;               // binnenhoogte van de arena
const ARENA_MIDDEN_Z = 91;

// ============================================================
//  BLOKKEN
//  Elk blok staat hier met een paar reserve-namen erachter.
//  Bedrock hernoemt blokken nogal eens (gras -> grass_block,
//  bed -> red_bed), en een naam die de game niet kent laat de
//  hele bouw stilvallen. Daarom proberen we ze op volgorde.
// ============================================================
const PALET = {
    lucht: ["minecraft:air"],
    steen: ["minecraft:stone"],
    keien: ["minecraft:cobblestone"],
    vloer: ["minecraft:polished_andesite", "minecraft:stone"],
    muur: ["minecraft:quartz_block"],
    rand: ["minecraft:quartz_bricks", "minecraft:quartz_block"],
    dak: ["minecraft:stone_bricks"],
    glas: ["minecraft:glass"],
    licht: ["minecraft:sea_lantern", "minecraft:glowstone"],
    glow: ["minecraft:glowstone"],
    gras: ["minecraft:grass_block", "minecraft:grass"],
    aarde: ["minecraft:dirt"],
    pad: ["minecraft:dirt_path", "minecraft:grass_path", "minecraft:dirt"],
    akker: ["minecraft:farmland"],
    tarwe: ["minecraft:wheat"],
    water: ["minecraft:water"],
    lava: ["minecraft:lava"],
    stam: ["minecraft:oak_log", "minecraft:log"],
    blad: ["minecraft:oak_leaves", "minecraft:leaves"],
    berkstam: ["minecraft:birch_log", "minecraft:log"],
    berkblad: ["minecraft:birch_leaves", "minecraft:leaves"],
    planken: ["minecraft:oak_planks", "minecraft:planks"],
    trap: ["minecraft:oak_stairs"],
    hek: ["minecraft:oak_fence", "minecraft:fence"],
    bloem1: ["minecraft:poppy", "minecraft:red_flower"],
    bloem2: ["minecraft:dandelion", "minecraft:yellow_flower"],
    hooi: ["minecraft:hay_block"],
    kist: ["minecraft:chest"],
    ton: ["minecraft:barrel"],
    oven: ["minecraft:furnace"],
    werkbank: ["minecraft:crafting_table"],
    boekenkast: ["minecraft:bookshelf"],
    lantaarn: ["minecraft:lantern"],
    tapijt: ["minecraft:red_carpet", "minecraft:carpet"],
    bed: ["minecraft:red_bed", "minecraft:bed"],
    wol: ["minecraft:red_wool", "minecraft:wool"],
    bordmuur: ["minecraft:wall_sign"],
    bordgrond: ["minecraft:standing_sign"],
    zwart: ["minecraft:black_concrete", "minecraft:concrete"],
    knop: ["minecraft:stone_button"],
    kolen: ["minecraft:coal_ore"],
    ijzer: ["minecraft:iron_ore"],
    goud: ["minecraft:gold_ore"],
    diamant: ["minecraft:diamond_ore"],
    redstone: ["minecraft:redstone_ore"],
    goudblok: ["minecraft:gold_block"],
    nether: ["minecraft:netherrack"],
    netherbrick: ["minecraft:nether_brick", "minecraft:nether_bricks"],
    zielzand: ["minecraft:soul_sand"],
    endsteen: ["minecraft:end_stone"],
    obsi: ["minecraft:obsidian"],
    tralie: ["minecraft:iron_bars"],
    ladder: ["minecraft:ladder"]
};

const onthouden = new Map();
let laatsteFout = "";

/** Zoekt het eerste blok uit het palet dat deze Minecraft-versie kent. */
export function blok(naam, staten) {
    const sleutel = naam + ":" + (staten ? JSON.stringify(staten) : "");
    if (onthouden.has(sleutel)) return onthouden.get(sleutel);
    const namen = PALET[naam] || [naam];
    let perm;
    for (const id of namen) {
        try {
            perm = staten ? BlockPermutation.resolve(id, staten) : BlockPermutation.resolve(id);
            break;
        } catch (e) {
            laatsteFout = naam + " -> " + id + ": " + e;
            perm = undefined;
        }
    }
    if (!perm && staten) {
        // De staten kloppen niet in deze versie? Dan maar zonder.
        for (const id of namen) {
            try { perm = BlockPermutation.resolve(id); break; } catch (e) { /* volgende */ }
        }
    }
    if (!perm) perm = BlockPermutation.resolve("minecraft:stone");
    onthouden.set(sleutel, perm);
    return perm;
}

export function bouwFout() { return laatsteFout; }

// Wandborden: welke kant kijkt de tekst op?
const MUURKANT = { n: 2, z: 3, w: 4, o: 5 };   // noord(-z), zuid(+z), west(-x), oost(+x)
const GRONDKANT = { z: 0, w: 4, n: 8, o: 12 };

// ============================================================
//  DE PLEKKEN DIE HET SPEL MOET WETEN
// ============================================================
export function plekken(o) {
    const borden = [];
    for (let i = 0; i < 5; i++) borden.push({ x: o.x + 15 + i * 2, y: o.y + 3, z: o.z + 43 });
    return {
        plein: { x: o.x + 0.5, y: o.y + 1, z: o.z - 3.5 },
        deur: { x: o.x + 0.5, y: o.y + 1, z: o.z + 4.5 },
        arenaIn: { x: o.x + 0.5, y: o.y + 1, z: o.z + 67.5 },
        arenaMidden: { x: o.x + 0.5, y: o.y + 1, z: o.z + ARENA_MIDDEN_Z + 0.5 },
        draakPlek: { x: o.x + 0.5, y: o.y + 22, z: o.z + ARENA_MIDDEN_Z + 0.5 },
        knop: { x: o.x, y: o.y + 3, z: o.z + 66 },
        scoreBorden: borden,
        recordBord: { x: o.x + 7, y: o.y + 4, z: o.z + 65 },
        bed: { x: o.x + 11, y: o.y + 1, z: o.z + 44 },
        kluis: [
            { x: o.x + 27, y: o.y + 1, z: o.z + 43 },
            { x: o.x + 28, y: o.y + 1, z: o.z + 43 }
        ],
        meesters: [
            { lokaal: 0, x: o.x - 9.5, y: o.y + 1, z: o.z + 14.5 },
            { lokaal: 1, x: o.x - 8.5, y: o.y + 1, z: o.z + 34.5 },
            { lokaal: 2, x: o.x - 9.5, y: o.y + 1, z: o.z + 53.5 },
            { lokaal: 3, x: o.x + 22.5, y: o.y + 1, z: o.z + 5.5 },
            { lokaal: 4, x: o.x + 11.5, y: o.y + 1, z: o.z + 34.5 },
            { lokaal: 5, x: o.x + 17.5, y: o.y + 1, z: o.z + 53.5 },
            { lokaal: 6, x: o.x + 3.5, y: o.y + 1, z: o.z + 67.5 }
        ],
        slaapkamer: { x: o.x + 20.5, y: o.y + 1, z: o.z + 52.5 },
        klas: { x: o.x + 21.5, y: o.y + 1, z: o.z + 14.5 },
        arenaDoos: {
            x1: o.x + AX1 + 1, x2: o.x + AX2 - 1,
            y1: o.y + 1, y2: o.y + AHOOG,
            z1: o.z + AZ1 + 1, z2: o.z + AZ2 - 1
        }
    };
}

/** De vier tikgebieden die de school geladen houden terwijl we bouwen. */
export function tikGebieden(o) {
    const lijst = [];
    // links/rechts maal twee stukken in z, zodat geen enkel gebied te groot wordt
    const delen = [
        [-38, -8, 0, 56], [1, -8, 38, 56],
        [-38, 56, 0, 120], [1, 56, 38, 120]
    ];
    for (let i = 0; i < delen.length; i++) {
        const d = delen[i];
        lijst.push({
            naam: "school" + (i + 1),
            x1: o.x + d[0], z1: o.z + d[1], x2: o.x + d[2], z2: o.z + d[3]
        });
    }
    return lijst;
}

// ============================================================
//  HET BOUWPLAN
//  Alles wordt eerst als lijstje opdrachten gemaakt, en daarna
//  in main.js stukje bij beetje uitgevoerd. Zo loopt de game
//  niet vast op een berg blokken in een keer.
// ============================================================
export function maakPlan(o) {
    const ops = [];
    const X = (d) => o.x + d;
    const Y = (d) => o.y + d;
    const Z = (d) => o.z + d;

    function vul(x1, y1, z1, x2, y2, z2, naam, staten) {
        ops.push({ s: 0, v: [X(x1), Y(y1), Z(z1), X(x2), Y(y2), Z(z2)], b: blok(naam, staten) });
    }
    function zet(x, y, z, naam, staten) {
        ops.push({ s: 1, p: [X(x), Y(y), Z(z)], b: blok(naam, staten) });
    }
    function bordMuur(x, y, z, kant, regels) {
        ops.push({
            s: 2, p: [X(x), Y(y), Z(z)],
            b: blok("bordmuur", { facing_direction: MUURKANT[kant] }),
            t: regels
        });
    }
    function bordGrond(x, y, z, kant, regels) {
        ops.push({
            s: 2, p: [X(x), Y(y), Z(z)],
            b: blok("bordgrond", { ground_sign_direction: GRONDKANT[kant] }),
            t: regels
        });
    }
    function kist(x, y, z, kant, spullen) {
        ops.push({
            s: 3, p: [X(x), Y(y), Z(z)],
            b: blok("kist", { facing_direction: MUURKANT[kant] }),
            i: spullen
        });
    }
    /** Vier muren los (nooit "fill hollow": dat werkt hier niet betrouwbaar). */
    function muren(x1, z1, x2, z2, y1, y2, naam) {
        vul(x1, y1, z1, x1, y2, z2, naam);
        vul(x2, y1, z1, x2, y2, z2, naam);
        vul(x1, y1, z1, x2, y2, z1, naam);
        vul(x1, y1, z2, x2, y2, z2, naam);
    }
    function boom(x, z, hoog, stamNaam, bladNaam) {
        vul(x, 1, z, x, hoog, z, stamNaam);
        vul(x - 2, hoog - 2, z - 2, x + 2, hoog - 1, z + 2, bladNaam);
        vul(x - 1, hoog, z - 1, x + 1, hoog, z + 1, bladNaam);
        zet(x, hoog + 1, z, bladNaam);
    }

    // --------------------------------------------------
    //  1. DE GROND KLAARMAKEN
    // --------------------------------------------------
    vul(-38, 1, -8, 38, AHOOG + 3, 120, "lucht");        // alles weg wat in de weg staat
    vul(-38, -5, -8, 38, -1, 120, "steen");              // stevige onderlaag
    vul(-38, 0, -8, 38, 0, 120, "gras");                 // groene vloer eronder

    // --------------------------------------------------
    //  2. HET VOORPLEIN
    // --------------------------------------------------
    vul(-16, 0, -8, 16, 0, 1, "vloer");
    vul(-3, 0, -8, 3, 0, 1, "rand");
    for (const px of [-10, 10]) {
        vul(px, 1, -2, px, 5, -2, "muur");
        zet(px, 6, -2, "glow");
    }
    bordMuur(-2, 6, 1, "z", ["", "§6SPEEDRUN", "§6SCHOOL", ""]);
    bordMuur(2, 6, 1, "z", ["", "§eloop naar", "§ebinnen!", ""]);
    bordGrond(-4, 1, -4, "z", ["§lWELKOM", "Hier leer je", "de Ender Draak", "snel verslaan"]);
    bordGrond(4, 1, -4, "z", ["In je rugzak", "zit een", "§6LESBOEK", "tik erop!"]);

    // --------------------------------------------------
    //  3. HET SCHOOLGEBOUW
    // --------------------------------------------------
    vul(SX1, 0, SZ1, SX2, 0, SZ2, "vloer");
    muren(SX1, SZ1, SX2, SZ2, 1, MUURHOOG, "muur");
    vul(SX1, PLAFOND, SZ1, SX2, PLAFOND, SZ2, "dak");
    muren(SX1, SZ1, SX2, SZ2, PLAFOND + 1, PLAFOND + 1, "rand");
    vul(-2, 1, SZ1, 2, 4, SZ1, "lucht");                 // de voordeur
    zet(-3, 5, SZ1, "glow");
    zet(3, 5, SZ1, "glow");
    // ramen in de zijmuren
    for (let z = 6; z <= 58; z += 6) {
        vul(SX1, 5, z, SX1, 6, z + 1, "glas");
        vul(SX2, 5, z, SX2, 6, z + 1, "glas");
    }

    // de gang
    vul(-7, 1, 3, -7, MUURHOOG, 61, "muur");
    vul(7, 1, 3, 7, MUURHOOG, 61, "muur");
    vul(-1, 0, 3, 1, 0, 61, "rand");
    for (let z = 6; z <= 60; z += 6) zet(0, PLAFOND, z, "licht");

    // deuren naar de lokalen + naambordjes in de gang
    const LOKAALNAAM = [
        ["§2BOS-LOKAAL", "hout hakken"],
        ["§6DORP-LOKAAL", "eten en bedden"],
        ["§8MIJN-LOKAAL", "ijzer en diamant"],
        ["§bKLASLOKAAL", "het drakenplan"],
        ["§cNETHER-LOKAAL", "parels en staafjes"],
        ["§dSLAAPKAMER", "jouw snelste tijden"]
    ];
    for (let r = 0; r < 3; r++) {
        const m = Math.floor((RIJ[r][0] + RIJ[r][1]) / 2);
        vul(-7, 1, m - 1, -7, 4, m + 1, "lucht");
        vul(7, 1, m - 1, 7, 4, m + 1, "lucht");
        bordMuur(-6, 5, m, "o", ["", LOKAALNAAM[r][0], LOKAALNAAM[r][1], ""]);
        bordMuur(6, 5, m, "w", ["", LOKAALNAAM[r + 3][0], LOKAALNAAM[r + 3][1], ""]);
    }
    // tussenmuren tussen de lokalen
    for (const z of [22, 42]) {
        vul(LX1, 1, z, LX2, MUURHOOG, z, "muur");
        vul(RX1, 1, z, RX2, MUURHOOG, z, "muur");
    }
    // achterwand met de poort naar de arena
    vul(-5, 1, SZ2, 5, 6, SZ2, "lucht");
    bordMuur(-6, 5, 61, "n", ["", "§5naar de", "§5DRAKENARENA", "---->"]);
    bordMuur(6, 5, 61, "n", ["", "§5naar de", "§5DRAKENARENA", "<----"]);

    // --------------------------------------------------
    //  4. HET BOS-LOKAAL (links voor)
    // --------------------------------------------------
    vul(LX1, 0, 3, LX2, 0, 21, "gras");
    vul(LX1, PLAFOND, 3, LX2, PLAFOND, 21, "glas");      // glazen dak: lekker licht
    for (let x = LX1 + 2; x <= LX2; x += 6) {
        for (let z = 5; z <= 20; z += 6) zet(x, PLAFOND + 1, z, "glow");
    }
    boom(-32, 7, 6, "stam", "blad");
    boom(-26, 6, 7, "stam", "blad");
    boom(-19, 8, 6, "stam", "blad");
    boom(-12, 6, 7, "berkstam", "berkblad");
    boom(-30, 17, 7, "berkstam", "berkblad");
    boom(-22, 19, 6, "stam", "blad");
    boom(-14, 16, 7, "stam", "blad");
    vul(-20, 0, 11, -15, 0, 14, "water");                // vijvertje
    for (const b of [[-34, 12], [-28, 13], [-24, 10], [-17, 18], [-11, 11]]) zet(b[0], 1, b[1], "bloem1");
    for (const b of [[-33, 16], [-27, 9], [-21, 15], [-13, 20]]) zet(b[0], 1, b[1], "bloem2");
    zet(-9, 1, 5, "werkbank");
    kist(-10, 1, 5, "z", [["minecraft:wooden_axe", 1], ["minecraft:oak_sapling", 8], ["minecraft:bread", 8]]);
    bordMuur(-8, 3, 6, "w", ["§2BOS-LOKAAL", "Hak 1 boom om:", "4 planken, en", "dan een bijl!"]);
    bordGrond(-11, 1, 8, "z", ["§lTIP", "Sla de onderste", "stam weg, dan", "valt de rest"]);

    // --------------------------------------------------
    //  5. HET DORP-LOKAAL (links midden)
    // --------------------------------------------------
    vul(LX1, 0, 23, LX2, 0, 41, "gras");
    vul(-24, 0, 23, -23, 0, 41, "pad");
    vul(LX1, 0, 31, LX2, 0, 32, "pad");
    for (let x = LX1 + 3; x <= LX2; x += 8) {
        for (let z = 26; z <= 40; z += 7) zet(x, PLAFOND, z, "licht");
    }
    // vier huisjes van 7x7
    const HUIZEN = [[-34, 24], [-34, 35], [-21, 24], [-21, 35]];
    for (const h of HUIZEN) {
        const hx = h[0], hz = h[1];
        vul(hx, 0, hz, hx + 6, 0, hz + 6, "planken");
        muren(hx, hz, hx + 6, hz + 6, 1, 4, "planken");
        vul(hx + 1, 1, hz + 1, hx + 5, 4, hz + 5, "lucht");
        vul(hx, 5, hz, hx + 6, 5, hz + 6, "dak");
        vul(hx + 3, 1, hz + 6, hx + 3, 3, hz + 6, "lucht");    // deuropening
        zet(hx + 1, 3, hz, "glas");
        zet(hx + 5, 3, hz, "glas");
        zet(hx + 3, 4, hz + 3, "lantaarn");
        // binnen: bed, kist en een werkbank
        zet(hx + 1, 1, hz + 1, "bed", { direction: 0, head_piece_bit: false });
        zet(hx + 1, 1, hz + 2, "bed", { direction: 0, head_piece_bit: true });
        zet(hx + 5, 1, hz + 1, "werkbank");
        kist(hx + 5, 1, hz + 3, "w", [["minecraft:bread", 16], ["minecraft:torch", 16]]);
    }
    // de put
    vul(-26, 0, 31, -24, 0, 33, "keien");
    muren(-26, 31, -24, 33, 1, 1, "keien");
    zet(-25, 0, 32, "water");
    zet(-26, 2, 31, "hek");
    zet(-24, 2, 31, "hek");
    zet(-26, 2, 33, "hek");
    zet(-24, 2, 33, "hek");
    vul(-26, 3, 31, -24, 3, 33, "dak");
    // de akker
    vul(-14, 0, 26, -9, 0, 33, "akker");
    vul(-14, 1, 26, -9, 1, 33, "tarwe", { growth: 7 });
    vul(-12, 0, 29, -12, 0, 30, "water");
    vul(-12, 1, 29, -12, 1, 30, "lucht");
    zet(-14, 1, 35, "hooi");
    zet(-13, 1, 35, "hooi");
    zet(-14, 2, 35, "hooi");
    kist(-10, 1, 36, "z", [["minecraft:wheat_seeds", 16], ["minecraft:carrot", 8], ["minecraft:potato", 8], ["minecraft:cooked_beef", 8]]);
    bordMuur(-8, 3, 36, "w", ["§6DORP-LOKAAL", "Hier haal je", "eten en bedden.", "Pak alles mee!"]);
    bordGrond(-23, 1, 29, "o", ["§lTIP", "Slaap in bed,", "dan start je", "hier na je dood"]);

    // --------------------------------------------------
    //  6. HET MIJN-LOKAAL (links achter)
    // --------------------------------------------------
    vul(LX1, 0, 43, LX2, 0, 61, "steen");
    vul(LX1, 1, 43, LX2, 3, 61, "steen");                // massief, zodat je echt graaft
    vul(LX1 + 1, 1, 44, LX2 - 1, 3, 60, "lucht");        // een gang erin
    vul(LX2, 1, 51, LX2, 3, 53, "lucht");                // het gat naar de deur
    for (let x = LX1 + 3; x <= LX2 - 2; x += 5) {
        for (let z = 46; z <= 59; z += 4) {
            vul(x, 1, z, x + 1, 2, z + 1, "steen");      // pilaren om omheen te graven
        }
    }
    const ERTS = [
        [-33, 1, 45, "kolen"], [-31, 2, 48, "kolen"], [-28, 1, 52, "kolen"], [-24, 2, 57, "kolen"],
        [-30, 1, 44, "ijzer"], [-26, 2, 47, "ijzer"], [-21, 1, 51, "ijzer"], [-16, 2, 55, "ijzer"],
        [-19, 1, 45, "goud"], [-12, 2, 50, "goud"],
        [-14, 1, 58, "diamant"], [-34, 1, 59, "diamant"],
        [-23, 2, 44, "redstone"], [-17, 1, 60, "redstone"]
    ];
    for (const e of ERTS) {
        vul(e[0], e[1], e[2], e[0] + 1, e[1], e[2] + 1, e[3]);
    }
    for (let z = 46; z <= 60; z += 5) zet(LX2 - 1, 3, z, "lantaarn");
    vul(-12, 0, 44, -10, 0, 46, "lava");                 // lava + water = obsidiaan
    vul(-12, 1, 44, -10, 3, 46, "lucht");
    zet(-16, 0, 50, "water");                           // schep hier je emmer vol
    zet(-9, 1, 47, "oven");
    zet(-9, 1, 48, "werkbank");
    kist(-10, 1, 47, "z", [
        ["minecraft:stone_pickaxe", 1], ["minecraft:iron_pickaxe", 1],
        ["minecraft:bucket", 2], ["minecraft:torch", 32], ["minecraft:cooked_beef", 8]
    ]);
    bordMuur(-9, 2, 46, "w", ["§8MIJN-LOKAAL", "IJzer = harnas", "Diamant =", "een zwaard!"]);
    bordGrond(-11, 1, 49, "z", ["§lOBSIDIAAN", "Giet water op", "lava. Hakken", "kan met diamant"]);

    // --------------------------------------------------
    //  7. HET KLASLOKAAL (rechts voor)
    // --------------------------------------------------
    vul(RX1, 0, 3, RX2, 0, 21, "vloer");
    vul(12, 2, SZ1, 32, 7, SZ1, "zwart");                // het schoolbord zit in de muur
    for (let z = 6; z <= 20; z += 5) {
        zet(RX1 + 2, PLAFOND, z, "licht");
        zet(RX2 - 2, PLAFOND, z, "licht");
    }
    const STAPPEN = [
        ["1. HOUT", "hak 3 bomen om", "-> pikhouweel", "-> bijl + zwaard"],
        ["2. STEEN", "hak 20 steen", "-> stenen gereed-", "schap + oven"],
        ["3. ETEN", "sla koeien/varkens", "bak het vlees", "in de oven"],
        ["4. IJZER", "zoek een grot", "8 ijzer -> emmer", "+ harnas"],
        ["5. OBSIDIAAN", "water op lava", "of zoek een kapot", "portaal (ruine)"],
        ["6. NETHER", "10 obsidiaan =", "portaal. Vuur erin", "en lopen!"],
        ["7. VESTING", "zoek het nether-", "fort: daar zijn", "blazes"],
        ["8. STAAFJES", "versla 7 blazes", "-> blaze poeder", "in de werkbank"],
        ["9. PARELS", "ruil goud met", "piglins: je wilt", "16 ender parels"],
        ["10. OGEN", "parel + poeder =", "oog van ender.", "Gooi en volg!"],
        ["11. PORTAAL", "graaf naar de", "stronghold en vul", "alle 12 de ogen"],
        ["12. DRAAK", "schiet de 10", "kristallen stuk,", "sla dan de kop!"]
    ];
    for (let i = 0; i < STAPPEN.length; i++) {
        const kolom = i % 6;
        const rij = i < 6 ? 6 : 4;
        bordMuur(13 + kolom * 3, rij, 3, "z", STAPPEN[i]);
    }
    bordMuur(19, 8, 3, "z", ["", "§b§lHET DRAKENPLAN", "hout -> draak", "in 12 stappen"]);
    bordMuur(25, 8, 3, "z", ["", "§bLees van links", "naar rechts en", "naar beneden"]);
    // schoolbankjes
    for (const z of [9, 13, 17]) {
        for (let x = 12; x <= 30; x += 3) {
            zet(x, 1, z, "planken");
            zet(x + 1, 1, z, "planken");
            zet(x, 1, z + 1, "trap", { weirdo_direction: 3, upside_down_bit: false });
            zet(x + 1, 1, z + 1, "trap", { weirdo_direction: 3, upside_down_bit: false });
        }
    }
    zet(33, 1, 6, "werkbank");
    kist(34, 1, 6, "w", [["minecraft:book", 3], ["minecraft:paper", 8], ["minecraft:torch", 16]]);
    bordGrond(10, 1, 6, "o", ["§lJUF ZEGT:", "oefen eerst in", "de lokalen, dan", "de arena in!"]);

    // --------------------------------------------------
    //  8. HET NETHER-LOKAAL (rechts midden)
    // --------------------------------------------------
    vul(RX1, 0, 23, RX2, 0, 41, "nether");
    vul(RX1, 1, 23, RX1 + 1, 5, 41, "netherbrick");
    vul(RX2 - 1, 1, 23, RX2, 5, 41, "netherbrick");
    vul(RX1 + 2, 1, 23, RX2 - 2, 5, 24, "netherbrick");
    vul(RX1 + 2, 1, 23, RX2 - 2, 1, 24, "netherbrick");
    vul(RX1 + 2, 2, 23, RX2 - 2, 5, 23, "netherbrick");
    vul(RX1, 1, 31, RX1 + 1, 4, 33, "lucht");            // het gat naar de deur
    vul(12, 2, 23, 14, 4, 23, "lucht");
    vul(28, 2, 23, 30, 4, 23, "lucht");
    vul(RX1 + 2, 6, 25, RX2 - 2, 6, 40, "netherbrick");  // een stukje fort als dak
    vul(RX1 + 3, 1, 26, RX2 - 3, 5, 39, "lucht");
    // het portaal (nog niet aan: dat doe je zelf met vuurslag)
    vul(19, 1, 30, 22, 1, 30, "obsi");
    vul(19, 5, 30, 22, 5, 30, "obsi");
    vul(19, 2, 30, 19, 4, 30, "obsi");
    vul(22, 2, 30, 22, 4, 30, "obsi");
    vul(20, 1, 28, 21, 1, 32, "obsi");
    // lava achter tralies, goudblokken om te ruilen, zielzand
    vul(RX1 + 3, 0, 36, RX1 + 6, 0, 38, "lava");
    vul(RX1 + 3, 1, 36, RX1 + 6, 3, 38, "lucht");
    vul(RX1 + 3, 1, 35, RX1 + 6, 2, 35, "tralie");
    vul(28, 1, 35, 30, 1, 37, "goudblok");
    vul(25, 1, 27, 27, 1, 29, "zielzand");
    for (let z = 27; z <= 39; z += 4) {
        zet(RX1 + 2, 5, z, "glow");
        zet(RX2 - 2, 5, z, "glow");
    }
    kist(13, 1, 27, "z", [
        ["minecraft:flint_and_steel", 1], ["minecraft:obsidian", 10],
        ["minecraft:gold_ingot", 32], ["minecraft:golden_boots", 1], ["minecraft:bread", 16]
    ]);
    bordGrond(13, 1, 28, "z", ["§cNETHER-LOKAAL", "Bouw de portal:", "10 obsidiaan +", "een vuurslag"]);
    bordGrond(24, 1, 33, "z", ["§lRUILEN", "Gooi goud naar", "een piglin ->", "ender parels"]);
    bordGrond(17, 1, 33, "z", ["§lBLAZE", "In het fort:", "7 blazes =", "genoeg poeder"]);

    // --------------------------------------------------
    //  9. DE SLAAPKAMER (rechts achter) + HET SCOREBORD
    // --------------------------------------------------
    vul(RX1, 0, 43, RX2, 0, 61, "planken");
    for (let z = 46; z <= 60; z += 5) {
        zet(RX1 + 2, PLAFOND, z, "licht");
        zet(RX2 - 2, PLAFOND, z, "licht");
    }
    vul(9, 1, 43, 29, 1, 48, "tapijt");
    // vijf bedden naast elkaar tegen de muur, met je kist ernaast
    for (const bx of [11, 15, 18, 21, 24]) {
        zet(bx, 1, 44, "bed", { direction: 2, head_piece_bit: false });
        zet(bx, 1, 43, "bed", { direction: 2, head_piece_bit: true });
    }
    zet(10, 1, 43, "boekenkast");
    zet(10, 2, 43, "lantaarn");
    kist(13, 1, 43, "z", [
        ["minecraft:cooked_beef", 32], ["minecraft:bread", 32],
        ["minecraft:golden_carrot", 16], ["minecraft:apple", 16],
        ["minecraft:milk_bucket", 1], ["minecraft:cake", 1]
    ]);
    bordMuur(13, 2, 43, "z", ["§dJOUW KAMER", "In de kist zit", "eten om te", "overleven"]);
    // het scorebord naast je bed: hier komen je snelste tijden te staan
    vul(14, 2, 42, 24, 5, 42, "zwart");
    bordMuur(19, 5, 43, "z", ["", "§e§lSNELSTE TIJDEN", "Ender Draak", "in de arena"]);
    for (let i = 0; i < 5; i++) {
        bordMuur(15 + i * 2, 3, 43, "z", ["§7" + (i + 1) + ".", "§8- - -", "", ""]);
    }
    // het kluisje: tijdens de speedrun liggen je spullen hier
    zet(27, 1, 43, "ton", { facing_direction: 1 });
    zet(28, 1, 43, "ton", { facing_direction: 1 });
    bordMuur(27, 2, 43, "z", ["§6KLUISJE", "Tijdens de", "speedrun zitten", "je spullen hier"]);
    bordMuur(28, 2, 43, "z", ["", "Na de race", "haal je ze", "er weer uit"]);
    vul(27, 1, 50, 34, 1, 50, "boekenkast");
    zet(30, 1, 55, "werkbank");
    zet(32, 1, 55, "oven");
    bordGrond(21, 1, 48, "z", ["§lSLAAP HIER", "Dan spawn je na", "je dood gewoon", "weer op school"]);

    // --------------------------------------------------
    //  10. DE GANG NAAR DE ARENA
    // --------------------------------------------------
    vul(-6, 0, SZ2, 6, 0, AZ1, "endsteen");
    vul(-6, 1, SZ2, -6, 7, AZ1, "endsteen");
    vul(6, 1, SZ2, 6, 7, AZ1, "endsteen");
    vul(-6, 8, SZ2, 6, 8, AZ1, "endsteen");
    vul(-5, 1, SZ2 + 1, 5, 6, AZ1 - 1, "lucht");
    zet(0, 7, 63, "glow");

    // --------------------------------------------------
    //  11. DE DRAKENARENA
    //  Alles van end-steen en obsidiaan: dat zijn precies de
    //  blokken waar de Ender Draak NIET doorheen kan slaan.
    //  Zo blijft hij netjes binnen en sloopt hij de school niet.
    // --------------------------------------------------
    vul(AX1, 0, AZ1, AX2, 0, AZ2, "endsteen");
    muren(AX1, AZ1, AX2, AZ2, 1, AHOOG, "endsteen");
    vul(AX1, AHOOG + 1, AZ1, AX2, AHOOG + 1, AZ2, "endsteen");
    vul(-5, 1, AZ1, 5, 6, AZ1, "lucht");                 // de poort
    // licht in de vloer (daar kan de draak niet bij)
    for (let x = AX1 + 4; x <= AX2 - 2; x += 6) {
        for (let z = AZ1 + 4; z <= AZ2 - 2; z += 6) zet(x, 0, z, "glow");
    }
    // obsidiaan-pilaren om achter te schuilen
    const PILAREN = [[-24, 76], [24, 76], [-28, 95], [28, 95], [-14, 108], [14, 108], [0, 72]];
    for (const p of PILAREN) {
        vul(p[0] - 1, 1, p[1] - 1, p[0] + 1, 14, p[1] + 1, "obsi");
        zet(p[0], 15, p[1], "glow");
    }
    // het podium in het midden
    vul(-3, 1, ARENA_MIDDEN_Z - 3, 3, 1, ARENA_MIDDEN_Z + 3, "obsi");
    vul(-1, 2, ARENA_MIDDEN_Z - 1, 1, 2, ARENA_MIDDEN_Z + 1, "obsi");
    zet(0, 3, ARENA_MIDDEN_Z, "glow");
    // de startknop bij de ingang
    vul(-2, 1, 66, 2, 1, 66, "obsi");
    zet(0, 2, 66, "obsi");
    zet(0, 3, 66, "knop", { facing_direction: 1 });
    bordMuur(-7, 4, 65, "z", ["§5§lSPEEDRUN", "Tik op de KNOP:", "je start in de", "gewone wereld"]);
    bordMuur(7, 4, 65, "z", ["§eRECORD", "§8nog niemand", "", ""]);
    bordMuur(-9, 3, 65, "z", ["§lREGELS", "Lege handen,", "klok loopt tot", "de draak dood"]);
    bordMuur(9, 3, 65, "z", ["§lJE SPULLEN", "gaan in je", "kluisje naast", "je bed"]);

    return ops;
}

// ============================================================
//  HET BOUWEN ZELF
//  We hakken elke vulling in stukjes van maximaal 24x24x24
//  blokken (de game doet er maximaal 32768 in een keer) en
//  doen er per tik maar een paar, zodat niemand lag krijgt.
// ============================================================
const STUK = 24;
const BLOKKEN_PER_TIK = 60000;

function splits(op) {
    const [x1, y1, z1, x2, y2, z2] = op.v;
    const uit = [];
    for (let x = x1; x <= x2; x += STUK) {
        for (let y = y1; y <= y2; y += STUK) {
            for (let z = z1; z <= z2; z += STUK) {
                uit.push({
                    s: 0, b: op.b,
                    v: [x, y, z, Math.min(x + STUK - 1, x2), Math.min(y + STUK - 1, y2), Math.min(z + STUK - 1, z2)]
                });
            }
        }
    }
    return uit;
}

/** Zet tekst op een bord dat er al staat. */
export function schrijfBord(dim, p, regels) {
    try {
        const b = dim.getBlock({ x: p.x, y: p.y, z: p.z });
        if (!b) return false;
        const c = b.getComponent("minecraft:sign");
        if (!c) return false;
        c.setWaxed(false);
        c.setText(regels.join("\n"));
        c.setWaxed(true);
        return true;
    } catch (e) {
        laatsteFout = "bord: " + e;
        return false;
    }
}

function doeOp(dim, op) {
    if (op.s === 0) {
        dim.fillBlocks(new BlockVolume(
            { x: op.v[0], y: op.v[1], z: op.v[2] },
            { x: op.v[3], y: op.v[4], z: op.v[5] }
        ), op.b);
        return;
    }
    const plek = { x: op.p[0], y: op.p[1], z: op.p[2] };
    const b = dim.getBlock(plek);
    if (!b) throw new Error("blok niet geladen");
    b.setPermutation(op.b);
    if (op.s === 2) {
        const c = b.getComponent("minecraft:sign");
        if (c) {
            c.setText(op.t.join("\n"));
            c.setWaxed(true);
        }
    } else if (op.s === 3) {
        const c = b.getComponent("minecraft:inventory");
        if (c && c.container) {
            for (const spul of op.i) {
                try { c.container.addItem(new ItemStack(spul[0], spul[1])); } catch (e) { /* item bestaat niet in deze versie */ }
            }
        }
    }
}

/**
 * Bouwt de school in stukjes. Roept opVoortgang(procent) af en toe aan
 * en opKlaar(fouten) als alles staat.
 */
export function bouw(dim, o, system, opVoortgang, opKlaar) {
    let rij = [];
    for (const op of maakPlan(o)) {
        if (op.s === 0) {
            const v = op.v;
            const grootte = (v[3] - v[0] + 1) * (v[4] - v[1] + 1) * (v[5] - v[2] + 1);
            if (grootte > 20000) {
                for (const stuk of splits(op)) rij.push(stuk);
                continue;
            }
        }
        rij.push(op);
    }
    const totaal = rij.length;
    let i = 0;
    let fouten = 0;
    const nogEens = new Map();
    let vorigeMelding = -1;

    const lus = system.runInterval(() => {
        let gedaan = 0;
        while (i < rij.length && gedaan < BLOKKEN_PER_TIK) {
            const op = rij[i];
            try {
                doeOp(dim, op);
            } catch (e) {
                const keer = (nogEens.get(i) || 0) + 1;
                nogEens.set(i, keer);
                if (keer <= 3) {
                    // Chunk nog niet geladen? Dan proberen we het zo nog eens.
                    rij.push(op);
                } else {
                    fouten++;
                    laatsteFout = "" + e;
                }
            }
            if (op.s === 0) {
                gedaan += (op.v[3] - op.v[0] + 1) * (op.v[4] - op.v[1] + 1) * (op.v[5] - op.v[2] + 1);
            } else {
                gedaan += 200;
            }
            i++;
        }
        const pct = Math.min(99, Math.floor((i / Math.max(1, rij.length)) * 100));
        if (pct !== vorigeMelding) {
            vorigeMelding = pct;
            if (opVoortgang) opVoortgang(pct);
        }
        if (i >= rij.length) {
            system.clearRun(lus);
            if (opKlaar) opKlaar(fouten, totaal);
        }
    }, 1);
}
