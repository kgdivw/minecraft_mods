import { world, system, ItemStack, EnchantmentTypes } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { bouw, bouwFout, houdGeladen, schrijfBord } from "./bouwer.js";
import * as Kasteel from "./kasteel.js";
import * as Dorp from "./dorp.js";
import { VOLK, DORP, MOPPEN, VOORNAMEN } from "./volk.js";
import { WETTEN, TOVERWOORDEN, MAX_EIGEN, MAX_LETTERS, standaardWetten, maakNetjes, toverIn, opBord, humeur, humeurTekst } from "./wetten.js";

// ============================================================
//  PILLAGER KONING
//
//  Jij bent een pillager. Nee: jij bent DE KONING van de
//  pillagers! Je woont in een mansion die ook een kasteel is.
//
//    SCEPTER   tik ermee voor het koningsmenu:
//                - wetten maken (ook zelf getypt!)
//                - je leger (volgen, wachten, nieuwe soldaten)
//                - het dorp aanvallen
//    MANTEL    zo zie je eruit als pillager, en je wordt sterk
//    BIJL      de Koningsbijl
//
//  Soms valt het dorp jouw kasteel aan. Dan beslis jij:
//  aanvallen, verdedigen of vrede kopen.
//
//  Commando's: /function koning, koning_kasteel, koning_bouw,
//              koning_aanval, koning_verdedig, koning_test
// ============================================================

const VERSIE = "1.0.2";
const SCEPTER = "pk:scepter", MANTEL = "pk:mantel", BIJL = "pk:bijl";
const SMARAGD = "minecraft:emerald";
const BEWAAR = "pk:rijk";
const T_LEGER = "pk_leger", T_WILD = "pk_wild", T_VOLGT = "pk_volgt", T_WACHT = "pk_wacht", T_VIJAND = "pk_vijand";
const DORP_AFSTAND = 130;
const MAX_LEGER = 30;
const GOLEM_NIVEAU = 10;   // vanaf dit niveau heeft het dorp eigen golems

// Gewone Minecraft-pillagers worden vriendelijk: we ruilen ze om.
const OMRUILEN = {
    "minecraft:pillager": "schutter",
    "minecraft:vindicator": "bijlvechter",
    "minecraft:evocation_illager": "tovenaar",
    "minecraft:ravager": "reus",
    "minecraft:vex": null
};

let R = null;            // het koninkrijk (wordt bewaard)
let bezig = false;       // wordt het kasteel gebouwd?
let slag = null;         // het gevecht dat nu bezig is
let beslissing = null;   // de koning moet kiezen: het dorp komt eraan
let laatsteFout = "";
let laatsteFeestDag = -1;
const klik = new Map();
const groet = new Map();

const ow = () => world.getDimension("overworld");
const zeg = (t) => world.sendMessage("§5[Koninkrijk] §f" + t);
const kies = (lijst) => lijst[Math.floor(Math.random() * lijst.length)];
const spelerMet = (naam) => world.getAllPlayers().find((p) => p.name === naam);
const soortVan = (e) => e.typeId.substring(3);

function probeer(doe, wat) {
    try { return doe(); } catch (e) {
        if (wat) laatsteFout = wat + ": " + e;
        return undefined;
    }
}
function afstand(a, b) {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
}
function thuis(p) {
    if (!R || p.dimension.id !== "minecraft:overworld") return false;
    const l = p.location, G = Kasteel.GEBIED;
    return l.x >= R.o.x + G.x1 && l.x <= R.o.x + G.x2 && l.z >= R.o.z + G.z1 && l.z <= R.o.z + G.z2;
}
/** Een tik kan dubbel binnenkomen; zo doen we het maar een keer. */
function teSnel(p, soort, tikken) {
    const k = p.name + soort, v = klik.get(k);
    if (v !== undefined && system.currentTick - v < tikken) return true;
    klik.set(k, system.currentTick);
    return false;
}
function titel(p, groot, klein) {
    probeer(() => p.onScreenDisplay.setTitle(groot, { subtitle: klein || "", fadeInDuration: 5, stayDuration: 60, fadeOutDuration: 15 }));
}
function geluid(p, naam) { probeer(() => p.playSound(naam)); }
function vonken(naam, plek, aantal) {
    for (let i = 0; i < aantal; i++) {
        probeer(() => ow().spawnParticle(naam, { x: plek.x + Math.random() * 1.6 - 0.8, y: plek.y + 0.5 + Math.random() * 1.8, z: plek.z + Math.random() * 1.6 - 0.8 }));
    }
}
function vuurwerk(plek) {
    probeer(() => ow().spawnEntity("minecraft:fireworks_rocket", { x: plek.x + Math.random() * 12 - 6, y: plek.y, z: plek.z + Math.random() * 12 - 6 }));
}

// ============================================================
//  OPSLAG
// ============================================================
function laad() {
    const t = probeer(() => world.getDynamicProperty(BEWAAR), "laden");
    if (typeof t !== "string") return;
    const r = probeer(() => JSON.parse(t), "opslag lezen");
    if (!r || !r.o) return;
    r.wetten = Object.assign(standaardWetten(), r.wetten);
    R = r;
}
function bewaar() {
    if (R) probeer(() => world.setDynamicProperty(BEWAAR, JSON.stringify(R)), "bewaren");
}
function nieuwRijk(o) {
    const leger = {};
    for (const s in VOLK) leger[s] = VOLK[s].start;
    return { o: o, dorp: null, gen: 0, leger: leger, wetten: standaardWetten(), eigen: [], niveau: 1, gewonnen: 0, bonus: 0, timer: 900, pot: 0 };
}
const volkHumeur = () => humeur(R.wetten, R.eigen, R.bonus);
function tovert(id) {
    return R.eigen.some((w) => toverIn(w).includes(id));
}

// ============================================================
//  SPULLEN
// ============================================================
function rugzak(p) {
    const inv = p.getComponent("minecraft:inventory");
    return inv ? inv.container : undefined;
}
function tel(p, id) {
    const c = rugzak(p);
    let n = 0;
    if (c) for (let i = 0; i < c.size; i++) {
        const it = c.getItem(i);
        if (it && it.typeId === id) n += it.amount;
    }
    return n;
}
function betaal(p, id, aantal) {
    if (tel(p, id) < aantal) return false;
    const c = rugzak(p);
    for (let i = 0; i < c.size && aantal > 0; i++) {
        const it = c.getItem(i);
        if (!it || it.typeId !== id) continue;
        const weg = Math.min(aantal, it.amount);
        aantal -= weg;
        if (weg === it.amount) c.setItem(i, undefined);
        else { it.amount -= weg; c.setItem(i, it); }
    }
    return true;
}
function geefStuk(p, stuk) {
    const c = rugzak(p);
    const rest = c ? c.addItem(stuk) : stuk;
    if (rest) p.dimension.spawnItem(rest, p.location);
}
function geef(p, id, aantal) {
    probeer(() => geefStuk(p, new ItemStack(id, aantal)), "geven " + id);
}
function draagtMantel(p) {
    const u = p.getComponent("minecraft:equippable");
    const it = u ? u.getEquipment("Chest") : undefined;
    return !!it && it.typeId === MANTEL;
}
function mantelAan(p) {
    if (draagtMantel(p)) return;
    probeer(() => {
        const u = p.getComponent("minecraft:equippable");
        if (!u) return;
        // Wat je al droeg gaat netjes in je rugzak, anders is het weg.
        const oud = u.getEquipment("Chest");
        betaal(p, MANTEL, tel(p, MANTEL));
        u.setEquipment("Chest", new ItemStack(MANTEL, 1));
        if (oud) geefStuk(p, oud);
    }, "mantel");
}
function mantelUit(p) {
    probeer(() => {
        p.getComponent("minecraft:equippable").setEquipment("Chest", undefined);
        geefStuk(p, new ItemStack(MANTEL, 1));
    }, "mantel uit");
}
function geefKit(p, alles) {
    if (tel(p, SCEPTER) === 0) geef(p, SCEPTER, 1);
    if (alles && tel(p, BIJL) === 0) geef(p, BIJL, 1);
    if (alles || p.getDynamicProperty("pk:mantel") !== false) mantelAan(p);
}

