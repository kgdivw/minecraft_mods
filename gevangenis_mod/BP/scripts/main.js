import { world, system, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { bouw, bouwFout, houdGeladen, blok, schrijfBord } from "./bouwer.js";
import * as Plek from "./gevangenis.js";

// ============================================================
//  ONTSNAP UIT DE GEVANGENIS
//
//  Je wordt wakker in een cel. De ijzeren deur gaat alleen open
//  met de hendel aan de BUITENKANT. Maar in je oven ligt een
//  ijzeren pikhouweel...
//
//  Buiten je cel zijn zeven opdrachten. Elke opdracht geeft een
//  sleutel; met genoeg sleutels gaat de poort open.
//
//  Overal loopt politie. Zien ze je, dan komen ze achter je aan.
//  Pakken ze je, dan ga je terug naar je cel, maar je sleutels
//  mag je houden. Sluipen helpt: dan zien ze je minder snel.
//
//  Als je begint, kies je hoe moeilijk het is: makkelijk, medium
//  of hard.
//
//  Commando's: /function gevangenis        opnieuw beginnen en kiezen
//              /function gevangenis_bouw   nieuwe gevangenis hier
//              /function gevangenis_makkelijk, _medium of _hard
//              /function gevangenis_hulp   welke opdrachten zijn er nog?
//              /function gevangenis_test   wat werkt er wel en niet?
// ============================================================

const VERSIE = "1.5.0";
const SLEUTEL = "gv:sleutel";
const KOEKJE = "minecraft:cookie";
const HOUWEEL = "minecraft:iron_pickaxe";
const HOUWEELNAAM = "§r§6Ontsnap-pikhouweel";
const BEWAAR = "gv:gevangenis", P_VRIJ = "gv:vrij", P_MODUS = "gv:modus", P_VOORTGANG = "gv:voortgang";
const T_GEZOCHT = "gv_gezocht", T_JAAGT = "gv_jaagt", T_TOREN = "gv_toren", T_VRIJ = "gv_vrij", T_SLAPER = "gv_slaper", T_DIRK = "gv_dirk";

// Hoe moeilijk is het? Dat kies je in het menu als je begint. Tijden zijn in tikken (20 per seconde).
const NIVEAUS = {
    makkelijk: {
        naam: "§amakkelijk", knop: "§2Makkelijk\n§84 sleutels, rustige politie", sleutels: 4, koekjes: 3,
        zicht: 10, sluip: 3.5,     // zo ver ziet de politie je (gewoon / als je sluipt)
        bedenk: 15, kwijt: 60,     // zo snel herkennen ze je / zo lang blijven ze zoeken
        pak: 1.4, jaag: "gv:jaag",
        alarm: 22,                 // tot hoe ver de politie op het alarm afkomt
        rood: 35, genade: 10,      // zo lang is een strook rood / zo lang mag je er nog af
        streng: false              // streng: houweel kwijt, muur dicht, ook jagen in de kamers
    },
    medium: {
        naam: "§emedium", knop: "§6Medium\n§86 sleutels, snelle politie", sleutels: 6, koekjes: 5,
        zicht: 14, sluip: 5,
        bedenk: 5, kwijt: 120,
        pak: 1.7, jaag: "gv:jaag_snel", alarm: 200,      // 200 = de hele gevangenis
        rood: 55, genade: 6,
        streng: true
    },
    hard: {
        naam: "§chard", knop: "§4Hard\n§8alle 7 sleutels, supersnelle politie", sleutels: 7, koekjes: 7,
        zicht: 18, sluip: 6.5,
        bedenk: 0, kwijt: 200,
        pak: 2, jaag: "gv:jaag_hard", alarm: 200,
        rood: 65, genade: 5,
        streng: true
    }
};
const niveau = () => (G && NIVEAUS[G.niveau] ? G.niveau : "medium");
const N = () => NIVEAUS[niveau()];

const BOEVEN = ["boef", "boef_rood", "boef_oud"];
const TIPS = [
    "Met een pikhouweel kun je muren met barsten kapot slaan.",
    "Als je sluipt, ziet de politie je bijna niet.",
    "In een opdrachtkamer laat de politie je met rust. Goede verstopplek!",
    "Haal de hendel naast een celdeur over! Dan rent die boef weg en let de politie op hem.",
    "Soms breekt er een boef uit. Let de politie op hem? Dan is dat jouw kans!",
    "Agenten kijken vooral naar voren. Loop achter ze langs!",
    "Dikke Dirk geeft je een sleutel als je hem genoeg koekjes brengt.",
    "Ik zit hier omdat ik alle koekjes van de burgemeester heb opgegeten."
];
const ROEP = ["Hé! Jij daar! Blijf staan!", "ALARM! Een ontsnapping!", "Stop! Politie!", "Terug naar je cel, jij!"];

let G = null;                // de gevangenis (wordt bewaard)
let bezig = false;           // wordt er gebouwd?
let klaar = false;           // staat iedereen op zijn plek?
let poortOpen = false;
let kiezen = null;           // staat het keuzemenu open? { naam, klaar }
let laatsteFout = "";
const spelers = new Map();   // naam -> { cel, start, gepakt, gezien, klaar, argwaan, plek }
// Boeven die proberen te ontsnappen: celnummer (of "lucht3" voor een boef op
// de binnenplaats) -> sinds welke tik. De politie jaagt ook op hen!
const vrijeBoeven = new Map();
const MAX_LOS = 2;           // zoveel boeven breken er hoogstens tegelijk zelf uit
const JAGERS = 5;            // zoveel agenten rennen achter een boef aan
const BOEFPAK = 2.5;         // zo dichtbij is een boef gepakt (ruimer dan bij jou)
const BOEFTIJD = 400;        // na zoveel tikken geeft een boef het op
let volgendeUitbraak = 0;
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
function tel(p, id) {
    const c = rugzak(p);
    let n = 0;
    if (c) for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it && it.typeId === id) n += it.amount; }
    return n;
}
function neem(p, id, aantal) {
    const c = rugzak(p);
    for (let i = 0; c && i < c.size && aantal > 0; i++) {
        const it = c.getItem(i);
        if (!it || it.typeId !== id) continue;
        const weg = Math.min(aantal, it.amount);
        aantal -= weg;
        if (weg === it.amount) c.setItem(i, undefined);
        else { it.amount -= weg; c.setItem(i, it); }
    }
}
/** Alleen de ontsnapspullen gaan weg, de rest is van jou. */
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
function vulKoekkisten() {
    for (const k of Plek.KOEKKISTEN) probeer(() => {
        const c = container(k);
        if (!c) return;
        for (let i = 0; i < c.size; i++) if (c.getItem(i)) return;
        c.addItem(new ItemStack(KOEKJE, 1));
    }, "koekkist");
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
        zetDeur(Plek.SPELERCELLEN[0], false);
        if (deurDicht(Plek.SPELERCELLEN[0])) return true;
    }
    G.draai = 0;
    return false;
}
function deurOpen(nr) {
    const b = probeer(() => ow().getBlock(hoek(Plek.CELLEN[nr].deur)));
    return b ? !!probeer(() => b.permutation.getState("open_bit")) : false;
}
function hendelOm(nr) { return staatAan(Plek.CELLEN[nr].hendel); }
function staatAan(plek) {
    const b = probeer(() => ow().getBlock(hoek(plek)));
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
const agenten = () => ow().getEntities({ families: ["gv_politie"] }).filter((e) => !e.hasTag(T_SLAPER));
const boefTag = (nr) => (typeof nr === "number" ? "cel" + nr : nr);
const boefVan = (nr) => ow().getEntities({ tags: [boefTag(nr)] }).find((e) => e.hasTag("g" + G.gen));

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
    for (const nr of Plek.BOEFCELLEN) if (maak(BOEVEN[nr % 3], Plek.CELLEN[nr].midden, ["cel" + nr], "§6Boef")) n++;
    for (const [soort, plek, tag, naam] of [["agent", Plek.SLAPER, T_SLAPER, "§7Zzz... Zzz..."], ["boef_rood", Plek.DIRK, T_DIRK, "§6Dikke Dirk\n§7Ik heb honger!"]]) {
        const e = maak(soort, plek, [tag], naam);
        if (!e) continue;
        n++;
        probeer(() => e.triggerEvent("gv:toren"));
    }
    Plek.LUCHTEN.forEach((p, i) => { if (maak(BOEVEN[i % 3], p, ["lucht" + i], "§6Boef")) n++; });
    bewaar();
    const totaal = Plek.AGENTEN.length + Plek.BOEFCELLEN.length + 2 + Plek.LUCHTEN.length;
    if (n < totaal) zeg("§8" + n + " van de " + totaal + " mensen staan klaar. " + laatsteFout);
}

