import { world, system, ItemStack } from "@minecraft/server";
import { bouw, bouwFout, houdGeladen, blok } from "./bouwer.js";
import * as Plek from "./gevangenis.js";

// ============================================================
//  ONTSNAP UIT DE GEVANGENIS
//
//  Je wordt wakker in een cel. De ijzeren deur gaat alleen open
//  met de hendel aan de BUITENKANT. Maar in je oven ligt een
//  ijzeren pikhouweel...
//
//  Overal loopt politie. Zien ze je buiten je cel, dan komen ze
//  achter je aan. Pakken ze je, dan ga je terug naar je cel.
//  Sluipen helpt: dan zien ze je veel minder snel.
//
//  Commando's: /function gevangenis        opnieuw beginnen
//              /function gevangenis_bouw   nieuwe gevangenis hier
//              /function gevangenis_test   wat werkt er wel en niet?
// ============================================================

const VERSIE = "1.0.0";
const SLEUTEL = "gv:sleutel";
const HOUWEEL = "minecraft:iron_pickaxe";
const HOUWEELNAAM = "§r§6Ontsnap-pikhouweel";
const BEWAAR = "gv:gevangenis", P_VRIJ = "gv:vrij", P_MODUS = "gv:modus";
const T_GEZOCHT = "gv_gezocht", T_JAAGT = "gv_jaagt", T_TOREN = "gv_toren", T_VRIJ = "gv_vrij";

const ZICHT = 13;            // zo ver ziet de politie je
const ZICHT_SLUIP = 5;       // ... en zo ver als je sluipt
const KWIJT = 100;           // na 5 seconden niet gezien ben je ze kwijt
const PAK = 1.7;             // zo dichtbij kunnen ze je pakken

const BOEVEN = ["boef", "boef_rood", "boef_oud"];
const TIPS = [
    "Psst... kijk eens in je oven.",
    "Achter jouw cel zit een geheime gang. Echt waar!",
    "Met een pikhouweel kun je muren met barsten kapot slaan.",
    "Als je sluipt, ziet de politie je bijna niet.",
    "Links in de geheime gang zit een gat. Dat is het riool!",
    "De sleutel van de poort ligt in een kist in de politiekamer.",
    "Haal de hendel naast mijn deur over! Dan ren ik weg en let de politie op mij.",
    "Agenten kijken vooral naar voren. Loop achter ze langs!",
    "Ben je gezien? Verstop je achter een muur, dan zijn ze je zo kwijt.",
    "Ik zit hier omdat ik alle koekjes van de burgemeester heb opgegeten."
];
const ROEP = ["Hé! Jij daar! Blijf staan!", "ALARM! Een ontsnapping!", "Stop! Politie!", "Terug naar je cel, jij!"];

let G = null;                // de gevangenis (wordt bewaard)
let bezig = false;           // wordt er gebouwd?
let klaar = false;           // staat iedereen op zijn plek?
let poortOpen = false;
let laatsteFout = "";
const spelers = new Map();   // naam -> { cel, start, gepakt, gezien }
const vrijeBoeven = new Map(); // celnummer -> id van de boef die losloopt
const klik = new Map();

const ow = () => world.getDimension("overworld");
const kies = (lijst) => lijst[Math.floor(Math.random() * lijst.length)];
const zeg = (t) => world.sendMessage("§6[Gevangenis] §f" + t);

function probeer(doe, wat) {
    try { return doe(); } catch (e) {
        if (wat) laatsteFout = wat + ": " + e;
        return undefined;
    }
}
function afstand(a, b) {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
}
const hoek = (p) => ({ x: G.o.x + p[0], y: G.o.y + p[1], z: G.o.z + p[2] });
const midden = (p) => ({ x: G.o.x + p[0] + 0.5, y: G.o.y + p[1], z: G.o.z + p[2] + 0.5 });
/** Waar iemand is, gezien vanaf de gevangenis. */
const lokaal = (l) => ({ x: l.x - G.o.x, y: l.y - G.o.y, z: l.z - G.o.z });