// ============================================================
//  HET KASTEEL
// ============================================================
/** Wacht tot de hoeken van een stuk wereld geladen zijn. */
function wachtGeladen(hoeken, klaar, mislukt) {
    let n = 0;
    const lus = system.runInterval(() => {
        const ok = hoeken.every((h) => probeer(() => !!ow().getBlock(h)));
        if (ok) { system.clearRun(lus); klaar(); return; }
        if (++n > 60) { system.clearRun(lus); mislukt(); }
    }, 10);
}

function bouwKasteel(p) {
    if (bezig || slag) return;
    if (p.dimension.id !== "minecraft:overworld") { p.sendMessage("§cDat kan alleen in de gewone wereld."); return; }
    bezig = true;
    const l = p.location;
    let y = Math.floor(l.y);
    // Sta je in het water? Dan bouwen we boven water.
    for (let i = 0; i < 40; i++) {
        const b = probeer(() => ow().getBlock({ x: l.x, y: y, z: l.z }));
        if (!b || !b.typeId.includes("water")) break;
        y++;
    }
    const o = { x: Math.floor(l.x), y: y - 1, z: Math.floor(l.z) + 8 };
    const G = Kasteel.GEBIED;
    zeg("De bouwvakkers bouwen jouw kasteel... blijf even staan!");
    houdGeladen(ow(), "pkkasteel", o.x + G.x1, o.z + G.z1, o.x + G.x2, o.z + G.z2);
    for (const q of world.getAllPlayers()) probeer(() => q.addEffect("resistance", 600, { amplifier: 4, showParticles: false }));
    const hoeken = [];
    for (const x of [G.x1, G.x2]) for (const z of [G.z1, G.z2]) hoeken.push({ x: o.x + x, y: o.y, z: o.z + z });
    const start = () => bouw(ow(), Kasteel.kasteelPlan(o), system, voortgang("Kasteel bouwen"), (fouten, totaal) => {
        bezig = false;
        const oud = R;
        R = nieuwRijk(o);
        // Verhuizen? Dan blijven je leger, je wetten en je niveau van jou.
        if (oud) { R = Object.assign(oud, { o: o, dorp: null }); }
        kasteelKlaar(fouten, totaal);
    });
    wachtGeladen(hoeken, start, start);
}
function voortgang(wat) {
    return (pct) => {
        for (const p of world.getAllPlayers()) probeer(() => p.onScreenDisplay.setActionBar("§d" + wat + "... " + pct + "%"));
    };
}
function kasteelKlaar(fouten, totaal) {
    const P = Kasteel.plekken(R.o);
    probeer(() => world.setDefaultSpawnLocation({ x: Math.floor(P.plein.x), y: P.plein.y, z: Math.floor(P.plein.z) }));
    pasWettenToe();
    legerNaarHuis();
    bewaar();
    for (const p of world.getAllPlayers()) {
        if (p.dimension.id !== "minecraft:overworld") continue;
        probeer(() => p.teleport(P.poort, { facingLocation: { x: P.plein.x, y: P.poort.y + 4, z: P.plein.z } }));
        geefKit(p, true);
        titel(p, "§5PILLAGER KONING", "§fdit is jouw kasteel, majesteit!");
        geluid(p, "random.levelup");
    }
    zeg("Welkom thuis, majesteit! Al je pillagers wachten op je.");
    zeg("Tik met je §6scepter§f voor het koningsmenu: §ewetten maken, je leger en het dorp§f.");
    if (fouten > 0) zeg("§8" + fouten + " van de " + totaal + " bouwstappen lukten niet: " + bouwFout());
}
function naarKasteel(p) {
    if (!R) { p.sendMessage("§cEr is nog geen kasteel. Typ /function koning_bouw."); return; }
    if (slag && slag.koning === p.name && slag.soort === "aanval") eindeSlag(false, "Jullie trekken je terug naar het kasteel.");
    probeer(() => p.teleport(Kasteel.plekken(R.o).plein, { dimension: ow() }), "naar kasteel");
    if (!slag && volgers(p).length > 0) legerNaarHuis();
}

// ============================================================
//  HET LEGER
// ============================================================
const leger = () => ow().getEntities({ tags: [T_LEGER] });
const volgers = (p) => ow().getEntities({ tags: [T_VOLGT] }).filter((e) => e.getDynamicProperty("pk:baas") === p.name);
const grootte = () => Object.values(R.leger).reduce((a, b) => a + b, 0);

function naamVoor(e) {
    const s = soortVan(e);
    probeer(() => { e.nameTag = "§d" + kies(VOORNAMEN) + "§r\n§7" + (VOLK[s] ? VOLK[s].naam : s); });
}
function voornaam(e) { return (e.nameTag || "Pillager").split("\n")[0].replace(/§./g, ""); }

function maakSoldaat(soort, nr) {
    const posten = Kasteel.plekken(R.o).posten[soort];
    const plek = posten[nr % posten.length];
    try {
        const e = ow().spawnEntity("pk:" + soort, plek);
        e.addTag(T_LEGER);
        e.addTag("g" + R.gen);
        e.setDynamicProperty("pk:post", nr);
        e.triggerEvent("pk:word_soldaat");
        if (R.wetten.oorlog === 0) e.triggerEvent("pk:naar_vrede");
        naamVoor(e);
        return e;
    } catch (e) {
        laatsteFout = "soldaat " + soort + ": " + e;
        return undefined;
    }
}
/**
 * Iedereen terug op zijn post; wie gevallen was is weer beter. We maken
 * het hele leger nieuw: "gen" telt op, en een oude soldaat die later nog
 * ergens geladen wordt verdwijnt dan vanzelf (zie entityLoad).
 */
function legerNaarHuis() {
    R.gen++;
    for (const e of leger()) probeer(() => e.remove());
    let gelukt = 0;
    for (const s in R.leger) for (let i = 0; i < R.leger[s]; i++) if (maakSoldaat(s, i)) gelukt++;
    bewaar();
    if (gelukt < grootte()) zeg("§8" + gelukt + " van de " + grootte() + " soldaten staan klaar. " + laatsteFout);
    return gelukt;
}
function laatVolgen(e, p) {
    probeer(() => {
        const t = e.getComponent("minecraft:tameable");
        if (t && !t.isTamed) t.tame(p);
    }, "volgen");
    e.setDynamicProperty("pk:baas", p.name);
    e.removeTag(T_WACHT);
    e.addTag(T_VOLGT);
    e.triggerEvent("pk:ga_volgen");
}
function laatWachten(e) {
    e.removeTag(T_VOLGT);
    e.addTag(T_WACHT);
    e.triggerEvent("pk:ga_wachten");
}
function laatVrij(e) {
    e.removeTag(T_VOLGT);
    e.removeTag(T_WACHT);
    e.triggerEvent("pk:ga_vrij");
}
function haalBij(e, p) {
    const l = p.location;
    probeer(() => e.teleport({ x: l.x + Math.random() * 2 - 1, y: l.y + 0.2, z: l.z + Math.random() * 2 - 1 }, { dimension: p.dimension, checkForBlocks: false }));
}
function allesVolgt(p) {
    let n = 0;
    for (const e of leger()) {
        // De wachters en de nar passen op het kasteel.
        if (["wachter", "nar"].includes(soortVan(e))) continue;
        laatVolgen(e, p);
        haalBij(e, p);
        n++;
    }
    return n;
}