function laatBoefLos(nr) {
    const e = boefVan(nr);
    if (!e) return;
    vrijeBoeven.set(nr, system.currentTick);
    e.addTag(T_VRIJ);
    probeer(() => e.triggerEvent("gv:los"));
    // Hij rent meteen naar buiten.
    probeer(() => e.teleport(midden([Plek.CELLEN[nr].x, 1, -11])));
    for (const p of world.getAllPlayers()) p.sendMessage("§6Boef: §f" + kies(["Dank je! Ik leid ze af!", "VRIJHEID! Pak me dan!", "Ha! Mij pakken jullie niet!"]));
}
/** Zeg iets tegen de spelers die er vlakbij zijn. */
function roep(plek, tekst) {
    for (const p of bezigen()) if (afstand(p.location, plek) < 35) p.sendMessage(tekst);
}
/** Af en toe probeert een boef zelf te ontsnappen. Dan moet de politie erachteraan. */
function boefBreektUit() {
    if (vrijeBoeven.size >= MAX_LOS) return;
    // Is er groot alarm? Dan komt de politie eerst naar de speler.
    if (N().alarm > 100 && bezigen().some((p) => p.hasTag(T_GEZOCHT))) return;
    const bezet = new Set([...spelers.values()].map((s) => s.cel));
    const nr = kies([...Plek.BOEFCELLEN.filter((c) => !bezet.has(c)), ...Plek.LUCHTEN.map((l, i) => "lucht" + i)].filter((k) => !vrijeBoeven.has(k)));
    const e = boefVan(nr);
    if (!e) return;
    vrijeBoeven.set(nr, system.currentTick);
    e.addTag(T_VRIJ);
    probeer(() => e.triggerEvent("gv:los"));
    if (typeof nr === "number") {
        const c = Plek.CELLEN[nr];
        probeer(() => ow().getBlock(hoek(c.hendel)).setPermutation(blok("hendel", { lever_direction: c.hendelkant, open_bit: true })), "hendel");
        zetDeur(nr, true);
        probeer(() => e.teleport(midden([c.x, 1, -11])));
    }
    roep(e.location, "§6Boef: §f" + kies(["Nu of nooit... RENNEN!", "Ik ga ervandoor!", "Jullie krijgen mij niet!"]));
    roep(e.location, "§9Agent: §f" + kies(["Hé! Er ontsnapt een boef! Erachteraan!", "Grijp die boef!", "Stop, dief!"]));
}
function boefTerug(nr) {
    const e = boefVan(nr);
    vrijeBoeven.delete(nr);
    if (typeof nr === "number") {
        // Ben jij net in zijn cel aan het rondkijken? Dan sluiten we je niet op.
        for (const p of bezigen()) if (inCel(p, nr) && spelers.get(p.name).cel !== nr) {
            probeer(() => p.teleport(midden([Plek.CELLEN[nr].x, 1, -11])));
            p.sendMessage("§9Agent: §fWegwezen, dit is jouw cel niet!");
        }
        sluitCel(nr);
    }
    if (!e) return;
    e.removeTag(T_VRIJ);
    probeer(() => e.triggerEvent("gv:vast"));
    probeer(() => e.teleport(midden(typeof nr === "number" ? Plek.CELLEN[nr].midden : Plek.LUCHTEN[+nr.substring(5)])));
}
function boefGepakt(nr) {
    const e = boefVan(nr);
    if (e) roep(e.location, "§9Agent: §f" + kies(["Hebbes! Jij gaat terug, boef.", "Gepakt! Mooi geprobeerd.", "Niet zo snel, dief!"]));
    boefTerug(nr);
}
function gaJagen(e) {
    if (e.hasTag(T_JAAGT) || e.hasTag(T_TOREN)) return;
    e.addTag(T_JAAGT);
    probeer(() => e.triggerEvent(N().jaag));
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
    let ver = p.isSneaking && !jaagt ? N().sluip : N().zicht;
    if (toren) ver += 4;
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
function inKamer(p, k) {
    const l = lokaal(p.location);
    if (l.x < k.x1 || l.x >= k.x2 + 1 || l.z < k.z1 || l.z >= k.z2 + 1) return false;
    return k.onder ? l.y < 0 : l.y > -1.5 && l.y < 7;
}
/** In een opdrachtkamer laat de politie je met rust. */
function veilig(p) {
    return Object.values(Plek.OPDRACHTEN).some((q) => q.kamer && inKamer(p, q.kamer));
}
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

function begin(p, verder) {
    if (!G || !klaar || kiezen) return;
    const bezet = new Set([...spelers.entries()].filter(([n]) => n !== p.name).map(([, s]) => s.cel));
    let nr = Plek.SPELERCELLEN.find((c) => !bezet.has(c));
    if (nr === undefined) nr = Plek.SPELERCELLEN[0];
    const oud = verder ? probeer(() => JSON.parse(p.getDynamicProperty(P_VOORTGANG))) : undefined;
    const klaarlijst = oud && Array.isArray(oud.klaar) ? oud.klaar.filter((id) => Plek.OPDRACHTEN[id]) : [];
    spelers.set(p.name, {
        cel: nr, start: Date.now() - (oud ? oud.tijd || 0 : 0), gepakt: oud ? oud.gepakt || 0 : 0,
        gezien: -9999, argwaan: 0, klaar: new Set(klaarlijst), plek: undefined
    });
    onthoud(p);
    probeer(() => p.setDynamicProperty(P_VRIJ, false));
    // In creatief vlieg je zo over de muur: tijdens het spel ben je in survival.
    const modus = "" + probeer(() => p.getGameMode());
    if (modus.toLowerCase() !== "survival") {
        probeer(() => p.setDynamicProperty(P_MODUS, modus));
        probeer(() => p.setGameMode("Survival"), "survival");
    }
    p.removeTag(T_GEZOCHT);
    fouilleer(p);
    for (const id of klaarlijst) geefSleutel(p);
    if (spelers.size === 1) allesDicht();
    herstelCel(nr);
    naarCel(p, nr);
    titel(p, "§6GEVANGENIS", "§fprobeer te ontsnappen!");
    geluid(p, "random.anvil_land", 0.7);
    p.sendMessage("§6[Gevangenis] §fJe zit vast! De ijzeren deur gaat alleen open met de §ehendel aan de buitenkant§f.");
    p.sendMessage("§6[Gevangenis] §fKijk eens goed rond in je cel. Er ligt vast iets in de §eoven§f...");
    p.sendMessage("§6[Gevangenis] §fBuiten je cel zijn §e" + Object.keys(Plek.OPDRACHTEN).length + " opdrachten§f. Elke opdracht geeft een sleutel. Met §e" + N().sleutels + " sleutels§f gaat de poort open!");
    p.sendMessage("§7Het staat op " + N().naam + "§7. Anders? Typ §f/function gevangenis§7 en kies opnieuw.");
    p.sendMessage("§7Onderin zie je waar je heen kunt. Sluip langs de politie en tik op boeven voor tips.");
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
    vulKoekkisten();
    nieuweCode();
    poortBorden();
    for (const nr of [...vrijeBoeven.keys()]) boefTerug(nr);
    Plek.CELLEN.forEach((c, nr) => { if (hendelOm(nr)) sluitCel(nr); });
    volgendeUitbraak = system.currentTick + 300;
}

function poortBorden() {
    schrijfBord(ow(), hoek([5, 2, 55]), ["§lDE POORT", "Alleen open", "met " + N().sleutels, "sleutels!"]);
    schrijfBord(ow(), hoek([-1, 2, 55]), ["Er zijn " + Object.keys(Plek.OPDRACHTEN).length, "opdrachten.", ...(N().sleutels < Object.keys(Plek.OPDRACHTEN).length ? ["Kies er zelf", N().sleutels + " uit!"] : ["Doe ze", "allemaal!"])]);
}
/** show() kan "UserBusy" geven als je de chat nog open hebt: dan nog een keer. */
function toon(form, p, doe, keer) {
    form.show(p).then((r) => {
        if (r.canceled && r.cancelationReason === "UserBusy" && (keer || 0) < 120) {
            system.runTimeout(() => toon(form, p, doe, (keer || 0) + 1), 10);
            return;
        }
        doe(r);
    }).catch((e) => { laatsteFout = "menu: " + e; doe({ canceled: true }); });
}
/** Is er voor dit spel nog niet gekozen (of komt het uit een oude versie)? */
const moetKiezen = () => G.vraag === true || !NIVEAUS[G.niveau];
/**
 * Laat p kiezen hoe moeilijk het is. Tot die tijd zit iedereen in zijn cel
 * en staat de klok stil. verder: de wereld ging net open, dus wie al bezig
 * was houdt zijn sleutels (behalve als het niveau verandert).
 */
function vraagNiveau(p, verder) {
    if (!p.isValid) p = world.getAllPlayers()[0];
    G.vraag = true;
    bewaar();
    spelers.clear();
    if (!p) return;
    const vrij = (q) => verder && probeer(() => q.getDynamicProperty(P_VRIJ)) === true;
    world.getAllPlayers().filter((q) => !vrij(q)).forEach((q, i) => {
        q.removeTag(T_GEZOCHT);
        if (!verder) {
            probeer(() => q.setDynamicProperty(P_VOORTGANG, undefined));
            probeer(() => q.setDynamicProperty(P_VRIJ, false));
        }
        naarCel(q, Plek.SPELERCELLEN[i % Plek.SPELERCELLEN.length]);
        if (q.name !== p.name) q.sendMessage("§6[Gevangenis] §e" + p.name + "§f kiest hoe moeilijk het wordt...");
    });
    const beurt = { naam: p.name, klaar: (naam) => {
        if (kiezen !== beurt) return;      // er is al op een andere manier gekozen
        const zelfde = naam === niveau();
        zetNiveau(naam);
        zeg("De gevangenis staat op " + N().naam + "§f. Succes!");
        for (const q of world.getAllPlayers()) if (!vrij(q)) begin(q, verder && zelfde);
    } };
    kiezen = beurt;
    const namen = Object.keys(NIVEAUS);
    const gelukt = probeer(() => {
        const form = new ActionFormData().title("Hoe moeilijk?").body("Kies hoe moeilijk het ontsnappen wordt. Het geldt voor iedereen.");
        for (const n of namen) form.button(NIVEAUS[n].knop);
        toon(form, p, (r) => beurt.klaar(r.canceled || !namen[r.selection] ? niveau() : namen[r.selection]));
        return true;
    }, "keuzemenu");
    if (!gelukt) beurt.klaar(niveau());
}
function zetNiveau(naam) {
    kiezen = null;
    G.niveau = naam;
    G.vraag = false;
    bewaar();
    for (const a of agenten()) stopJacht(a);
}
/** Een niveau kiezen met een commando: iedereen begint opnieuw. */
function kiesNiveau(naam) {
    if (!G || !klaar) { zeg("Er is nog geen gevangenis. Wacht even, of typ /function gevangenis_bouw."); return; }
    zetNiveau(naam);
    spelers.clear();
    allesDicht();
    zeg("De gevangenis staat nu op " + N().naam + "§f. Iedereen begint opnieuw!");
    for (const q of world.getAllPlayers()) if (q.dimension.id === "minecraft:overworld") begin(q);
}

function gepakt(p, reden) {
    const s = spelers.get(p.name);
    if (!s) return;
    s.gepakt++;
    s.gezien = -9999;
    s.argwaan = 0;
    p.removeTag(T_GEZOCHT);
    onthoud(p);
    // Je sleutels houd je altijd. Op medium en hard ben je je pikhouweel
    // kwijt en is de muur weer heel (er ligt wel een nieuwe in de oven).
    if (N().streng) {
        const c = rugzak(p);
        for (let i = 0; c && i < c.size; i++) { const it = c.getItem(i); if (it && isHouweel(it)) c.setItem(i, undefined); }
        herstelCel(s.cel);
    }
    naarCel(p, s.cel);
    titel(p, "§cGEPAKT!", "§f" + (reden || "maar je sleutels heb je nog"));
    geluid(p, "mob.villager.no", 0.8);
    p.sendMessage("§9Agent: §fZo, terug je cel in!" + (N().streng ? " En dat pikhouweel is van ons. De muur is ook weer dicht!" : "") + " §7(Je hebt nog steeds " + s.klaar.size + " sleutels.)");
}

function ontsnapt(p) {
    const s = spelers.get(p.name);
    if (!s) return;
    const tijd = Date.now() - s.start;
    spelers.delete(p.name);
    p.removeTag(T_GEZOCHT);
    fouilleer(p);
    probeer(() => p.setDynamicProperty(P_VOORTGANG, undefined));
    probeer(() => p.setDynamicProperty(P_VRIJ, true));
    const modus = probeer(() => p.getDynamicProperty(P_MODUS));
    if (typeof modus === "string") {
        probeer(() => p.setGameMode(modus), "modus terug");
        probeer(() => p.setDynamicProperty(P_MODUS, undefined));
    }
    const l = p.location;
    probeer(() => p.setSpawnPoint({ dimension: ow(), x: Math.floor(l.x), y: Math.floor(l.y), z: Math.floor(l.z) }));
    // Elk niveau heeft zijn eigen record.
    if (!G.records) G.records = {};
    const oud = G.records[niveau()], record = !oud || tijd < oud.tijd;
    if (record) { G.records[niveau()] = { tijd: tijd, naam: p.name }; bewaar(); }
    titel(p, "§aONTSNAPT!", "§fin " + klok(tijd) + ", " + s.gepakt + "x gepakt");
    geluid(p, "random.levelup");
    for (let i = 0; i < 6; i++) system.runTimeout(() => {
        probeer(() => ow().spawnEntity("minecraft:fireworks_rocket", { x: l.x + Math.random() * 8 - 4, y: l.y + 1, z: l.z + Math.random() * 8 - 4 }));
    }, i * 12);
    zeg("§a" + p.name + " is ontsnapt§f in §e" + klok(tijd) + "§f op " + N().naam + "§f!" + (record ? " §6Dat is een nieuw record!" : " Het record is " + klok(oud.tijd) + " van " + oud.naam + "."));
    p.sendMessage("§7Nog een keer? Typ §f/function gevangenis§7." + (niveau() === "hard" ? " Jij bent een echte ontsnapkoning!" : " Durf je het ook moeilijker?"));
}

// ============================================================
//  DE OPDRACHTEN
// ============================================================
function onthoud(p) {
    const s = spelers.get(p.name);
    if (s) probeer(() => p.setDynamicProperty(P_VOORTGANG, JSON.stringify({ klaar: [...s.klaar], gepakt: s.gepakt, tijd: Date.now() - s.start })), "voortgang");
}
function geefSleutel(p) {
    probeer(() => {
        const rest = rugzak(p).addItem(new ItemStack(SLEUTEL, 1));
        if (rest) p.dimension.spawnItem(rest, p.location);
    }, "sleutel");
}
function gehaald(p, id) {
    const s = spelers.get(p.name);
    if (!s || s.klaar.has(id)) return;
    s.klaar.add(id);
    onthoud(p);
    geefSleutel(p);
    const n = s.klaar.size;
    titel(p, "§6SLEUTEL " + n + "!", n >= N().sleutels ? "§aren naar de poort!" : "§fnog " + (N().sleutels - n) + " te gaan");
    geluid(p, "random.levelup");
    zeg("§e" + p.name + "§f heeft de opdracht §a" + Plek.OPDRACHTEN[id].naam + "§f gehaald!");
    if (n === N().sleutels) p.sendMessage("§aJe hebt genoeg sleutels! De poort is helemaal in het zuiden.");
}
function opnieuw(p, id, tekst) {
    const m = midden(Plek.OPDRACHTEN[id].start);
    probeer(() => p.teleport(m, { facingLocation: { x: m.x + 5, y: m.y + 1, z: m.z } }));
    p.sendMessage("§e" + tekst + " Probeer het nog een keer!");
    geluid(p, "note.bass", 0.7);
}

/** De code van het stroomhuis is elke keer anders. */
function nieuweCode() {
    let code;
    do { code = Plek.CODEHENDELS.map(() => Math.random() < 0.5); } while (!code.includes(true) || !code.includes(false));
    G.code = code;
    bewaar();
    for (const h of Plek.CODEHENDELS) probeer(() => ow().getBlock(hoek(h)).setPermutation(blok("hendel", { lever_direction: "south", open_bit: false })), "codehendel");
    schrijfBord(ow(), hoek(Plek.CODEBORD), code.map((aan, i) => "§0" + (i + 1) + ": " + (aan ? "§2AAN" : "§4UIT")));
}

/** Rood of groen? Elke strook begint om de 100 tikken opnieuw met rood. */
const strookTijd = (i) => (system.currentTick + i * 25) % 100;
const strookKleur = [];
function kleurStroken() {
    Plek.STROKEN.forEach((x, i) => {
        const naam = strookTijd(i) < N().rood ? "roodwol" : "limoen";
        if (strookKleur[i] === naam) return;
        for (let dx = 0; dx < 2; dx++) for (let z = -45; z <= -33; z++) ow().getBlock(hoek([x + dx, 0, z])).setPermutation(blok(naam));
        strookKleur[i] = naam;
    });
}

function kijkOpdrachten(p, s) {
    const l = lokaal(p.location), O = Plek.OPDRACHTEN;
    const vorige = s.plek;
    s.plek = l;
    if (inKamer(p, O.sport.kamer) && l.y < 0.6 && l.x >= Plek.BAD.x1 - 0.3 && l.x < Plek.BAD.x2 + 1.3) {
        opnieuw(p, "sport", "Plons! Je viel in het water.");
        return;
    }
    if (inKamer(p, O.vloer.kamer)) {
        probeer(kleurStroken, "stroken");
        // Net rood geworden? Dan krijg je nog een halve seconde.
        const i = Plek.STROKEN.findIndex((x) => l.x >= x && l.x < x + 2);
        if (i >= 0 && strookTijd(i) >= N().genade && strookTijd(i) < N().rood) { opnieuw(p, "vloer", "Je stond op rood!"); return; }
    }
    if (inKamer(p, O.slaper.kamer) && !s.klaar.has("slaper") && l.x > Plek.STIL_VANAF && vorige && !p.isSneaking
        && Math.sqrt((l.x - vorige.x) ** 2 + (l.z - vorige.z) ** 2) > 0.5) {
        opnieuw(p, "slaper", "De wachter werd wakker van je voetstappen! Je moet sluipen.");
        s.plek = undefined;
        return;
    }
    if (inKamer(p, O.stroom.kamer)) {
        const aan = Plek.CODEHENDELS.map(staatAan);
        aan.forEach((a, i) => probeer(() => ow().getBlock(hoek([Plek.CODEHENDELS[i][0], 4, 12])).setPermutation(blok(a ? "limoen" : "roodwol"))));
        if (G.code && aan.every((a, i) => a === G.code[i])) gehaald(p, "stroom");
    }
    for (const id in O) {
        const d = O[id].doel;
        if (d && !s.klaar.has(id) && Math.abs(l.x - d[0] - 0.5) < 1.1 && Math.abs(l.z - d[2] - 0.5) < 1.1 && l.y > d[1] && l.y < d[1] + 3) gehaald(p, id);
    }
}

/** Waar moet je heen? "links, 40 stappen" */
function richting(p, plek) {
    const m = midden(plek), l = p.location, k = p.getViewDirection();
    const dx = m.x - l.x, dz = m.z - l.z, ver = Math.round(Math.sqrt(dx * dx + dz * dz));
    const voor = k.x * dx + k.z * dz, rechts = -k.z * dx + k.x * dz;
    const kant = Math.abs(voor) >= Math.abs(rechts) ? (voor >= 0 ? "rechtdoor" : "achter je") : (rechts > 0 ? "rechts" : "links");
    return kant + ", " + ver + " stappen";
}
function volgende(p, s) {
    if (s.klaar.size >= N().sleutels) return { naam: "de poort", bij: [2, 1, 54] };
    const over = Object.keys(Plek.OPDRACHTEN).filter((id) => !s.klaar.has(id)).map((id) => Plek.OPDRACHTEN[id]);
    // De politiekamer is het spannendst: die raden we pas als laatste aan.
    over.sort((a, b) => (a.kamer ? 0 : 999) + afstand(midden(a.bij), p.location) - (b.kamer ? 0 : 999) - afstand(midden(b.bij), p.location));
    return over[0];
}
function hulp(p) {
    const s = spelers.get(p.name);
    if (!s) { p.sendMessage("§eJe bent vrij! Typ /function gevangenis om opnieuw te beginnen."); return; }
    p.sendMessage("§6--- Opdrachten: " + s.klaar.size + " van de " + N().sleutels + " sleutels ---");
    for (const id in Plek.OPDRACHTEN) {
        const o = Plek.OPDRACHTEN[id];
        p.sendMessage(s.klaar.has(id) ? "§a[klaar] " + o.naam : "§e" + o.naam + "§f: " + o.uitleg + " §7(" + richting(p, o.bij) + ")");
    }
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
            s.plek = undefined;
            continue;
        }
        kijkOpdrachten(p, s);
        const gezocht = p.hasTag(T_GEZOCHT);
        // Op medium en hard rennen ze je ook een opdrachtkamer in achterna.
        const rust = veilig(p) && !(N().streng && gezocht);
        let argwaan = false;
        if (!rust) for (const a of politie) {
            const jaagt = gezocht && a.hasTag(T_JAAGT);
            // Zit deze agent achter een boef aan? Dan let hij minder op jou.
            const afgeleid = !gezocht && a.hasTag(T_JAAGT) && afstand(a.location, p.location) > 4;
            if (afgeleid || !ziet(a, p, jaagt)) continue;
            argwaan = true;
            // Ze moeten je eerst even goed bekijken: dan kun je nog wegduiken.
            if (!gezocht && s.argwaan < N().bedenk) continue;
            s.gezien = nu;
            if (!gezocht && !p.hasTag(T_GEZOCHT)) {
                p.addTag(T_GEZOCHT);
                p.sendMessage((a.typeId === "gv:directeur" ? "§cDirecteur: §f" : "§9Agent: §f") + kies(ROEP));
                if (N().alarm > 100) {
                    titel(p, "§cALARM!", "§calle politie komt naar je toe!");
                    geluid(p, "raid.horn", 1);
                } else titel(p, "§c!", "§czie dat je wegkomt!");
            }
            if (jaagt && afstand(a.location, p.location) < N().pak) { gepakt(p); break; }
        }
        s.argwaan = argwaan ? s.argwaan + 5 : 0;
        if (p.hasTag(T_GEZOCHT)) {
            if (nu - s.gezien > N().kwijt) {
                p.removeTag(T_GEZOCHT);
                p.sendMessage("§aJe bent ze kwijt!");
            } else {
                for (const a of politie) if (afstand(a.location, p.location) < N().alarm) gaJagen(a);
                if (nu % 10 < 5) geluid(p, "note.pling", nu % 20 < 10 ? 1.2 : 0.8);
            }
        }
        // De poort gaat open voor wie genoeg sleutels heeft.
        const l = lokaal(p.location), P = Plek.POORT;
        if (!poortOpen && l.z > P.z - 4 && l.x > P.x1 - 2 && l.x < P.x2 + 3 && l.y < 4) {
            if (s.klaar.size >= N().sleutels) {
                zetPoort(true);
                geluid(p, "random.door_open", 0.6);
                p.sendMessage("§aKlik, klik, klik! De poort gaat open. RENNEN!");
            } else if (!teSnel(p, "poort", 100)) p.sendMessage("§eDe poort heeft " + N().sleutels + " sloten. Jij hebt nog maar " + s.klaar.size + " sleutels.");
        }
    }

    // Boeven op de vlucht: de dichtstbijzijnde agenten gaan erachteraan.
    const opJacht = new Set();
    for (const nr of [...vrijeBoeven.keys()]) {
        const e = boefVan(nr);
        if (!e) { boefTerug(nr); continue; }
        // Wie al jaagt krijgt voorrang, anders wisselen ze steeds van agent.
        const ver = (a) => afstand(a.location, e.location) - (a.hasTag(T_JAAGT) ? 6 : 0);
        const dicht = politie.filter((a) => !a.hasTag(T_TOREN)).sort((a, b) => ver(a) - ver(b)).slice(0, JAGERS);
        for (const a of dicht) { gaJagen(a); opJacht.add(a.id); }
        if (dicht.some((a) => afstand(a.location, e.location) < BOEFPAK)) boefGepakt(nr);
        else if (nu - vrijeBoeven.get(nr) > BOEFTIJD) {
            roep(e.location, "§6Boef: §fPfff, ik ben moe. Ik geef het op!");
            boefTerug(nr);
        }
    }
    // Niemand meer om achterna te zitten? Dan terug naar hun post.
    if (!wie.some((p) => p.hasTag(T_GEZOCHT))) for (const a of politie) if (!opJacht.has(a.id)) stopJacht(a);
}