function teSnel(p, soort, tikken) {
    const k = p.name + soort, v = klik.get(k);
    if (v !== undefined && system.currentTick - v < tikken) return true;
    klik.set(k, system.currentTick);
    return false;
}
function titel(p, groot, klein) {
    probeer(() => p.onScreenDisplay.setTitle(groot, { subtitle: klein || "", fadeInDuration: 5, stayDuration: 70, fadeOutDuration: 15 }));
}
function geluid(p, naam, hoogte) { probeer(() => p.playSound(naam, { pitch: hoogte || 1 })); }
function klok(ms) {
    const s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function laad() {
    const t = probeer(() => world.getDynamicProperty(BEWAAR), "laden");
    const r = typeof t === "string" ? probeer(() => JSON.parse(t)) : undefined;
    if (r && r.o) G = r;
}
function bewaar() { probeer(() => world.setDynamicProperty(BEWAAR, JSON.stringify(G)), "bewaren"); }

// ============================================================
//  SPULLEN
// ============================================================
function rugzak(p) {
    const inv = p.getComponent("minecraft:inventory");
    return inv ? inv.container : undefined;
}
function heeft(p, test) {
    const c = rugzak(p);
    if (c) for (let i = 0; i < c.size; i++) {
        const it = c.getItem(i);
        if (it && test(it)) return true;
    }
    return false;
}
const isHouweel = (it) => it.typeId === HOUWEEL && it.nameTag === HOUWEELNAAM;
const isSleutel = (it) => it.typeId === SLEUTEL;
/** Fouilleren: alleen de ontsnapspullen gaan weg, de rest is van jou. */
function fouilleer(p) {
    const c = rugzak(p);
    if (c) for (let i = 0; i < c.size; i++) {
        const it = c.getItem(i);
        if (it && (isHouweel(it) || isSleutel(it))) c.setItem(i, undefined);
    }
}
function container(p) {
    const b = ow().getBlock(hoek(p));
    const c = b ? b.getComponent("minecraft:inventory") : undefined;
    return c ? c.container : undefined;
}
/** Het pikhouweel ligt in het vakje waar normaal je gebakken eten komt. */
function vulOven(nr) {
    const p = Plek.CELLEN[nr].oven;
    const gelukt = probeer(() => {
        const c = container(p);
        if (!c) return false;
        for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId === HOUWEEL) return true; }
        const it = new ItemStack(HOUWEEL, 1);
        it.nameTag = HOUWEELNAAM;
        c.setItem(2, it);
        return true;
    }, "oven vullen");
    if (gelukt) return true;
    // Lukt dat niet, dan met een commando, en anders ligt hij ernaast.
    const h = hoek(p);
    const r = probeer(() => ow().runCommand("replaceitem block " + h.x + " " + h.y + " " + h.z + " slot.container 2 iron_pickaxe 1"), "oven vullen");
    if (r && r.successCount > 0) return true;
    probeer(() => ow().spawnItem(new ItemStack(HOUWEEL, 1), midden(Plek.CELLEN[nr].midden)), "pikhouweel neerleggen");
    return false;
}
function vulKluis() {
    probeer(() => {
        const c = container(Plek.KLUIS);
        if (!c) return;
        for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && isSleutel(it)) return; }
        c.addItem(new ItemStack(SLEUTEL, 1));
    }, "kluis vullen");
}

// ============================================================
//  DEUREN, HENDELS EN MUREN
// ============================================================
// Nieuwe Minecraft-versies noemen de draaistand van een deur anders dan
// oude. We proberen ze allemaal en kijken welke de opening echt dichtmaakt.
const DRAAI = [
    { "minecraft:cardinal_direction": "east" }, { direction: 3 },
    { "minecraft:cardinal_direction": "north" }, { direction: 2 }
];
function zetDeur(nr, open) {
    const d = Plek.CELLEN[nr].deur, stand = DRAAI[G.draai || 0];
    probeer(() => {
        const onder = blok("ijzerdeur", Object.assign({ upper_block_bit: false, open_bit: open, door_hinge_bit: false }, stand));
        const boven = blok("ijzerdeur", Object.assign({ upper_block_bit: true, open_bit: false, door_hinge_bit: false }, stand));
        ow().getBlock(hoek(d)).setPermutation(onder);
        ow().getBlock(hoek([d[0], d[1] + 1, d[2]])).setPermutation(boven);
    }, "deur");
}
/** Schiet een denkbeeldige straal door de deuropening: zit hij echt dicht? */
function deurDicht(nr) {
    const c = Plek.CELLEN[nr], m = midden(c.deur);
    const kant = c.noord ? 1 : -1;
    const r = probeer(() => ow().getBlockFromRay({ x: m.x, y: m.y + 0.5, z: m.z + kant * 2 }, { x: 0, y: 0, z: -kant }, { maxDistance: 2.6 }));
    return !!r && r.block.typeId === "minecraft:iron_door";
}
function zoekDraai() {
    for (let i = 0; i < DRAAI.length; i++) {
        G.draai = i;
        zetDeur(3, false);
        if (deurDicht(3)) return true;
    }
    G.draai = 0;
    return false;
}
function deurOpen(nr) {
    const b = probeer(() => ow().getBlock(hoek(Plek.CELLEN[nr].deur)));
    return b ? !!probeer(() => b.permutation.getState("open_bit")) : false;
}
function hendelOm(nr) {
    const b = probeer(() => ow().getBlock(hoek(Plek.CELLEN[nr].hendel)));
    return b ? !!probeer(() => b.permutation.getState("open_bit")) : false;
}
function sluitCel(nr) {
    const c = Plek.CELLEN[nr];
    probeer(() => ow().getBlock(hoek(c.hendel)).setPermutation(blok("hendel", { lever_direction: c.hendelkant, open_bit: false })), "hendel");
    zetDeur(nr, false);
}
function herstel(muur) {
    for (const p of muur) probeer(() => ow().getBlock(hoek(p)).setPermutation(blok("zwak")), "muur");
}
function zetPoort(open) {
    const P = Plek.POORT;
    poortOpen = open;
    for (let x = P.x1; x <= P.x2; x++) for (let y = P.y1; y <= P.y2; y++) {
        probeer(() => ow().getBlock(hoek([x, y, P.z])).setPermutation(blok(open ? "lucht" : "tralie")), "poort");
    }
}