// ============================================================
//  PRATEN
// ============================================================
function praat(e, tekst) {
    if (tovert("stil")) return;
    world.sendMessage("§d<" + voornaam(e) + "> §f" + tekst);
}
function anim(e, naam) { probeer(() => e.playAnimation("animation.pk." + naam, { blendOutTime: 0.2 })); }

/** show() kan "UserBusy" geven als je vinger nog op het item staat. */
function toon(form, p, doe, keer) {
    form.show(p).then((r) => {
        if (r.canceled && r.cancelationReason === "UserBusy" && (keer || 0) < 15) {
            system.runTimeout(() => toon(form, p, doe, (keer || 0) + 1), 10);
            return;
        }
        doe(r);
    }).catch((e) => { laatsteFout = "menu: " + e; });
}
/** Een menu met knoppen: [[tekst, wat er gebeurt], ...] */
function menu(p, kop, tekst, knoppen, dicht) {
    const f = new ActionFormData().title(kop).body(tekst);
    for (const k of knoppen) f.button(k[0]);
    toon(f, p, (r) => {
        if (r.canceled || r.selection === undefined) { if (dicht) dicht(); return; }
        probeer(knoppen[r.selection][1], "knop");
    });
}

function praatMet(p, e) {
    if (!R || !e.isValid || teSnel(p, "praat", 15)) return;
    const s = soortVan(e), v = VOLK[s];
    if (!v) return;
    if (R.wetten.groeten === 1) anim(e, "buigen");
    const knoppen = [];
    if (s === "tovenaar") knoppen.push(["§5Betover wat ik vasthoud\n§8kost 3 smaragden", () => betover(p, e)]);
    if (s === "genezer") knoppen.push(["§4Maak mij beter", () => {
        const h = p.getComponent("minecraft:health");
        if (h) h.resetToMaxValue();
        vonken("minecraft:heart_particle", p.location, 8);
        praat(e, "Zo, helemaal weer de oude, majesteit!");
    }]);
    if (s === "nar") {
        knoppen.push(["§6Vertel een mop", () => praat(e, kies(MOPPEN))]);
        knoppen.push(["§6Dans!", () => { anim(e, "dansen"); vonken("minecraft:heart_particle", e.location, 5); }]);
    }
    if (e.hasTag(T_LEGER)) {
        if (!e.hasTag(T_VOLGT)) knoppen.push(["Volg mij!", () => { laatVolgen(e, p); praat(e, "Ik loop achter u aan!"); }]);
        if (!e.hasTag(T_WACHT)) knoppen.push(["Wacht hier", () => { laatWachten(e); praat(e, "Ik blijf precies hier staan."); }]);
        if (e.hasTag(T_VOLGT) || e.hasTag(T_WACHT)) knoppen.push(["Ga maar weer je gang", () => { laatVrij(e); praat(e, "Dank u, majesteit!"); }]);
    } else {
        knoppen.push(["§2Kom bij mijn leger!", () => neemAan(p, e)]);
    }
    knoppen.push(["Dag!", () => { }]);
    menu(p, voornaam(e) + " de " + v.naam, "\"" + kies(v.zinnen) + "\"\n\n§7" + v.over, knoppen);
}
function neemAan(p, e) {
    if (!e.isValid) return;
    if (grootte() >= MAX_LEGER) { praat(e, "Uw leger is al helemaal vol, majesteit."); return; }
    const s = soortVan(e);
    R.leger[s] = (R.leger[s] || 0) + 1;
    e.removeTag(T_WILD);
    e.addTag(T_LEGER);
    e.addTag("g" + R.gen);
    e.setDynamicProperty("pk:post", R.leger[s] - 1);
    e.triggerEvent("pk:word_soldaat");
    laatVolgen(e, p);
    bewaar();
    praat(e, "Ik hoor bij de koning! Hoera!");
}

const BETOVERINGEN = [
    ["sharpness", 5], ["unbreaking", 3], ["fire_aspect", 2], ["looting", 3], ["knockback", 2], ["efficiency", 5], ["fortune", 3],
    ["protection", 4], ["thorns", 3], ["feather_falling", 4], ["respiration", 3], ["aqua_affinity", 1], ["power", 5], ["punch", 2],
    ["flame", 1], ["infinity", 1], ["quick_charge", 3], ["piercing", 4], ["multishot", 1], ["lure", 3], ["luck_of_the_sea", 3], ["mending", 1]
];
function betover(p, e) {
    const c = rugzak(p);
    const it = c ? c.getItem(p.selectedSlotIndex) : undefined;
    if (!it) { praat(e, "U heeft niets in uw hand, majesteit. Hou een zwaard, bijl of harnas vast!"); return; }
    const tover = it.getComponent("minecraft:enchantable");
    const kan = !tover ? [] : BETOVERINGEN.map(([id, lvl]) => {
        const type = probeer(() => EnchantmentTypes.get(id));
        return type ? { type: type, level: lvl } : undefined;
    }).filter((b) => b && probeer(() => !tover.getEnchantment(b.type) && tover.canAddEnchantment(b)));
    if (kan.length === 0) { praat(e, "Hier kan mijn toverkracht niets (meer) mee. Probeer iets anders!"); return; }
    if (!betaal(p, SMARAGD, 3)) { praat(e, "Ik heb 3 smaragden nodig voor mijn toverpoeder."); return; }
    let gelukt = 0;
    // Twee willekeurige betoveringen die bij dit voorwerp passen.
    while (gelukt < 2 && kan.length > 0) {
        const b = kan.splice(Math.floor(Math.random() * kan.length), 1)[0];
        if (probeer(() => { if (!tover.canAddEnchantment(b)) return false; tover.addEnchantment(b); return true; }, "betoveren")) gelukt++;
    }
    c.setItem(p.selectedSlotIndex, it);
    vonken("minecraft:electric_spark_particle", e.location, 20);
    geluid(p, "random.levelup");
    praat(e, gelukt > 0 ? "Abraca-pillager! Uw spullen zijn nu extra sterk." : "Oei, de spreuk mislukte...");
}

// ============================================================
//  HET KONINGSMENU (de scepter)
// ============================================================
function koningsMenu(p) {
    if (teSnel(p, "menu", 15)) return;
    if (!R) {
        if (!bezig) menu(p, "Pillager Koning", "Er staat nog geen kasteel. Zal ik het hier bouwen?", [["Ja, bouw hier!", () => bouwKasteel(p)], ["Nee", () => { }]]);
        return;
    }
    const h = volkHumeur();
    const knoppen = [
        ["§5Wetten maken\n§8jij maakt alle regels", () => wetMenu(p)],
        ["§1Mijn leger\n§8" + grootte() + " pillagers", () => legerMenu(p)]
    ];
    if (slag) knoppen.push(["§4Geef het gevecht op", () => { if (slag) eindeSlag(false, p.name + " heeft het gevecht gestopt."); }]);
    else if (R.wetten.oorlog === 0) knoppen.push(["§8Het is vrede\n§8verander de wet als je wilt vechten", () => wetMenu(p)]);
    else {
        knoppen.push(["§4Val het dorp aan!\n§8wij gaan naar hen, niveau " + R.niveau, () => startAanval(p)]);
        if (R.wetten.bezoek === 0) knoppen.push(["§8Niemand mag hier komen vechten\n§8verander de wet als je dat wilt", () => wetMenu(p)]);
        else knoppen.push(["§4Laat het dorp hier komen!\n§8" + (aantalGolems("verdediging") ? "dorpelingen en golems" : "de dorpelingen") + " vallen jouw kasteel aan", () => startVerdediging(p)]);
    }
    knoppen.push(["§2Naar mijn kasteel", () => naarKasteel(p)]);
    knoppen.push(["§6Feest!\n§8iedereen dansen", () => feest(p.location)]);
    knoppen.push(draagtMantel(p)
        ? ["Koningsmantel uitdoen", () => { p.setDynamicProperty("pk:mantel", false); mantelUit(p); }]
        : ["Koningsmantel aandoen", () => { p.setDynamicProperty("pk:mantel", true); mantelAan(p); }]);
    menu(p, "Koning " + p.name, "Je volk is " + humeurTekst(h) + "§r (" + h + " van de 100)\nGewonnen gevechten: " + R.gewonnen
        + "\n\n§7Een blij volk vecht harder!", knoppen);
}

