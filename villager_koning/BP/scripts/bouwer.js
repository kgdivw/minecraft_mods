import { BlockPermutation, BlockVolume, ItemStack } from "@minecraft/server";

// ============================================================
//  DE BOUWVAKKER
//  stad.js en kamp.js maken een LIJST met opdrachten. Dit
//  bestand voert die lijst uit, elke tik een stukje, zodat de
//  game niet vastloopt.
// ============================================================

// Elk blok heeft reservenamen: Bedrock hernoemt blokken soms, en een
// naam die de game niet kent zou de hele bouw laten stilvallen.
const PALET = {
    lucht: ["minecraft:air"],
    steen: ["minecraft:stone"],
    keien: ["minecraft:cobblestone"],
    moskei: ["minecraft:mossy_cobblestone", "minecraft:cobblestone"],
    steentjes: ["minecraft:stone_bricks", "minecraft:stonebrick"],
    diepsteen: ["minecraft:deepslate_bricks", "minecraft:stone_bricks", "minecraft:stonebrick"],
    kantel: ["minecraft:cobblestone_wall"],
    donker: ["minecraft:dark_oak_planks", "minecraft:planks"],
    donkerstam: ["minecraft:dark_oak_log", "minecraft:log2"],
    donkerhek: ["minecraft:dark_oak_fence", "minecraft:fence"],
    donkertrap: ["minecraft:dark_oak_stairs"],
    berk: ["minecraft:birch_planks", "minecraft:planks"],
    eik: ["minecraft:oak_planks", "minecraft:planks"],
    eikstam: ["minecraft:oak_log", "minecraft:log"],
    eikhek: ["minecraft:oak_fence", "minecraft:fence"],
    blad: ["minecraft:dark_oak_leaves", "minecraft:leaves2", "minecraft:leaves"],
    gras: ["minecraft:grass_block", "minecraft:grass"],
    aarde: ["minecraft:dirt"],
    pad: ["minecraft:dirt_path", "minecraft:grass_path", "minecraft:dirt"],
    grind: ["minecraft:gravel"],
    akker: ["minecraft:farmland"],
    tarwe: ["minecraft:wheat"],
    water: ["minecraft:water"],
    glas: ["minecraft:glass"],
    tralie: ["minecraft:iron_bars"],
    licht: ["minecraft:sea_lantern", "minecraft:glowstone"],
    glow: ["minecraft:glowstone"],
    lantaarn: ["minecraft:lantern"],
    vuur: ["minecraft:campfire"],
    boeken: ["minecraft:bookshelf"],
    tovertafel: ["minecraft:enchanting_table"],
    brouwsel: ["minecraft:brewing_stand"],
    ketel: ["minecraft:cauldron"],
    aambeeld: ["minecraft:anvil"],
    werkbank: ["minecraft:crafting_table"],
    oven: ["minecraft:furnace"],
    ton: ["minecraft:barrel"],
    kist: ["minecraft:chest"],
    hooi: ["minecraft:hay_block"],
    doel: ["minecraft:target", "minecraft:hay_block"],
    taart: ["minecraft:cake"],
    goud: ["minecraft:gold_block"],
    smaragd: ["minecraft:emerald_block"],
    diamant: ["minecraft:diamond_block"],
    ijzer: ["minecraft:iron_block"],
    amethist: ["minecraft:amethyst_block", "minecraft:purple_wool", "minecraft:wool"],
    tapijt: ["minecraft:red_carpet", "minecraft:carpet"],
    paarstapijt: ["minecraft:purple_carpet", "minecraft:carpet"],
    roodwol: ["minecraft:red_wool", "minecraft:wool"],
    zwartwol: ["minecraft:black_wool", "minecraft:wool"],
    grijswol: ["minecraft:light_gray_wool", "minecraft:wool"],
    donkergrijswol: ["minecraft:gray_wool", "minecraft:wool"],
    witwol: ["minecraft:white_wool", "minecraft:wool"],
    groenwol: ["minecraft:green_wool", "minecraft:wool"],
    geelwol: ["minecraft:yellow_wool", "minecraft:wool"],
    groentapijt: ["minecraft:green_carpet", "minecraft:carpet"],
    kwarts: ["minecraft:quartz_block"],
    spar: ["minecraft:spruce_planks", "minecraft:planks"],
    turquoise: ["minecraft:warped_planks", "minecraft:prismarine"],
    roodsteen: ["minecraft:brick_block"],
    eiktrap: ["minecraft:oak_stairs"],
    eikblad: ["minecraft:oak_leaves", "minecraft:leaves"],
    wortel: ["minecraft:carrots"],
    aardappel: ["minecraft:potatoes"],
    pompoen: ["minecraft:carved_pumpkin", "minecraft:pumpkin"],
    klaproos: ["minecraft:poppy", "minecraft:red_flower"],
    paardenbloem: ["minecraft:dandelion", "minecraft:yellow_flower"],
    korenbloem: ["minecraft:cornflower", "minecraft:red_flower"],
    bel: ["minecraft:bell"],
    smidoven: ["minecraft:blast_furnace", "minecraft:furnace"],
    rookoven: ["minecraft:smoker", "minecraft:furnace"],
    slijpsteen: ["minecraft:grindstone"],
    lessenaar: ["minecraft:lectern"],
    bed: ["minecraft:red_bed", "minecraft:bed"],
    bordmuur: ["minecraft:wall_sign"],
    bordgrond: ["minecraft:standing_sign"]
};