/** Kijkt naar alle hendels. Zo gaan de deuren ook open als redstone hapert. */
function kijkHendels() {
    Plek.CELLEN.forEach((c, nr) => {
        const om = hendelOm(nr);
        if (deurOpen(nr) !== om) zetDeur(nr, om);
        if (om && !vrijeBoeven.has(nr)) laatBoefLos(nr);
    });
}

// ============================================================
//  POLITIE EN BOEVEN
// ============================================================
const agenten = () => ow().getEntities({ families: ["gv_politie"] });
const boefVan = (nr) => ow().getEntities({ tags: ["cel" + nr] }).find((e) => e.hasTag("g" + G.gen));

function maak(soort, plek, tags, naam) {
    return probeer(() => {
        const e = ow().spawnEntity("gv:" + soort, midden(plek));
        for (const t of tags) e.addTag(t);
        e.addTag("g" + G.gen);
        if (naam) e.nameTag = naam;
        return e;
    }, "spawnen " + soort);
}
/** Zet iedereen op zijn plek. Wie er nog van een vorige keer is, gaat weg. */
function maakVolk() {
    for (const fam of ["gv_politie", "gv_boef"]) for (const e of ow().getEntities({ families: [fam] })) probeer(() => e.remove());
    vrijeBoeven.clear();
    G.gen = (G.gen || 0) + 1;
    let n = 0;
    Plek.AGENTEN.forEach((a, i) => {
        const e = maak(a.s || "agent", a.p, ["post" + i].concat(a.toren ? [T_TOREN] : []), a.s ? "§cDe Directeur" : "§9Agent");
        if (!e) return;
        n++;
        if (a.toren) probeer(() => e.triggerEvent("gv:toren"));
    });
    Plek.CELLEN.forEach((c, nr) => {
        if (nr !== Plek.SPELERCELLEN[0] && maak(BOEVEN[nr % 3], c.midden, ["cel" + nr], "§6Boef")) n++;
    });
    Plek.LUCHTEN.forEach((p, i) => { if (maak(BOEVEN[i % 3], p, [], "§6Boef")) n++; });
    bewaar();
    const totaal = Plek.AGENTEN.length + Plek.CELLEN.length - 1 + Plek.LUCHTEN.length;
    if (n < totaal) zeg("§8" + n + " van de " + totaal + " mensen staan klaar. " + laatsteFout);
}

function laatBoefLos(nr) {
    const e = boefVan(nr);
    if (!e) return;
    vrijeBoeven.set(nr, e.id);
    e.addTag(T_VRIJ);
    probeer(() => e.triggerEvent("gv:los"));
    // Hij rent meteen naar buiten.
    probeer(() => e.teleport(midden([Plek.CELLEN[nr].x, 1, -11])));
    for (const p of world.getAllPlayers()) p.sendMessage("§6Boef: §f" + kies(["Dank je! Ik leid ze af!", "VRIJHEID! Pak me dan!", "Ha! Mij pakken jullie niet!"]));
}
function boefTerug(nr) {
    const e = boefVan(nr);
    vrijeBoeven.delete(nr);
    sluitCel(nr);
    if (!e) return;
    e.removeTag(T_VRIJ);
    probeer(() => e.triggerEvent("gv:vast"));
    probeer(() => e.teleport(midden(Plek.CELLEN[nr].midden)));
}
function gaJagen(e) {
    if (e.hasTag(T_JAAGT) || e.hasTag(T_TOREN)) return;
    e.addTag(T_JAAGT);
    probeer(() => e.triggerEvent("gv:jaag"));
}
function stopJacht(e) {
    if (!e.hasTag(T_JAAGT)) return;
    e.removeTag(T_JAAGT);
    probeer(() => e.triggerEvent("gv:rustig"));
}