/** Elke seconde: klok in beeld, politie terug naar hun post, geen monsters. */
function seconde() {
    kijkCommando();
    if (!G || !klaar) return;
    const wie = bezigen();
    if (!wie.length) return;
    for (const p of wie) {
        const s = spelers.get(p.name);
        const stand = p.hasTag(T_GEZOCHT) ? "§c§lALARM! REN!" : s.argwaan > 0 ? "§6Ze kijken naar je!" : inCel(p, s.cel) ? "§7in je cel" : veilig(p) ? "§ahier ben je veilig" : p.isSneaking ? "§aje sluipt" : "§eniet gezien";
        const naar = volgende(p, s);
        probeer(() => p.onScreenDisplay.setActionBar(stand + "§r §f" + klok(Date.now() - s.start) + " §6sleutels " + s.klaar.size + "/" + N().sleutels + "\n§7" + naar.naam + ": " + richting(p, naar.bij)));
        if (!teSnel(p, "onthoud", 200)) onthoud(p);
        // Een glinstering boven het goud dat je nog niet hebt.
        for (const id in Plek.OPDRACHTEN) {
            const d = Plek.OPDRACHTEN[id].doel;
            if (d && !s.klaar.has(id) && afstand(midden(d), p.location) < 30) probeer(() => ow().spawnParticle("minecraft:villager_happy", { x: midden(d).x, y: G.o.y + d[1] + 1.6, z: midden(d).z }));
        }
        // Pikhouweel kwijt? Dan komt er vanzelf een nieuwe in de oven.
        if (inCel(p, s.cel) && !heeft(p, (it) => it.typeId === HOUWEEL) && !teSnel(p, "oven", 100)) vulOven(s.cel);
    }
    if (system.currentTick % 200 < 20) vulKoekkisten();
    if (system.currentTick >= volgendeUitbraak) {
        volgendeUitbraak = system.currentTick + 400 + Math.floor(Math.random() * 400);      // elke 20 tot 40 seconden
        probeer(boefBreektUit, "uitbraak");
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
    kiezen = null;
    spelers.clear();
    const l = p.location;
    let y = Math.floor(l.y);
    for (let i = 0; i < 40; i++) {
        const b = probeer(() => ow().getBlock({ x: l.x, y: y, z: l.z }));
        if (!b || !b.typeId.includes("water")) break;
        y++;
    }
    // Het riool ligt 3 blokken onder de vloer; onder -64 bestaat er niets.
    let o = { x: Math.floor(l.x), y: Math.max(-61, y - 1), z: Math.floor(l.z) - 15 };
    // Sta je in (of vlak bij) de oude gevangenis? Dan komt de nieuwe er precies overheen.
    if (G && Math.abs(l.x - G.o.x) < 70 && Math.abs(l.z - G.o.z) < 70) o = G.o;
    zeg("De politie bouwt de gevangenis... blijf even staan!");
    houdVast(o);
    for (const q of world.getAllPlayers()) probeer(() => q.addEffect("resistance", 1200, { amplifier: 4, showParticles: false }));
    wachtGeladen(o, () => bouw(ow(), Plek.plan(o), system, (pct) => {
        for (const q of world.getAllPlayers()) probeer(() => q.onScreenDisplay.setActionBar("§6Gevangenis bouwen... " + pct + "%"));
    }, (fouten, totaal) => {
        G = { v: Plek.BOUWVERSIE, niveau: G ? G.niveau : undefined, o: o, gen: G ? G.gen : 0, records: G && G.v === Plek.BOUWVERSIE ? G.records : undefined, draai: 0 };
        const dicht = zoekDraai();
        Plek.CELLEN.forEach((c, nr) => zetDeur(nr, false));
        bezig = false;
        maakVolk();
        klaar = true;
        if (fouten > 0) zeg("§8" + fouten + " van de " + totaal + " bouwstappen lukten niet: " + bouwFout());
        if (!dicht) zeg("§8De celdeuren staan misschien scheef. Typ /function gevangenis_test.");
        vraagNiveau(p);
    }));
}

const verouderd = () => !!G && G.v !== Plek.BOUWVERSIE;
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
    if (kiezen) return;          // zodra er gekozen is, doet deze speler vanzelf mee
    if (probeer(() => p.getDynamicProperty(P_VRIJ)) === true) {
        p.sendMessage("§6[Gevangenis] §fJe bent vrij! Nog een keer ontsnappen? Typ §e/function gevangenis§f.");
    } else if (moetKiezen() && !spelers.size) vraagNiveau(p, true);
    else begin(p, true);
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
        if (!G) laad();
        if (!G || verouderd()) { bouwGevangenis(p); return; }
        if (!klaar) { zeg("Nog heel even wachten..."); return; }
        vraagNiveau(p);
    });
    doe("hulp", () => { if (G && klaar) for (const q of world.getAllPlayers()) hulp(q); });
    for (const n in NIVEAUS) doe(n, () => kiesNiveau(n));
    doe("test", () => zelftest(p));
}