function legerMenu(p) {
    const telling = Object.keys(R.leger).filter((s) => R.leger[s] > 0).map((s) => "  " + R.leger[s] + "x " + VOLK[s].naam).join("\n");
    menu(p, "Mijn leger", "§7Dit zijn jouw pillagers:§r\n" + telling + "\n\nSmaragden in je rugzak: " + tel(p, SMARAGD), [
        ["§2Volg mij allemaal!", () => { const n = allesVolgt(p); zeg(n + " pillagers lopen met de koning mee. De wachters passen op het kasteel."); }],
        ["Wacht hier", () => { for (const e of volgers(p)) laatWachten(e); }],
        ["Iedereen naar huis\n§8wie gevallen is wordt weer beter", () => {
            if (slag) { p.sendMessage("§cNiet midden in een gevecht!"); return; }
            legerNaarHuis();
            zeg("Het hele leger staat weer in het kasteel.");
        }],
        ["§6Nieuwe soldaat\n§8betalen met smaragden", () => winkel(p)],
        ["Terug", () => koningsMenu(p)]
    ]);
}
function winkel(p) {
    const knoppen = Object.keys(VOLK).map((s) => [VOLK[s].naam + "\n§8" + VOLK[s].prijs + " smaragden", () => {
        if (grootte() >= MAX_LEGER) { p.sendMessage("§cJe leger is vol: " + MAX_LEGER + " pillagers is het meeste."); return; }
        if (!betaal(p, SMARAGD, VOLK[s].prijs)) {
            p.sendMessage("§cJe hebt niet genoeg smaragden. Win van het dorp, of vraag belasting!");
            return;
        }
        const e = maakSoldaat(s, R.leger[s]);
        R.leger[s]++;
        bewaar();
        geluid(p, "random.orb");
        if (e) praat(e, "Ik kom bij het leger van de koning!");
        zeg("Er is een nieuwe " + VOLK[s].naam + " in het kasteel.");
    }]);
    knoppen.push(["Terug", () => legerMenu(p)]);
    menu(p, "Nieuwe soldaat", "Je hebt " + tel(p, SMARAGD) + " smaragden.", knoppen);
}

// ============================================================
//  WETTEN
// ============================================================
function wetMenu(p) {
    const h = volkHumeur();
    const eigen = R.eigen.length ? R.eigen.map((w, i) => "  " + (i + 1) + ". " + w).join("\n") : "  §8nog geen§r";
    menu(p, "Het Wetboek", "Jij bent de koning, dus jij maakt de regels.\nJe volk is " + humeurTekst(h) + "§r.\n\n§7Jouw eigen wetten:§r\n" + eigen, [
        ["§5Schrijf je eigen wet\n§8typ wat je maar wilt", () => schrijfWet(p)],
        ["§1Vaste wetten aanpassen\n§8oorlog, belasting, feest...", () => vasteWetten(p)],
        ["§4Een eigen wet schrappen", () => schrapWet(p)],
        ["Terug", () => koningsMenu(p)]
    ]);
}
function schrijfWet(p) {
    if (R.eigen.length >= MAX_EIGEN) { p.sendMessage("§cHet bord is vol (" + MAX_EIGEN + " wetten). Schrap er eerst een."); return; }
    const f = new ModalFormData().title("Schrijf je eigen wet")
        .textField("Wat is de nieuwe wet?\n\n§7Toverwoorden die echt iets doen:\n" + TOVERWOORDEN.map((t) => "- " + t.uitleg).join("\n") + "§r\n",
            "Bijvoorbeeld: iedereen moet dansen")
        .submitButton("Zo is de wet!");
    toon(f, p, (r) => {
        if (r.canceled || !r.formValues) return;
        const wet = maakNetjes(r.formValues.find((v) => typeof v === "string"));
        if (!wet) return;
        if (R.eigen.length >= MAX_EIGEN) return;
        R.eigen.push(wet);
        nieuweWet(p, wet);
        const t = toverIn(wet);
        if (t.length) p.sendMessage("§d✦ Er zit een toverwoord in je wet: " + t.join(", ") + "!");
    });
}
function nieuweWet(p, tekst) {
    bewaar();
    schrijfWetborden();
    zeg("§6§lNIEUWE WET §r§fvan koning " + p.name + ": §e" + tekst);
    for (const q of world.getAllPlayers()) geluid(q, "raid.horn");
    const buurt = leger().filter((e) => afstand(e.location, p.location) < 30);
    for (const e of buurt) anim(e, "buigen");
    if (buurt.length) praat(kies(buurt), volkHumeur() >= 30 ? "Leve de koning! Goede wet!" : "Pff... als het echt moet, majesteit.");
}
function schrapWet(p) {
    if (R.eigen.length === 0) { p.sendMessage("§7Je hebt nog geen eigen wetten."); return; }
    const knoppen = R.eigen.map((w) => [w, () => {
        const i = R.eigen.indexOf(w);
        if (i < 0) return;
        R.eigen.splice(i, 1);
        bewaar();
        schrijfWetborden();
        zeg("Deze wet geldt niet meer: §m" + w);
    }]);
    knoppen.push(["Terug", () => wetMenu(p)]);
    menu(p, "Wet schrappen", "Welke wet mag weg?", knoppen);
}
function vasteWetten(p) {
    const f = new ModalFormData().title("Vaste wetten");
    for (const w of WETTEN) f.dropdown(w.naam, w.keuzes, { defaultValueIndex: R.wetten[w.id] });
    f.submitButton("Zo is de wet!");
    toon(f, p, (r) => {
        if (r.canceled || !r.formValues) return;
        const keuzes = r.formValues.filter((v) => typeof v === "number");
        const anders = [];
        WETTEN.forEach((w, i) => {
            if (keuzes[i] === undefined || keuzes[i] === R.wetten[w.id]) return;
            R.wetten[w.id] = keuzes[i];
            anders.push(w.bord[keuzes[i]]);
            if (w.id === "oorlog") zetTimer();
        });
        if (!anders.length) return;
        pasWettenToe();
        nieuweWet(p, anders.join(", "));
        if (slag && R.wetten.oorlog === 0) eindeSlag(false, "Het is vrede! Iedereen legt zijn wapens neer.", true);
    });
}
/** Zet de wetten die iets aan de wereld veranderen echt aan. */
function pasWettenToe() {
    const w = R.wetten;
    probeer(() => { world.gameRules.keepInventory = w.spullen === 1; }, "spullen houden");
    probeer(() => { world.gameRules.doDayLightCycle = w.tijd === 0; }, "dag en nacht");
    if (w.tijd > 0) probeer(() => world.setTimeOfDay(w.tijd === 1 ? 6000 : 18000));
    for (const e of ow().getEntities({ families: ["pk_rijk"] })) {
        probeer(() => e.triggerEvent(w.oorlog === 0 ? "pk:naar_vrede" : "pk:naar_strijd"));
    }
    schrijfWetborden();
}
function schrijfWetborden() {
    const borden = Kasteel.plekken(R.o).wetborden;
    const teksten = R.eigen.concat(WETTEN.map((w) => w.bord[R.wetten[w.id]]));
    let ok = 0;
    borden.forEach((b, i) => { if (schrijfBord(ow(), b, opBord(teksten[i] || ""))) ok++; });
    return ok;
}