/** Zit er geen muur tussen deze twee? */
function vrijZicht(van, naar) {
    const d = afstand(van, naar);
    if (d < 0.5) return true;
    const richting = { x: (naar.x - van.x) / d, y: (naar.y - van.y) / d, z: (naar.z - van.z) / d };
    try {
        return !ow().getBlockFromRay(van, richting, { maxDistance: d, includePassableBlocks: false, includeLiquidBlocks: false });
    } catch (e) { return false; }
}
function ziet(agent, p, jaagt) {
    const a = agent.getHeadLocation(), b = p.getHeadLocation(), d = afstand(a, b);
    const toren = agent.hasTag(T_TOREN);
    let ver = p.isSneaking && !jaagt ? ZICHT_SLUIP : ZICHT;
    if (toren) ver += 5;
    if (d > ver) return false;
    // Agenten kijken naar voren, maar heel dichtbij horen ze je ook.
    if (!jaagt && !toren && d > (p.isSneaking ? 1.5 : 3)) {
        const k = agent.getViewDirection();
        const recht = (k.x * (b.x - a.x) + k.z * (b.z - a.z)) / Math.max(0.1, Math.sqrt((b.x - a.x) ** 2 + (b.z - a.z) ** 2));
        if (recht < 0.35) return false;
    }
    if (toren) {
        // Vanaf de toren kijk je over de rand heen: begin de blik daar pas.
        const vlak = Math.sqrt((b.x - a.x) ** 2 + (b.z - a.z) ** 2);
        if (vlak < 4) return false;
        const f = 3.7 / vlak;
        return vrijZicht({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f }, b);
    }
    return vrijZicht(a, b);
}

// ============================================================
//  HET SPEL
// ============================================================
function inCel(p, nr) {
    const l = lokaal(p.location), c = Plek.CELLEN[nr];
    return l.x >= c.x - 2 && l.x < c.x + 3 && l.z >= c.z1 && l.z < c.z2 + 1 && l.y > 0 && l.y < 6;
}
function isBuiten(p) {
    const l = lokaal(p.location), M = Plek.MUUR, B = Plek.GEBIED;
    if (l.x < B.x1 || l.x > B.x2 || l.z < B.z1 || l.z > B.z2) return true;
    return l.y >= 0.9 && (l.x < M.x1 - 1 || l.x > M.x2 + 2 || l.z < M.z1 - 1 || l.z > M.z2 + 2);
}
/** Spelers die nu proberen te ontsnappen. */
function bezigen() {
    return world.getAllPlayers().filter((p) => spelers.has(p.name) && p.dimension.id === "minecraft:overworld");
}
function naarCel(p, nr) {
    const c = Plek.CELLEN[nr], m = midden(c.midden);
    probeer(() => p.teleport(m, { dimension: ow(), facingLocation: { x: m.x + 2, y: m.y + 1, z: m.z - 3 } }), "naar cel");
    probeer(() => p.setSpawnPoint({ dimension: ow(), x: Math.floor(m.x), y: m.y, z: Math.floor(m.z) }), "spawnpunt");
}

function begin(p) {
    if (!G || !klaar) return;
    const bezet = new Set([...spelers.entries()].filter(([n]) => n !== p.name).map(([, s]) => s.cel));
    let nr = Plek.SPELERCELLEN.find((c) => !bezet.has(c));
    if (nr === undefined) nr = Plek.SPELERCELLEN[0];
    spelers.set(p.name, { cel: nr, start: Date.now(), gepakt: 0, gezien: -9999 });
    probeer(() => p.setDynamicProperty(P_VRIJ, false));
    // In creatief vlieg je zo over de muur: tijdens het spel ben je in survival.
    const modus = "" + probeer(() => p.getGameMode());
    if (modus.toLowerCase() !== "survival") {
        probeer(() => p.setDynamicProperty(P_MODUS, modus));
        probeer(() => p.setGameMode("Survival"), "survival");
    }
    p.removeTag(T_GEZOCHT);
    fouilleer(p);
    herstelCel(nr);
    if (spelers.size === 1) allesDicht();
    naarCel(p, nr);
    titel(p, "§6GEVANGENIS", "§fprobeer te ontsnappen!");
    geluid(p, "random.anvil_land", 0.7);
    p.sendMessage("§6[Gevangenis] §fJe zit vast! De ijzeren deur gaat alleen open met de §ehendel aan de buitenkant§f.");
    p.sendMessage("§6[Gevangenis] §fKijk eens goed rond in je cel. Er ligt vast iets in de §eoven§f...");
    p.sendMessage("§7Pas op voor de politie: sluip, dan zien ze je minder snel. Tik op boeven voor tips.");
}
function herstelCel(nr) {
    herstel(Plek.CELLEN[nr].zwak);
    if (!vrijeBoeven.has(nr)) sluitCel(nr);
    vulOven(nr);
}
/** Alles weer zoals in het begin: muren heel, poort dicht, boeven in hun cel. */
function allesDicht() {
    herstel(Plek.ZWAK);
    for (const nr of Plek.SPELERCELLEN) herstel(Plek.CELLEN[nr].zwak);
    zetPoort(false);
    vulKluis();
    Plek.CELLEN.forEach((c, nr) => { if (vrijeBoeven.has(nr)) boefTerug(nr); else if (hendelOm(nr)) sluitCel(nr); });
}

