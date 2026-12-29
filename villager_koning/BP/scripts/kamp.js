import { gereedschap } from "./bouwer.js";

// ============================================================
//  HET KAMP VAN DE PILLAGERS
//  o = het midden van het kamp, y = de grond.
//  Jouw dorp ligt aan de z+ kant: daar kom je binnen.
//
//  Hoe vaker je wint, hoe sterker ze hun kamp maken:
//     niveau 1-2  tenten en een uitkijktoren
//     niveau 3-5  met een houten muur
//     niveau 6+   met een stenen muur en wachttorens
// ============================================================

export const STRAAL = 24;

export function plekken(o) {
    const p = (x, y, z) => ({ x: o.x + x + 0.5, y: o.y + y, z: o.z + z + 0.5 });
    return {
        ingang: p(0, 1, 21),
        midden: p(0, 1, 4),
        kooi: p(4, 1, 14),
        // Hier komen de pillagers tevoorschijn.
        vijand: [p(-8, 1, -6), p(8, 1, -6), p(0, 1, -10), p(-5, 1, -13), p(5, 1, -13), p(-12, 1, 0), p(12, 1, 0), p(0, 1, -7)]
    };
}

export function kampPlan(o, niveau) {
    const g = gereedschap(o);
    const { vul, zet, muren, trap, kist, bordGrond } = g;
    const R = STRAAL;

    vul(-R, 1, -R, R, 30, R, "lucht");
    vul(-R, -5, -R, R, -1, R, "aarde");
    vul(-R, 0, -R, R, 0, R, "gras");
    // platgetrapte grond
    vul(-1, 0, -14, 1, 0, R, "pad");
    vul(-16, 0, -1, 16, 0, 1, "pad");
    vul(-5, 0, -5, 5, 0, 5, "grind");

    // het grote kampvuur met boomstammen eromheen
    vul(-1, 0, -1, 1, 0, 1, "keien");
    zet(0, 1, 0, "vuur");
    for (const x of [-4, 4]) vul(x, 1, -1, x, 1, 1, "donkerstam");

    // de tenten: de opening kijkt naar z+
    function tent(cx, cz, kleur, spullen) {
        vul(cx - 2, 0, cz - 3, cx + 2, 0, cz + 3, "donker");
        for (let k = 0; k <= 3; k++) {
            vul(cx - 3 + k, 1 + k, cz - 3, cx - 3 + k, 1 + k, cz + 3, k % 2 ? "witwol" : kleur);
            vul(cx + 3 - k, 1 + k, cz - 3, cx + 3 - k, 1 + k, cz + 3, k % 2 ? "witwol" : kleur);
        }
        for (let k = 0; k < 3; k++) vul(cx - 2 + k, 1 + k, cz - 3, cx + 2 - k, 1 + k, cz - 3, "grijswol");
        zet(cx, 3, cz, "lantaarn", { hanging: true });
        kist(cx, 1, cz - 2, spullen);
    }
    tent(-14, -9, "zwartwol", [["minecraft:emerald", 3], ["minecraft:arrow", 16]]);
    tent(14, -9, "roodwol", [["minecraft:emerald", 3], ["minecraft:bread", 8]]);
    tent(-14, 8, "roodwol", [["minecraft:iron_ingot", 6], ["minecraft:carrot", 8]]);
    tent(14, 8, "zwartwol", [["minecraft:gold_ingot", 5], ["minecraft:crossbow", 1]]);

    // de uitkijktoren van de Pillager Koning
    vul(-4, 0, -22, 4, 0, -15, "keien");
    muren(-4, -22, 4, -15, 1, 5, "keien");
    muren(-4, -22, 4, -15, 6, 13, "berk");
    for (const x of [-4, 4]) for (const z of [-22, -15]) vul(x, 1, z, x, 18, z, "donkerstam");
    vul(-5, 6, -23, 5, 6, -14, "donker");
    vul(-5, 14, -23, 5, 14, -14, "donker");
    muren(-5, -23, 5, -14, 15, 15, "donkerhek");
    for (let k = 0; k <= 4; k++) vul(-5 + k, 19 + k, -23 + k, 5 - k, 19 + k, -14 - k, "donker");
    zet(0, 15, -18, "glow");
    vul(-1, 1, -15, 1, 4, -15, "lucht");
    for (const x of [-3, 3]) vul(x, 3, -15, x, 4, -15, "tralie");
    for (const x of [-2, 2]) vul(x, 9, -15, x, 11, -15, "tralie");
    zet(-3, 6, -18, "glow");
    zet(3, 6, -18, "glow");
    trap(0, 1, -19, "n", "donkertrap");                           // de stoel van de baas
    kist(-3, 1, -21, [["minecraft:emerald", 6], ["minecraft:gold_ingot", 8], ["minecraft:diamond", 1]]);
    for (const x of [-7, 7]) {                                    // vlaggen
        vul(x, 1, -14, x, 8, -14, "donkerstam");
        vul(x - 1, 5, -13, x + 1, 8, -13, "witwol");
        zet(x, 7, -13, "grijswol");
        zet(x - 1, 8, -13, "zwartwol");
        zet(x + 1, 8, -13, "zwartwol");
    }

    // de kooi met een gevangen dorpeling: die bevrijd je als je wint
    vul(6, 0, 12, 10, 0, 16, "donker");
    muren(6, 12, 10, 16, 1, 3, "donkerhek");
    vul(6, 4, 12, 10, 4, 16, "donker");
    zet(8, 1, 14, "hooi");
    bordGrond(5, 1, 17, "z", ["§4§lDE KOOI", "Win, en je", "bevrijdt een", "dorpeling!"]);

    // schietbaan
    for (const x of [-10, -8, -6]) {
        zet(x, 1, 16, "hooi");
        zet(x, 2, 16, "doel");
    }
    for (const x of [-4, 4]) for (const z of [-9, 8]) {
        vul(x, 1, z, x, 2, z, "donkerhek");
        zet(x, 3, z, "lantaarn");
    }
    bordGrond(3, 1, 22, "z", ["§lPILLAGERKAMP", "niveau " + niveau, "§4dorpelingen", "§4verboden!"]);

    // de muur
    if (niveau >= 3) {
        const steen = niveau >= 6;
        const e = R - 1;
        muren(-e, -e, e, e, 1, steen ? 5 : 3, steen ? "diepsteen" : "donkerstam");
        for (let i = -e; i <= e; i += 2) {
            for (const [x, z] of [[i, -e], [i, e], [-e, i], [e, i]]) zet(x, steen ? 6 : 4, z, steen ? "kantel" : "donkerhek");
        }
        vul(-2, 1, e, 2, 6, e, "lucht");                          // de poort staat open
        if (steen) {
            for (const x of [-e, e]) for (const z of [-e, e]) {
                const cx = x - Math.sign(x) * 2, cz = z - Math.sign(z) * 2;
                vul(cx - 2, 1, cz - 2, cx + 2, 9, cz + 2, "diepsteen");
                muren(cx - 2, cz - 2, cx + 2, cz + 2, 10, 10, "kantel");
                zet(cx, 10, cz, "glow");
            }
        }
    }
    return g.ops;
}