function zelftest(p) {
    const r = (naam, ok, extra) => world.sendMessage((ok ? "§aok   §f" : "§cFOUT §f") + naam + (extra ? " §7" + extra : ""));
    world.sendMessage("§6--- Ontsnap uit de Gevangenis " + VERSIE + " ---");
    r("item sleutel", !!probeer(() => new ItemStack(SLEUTEL, 1), "sleutel"));
    r("keuzemenu", !!probeer(() => new ActionFormData().title("test"), "keuzemenu"), "staat op " + niveau());
    const l = p.location;
    for (const s of ["agent", "directeur"].concat(BOEVEN)) {
        const e = probeer(() => p.dimension.spawnEntity("gv:" + s, { x: l.x, y: l.y + 1, z: l.z }), "spawnen " + s);
        r("gv:" + s, !!e, e ? "" : laatsteFout);
        if (e) probeer(() => e.remove());
    }
    r("gevangenis", !!G && klaar, G ? G.o.x + " " + G.o.y + " " + G.o.z : "nog niet gebouwd");
    if (G && klaar) {
        r("politie", agenten().length >= Plek.AGENTEN.length, agenten().length + " van de " + Plek.AGENTEN.length);
        r("celdeur", deurOpen(Plek.SPELERCELLEN[0]) || deurDicht(Plek.SPELERCELLEN[0]), "draaistand " + G.draai);
        r("oven", !!probeer(() => container(Plek.CELLEN[Plek.SPELERCELLEN[0]].oven)));
        r("koekkist", !!probeer(() => container(Plek.KOEKKISTEN[0])));
        r("codebord", !!probeer(() => ow().getBlock(hoek(Plek.CODEBORD)).getComponent("minecraft:sign")));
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
        if (verouderd()) {
            // Niet vanzelf: de nieuwe is veel groter en gaat over alles heen wat ernaast staat.
            titel(p, "§6NIEUWE GEVANGENIS", "§ftyp /function gevangenis_bouw");
            p.sendMessage("§6[Gevangenis] §fEr is een veel grotere gevangenis met 7 opdrachten! Typ §e/function gevangenis_bouw§f om hem te bouwen. §7Let op: hij is 125 blokken breed en komt over alles heen wat daar staat.");
            return;
        }
        if (!klaar) { wordWakker(); return; }
        const s = spelers.get(p.name);
        // Doodgegaan tijdens het ontsnappen? Dan heeft de politie je ook.
        if (!ev.initialSpawn) { if (s) gepakt(p, "je werd wakker in je cel"); return; }
        terugInSpel(p);
    }, 40);
});
world.afterEvents.playerLeave.subscribe((ev) => {
    spelers.delete(ev.playerName);
    // Ging degene die mocht kiezen weg? Dan spelen de anderen gewoon door.
    if (kiezen && kiezen.naam === ev.playerName) system.run(() => {
        if (!kiezen || kiezen.naam !== ev.playerName) return;
        if (world.getAllPlayers().length) kiezen.klaar(niveau());
        else kiezen = null;
    });
});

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
    if (e.hasTag(T_SLAPER)) { p.sendMessage("§7Zzz... Zzz... snurk..."); return; }
    if (e.hasTag(T_DIRK)) { dirk(p); return; }
    const s = spelers.get(p.name);
    if (e.typeId.startsWith("gv:boef") && s && !e.hasTag(T_VRIJ) && Math.random() < 0.6) {
        const o = volgende(p, s);
        p.sendMessage("§6Boef: §fPsst! Ga naar §e" + o.naam + "§f (" + richting(p, o.bij) + ")." + (o.uitleg ? " Daar moet je dit doen: " + o.uitleg + "." : ""));
        return;
    }
    if (e.typeId.startsWith("gv:boef")) p.sendMessage("§6Boef: §f" + (e.hasTag(T_VRIJ) ? "Geen tijd! Rennen!" : kies(TIPS)));
    else p.sendMessage("§9Agent: §f" + kies(["Doorlopen, jij.", "Hier ontsnapt NIEMAND.", "Handen thuis!", "Ik houd jou in de gaten."]));
}
function dirk(p) {
    const s = spelers.get(p.name), n = tel(p, KOEKJE);
    if (!s) return;
    if (s.klaar.has("honger")) p.sendMessage("§6Dikke Dirk: §fMmm, dat was lekker! Kijk ook eens op het bord achter mij, daar staat de code van het stroomhuis.");
    else if (n >= N().koekjes) {
        neem(p, KOEKJE, N().koekjes);
        p.sendMessage("§6Dikke Dirk: §fKOEKJES! Dank je wel! Hier, deze sleutel heb ik gevonden.");
        gehaald(p, "honger");
    } else p.sendMessage("§6Dikke Dirk: §fIk heb zo'n honger... Breng me " + N().koekjes + " koekjes! Ze liggen in de kisten op de binnenplaats. §7(je hebt er " + n + ")");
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
    // Een agent die een vluchtende boef raakt, heeft hem te pakken.
    if (isVanOns(a) && isVanOns(b) && b.hasTag(T_VRIJ)) system.run(() => {
        const nr = [...vrijeBoeven.keys()].find((k) => b.hasTag(boefTag(k)));
        if (nr !== undefined) boefGepakt(nr);
    });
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