function gepakt(p, reden) {
    const s = spelers.get(p.name);
    if (!s) return;
    s.gepakt++;
    s.gezien = -9999;
    p.removeTag(T_GEZOCHT);
    fouilleer(p);
    herstelCel(s.cel);
    // Is er verder niemand aan het ontsnappen? Dan ruimt de politie alles op.
    if (!bezigen().some((q) => q.name !== p.name && !inCel(q, spelers.get(q.name).cel))) allesDicht();
    naarCel(p, s.cel);
    titel(p, "§cGEPAKT!", "§f" + (reden || "terug naar je cel"));
    geluid(p, "mob.villager.no", 0.8);
    p.sendMessage("§9Agent: §fZo, jij blijft hier! En dat pikhouweel is van ons.");
    p.sendMessage("§7Fluister van je buurman: \"Ik heb een nieuw pikhouweel in je oven gelegd...\"");
    if (s.gepakt === 2) p.sendMessage("§eTip: §fga in de geheime gang naar het westen (van je cel af links als je met je rug naar de deur staat). Daar is het riool.");
}

function ontsnapt(p) {
    const s = spelers.get(p.name);
    if (!s) return;
    const tijd = Date.now() - s.start;
    spelers.delete(p.name);
    p.removeTag(T_GEZOCHT);
    fouilleer(p);
    probeer(() => p.setDynamicProperty(P_VRIJ, true));
    const modus = probeer(() => p.getDynamicProperty(P_MODUS));
    if (typeof modus === "string") {
        probeer(() => p.setGameMode(modus), "modus terug");
        probeer(() => p.setDynamicProperty(P_MODUS, undefined));
    }
    const l = p.location;
    probeer(() => p.setSpawnPoint({ dimension: ow(), x: Math.floor(l.x), y: Math.floor(l.y), z: Math.floor(l.z) }));
    const record = !G.record || tijd < G.record.tijd;
    if (record) { G.record = { tijd: tijd, naam: p.name }; bewaar(); }
    titel(p, "§aONTSNAPT!", "§fin " + klok(tijd) + ", " + s.gepakt + "x gepakt");
    geluid(p, "random.levelup");
    for (let i = 0; i < 6; i++) system.runTimeout(() => {
        probeer(() => ow().spawnEntity("minecraft:fireworks_rocket", { x: l.x + Math.random() * 8 - 4, y: l.y + 1, z: l.z + Math.random() * 8 - 4 }));
    }, i * 12);
    zeg("§a" + p.name + " is ontsnapt§f in §e" + klok(tijd) + "§f!" + (record ? " §6Dat is een nieuw record!" : " Het record is " + klok(G.record.tijd) + " van " + G.record.naam + "."));
    p.sendMessage("§7Nog een keer? Typ §f/function gevangenis§7. Er zijn twee manieren om te ontsnappen: door het riool en door de poort!");
}