// ============================================================
//  FEEST
// ============================================================
function feest(plek) {
    const buurt = ow().getEntities({ families: ["pk_rijk"], location: plek, maxDistance: 40 });
    zeg("§d♪ §fFeest! Iedereen dansen! §d♪");
    for (let i = 0; i < 4; i++) {
        system.runTimeout(() => {
            if (slag) return;
            for (const e of buurt) if (e.isValid) { anim(e, "dansen"); vonken("minecraft:heart_particle", e.location, 2); }
            vuurwerk(plek);
            vuurwerk(plek);
            for (const p of world.getAllPlayers()) geluid(p, "random.levelup");
        }, i * 84);
    }
}

// ============================================================
//  VECHTEN TEGEN HET DORP
// ============================================================
function zetTimer() {
    // In seconden. Soms = elke 15 tot 22 minuten, vaak = elke 6 tot 9 minuten.
    R.timer = R.wetten.oorlog === 2 ? 360 + Math.floor(Math.random() * 180) : 900 + Math.floor(Math.random() * 420);
}
function dorpDoos(d) {
    const s = Dorp.STRAAL;
    return { x1: d.x - s, z1: d.z - s, x2: d.x + s, z2: d.z + s };
}
/** Hoe hoog is de grond waar het dorp moet komen? */
function zoekHoogte(d) {
    const hoogtes = [];
    for (const dx of [-20, 0, 20]) for (const dz of [-20, 0, 20]) {
        const b = probeer(() => {
            let q = ow().getTopmostBlock({ x: d.x + dx, z: d.z + dz });
            for (let i = 0; q && i < 40 && /leaves|log|vine|air|snow_layer|grass$|flower|mushroom_block/.test(q.typeId) && q.typeId !== "minecraft:grass"; i++) q = q.below();
            return q;
        });
        if (b) hoogtes.push(b.y);
    }
    if (!hoogtes.length) return R.o.y;
    hoogtes.sort((a, b) => a - b);
    return hoogtes[Math.floor(hoogtes.length / 2)];
}
function startAanval(p) {
    if (slag || bezig) { p.sendMessage("§cEr is al iets bezig!"); return; }
    if (R.wetten.oorlog === 0) { p.sendMessage("§cHet is vrede. Verander eerst de wet."); return; }
    if (p.dimension.id !== "minecraft:overworld") { p.sendMessage("§cGa eerst terug naar de gewone wereld."); return; }
    beslissing = null;
    const dit = slag = { soort: "aanval", fase: "bouw", koning: p.name, golf: 0, golven: 3, levend: new Set(), sec: 0 };
    const nieuw = !R.dorp;
    const d = nieuw ? { x: R.o.x, y: R.o.y, z: R.o.z - DORP_AFSTAND } : R.dorp;
    const v = dorpDoos(d);
    zeg("De verkenners zoeken het dorp...");
    houdGeladen(ow(), "pkdorp", v.x1, v.z1, v.x2, v.z2);
    const hoeken = [];
    for (const x of [v.x1, v.x2]) for (const z of [v.z1, v.z2]) hoeken.push({ x: x, y: d.y, z: z });
    wachtGeladen(hoeken, () => {
        if (slag !== dit) return;
        if (nieuw) { d.y = zoekHoogte(d); R.dorp = d; bewaar(); }
        bouw(ow(), Dorp.dorpPlan(d, R.niveau), system, voortgang("Het leger maakt zich klaar"), () => {
            if (slag === dit) trekTenStrijde(dit);
        });
    }, () => {
        if (slag !== dit) return;
        slag = null;
        zeg("§cDe verkenners konden het dorp niet vinden. Probeer het straks nog eens.");
    });
}
function trekTenStrijde(dit) {
    const p = spelerMet(dit.koning);
    if (!p) { slag = null; return; }
    const P = Dorp.plekken(R.dorp);
    const mee = world.getAllPlayers().filter((q) => q.dimension.id === p.dimension.id && afstand(q.location, p.location) < 50);
    // Eerst iedereen beter maken, dan pas op pad.
    legerNaarHuis();
    for (const q of mee) {
        probeer(() => q.teleport(P.ingang, { dimension: ow(), facingLocation: P.midden }));
        titel(q, "§4TEN STRIJDE!", "§fhet dorp van niveau " + R.niveau);
        geluid(q, "raid.horn");
    }
    dit.fase = "wacht";
    system.runTimeout(() => { if (slag === dit) allesVolgt(p); }, 10);
    system.runTimeout(() => { if (slag === dit) volgendeGolf(); }, 100);
}
function startVerdediging(p) {
    if (slag || bezig || !R) return;
    if (R.wetten.oorlog === 0) { p.sendMessage("§cHet is vrede. Verander eerst de wet."); return; }
    if (R.wetten.bezoek === 0) { p.sendMessage("§cVolgens jouw wet mag niemand het kasteel aanvallen. Verander eerst de wet."); return; }
    beslissing = null;
    if (!thuis(p)) naarKasteel(p);
    const dit = slag = { soort: "verdediging", fase: "wacht", koning: p.name, golf: 0, golven: R.niveau >= 4 ? 3 : 2, levend: new Set(), sec: 0 };
    legerNaarHuis();
    zeg("§c§lALARM! §r§fHet dorp komt over de weg naar de poort!");
    for (const q of world.getAllPlayers()) {
        titel(q, "§4HET DORP VALT AAN!", "§fverdedig de poort");
        geluid(q, "raid.horn");
    }
    system.runTimeout(() => { if (slag === dit) volgendeGolf(); }, 140);
}
/** Wie er in een golf meedoet. Elk niveau komen er een paar bij. */
function golfLijst(niveau, golf, laatste, golems) {
    const n = Math.min(niveau, 10), half = Math.floor(n / 2);
    if (laatste) return { burgemeester: 1, dorpsridder: 1 + half, boogschutter: Math.min(1 + half, 4), dorpsgolem: golems };
    if (golf === 1) return { boer: Math.min(3 + n, 9), boogschutter: Math.min(half, 3), dorpsgolem: golems };
    return { boer: Math.min(2 + half, 6), boogschutter: Math.min(1 + half, 4), dorpsridder: Math.min(half, 4), dorpsgolem: golems };
}
/**
 * Hoeveel golems vechten er mee in elke golf?
 * In het dorp: vanaf niveau 10 altijd (1, vanaf 13 twee, vanaf 16 drie).
 * Bij jouw kasteel: alleen als de wet zegt dat ze mogen komen, maar dan
 * ook al op een lager niveau (eentje).
 */
