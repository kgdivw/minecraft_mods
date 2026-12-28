import { gereedschap } from "./bouwer.js";

// ============================================================
//  HET DORP WAAR JE TEGEN VECHT
//  o = het midden van het dorp, y = de grond.
//  Het kasteel ligt aan de z+ kant: daar kom je binnen.
//
//  Hoe vaker je wint, hoe sterker ze hun dorp maken:
//     niveau 1-2  een los dorpje
//     niveau 3-5  met een houten muur
//     niveau 6+   met een stenen muur en wachttorens
// ============================================================

export const STRAAL = 24;

export function plekken(o) {
    const p = (x, y, z) => ({ x: o.x + x + 0.5, y: o.y + y, z: o.z + z + 0.5 });
    return {
        ingang: p(0, 1, 21),
        midden: p(0, 1, 4),
        // Hier komen de dorpelingen tevoorschijn.
        vijand: [p(-8, 1, -6), p(8, 1, -6), p(0, 1, -10), p(-5, 1, -13), p(5, 1, -13), p(-12, 1, 0), p(12, 1, 0), p(0, 1, -7)]
    };
}

export function dorpPlan(o, niveau) {
    const g = gereedschap(o);
    const { vul, zet, muren, trap, kist, bordGrond } = g;
    const R = STRAAL;

    vul(-R, 1, -R, R, 24, R, "lucht");
    vul(-R, -5, -R, R, -1, R, "aarde");
    vul(-R, 0, -R, R, 0, R, "gras");
    // paden
    vul(-1, 0, -16, 1, 0, R, "pad");
    vul(-16, 0, -1, 16, 0, 1, "pad");
    vul(-4, 0, -4, 4, 0, 4, "pad");

    // de put in het midden
    vul(-2, 1, -2, 2, 1, 2, "keien");
    vul(-1, 0, -1, 1, 1, 1, "water");
    for (const x of [-2, 2]) for (const z of [-2, 2]) vul(x, 2, z, x, 3, z, "eikhek");
    vul(-2, 4, -2, 2, 4, 2, "eik");
    zet(0, 5, 0, "glow");

    // huisjes: deur kijkt naar het midden
    function huis(cx, cz, deurX, spullen) {
        vul(cx - 3, 0, cz - 3, cx + 3, 0, cz + 3, "keien");
        muren(cx - 3, cz - 3, cx + 3, cz + 3, 1, 4, "eik");
        for (const dx of [-3, 3]) for (const dz of [-3, 3]) vul(cx + dx, 1, cz + dz, cx + dx, 4, cz + dz, "eikstam");
        for (let k = 0; k <= 4; k++) vul(cx - 4 + k, 5 + k, cz - 4, cx + 4 - k, 5 + k, cz + 4, "donker");
        for (let k = 1; k <= 3; k++) vul(cx - 4 + k, 4 + k, cz - 3, cx + 4 - k, 4 + k, cz + 3, k === 1 ? "eik" : "lucht");
        zet(cx, 5, cz, "glow");
        for (const dz of [-3, 3]) vul(cx - 1, 2, cz + dz, cx + 1, 3, cz + dz, "glas");
        vul(cx + deurX * 3, 1, cz, cx + deurX * 3, 2, cz, "lucht");
        zet(cx - deurX * 2, 1, cz - 2, "werkbank");
        kist(cx - deurX * 2, 1, cz + 2, spullen);
    }
    huis(-13, -8, 1, [["minecraft:emerald", 3], ["minecraft:bread", 8]]);
    huis(13, -8, -1, [["minecraft:emerald", 3], ["minecraft:apple", 8]]);
    huis(-13, 9, 1, [["minecraft:iron_ingot", 6], ["minecraft:carrot", 8]]);
    huis(13, 9, -1, [["minecraft:gold_ingot", 5], ["minecraft:potato", 8]]);

    // het gemeentehuis met de burgemeester erin
    vul(-5, 0, -21, 5, 0, -15, "steentjes");
    muren(-5, -21, 5, -15, 1, 6, "keien");
    for (const x of [-5, 5]) for (const z of [-21, -15]) vul(x, 1, z, x, 7, z, "eikstam");
    vul(-6, 7, -22, 6, 7, -14, "eik");
    for (let k = 0; k <= 4; k++) vul(-6 + k, 8 + k, -22 + k, 6 - k, 8 + k, -14 - k, "donker");
    vul(-1, 1, -15, 1, 4, -15, "lucht");
    for (const x of [-3, 3]) vul(x, 3, -15, x, 4, -15, "glas");
    zet(-3, 7, -18, "glow");
    zet(3, 7, -18, "glow");
    kist(0, 1, -20, [["minecraft:emerald", 6], ["minecraft:gold_ingot", 8], ["minecraft:diamond", 1]]);
    bordGrond(3, 1, -13, "z", ["§lGEMEENTEHUIS", "van de", "burgemeester", ""]);

    // akkers
    for (const s of [-1, 1]) {
        vul(s * 5, 0, 13, s * 9, 0, 20, "akker", { moisturized_amount: 7 });
        vul(s * 5, 1, 13, s * 9, 1, 20, "tarwe", { growth: 7 });
        vul(s * 7, 1, 13, s * 7, 1, 20, "lucht");
        vul(s * 7, 0, 13, s * 7, 0, 20, "water");
    }
    zet(-18, 1, 3, "hooi");
    zet(-18, 2, 3, "hooi");
    zet(-17, 1, 3, "hooi");
    zet(18, 1, 3, "hooi");
    // lantaarns
    for (const x of [-4, 4]) for (const z of [-10, 7]) {
        vul(x, 1, z, x, 2, z, "eikhek");
        zet(x, 3, z, "lantaarn");
    }
    bordGrond(3, 1, 22, "z", ["§lHET DORP", "niveau " + niveau, "§4pillagers", "§4verboden!"]);

    // de muur
    if (niveau >= 3) {
        const steen = niveau >= 6;
        const e = R - 1;
        muren(-e, -e, e, e, 1, steen ? 5 : 3, steen ? "steentjes" : "eikstam");
        for (let i = -e; i <= e; i += 2) {
            for (const [x, z] of [[i, -e], [i, e], [-e, i], [e, i]]) zet(x, steen ? 6 : 4, z, steen ? "kantel" : "eikhek");
        }
        vul(-2, 1, e, 2, 6, e, "lucht");                          // de poort staat open
        if (steen) {
            for (const x of [-e, e]) for (const z of [-e, e]) {
                const cx = x - Math.sign(x) * 2, cz = z - Math.sign(z) * 2;
                vul(cx - 2, 1, cz - 2, cx + 2, 9, cz + 2, "steentjes");
                muren(cx - 2, cz - 2, cx + 2, cz + 2, 10, 10, "kantel");
                zet(cx, 10, cz, "glow");
            }
        }
    }
    trap(0, 1, -17, "z", "donkertrap");                           // de stoel van de burgemeester
    return g.ops;
}