/** Elke kwart seconde: wie ziet wie, en wie wordt er gepakt? */
function speel() {
    const wie = bezigen();
    if (!wie.length && !vrijeBoeven.size) return;
    const nu = system.currentTick;
    const politie = agenten();

    for (const p of wie) {
        const s = spelers.get(p.name);
        if (isBuiten(p)) { ontsnapt(p); continue; }
        if (inCel(p, s.cel)) {
            if (p.hasTag(T_GEZOCHT)) p.removeTag(T_GEZOCHT);
            s.gezien = -9999;
            continue;
        }
        const gezocht = p.hasTag(T_GEZOCHT);
        for (const a of politie) {
            const jaagt = gezocht && a.hasTag(T_JAAGT);
            // Zit deze agent achter een boef aan? Dan let hij minder op jou.
            const afgeleid = !gezocht && a.hasTag(T_JAAGT) && afstand(a.location, p.location) > 4;
            if (afgeleid || !ziet(a, p, jaagt)) continue;
            s.gezien = nu;
            if (!gezocht && !p.hasTag(T_GEZOCHT)) {
                p.addTag(T_GEZOCHT);
                p.sendMessage((a.typeId === "gv:directeur" ? "§cDirecteur: §f" : "§9Agent: §f") + kies(ROEP));
                titel(p, "§c!", "§czie dat je wegkomt!");
            }
            if (jaagt && afstand(a.location, p.location) < PAK) { gepakt(p); break; }
        }
        if (p.hasTag(T_GEZOCHT)) {
            if (nu - s.gezien > KWIJT) {
                p.removeTag(T_GEZOCHT);
                p.sendMessage("§aJe bent ze kwijt!");
            } else {
                for (const a of politie) if (afstand(a.location, p.location) < 22) gaJagen(a);
                if (nu % 10 < 5) geluid(p, "note.pling", nu % 20 < 10 ? 1.2 : 0.8);
            }
        }
        // De poort gaat open voor wie de sleutel heeft.
        const l = lokaal(p.location), P = Plek.POORT;
        if (!poortOpen && l.z > P.z - 3.5 && l.x > P.x1 - 2 && l.x < P.x2 + 3 && l.y < 4 && heeft(p, isSleutel)) {
            zetPoort(true);
            geluid(p, "random.door_open", 0.6);
            p.sendMessage("§aKlik! De poort gaat open. RENNEN!");
        }
    }

    // Losgelaten boeven: de dichtstbijzijnde agenten gaan erachteraan.
    for (const nr of [...vrijeBoeven.keys()]) {
        const e = boefVan(nr);
        if (!e) { vrijeBoeven.delete(nr); sluitCel(nr); continue; }
        const dicht = politie.filter((a) => !a.hasTag(T_TOREN)).sort((a, b) => afstand(a.location, e.location) - afstand(b.location, e.location)).slice(0, 3);
        for (const a of dicht) gaJagen(a);
        if (dicht.length && afstand(dicht[0].location, e.location) < PAK) {
            boefTerug(nr);
            for (const p of wie) p.sendMessage("§9Agent: §fHebbes! Terug je cel in, boef.");
        }
    }
    if (!vrijeBoeven.size && !wie.some((p) => p.hasTag(T_GEZOCHT))) for (const a of politie) stopJacht(a);
}

/** Elke seconde: klok in beeld, politie terug naar hun post, geen monsters. */
function seconde() {
    kijkCommando();
    if (!G || !klaar) return;
    const wie = bezigen();
    if (!wie.length) return;
    for (const p of wie) {
        const s = spelers.get(p.name);
        const stand = p.hasTag(T_GEZOCHT) ? "§c§lALARM! REN!" : inCel(p, s.cel) ? "§7in je cel" : p.isSneaking ? "§aje sluipt" : "§eniet gezien";
        probeer(() => p.onScreenDisplay.setActionBar(stand + "§r §f" + klok(Date.now() - s.start) + " §7gepakt: " + s.gepakt));
        // Pikhouweel kwijt? Dan komt er vanzelf een nieuwe in de oven.
        if (inCel(p, s.cel) && !heeft(p, (it) => it.typeId === HOUWEEL) && !teSnel(p, "oven", 100)) vulOven(s.cel);
    }
    for (const a of agenten()) {
        if (a.hasTag(T_JAAGT)) continue;
        const i = a.getTags().find((t) => /^post\d+$/.test(t));
        const post = i ? Plek.AGENTEN[+i.substring(4)] : undefined;
        if (!post) continue;
        const thuis = midden(post.p);
        // Alleen terugzetten als er niemand naar kijkt.
        const ver = afstand(a.location, thuis);
        if (ver > (post.toren ? 3 : 14) && !wie.some((p) => afstand(p.location, a.location) < 12 || afstand(p.location, thuis) < 12)) probeer(() => a.teleport(thuis));
    }
    const B = Plek.GEBIED;
    for (const m of probeer(() => ow().getEntities({
        families: ["monster"], location: { x: G.o.x + B.x1, y: G.o.y - 3, z: G.o.z + B.z1 },
        volume: { x: B.x2 - B.x1, y: Plek.HOOG + 3, z: B.z2 - B.z1 }
    })) || []) if (!m.nameTag) probeer(() => m.remove());
}

// ============================================================
//  BOUWEN
// ============================================================
function wachtGeladen(o, klaarmee) {
    const B = Plek.GEBIED;
    let n = 0;
    const lus = system.runInterval(() => {
        const ok = [B.x1, 0, B.x2].every((x) => [B.z1, 0, B.z2].every((z) => probeer(() => !!ow().getBlock({ x: o.x + x, y: o.y, z: o.z + z }))));
        if (ok || ++n > 60) { system.clearRun(lus); klaarmee(ok); }
    }, 10);
}
function houdVast(o) {
    const B = Plek.GEBIED;
    houdGeladen(ow(), "gvgevangenis", o.x + B.x1, o.z + B.z1, o.x + B.x2, o.z + B.z2);
}