function aantalGolems(soort) {
    const n = R.niveau >= GOLEM_NIVEAU ? Math.min(3, 1 + Math.floor((R.niveau - GOLEM_NIVEAU) / 3)) : 0;
    if (soort === "aanval") return n;
    return R.wetten.bezoek === 2 ? Math.max(1, n) : 0;
}
function volgendeGolf() {
    slag.golf++;
    slag.fase = "vecht";
    slag.sec = 0;
    slag.levend.clear();
    const aanval = slag.soort === "aanval";
    const plekken = aanval ? Dorp.plekken(R.dorp).vijand : Kasteel.plekken(R.o).aanvalStart;
    const lijst = golfLijst(R.niveau, slag.golf, slag.golf === slag.golven, aantalGolems(slag.soort));
    let i = 0;
    for (const s in lijst) for (let k = 0; k < lijst[s]; k++) {
        const b = plekken[i++ % plekken.length];
        probeer(() => {
            const e = ow().spawnEntity("pk:" + s, { x: b.x + Math.random() * 2 - 1, y: b.y, z: b.z + Math.random() * 2 - 1 });
            e.addTag(T_VIJAND);
            e.nameTag = (s === "burgemeester" ? "§6" : "§c") + DORP[s];
            slag.levend.add(e.id);
        }, "vijand " + s);
    }
    slag.begin = slag.levend.size;
    zeg("§eGolf " + slag.golf + " van " + slag.golven + "§f: " + Object.keys(lijst).filter((s) => lijst[s] > 0).map((s) => lijst[s] + "x " + DORP[s]).join(", "));
    if (slag.golf === slag.golven) for (const q of world.getAllPlayers()) titel(q, "§6DE BURGEMEESTER", "§fversla hem en je hebt gewonnen!");
    if (slag.begin === 0) eindeSlag(false, "Er kwam niemand opdagen... §8" + laatsteFout, true);
}
function slagTik() {
    if (!slag || slag.fase !== "vecht") return;
    const p = spelerMet(slag.koning);
    const midden = slag.soort === "aanval" ? Dorp.plekken(R.dorp).midden : Kasteel.plekken(R.o).plein;
    if (!p) { eindeSlag(false, "De koning is weg. Het gevecht stopt.", true); return; }
    if (p.dimension.id !== "minecraft:overworld" || afstand(p.location, midden) > 110) { eindeSlag(false, "De koning is weggelopen van het gevecht!"); return; }
    slag.sec++;
    const vijanden = ow().getEntities({ tags: [T_VIJAND] });
    // Verdwenen zonder dood te gaan (bijvoorbeeld in het niets gevallen)?
    // Pas na een tijdje opgeven, want ze kunnen ook even ongeladen zijn.
    if (vijanden.length === 0 && slag.sec > 30) slag.levend.clear();
    for (const q of world.getAllPlayers()) {
        probeer(() => q.onScreenDisplay.setActionBar("§cGolf " + slag.golf + "/" + slag.golven + " §f- nog §e" + slag.levend.size + "§f vijanden"));
    }
    // Blijft er iemand ergens hangen? Dan komt hij naar het midden.
    if (slag.sec > 45 && slag.sec % 15 === 0) {
        const doel = slag.soort === "aanval" ? midden : Kasteel.plekken(R.o).poort;
        for (const e of vijanden) if (afstand(e.location, p.location) > 12) probeer(() => e.teleport(doel));
    }
    if (slag.levend.size > 0) return;
    if (slag.golf >= slag.golven) { eindeSlag(true); return; }
    slag.fase = "wacht";
    const dit = slag;
    zeg("§aGolf " + slag.golf + " is verslagen! §fMaak je klaar voor de volgende...");
    system.runTimeout(() => { if (slag === dit) volgendeGolf(); }, 100);
}
function eindeSlag(gewonnen, tekst, zonderStraf) {
    const s = slag;
    if (!s) return;
    slag = null;
    for (const e of ow().getEntities({ tags: [T_VIJAND] })) probeer(() => e.remove());
    zetTimer();
    const p = spelerMet(s.koning);
    if (!gewonnen) {
        if (!zonderStraf) R.bonus = Math.max(-30, R.bonus - 8);
        bewaar();
        zeg(tekst || "Het dorp heeft gewonnen. Volgende keer beter!");
        return;
    }
    R.gewonnen++;
    R.bonus = Math.min(30, R.bonus + 10);
    const oud = R.niveau;
    if (s.soort === "aanval") R.niveau++;
    bewaar();
    for (const q of world.getAllPlayers()) {
        titel(q, "§a§lGEWONNEN!", s.soort === "aanval" ? "§fhet dorp is verslagen" : "§fhet kasteel is gered");
        geluid(q, "random.levelup");
    }
    if (p) {
        geef(p, SMARAGD, Math.min(64, 8 + oud * 3));
        geef(p, "minecraft:gold_ingot", Math.min(64, 4 + oud * 2));
        if (oud >= 3) geef(p, "minecraft:diamond", Math.min(16, Math.floor(oud / 2)));
        probeer(() => p.addExperience(40 + oud * 15));
        feest(p.location);
    }
    zeg("§aGewonnen! §fJe krijgt een schat, en je volk is trots op je.");
    if (s.soort === "aanval") zeg("Het dorp bouwt zich weer op: volgende keer is het §eniveau " + R.niveau + "§f. In de huizen staan nog kisten!");
    if (s.soort === "aanval" && R.niveau === GOLEM_NIVEAU) zeg("§6§lPAS OP! §r§fHet dorp heeft eigen golems gebouwd. Vanaf nu vechten die mee!");
    zeg("§7Naar huis? Tik met je scepter en kies: Naar mijn kasteel.");
}

/** Het dorp is boos. Wat doet de koning? */
function hetDorpKomt(p) {
    const dit = beslissing = { klaar: false };
    const doe = (wat) => () => { if (beslissing === dit && !dit.klaar) { dit.klaar = true; beslissing = null; wat(); } };
    const verdedig = doe(() => startVerdediging(p));
    geluid(p, "raid.horn");
    zeg("§eEen verkenner komt aanrennen: §f\"Majesteit! Het dorp wil ons aanvallen!\"");
    menu(p, "Majesteit! Het dorp komt!", "Een verkenner is buiten adem:\n\n\"De dorpelingen hebben hooivorken en ze zijn BOOS!" + (aantalGolems("verdediging") ? " En ze nemen hun GOLEMS mee!" : "") + " Wat doen we, mijn koning?\"", [
        ["§4Wij vallen HEN aan!", doe(() => startAanval(p))],
        ["§1Verdedig het kasteel!", verdedig],
        ["§2Koop vrede\n§810 smaragden", () => {
            if (betaal(p, SMARAGD, 10)) doe(() => { zetTimer(); bewaar(); zeg("Het dorp neemt de smaragden aan en gaat weer naar huis."); })();
            else { p.sendMessage("§cJe hebt geen 10 smaragden. Dan moeten we vechten!"); verdedig(); }
        }]
    ], verdedig);
    // Geen antwoord? Het dorp wacht niet eeuwig.
    system.runTimeout(verdedig, 1200);
}

// ============================================================
//  ELKE SECONDE
// ============================================================
let sec = 0;
system.runInterval(() => {
    if (world.getAllPlayers().length === 0) return;
    probeer(kijkCommando, "commando");
    if (!R || bezig) return;
    sec++;
    probeer(slagTik, "gevecht");
    if (sec % 2 === 0) probeer(toverEnGenees, "toveren");
    if (sec % 2 === 1) probeer(houdLegerBij, "leger");
    if (sec % 3 === 0) probeer(groeten, "groeten");
    if (sec % 5 === 0) { probeer(krachten, "krachten"); probeer(kasteelRegels, "kasteelregels"); }
    if (sec % 6 === 0) probeer(eigenWetten, "eigen wetten");
    if (sec % 30 === 0) { probeer(avondfeest, "avondfeest"); bewaar(); }
    if (sec % 60 === 0 && !slag) probeer(beterMaken, "beter maken");
    if (sec % 300 === 0) probeer(belasting, "belasting");
    probeer(oorlogsklok, "oorlogsklok");
}, 20);

function oorlogsklok() {
    // Mag er niemand naar het kasteel komen? Dan staat de klok stil.
    if (slag || beslissing || R.wetten.oorlog === 0 || R.wetten.bezoek === 0) return;
    R.timer--;
    if (R.timer === 60) zeg("§7Er klinkt gemopper uit het dorp in de verte...");
    if (R.timer > 0) return;
    const p = world.getAllPlayers().find(thuis);
    // Ben je op reis? Dan wacht het dorp tot je weer thuis bent.
    if (!p) { R.timer = 30; return; }
    hetDorpKomt(p);
}