const onthouden = new Map();
let laatsteFout = "";
export function bouwFout() { return laatsteFout; }

/** Zoekt het eerste blok uit het palet dat deze Minecraft-versie kent. */
export function blok(naam, staten) {
    const sleutel = naam + ":" + (staten ? JSON.stringify(staten) : "");
    if (onthouden.has(sleutel)) return onthouden.get(sleutel);
    const namen = PALET[naam];
    if (!namen) laatsteFout = "blok staat niet in het palet: " + naam;
    let perm;
    for (const metStaten of [true, false]) {
        for (const id of namen || []) {
            if (perm) break;
            try {
                perm = metStaten && staten ? BlockPermutation.resolve(id, staten) : BlockPermutation.resolve(id);
            } catch (e) {
                laatsteFout = naam + " -> " + id + ": " + e;
            }
        }
    }
    if (!perm) perm = BlockPermutation.resolve("minecraft:stone");
    onthouden.set(sleutel, perm);
    return perm;
}

// noord = -z, zuid = +z, west = -x, oost = +x
const MUURKANT = { n: 2, z: 3, w: 4, o: 5 };
const GRONDKANT = { z: 0, w: 4, n: 8, o: 12 };
// Een trap loopt OMHOOG in deze richting:
const TRAPKANT = { o: 0, w: 1, z: 2, n: 3 };