function bouwGevangenis(p) {
    if (bezig) return;
    if (p.dimension.id !== "minecraft:overworld") { p.sendMessage("§cDat kan alleen in de gewone wereld."); return; }
    bezig = true;
    klaar = false;
    spelers.clear();
    const l = p.location;
    let y = Math.floor(l.y);
    for (let i = 0; i < 40; i++) {
        const b = probeer(() => ow().getBlock({ x: l.x, y: y, z: l.z }));
        if (!b || !b.typeId.includes("water")) break;
        y++;
    }
    // Het riool ligt 3 blokken onder de vloer; onder -64 bestaat er niets.
    const o = { x: Math.floor(l.x), y: Math.max(-61, y - 1), z: Math.floor(l.z) - 15 };
    zeg("De politie bouwt de gevangenis... blijf even staan!");
    houdVast(o);
    for (const q of world.getAllPlayers()) probeer(() => q.addEffect("resistance", 1200, { amplifier: 4, showParticles: false }));
    wachtGeladen(o, () => bouw(ow(), Plek.plan(o), system, (pct) => {
        for (const q of world.getAllPlayers()) probeer(() => q.onScreenDisplay.setActionBar("§6Gevangenis bouwen... " + pct + "%"));
    }, (fouten, totaal) => {
        G = { o: o, gen: G ? G.gen : 0, record: G ? G.record : null, draai: 0 };
        const dicht = zoekDraai();
        Plek.CELLEN.forEach((c, nr) => zetDeur(nr, false));
        bezig = false;
        maakVolk();
        klaar = true;
        if (fouten > 0) zeg("§8" + fouten + " van de " + totaal + " bouwstappen lukten niet: " + bouwFout());
        if (!dicht) zeg("§8De celdeuren staan misschien scheef. Typ /function gevangenis_test.");
        for (const q of world.getAllPlayers()) begin(q);
    }));
}

/** De wereld is opnieuw geopend: gevangenis wakker maken en verder spelen. */
function wordWakker() {
    if (bezig || klaar || !G) return;
    bezig = true;
    houdVast(G.o);
    wachtGeladen(G.o, () => {
        bezig = false;
        maakVolk();
        klaar = true;
        allesDicht();
        for (const p of world.getAllPlayers()) terugInSpel(p);
    });
}
function terugInSpel(p) {
    if (probeer(() => p.getDynamicProperty(P_VRIJ)) === true) {
        p.sendMessage("§6[Gevangenis] §fJe bent vrij! Nog een keer ontsnappen? Typ §e/function gevangenis§f.");
    } else begin(p);
}

// ============================================================
//  COMMANDO'S
// ============================================================
function kijkCommando() {
    const obj = world.scoreboard.getObjective("gv_cmd");
    const p = world.getAllPlayers()[0];
    if (!obj || !p) return;
    const doe = (naam, wat) => {
        const n = probeer(() => obj.getScore(naam)) || 0;
        if (n <= 0) return;
        obj.setScore(naam, 0);
        wat();
    };
    doe("bouw", () => bouwGevangenis(p));
    doe("start", () => {
        if (!G) { bouwGevangenis(p); return; }
        if (!klaar) { zeg("Nog heel even wachten..."); return; }
        spelers.clear();
        allesDicht();
        for (const q of world.getAllPlayers()) begin(q);
    });
    doe("test", () => zelftest(p));
}

function zelftest(p) {
    const r = (naam, ok, extra) => world.sendMessage((ok ? "§aok   §f" : "§cFOUT §f") + naam + (extra ? " §7" + extra : ""));
    world.sendMessage("§6--- Ontsnap uit de Gevangenis " + VERSIE + " ---");
    r("item sleutel", !!probeer(() => new ItemStack(SLEUTEL, 1), "sleutel"));
    const l = p.location;
    for (const s of ["agent", "directeur"].concat(BOEVEN)) {
        const e = probeer(() => p.dimension.spawnEntity("gv:" + s, { x: l.x, y: l.y + 1, z: l.z }), "spawnen " + s);
        r("gv:" + s, !!e, e ? "" : laatsteFout);
        if (e) probeer(() => e.remove());
    }
    r("gevangenis", !!G && klaar, G ? G.o.x + " " + G.o.y + " " + G.o.z : "nog niet gebouwd");
    if (G && klaar) {
        r("politie", agenten().length >= Plek.AGENTEN.length, agenten().length + " van de " + Plek.AGENTEN.length);
        r("celdeur", deurOpen(3) || deurDicht(3), "draaistand " + G.draai);
        r("oven", !!probeer(() => container(Plek.CELLEN[3].oven)));
        r("kist met de sleutel", !!probeer(() => container(Plek.KLUIS)));
    }
    if (laatsteFout || bouwFout()) world.sendMessage("§8laatste fout: " + laatsteFout + " " + bouwFout());
    world.sendMessage("§7Zie je de politie niet, maar staat alles op ok? Zet dan het texturenpakket (Resource Pack) aan.");
}