function toverEnGenees() {
    const dim = ow();
    const vijandenBij = (e, ver) => ["pk_dorp", "monster"]
        .flatMap((f) => dim.getEntities({ families: [f], location: e.location, maxDistance: ver }))
        .filter((v) => !OMRUILEN.hasOwnProperty(v.typeId));
    for (const e of dim.getEntities({ type: "pk:tovenaar" })) {
        const doel = vijandenBij(e, 14).slice(0, 2);
        for (const v of doel) {
            probeer(() => v.applyDamage(volkHumeur() >= 80 ? 8 : 5, { cause: "magic", damagingEntity: e }));
            vonken("minecraft:electric_spark_particle", v.location, 8);
        }
        if (doel.length) vonken("minecraft:electric_spark_particle", e.location, 3);
    }
    for (const e of dim.getEntities({ type: "pk:genezer" })) {
        const vrienden = dim.getEntities({ families: ["pk_rijk"], location: e.location, maxDistance: 12 })
            .concat(dim.getPlayers({ location: e.location, maxDistance: 12 }));
        for (const v of vrienden) {
            const h = v.getComponent("minecraft:health");
            if (!h || h.currentValue <= 0 || h.currentValue >= h.effectiveMax) continue;
            probeer(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + 2)));
            vonken("minecraft:heart_particle", v.location, 1);
        }
    }
}

function houdLegerBij() {
    for (const e of ow().getEntities({ tags: [T_VOLGT] })) {
        const p = spelerMet(e.getDynamicProperty("pk:baas"));
        if (!p || p.dimension.id !== "minecraft:overworld") continue;
        if (afstand(e.location, p.location) > 28) haalBij(e, p);
    }
    if (slag || sec % 30 !== 1) return;
    // Wie van huis wegwandelt komt terug op zijn post.
    const P = Kasteel.plekken(R.o);
    for (const e of leger()) {
        if (e.hasTag(T_VOLGT) || e.hasTag(T_WACHT) || afstand(e.location, P.midden) < 50) continue;
        const posten = P.posten[soortVan(e)];
        if (posten) probeer(() => e.teleport(posten[(e.getDynamicProperty("pk:post") || 0) % posten.length]));
    }
}

/** Gevallen soldaten komen terug, als de koning thuis is. */
function beterMaken() {
    if (!world.getAllPlayers().some(thuis)) return;
    const over = leger();
    if (over.some((e) => e.hasTag(T_VOLGT) || e.hasTag(T_WACHT))) return;
    if (over.length < grootte()) {
        legerNaarHuis();
        zeg("§7Je gewonde soldaten zijn weer beter en staan op hun post.");
    }
}

function groeten() {
    if (slag) return;
    for (const p of world.getAllPlayers()) {
        if (p.dimension.id !== "minecraft:overworld") continue;
        for (const e of ow().getEntities({ families: ["pk_rijk"], location: p.location, maxDistance: 5 })) {
            const v = groet.get(e.id);
            if (v !== undefined && sec - v < 90) continue;
            groet.set(e.id, sec);
            if (R.wetten.groeten === 1) anim(e, "buigen");
            if (Math.random() > 0.35) break;
            const h = volkHumeur(), info = VOLK[soortVan(e)];
            if (h < 30) praat(e, kies(["Hmpf. Dag, koning.", "Al die belasting en regels...", "Vroeger was alles beter."]));
            else if (R.eigen.length && Math.random() < 0.4) praat(e, "Ik hou me netjes aan de wet: \"" + kies(R.eigen) + "\"");
            else if (info) praat(e, kies(info.zinnen));
            break;
        }
    }
    if (groet.size > 300) groet.clear();
}

function krachten() {
    const k = R.wetten.kracht;
    for (const p of world.getAllPlayers()) {
        if (!draagtMantel(p)) continue;
        const effect = (naam, sterk) => {
            const nu = p.getEffect(naam);
            // health_boost alleen vernieuwen als hij bijna op is: anders
            // springen je hartjes steeds heen en weer.
            if (nu && nu.amplifier >= sterk && nu.duration > 200) return;
            probeer(() => p.addEffect(naam, 1200, { amplifier: sterk, showParticles: false }));
        };
        if (k >= 1) {
            effect("strength", k === 2 ? 3 : 1);
            effect("resistance", k === 2 ? 2 : 0);
            effect("health_boost", k === 2 ? 9 : 4);
        }
        if (k === 2) { effect("speed", 1); effect("regeneration", 1); effect("fire_resistance", 0); }
        if (tovert("ren")) effect("speed", 1);
        if (tovert("zicht")) effect("night_vision", 0);
        if (R.wetten.eten === 1 && thuis(p)) probeer(() => p.addEffect("saturation", 20, { amplifier: 0, showParticles: false }));
    }
    // Een blij volk vecht harder, een boos volk een beetje slapper.
    const h = volkHumeur();
    for (const e of leger()) {
        if (h >= 80) probeer(() => e.addEffect("strength", 200, { amplifier: 0, showParticles: false }));
        if (h < 30) probeer(() => e.addEffect("weakness", 200, { amplifier: 0, showParticles: false }));
        if (tovert("ren")) probeer(() => e.addEffect("speed", 200, { amplifier: 1, showParticles: false }));
    }
}

function kasteelRegels() {
    if (R.wetten.monsters !== 1) return;
    const G = Kasteel.GEBIED, o = R.o;
    for (const m of ow().getEntities({
        families: ["monster"], location: { x: o.x - 32, y: o.y - 2, z: o.z - 2 }, volume: { x: 64, y: Kasteel.HOOG, z: 64 }
    })) {
        // Een monster met een naam is misschien iemands huisdier.
        if (!m.nameTag && !OMRUILEN.hasOwnProperty(m.typeId)) probeer(() => m.remove());
    }
}

function eigenWetten() {
    if (slag || !R.eigen.length) return;
    const p = kies(world.getAllPlayers());
    if (p.dimension.id !== "minecraft:overworld") return;
    const buurt = ow().getEntities({ families: ["pk_rijk"], location: p.location, maxDistance: 30 });
    if (tovert("dans")) for (const e of buurt) anim(e, "dansen");
    else if (tovert("buig")) for (const e of buurt) anim(e, "buigen");
    if (tovert("spring")) {
        for (let i = 0; i < 4; i++) system.runTimeout(() => {
            for (const e of buurt) if (e.isValid) probeer(() => e.applyImpulse({ x: 0, y: 0.42, z: 0 }));
        }, i * 25);
    }
    if (tovert("vuurwerk") && thuis(p)) vuurwerk(Kasteel.plekken(R.o).plein);
    // Cadeautjes: ongeveer eens in de drie minuten.
    if (buurt.length && Math.random() < 0.035) {
        const e = kies(buurt);
        if (tovert("cadeau")) {
            const c = kies([[SMARAGD, 2], ["minecraft:gold_ingot", 3], ["minecraft:diamond", 1], ["minecraft:golden_apple", 1], ["minecraft:arrow", 16]]);
            geef(p, c[0], c[1]);
            praat(e, "Een cadeautje voor de koning, zoals de wet zegt!");
        } else if (tovert("taart")) {
            geef(p, kies(["minecraft:cake", "minecraft:cookie", "minecraft:pumpkin_pie"]), 1);
            praat(e, "Iets lekkers voor de koning, zoals de wet zegt!");
        }
    }
}

function avondfeest() {
    if (R.wetten.feest !== 1 || slag) return;
    const t = world.getTimeOfDay(), dag = world.getDay();
    if (t < 12000 || t > 14000 || dag === laatsteFeestDag) return;
    const p = world.getAllPlayers().find(thuis);
    if (!p) return;
    laatsteFeestDag = dag;
    zeg("De zon gaat onder. Volgens de wet is het nu feest!");
    feest(p.location);
}

function belasting() {
    // De bonus van een gewonnen (of verloren) gevecht zakt langzaam weg.
    R.bonus += R.bonus > 0 ? -1 : (R.bonus < 0 ? 1 : 0);
    const n = [0, 3, 10][R.wetten.belasting];
    const p = world.getAllPlayers().find(thuis);
    if (!n || !p) return;
    if (volkHumeur() < 20) { zeg("§eJe volk is zo boos dat niemand belasting betaalt! Maak een leukere wet."); return; }
    geef(p, SMARAGD, n);
    zeg("De belasting is binnen: §a" + n + " smaragden§f voor de koning.");
}