/** Het gereedschap waarmee stad.js en kamp.js hun lijst maken. */
export function gereedschap(o) {
    const ops = [];
    const g = {
        ops: ops,
        vul(x1, y1, z1, x2, y2, z2, naam, staten) {
            ops.push({
                s: 0, b: blok(naam, staten),
                v: [o.x + Math.min(x1, x2), o.y + Math.min(y1, y2), o.z + Math.min(z1, z2),
                    o.x + Math.max(x1, x2), o.y + Math.max(y1, y2), o.z + Math.max(z1, z2)]
            });
        },
        zet(x, y, z, naam, staten) {
            ops.push({ s: 1, p: [o.x + x, o.y + y, o.z + z], b: blok(naam, staten) });
        },
        bordMuur(x, y, z, kant, regels) {
            ops.push({ s: 2, p: [o.x + x, o.y + y, o.z + z], b: blok("bordmuur", { facing_direction: MUURKANT[kant] }), t: regels });
        },
        bordGrond(x, y, z, kant, regels) {
            ops.push({ s: 2, p: [o.x + x, o.y + y, o.z + z], b: blok("bordgrond", { ground_sign_direction: GRONDKANT[kant] }), t: regels });
        },
        kist(x, y, z, spullen) {
            ops.push({ s: 3, p: [o.x + x, o.y + y, o.z + z], b: blok("kist"), i: spullen });
        },
        trap(x, y, z, kant, naam) {
            g.zet(x, y, z, naam || "donkertrap", { weirdo_direction: TRAPKANT[kant], upside_down_bit: false });
        },
        /** Vier muren (nooit "fill hollow": dat werkt niet betrouwbaar). */
        muren(x1, z1, x2, z2, y1, y2, naam) {
            g.vul(x1, y1, z1, x1, y2, z2, naam);
            g.vul(x2, y1, z1, x2, y2, z2, naam);
            g.vul(x1, y1, z1, x2, y2, z1, naam);
            g.vul(x1, y1, z2, x2, y2, z2, naam);
        }
    };
    return g;
}

const STUK = 24;
const BLOKKEN_PER_TIK = 50000;
const MAX_RONDES = 15;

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
        const b = dim.getBlock(p);
        const c = b ? b.getComponent("minecraft:sign") : undefined;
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
    const b = dim.getBlock({ x: op.p[0], y: op.p[1], z: op.p[2] });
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
            c.container.clearAll();
            for (const spul of op.i) {
                try { c.container.addItem(new ItemStack(spul[0], spul[1])); } catch (e) { /* item bestaat niet in deze versie */ }
            }
        }
    }
}

/**
 * Voert de lijst uit. Alles gebeurt strikt op volgorde: lukt een opdracht
 * niet omdat dat stuk wereld nog niet geladen is, dan wachten we even en
 * proberen we PRECIES die opdracht nog een keer.
 */
export function bouw(dim, ops, system, opVoortgang, opKlaar) {
    const rij = [];
    for (const op of ops) {
        if (op.s === 0) for (const stuk of splits(op)) rij.push(stuk);
        else rij.push(op);
    }
    let i = 0, fouten = 0, pogingen = 0, wacht = 0, vorige = -1;
    const lus = system.runInterval(() => {
        if (wacht > 0) { wacht--; return; }
        let gedaan = 0;
        while (i < rij.length && gedaan < BLOKKEN_PER_TIK) {
            const op = rij[i];
            try {
                doeOp(dim, op);
            } catch (e) {
                pogingen++;
                laatsteFout = "" + e;
                // Na een paar mislukte opdrachten wachten we niet meer zo lang.
                if (pogingen < (fouten > 5 ? 2 : MAX_RONDES)) { wacht = 20; return; }
                fouten++;
            }
            pogingen = 0;
            gedaan += op.s === 0
                ? (op.v[3] - op.v[0] + 1) * (op.v[4] - op.v[1] + 1) * (op.v[5] - op.v[2] + 1)
                : 200;
            i++;
        }
        const pct = Math.min(99, Math.floor((i / Math.max(1, rij.length)) * 100));
        if (pct !== vorige) {
            vorige = pct;
            if (opVoortgang) opVoortgang(pct);
        }
        if (i >= rij.length) {
            system.clearRun(lus);
            opKlaar(fouten, rij.length);
        }
    }, 1);
}

/** Houdt een stuk wereld geladen, ook als er niemand in de buurt is. */
export function houdGeladen(dim, naam, x1, z1, x2, z2) {
    try { dim.runCommand("tickingarea remove " + naam); } catch (e) { /* bestond nog niet */ }
    try {
        dim.runCommand("tickingarea add " + x1 + " 0 " + z1 + " " + x2 + " 0 " + z2 + " " + naam);
    } catch (e) { laatsteFout = "tickingarea: " + e; }
}