// ============================================================
//  GEBEURTENISSEN
// ============================================================
world.afterEvents.playerSpawn.subscribe((ev) => {
    const p = ev.player;
    system.runTimeout(() => {
        if (!p.isValid) return;
        if (!G) laad();
        if (!G) { if (ev.initialSpawn) bouwGevangenis(p); return; }
        if (!klaar) { wordWakker(); return; }
        const s = spelers.get(p.name);
        // Doodgegaan tijdens het ontsnappen? Dan heeft de politie je ook.
        if (!ev.initialSpawn) { if (s) gepakt(p, "je werd wakker in je cel"); return; }
        terugInSpel(p);
    }, 40);
});
world.afterEvents.playerLeave.subscribe((ev) => { spelers.delete(ev.playerName); });

// In de gevangenis gaan alleen muren met barsten kapot, en alleen met een
// pikhouweel. Hier mogen we nog niets veranderen: dat doet system.run.
world.beforeEvents.playerBreakBlock.subscribe((ev) => {
    const p = ev.player;
    if (!G || !spelers.has(p.name) || ev.block.dimension.id !== "minecraft:overworld") return;
    const b = ev.block.location, l = lokaal(b), B = Plek.GEBIED;
    if (l.x < B.x1 || l.x > B.x2 || l.z < B.z1 || l.z > B.z2 || l.y < -4 || l.y > Plek.HOOG) return;
    ev.cancel = true;
    const zwak = ev.block.typeId === "minecraft:cracked_stone_bricks";
    const goed = !!ev.itemStack && ev.itemStack.typeId.includes("pickaxe");
    const plek = { x: b.x, y: b.y, z: b.z };
    system.run(() => {
        if (zwak && goed) {
            probeer(() => ow().getBlock(plek).setPermutation(blok("lucht")), "graven");
            geluid(p, "dig.stone", 0.8);
        } else if (!teSnel(p, "hard", 40)) {
            p.sendMessage(zwak ? "§cMet je blote handen lukt dat niet. Je hebt een pikhouweel nodig!" : "§cDat krijg je niet kapot. Zoek een muur met barsten!");
        }
    });
});

function praat(p, e) {
    if (teSnel(p, "praat", 15)) return;
    if (e.typeId.startsWith("gv:boef")) p.sendMessage("§6Boef: §f" + (e.hasTag(T_VRIJ) ? "Geen tijd! Rennen!" : kies(TIPS)));
    else p.sendMessage("§9Agent: §f" + kies(["Doorlopen, jij.", "Hier ontsnapt NIEMAND.", "Handen thuis!", "Ik houd jou in de gaten."]));
}
const isVanOns = (e) => !!e && ("" + probeer(() => e.typeId)).startsWith("gv:");
world.afterEvents.playerInteractWithEntity.subscribe((ev) => {
    if (isVanOns(ev.target)) system.run(() => praat(ev.player, ev.target));
});
// Op een tablet is een tik soms een klap.
world.afterEvents.entityHitEntity.subscribe((ev) => {
    const a = ev.damagingEntity, b = ev.hitEntity;
    if (!a || !b) return;
    if (a.typeId === "minecraft:player" && isVanOns(b)) system.run(() => praat(a, b));
    // Een agent die jou raakt, heeft je te pakken.
    if (b.typeId === "minecraft:player" && isVanOns(a) && b.hasTag(T_GEZOCHT)) system.run(() => { if (b.hasTag(T_GEZOCHT)) gepakt(b); });
});

// Politie van een vorige keer die later pas geladen wordt: weg ermee.
world.afterEvents.entityLoad.subscribe((ev) => {
    system.run(() => probeer(() => {
        const e = ev.entity;
        if (G && klaar && e.isValid && isVanOns(e) && e.getTags().some((t) => /^g\d+$/.test(t)) && !e.hasTag("g" + G.gen)) e.remove();
    }));
});

system.runInterval(() => { if (G && klaar) probeer(speel, "spel"); }, 5);
system.runInterval(() => { if (G && klaar && (spelers.size || vrijeBoeven.size)) probeer(kijkHendels, "hendels"); }, 8);
system.runInterval(() => probeer(seconde, "seconde"), 20);