// ============================================================
//  COMMANDO'S
// ============================================================
function kijkCommando() {
    const obj = world.scoreboard.getObjective("pk_cmd");
    if (!obj) return;
    const p = world.getAllPlayers()[0];
    const doe = (naam, wat) => {
        const n = probeer(() => obj.getScore(naam)) || 0;
        if (n <= 0) return;
        obj.setScore(naam, 0);
        wat();
    };
    const metRijk = (wat) => () => { if (R) wat(); else p.sendMessage("§cEr is nog geen kasteel. Typ /function koning_bouw."); };
    doe("kit", () => geefKit(p, true));
    doe("kasteel", () => naarKasteel(p));
    doe("bouw", () => bouwKasteel(p));
    doe("aanval", metRijk(() => startAanval(p)));
    doe("verdedig", metRijk(() => startVerdediging(p)));
    doe("test", () => zelftest(p));
}

function zelftest(p) {
    const r = (naam, ok, extra) => world.sendMessage((ok ? "§aok   §f" : "§cFOUT §f") + naam + (extra ? " §7" + extra : ""));
    world.sendMessage("§5--- Pillager Koning " + VERSIE + " ---");
    for (const id of [SCEPTER, MANTEL, BIJL]) r("item " + id, !!probeer(() => new ItemStack(id, 1), "item"));
    const l = p.location;
    for (const s of Object.keys(VOLK).concat(Object.keys(DORP))) {
        const e = probeer(() => p.dimension.spawnEntity("pk:" + s, { x: l.x, y: l.y + 1, z: l.z }), "spawnen " + s);
        r("pk:" + s, !!e, e ? "" : laatsteFout);
        if (e) probeer(() => e.remove());
    }
    r("kasteel", !!R, R ? R.o.x + " " + R.o.y + " " + R.o.z : "nog niet gebouwd");
    if (R) {
        r("leger", leger().length > 0, leger().length + " van de " + grootte() + " geladen");
        r("wetborden", schrijfWetborden() === 6, "(alleen als je bij het kasteel bent)");
        r("dorp", !!R.dorp, R.dorp ? "niveau " + R.niveau + " op " + R.dorp.x + " " + R.dorp.y + " " + R.dorp.z : "komt bij je eerste aanval");
        r("oorlogsklok", true, R.wetten.oorlog === 0 ? "vrede" : R.wetten.bezoek === 0 ? "niemand mag komen" : "nog " + R.timer + " seconden");
    }
    if (laatsteFout || bouwFout()) world.sendMessage("§8laatste fout: " + laatsteFout + " " + bouwFout());
    world.sendMessage("§7Zie je de pillagers niet, maar staat alles op ok? Zet dan het texturenpakket (Resource Pack) aan.");
}

// ============================================================
//  GEBEURTENISSEN
// ============================================================
world.afterEvents.playerSpawn.subscribe((ev) => {
    const p = ev.player;
    system.runTimeout(() => {
        if (!p.isValid) return;
        if (!R) laad();
        if (!R) {
            if (ev.initialSpawn) bouwKasteel(p);
            return;
        }
        geefKit(p, false);
        if (!ev.initialSpawn) return;
        p.sendMessage("§5[Koninkrijk] §fWelkom terug, majesteit! Je volk is " + humeurTekst(volkHumeur()) + "§f.");
    }, 40);
});

world.afterEvents.itemUse.subscribe((ev) => {
    if (!ev.itemStack || ev.itemStack.typeId !== SCEPTER) return;
    const p = ev.source;
    system.run(() => koningsMenu(p));
});

// Tik je met de scepter op gras of een ander blok, dan telt dat ook. (Komt
// het ook nog als itemUse binnen, dan houdt teSnel de tweede tegen.)
world.afterEvents.playerInteractWithBlock.subscribe((ev) => {
    if (!ev.itemStack || ev.itemStack.typeId !== SCEPTER) return;
    // Kisten, deuren, bedden en zo doen zelf al iets.
    if (/chest|barrel|furnace|table|anvil|stand|door|gate|button|lever|bed$|sign|hopper|shulker/.test(ev.block.typeId)) return;
    const p = ev.player;
    system.run(() => koningsMenu(p));
});

world.afterEvents.playerInteractWithEntity.subscribe((ev) => {
    if (!ev.target || !isVolk(ev.target)) return;
    system.run(() => praatMet(ev.player, ev.target));
});
// Op een tablet is een tik soms een klap. Tijdens een gevecht niet:
// dan wil je geen menu in beeld.
world.afterEvents.entityHitEntity.subscribe((ev) => {
    const p = ev.damagingEntity, e = ev.hitEntity;
    if (slag || !p || !e || p.typeId !== "minecraft:player" || !isVolk(e)) return;
    system.run(() => praatMet(p, e));
});
function isVolk(e) {
    const t = probeer(() => e.typeId);
    return !!t && t.startsWith("pk:") && !!VOLK[t.substring(3)];
}

// Raakt een pillager per ongeluk de koning? Dan krijg je je hartjes terug.
world.afterEvents.entityHurt.subscribe((ev) => {
    const d = ev.damageSource ? ev.damageSource.damagingEntity : undefined;
    if (!d || !isVolk(d)) return;
    const p = ev.hurtEntity, h = p.getComponent("minecraft:health");
    if (h && h.currentValue > 0) probeer(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + ev.damage)));
}, { entityTypes: ["minecraft:player"] });

world.afterEvents.entityDie.subscribe((ev) => {
    const e = ev.deadEntity;
    if (!slag || !e) return;
    const id = probeer(() => e.id);
    if (id) slag.levend.delete(id);
    if (probeer(() => e.typeId === "minecraft:player" && e.name === slag.koning)) {
        system.run(() => eindeSlag(false, "De koning is gevallen! Het dorp juicht... Volgende keer pakken we ze."));
    }
});

/** Een gewone pillager in de wereld wordt een vriendelijke van ons. */
function ruilOm(e) {
    if (!e || !e.isValid || !OMRUILEN.hasOwnProperty(e.typeId)) return;
    const soort = OMRUILEN[e.typeId], plek = e.location, dim = e.dimension;
    if (soort) {
        // Bij een buitenpost blijven er pillagers bijkomen: niet te veel.
        const al = dim.getEntities({ tags: [T_WILD], location: plek, maxDistance: 64 }).length;
        if (al < 10) {
            const n = dim.spawnEntity("pk:" + soort, plek);
            n.addTag(T_WILD);
            n.triggerEvent("pk:word_zwerver");
            if (R && R.wetten.oorlog === 0) n.triggerEvent("pk:naar_vrede");
        }
    }
    e.remove();
}
world.afterEvents.entitySpawn.subscribe((ev) => {
    const t = probeer(() => ev.entity.typeId);
    if (t && OMRUILEN.hasOwnProperty(t)) system.run(() => probeer(() => ruilOm(ev.entity), "omruilen"));
});
world.afterEvents.entityLoad.subscribe((ev) => {
    system.run(() => probeer(() => {
        const e = ev.entity;
        if (!e.isValid) return;
        if (OMRUILEN.hasOwnProperty(e.typeId)) { ruilOm(e); return; }
        if (!e.typeId.startsWith("pk:")) return;
        if (!R) laad();
        // Overgebleven van een vorig gevecht of een ouder leger? Weg ermee.
        if (e.hasTag(T_VIJAND) && !(slag && slag.levend.has(e.id))) e.remove();
        else if (R && e.hasTag(T_LEGER) && !e.hasTag("g" + R.gen)) e.remove();
    }, "laden"));
});
