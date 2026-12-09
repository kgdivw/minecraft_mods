import { world, system, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { bouw, plekken, tikGebieden, schrijfBord, bouwFout, BOUW_VERSIE } from "./school.js";
import { MEESTERS } from "./meesters.js";

// ============================================================
//  SPEEDRUN SCHOOL
//
//  Je spawnt in een wereld en er staat METEEN een megagrote
//  speedrun-school voor je neus.
//
//    BOS-LOKAAL      bomen om hout te oefenen
//    DORP-LOKAAL     huisjes, bedden, een akker en kisten
//    MIJN-LOKAAL     steen met kolen, ijzer, goud en diamant
//    KLASLOKAAL      het drakenplan in 12 stappen op het bord
//    NETHER-LOKAAL   een portaal om te bouwen, goud en lava
//    SLAAPKAMER      vijf bedden, een kist met eten, het
//                    kluisje en het scorebord
//    ARENA           de startknop van de speedrun (en een plek
//                    om tegen de draak te oefenen)
//
//  In elk lokaal staat een MEESTER die alles uitlegt.
//
//  DE SPEEDRUN
//  Tik op de knop in de arena. Je spullen gaan in je kluisje,
//  je begint met lege handen ergens in de gewone wereld en de
//  klok loopt. Versla de Ender Draak in de End en de klok stopt;
//  je tijd komt op het scorebord naast je bed.
//
//  In je rugzak zit een LESBOEK. Tik erop voor het menu.
//
//  Commando's:
//    /function school         breng me naar school
//    /function school_race    start meteen een speedrun
//    /function school_scores  de snelste tijden in de chat
//    /function school_bouw    bouw de school hier opnieuw
//    /function school_test    zelftest (werkt alles?)
// ============================================================

const VERSIE = "2";
const LESBOEK = "school:lesboek";
const MEESTER = "school:meester";
const MEESTER_TAG = "schoolmeester";
const DRAAK = "minecraft:ender_dragon";
const OEFENDRAAK_TAG = "schooldraak";
const BEWAAR_PLEK = "school:plek";
const BEWAAR_TIJDEN = "school:tijden";
const BEWAAR_BOUWVERSIE = "school:bouwversie";
const RUN_AAN = "school:run";        // op de speler: loopt zijn speedrun?
const RUN_TIKKEN = "school:runtik";  // op de speler: hoeveel tikken al
const MAX_SCORES = 5;
const START_AFSTAND_MIN = 300;      // zo ver van school begin je je speedrun
const START_AFSTAND_MAX = 600;

let plek = null;        // de oorsprong van de school {x,y,z}
let P = null;           // alle belangrijke plekken in de school
let bezig = false;      // staat de bouw aan?
let klaar = false;      // staat de school er?
let bouwVersie = 0;     // met welke bouwtekening staat de school er?
let tijden = [];        // [{naam, sec}, ...] van snel naar langzaam
let laadKlaar = false;  // is de opslag al ingelezen?
const oefenaars = new Set();     // wie vecht er nu tegen de oefendraak?
const aftellers = new Set();     // wie zit er in het aftellen?
const laatsteKlik = new Map();   // spelernaam -> tik (dubbele klikken negeren)

function overworld() { return world.getDimension("overworld"); }

function zeg(tekst) { world.sendMessage(tekst); }

function klok(sec) {
    const u = Math.floor(sec / 3600);
    const m = Math.floor((sec - u * 3600) / 60);
    const s = sec - u * 3600 - m * 60;
    const ss = (s < 10 ? "0" : "") + s.toFixed(1);
    if (u > 0) return u + ":" + (m < 10 ? "0" : "") + m + ":" + ss;
    return m + ":" + ss;
}

function vindSpeler(naam) {
    return world.getAllPlayers().find((p) => p.name === naam);
}

/** Een tik op iets kan twee keer binnenkomen; zo doen we het maar een keer. */
function teSnel(p, soort, tikken) {
    const sleutel = p.name + ":" + soort;
    const vorige = laatsteKlik.get(sleutel);
    if (vorige !== undefined && system.currentTick - vorige < tikken) return true;
    laatsteKlik.set(sleutel, system.currentTick);
    return false;
}

// ============================================================
//  OPSLAG
// ============================================================
function laad() {
    try {
        const p = world.getDynamicProperty(BEWAAR_PLEK);
        if (typeof p === "string") {
            plek = JSON.parse(p);
            P = plekken(plek);
            klaar = true;
        }
    } catch (e) { plek = null; }
    try {
        const t = world.getDynamicProperty(BEWAAR_TIJDEN);
        if (typeof t === "string") tijden = JSON.parse(t);
    } catch (e) { tijden = []; }
    if (!Array.isArray(tijden)) tijden = [];
    const v = world.getDynamicProperty(BEWAAR_BOUWVERSIE);
    // Scholen van voor deze teller zijn versie 1.
    bouwVersie = typeof v === "number" ? v : (klaar ? 1 : 0);
}

function bewaar() {
    try {
        if (plek) world.setDynamicProperty(BEWAAR_PLEK, JSON.stringify(plek));
        world.setDynamicProperty(BEWAAR_TIJDEN, JSON.stringify(tijden));
        world.setDynamicProperty(BEWAAR_BOUWVERSIE, bouwVersie);
    } catch (e) { /* niet erg */ }
}

// ============================================================
//  DE SCHOOL NEERZETTEN
// ============================================================
function bouwSchool(oorsprong) {
    if (bezig) return;
    bezig = true;
    klaar = false;
    plek = { x: Math.floor(oorsprong.x), y: Math.floor(oorsprong.y), z: Math.floor(oorsprong.z) };
    P = plekken(plek);
    const dim = overworld();

    // Eerst de chunks vasthouden: anders vallen vullingen in nog niet
    // geladen stukken wereld stilletjes in het niets.
    for (const g of tikGebieden(plek)) {
        try {
            dim.runCommand("tickingarea remove " + g.naam);
        } catch (e) { /* bestond nog niet */ }
        try {
            dim.runCommand("tickingarea add " + g.x1 + " 0 " + g.z1 + " " + g.x2 + " 120 " + g.z2 + " " + g.naam);
        } catch (e) { /* mag ook mislukken, dan bouwen we gewoon door */ }
    }

    for (const p of world.getAllPlayers()) {
        try { p.addEffect("resistance", 1200, { amplifier: 4, showParticles: false }); } catch (e) { /* niet erg */ }
    }

    system.runTimeout(() => {
        bouw(dim, plek, system,
            (pct) => {
                for (const p of world.getAllPlayers()) {
                    try { p.onScreenDisplay.setActionBar("§eSchool bouwen... " + pct + "%"); } catch (e) { /* niet erg */ }
                }
            },
            (fouten, totaal) => {
                bezig = false;
                klaar = true;
                bouwVersie = BOUW_VERSIE;
                bewaar();
                afmaken(fouten, totaal);
            });
    }, 40);
}

function afmaken(fouten, totaal) {
    const dim = overworld();
    try { world.setDefaultSpawnLocation({ x: Math.floor(P.plein.x), y: P.plein.y, z: Math.floor(P.plein.z) }); } catch (e) { /* niet erg */ }
    schrijfScores();
    zetMeestersNeer();
    for (const p of world.getAllPlayers()) {
        if (loopt(p)) continue;   // wie aan het speedrunnen is laten we met rust
        try {
            p.teleport(P.plein, { dimension: dim });
            geefLesboek(p);
            p.onScreenDisplay.setTitle("§6SPEEDRUN SCHOOL", { subtitle: "§floop naar binnen!", fadeInDuration: 10, stayDuration: 70, fadeOutDuration: 20 });
        } catch (e) { /* niet erg */ }
    }
    zeg("§6[School] §fDe school staat! §7(" + totaal + " bouwstappen"
        + (fouten > 0 ? ", " + fouten + " mislukt" : "") + ")");
    zeg("§7In elk lokaal staat een meester: tik op hem voor uitleg. Je §6lesboek§7 heeft het menu.");
    if (fouten > 0) zeg("§8laatste foutmelding: " + bouwFout());
}

// ============================================================
//  DE MEESTERS
// ============================================================
function zetMeestersNeer() {
    if (!P) return 0;
    const dim = overworld();
    for (const m of dim.getEntities({ type: MEESTER })) {
        try { m.remove(); } catch (e) { /* niet erg */ }
    }
    let gelukt = 0;
    for (const plekje of P.meesters) {
        const info = MEESTERS[plekje.lokaal];
        try {
            const m = dim.spawnEntity(MEESTER, { x: plekje.x, y: plekje.y, z: plekje.z },
                { spawnEvent: "school:kleur_" + plekje.lokaal });
            m.nameTag = "§e" + info.naam + "\n§7tik voor uitleg";
            m.addTag(MEESTER_TAG);
            m.addTag("lokaal" + plekje.lokaal);
            gelukt++;
        } catch (e) { /* de meester kon er niet komen */ }
    }
    if (gelukt < P.meesters.length) {
        zeg("§8[School] " + gelukt + " van de " + P.meesters.length + " meesters staan klaar.");
    }
    return gelukt;
}

function meesterPraat(p, meester) {
    if (teSnel(p, "meester", 20)) return;
    let nr = -1;
    for (let i = 0; i < MEESTERS.length; i++) {
        if (meester.hasTag("lokaal" + i)) nr = i;
    }
    if (nr < 0) return;
    const info = MEESTERS[nr];
    const f = new ActionFormData()
        .title(info.naam + " - " + info.titel)
        .body(info.tekst)
        .button("Dank je wel, meester!");
    if (nr === 6) f.button(loopt(p) ? "Stop mijn speedrun" : "§aStart de speedrun!");
    toon(f, p, (r) => {
        if (r.canceled || nr !== 6 || r.selection !== 1) return;
        if (loopt(p)) stopSpeedrun(p, "Je hebt de speedrun gestopt.");
        else startSpeedrun(p);
    });
}

// ============================================================
//  HET LESBOEK
// ============================================================
function geefLesboek(p) {
    try {
        const inv = p.getComponent("minecraft:inventory");
        if (!inv || !inv.container) return;
        const c = inv.container;
        for (let i = 0; i < c.size; i++) {
            const it = c.getItem(i);
            if (it && it.typeId === LESBOEK) return;
        }
        const boek = new ItemStack(LESBOEK, 1);
        boek.nameTag = "§6Lesboek van de Speedrun School";
        boek.setLore(["§7Tik ermee voor het menu"]);
        c.addItem(boek);
    } catch (e) { /* het boek lukt niet, de commando's werken nog wel */ }
}

function menu(p) {
    const bezigMetRun = loopt(p);
    const knoppen = [];
    const form = new ActionFormData().title("Speedrun School");
    if (bezigMetRun) {
        form.body("§eJe speedrun loopt: " + klok(runTikken(p) / 20) + "§r\n\nWat wil je doen?");
    } else {
        form.body("Wat wil je doen?");
    }
    const knop = (tekst, doe) => { form.button(tekst); knoppen.push(doe); };
    knop("Breng me naar school\n§7naar het voorplein", () => naarSchool(p));
    if (bezigMetRun) knop("§cStop mijn speedrun\n§7de klok stopt, geen score", () => stopSpeedrun(p, "Je hebt de speedrun gestopt."));
    else knop("§2Start de speedrun\n§7lege handen, de klok loopt", () => startSpeedrun(p));
    if (!bezigMetRun) knop("Oefen tegen de draak\n§7in de arena, telt niet mee", () => startOefenen(p));
    knop("Snelste tijden\n§7het scorebord", () => toonScores(p));
    knop("Het drakenplan\n§7de 12 stappen", () => toonPlan(p));
    knop("Waar is welk lokaal?\n§7de plattegrond", () => toonKaart(p));
    toon(form, p, (r) => {
        if (r.canceled || r.selection === undefined) return;
        const doe = knoppen[r.selection];
        if (doe) doe();
    });
}

/** show() kan "UserBusy" geven als je vinger nog op het item staat. */
function toon(form, p, doeIets, nr) {
    const keer = nr || 0;
    form.show(p).then((r) => {
        if (r.canceled && r.cancelationReason === "UserBusy" && keer < 10) {
            system.runTimeout(() => { toon(form, p, doeIets, keer + 1); }, 10);
            return;
        }
        doeIets(r);
    }).catch(() => { /* menu ging niet open */ });
}

function tekstForm(p, titel, body) {
    const f = new ActionFormData().title(titel).body(body).button("Sluiten");
    toon(f, p, () => { });
}

function toonPlan(p) {
    tekstForm(p, "Het drakenplan", MEESTERS[3].tekst);
}

function toonKaart(p) {
    tekstForm(p, "De plattegrond",
        "Je loopt door de voordeur zo de gang in.\n\n" +
        "§2LINKS:§r\n" +
        "  voor: BOS-LOKAAL (hout hakken)\n" +
        "  midden: DORP-LOKAAL (eten en bedden)\n" +
        "  achter: MIJN-LOKAAL (ijzer en diamant)\n\n" +
        "§bRECHTS:§r\n" +
        "  voor: KLASLOKAAL (het drakenplan)\n" +
        "  midden: NETHER-LOKAAL (portaal en goud)\n" +
        "  achter: SLAAPKAMER (vijf bedden, eten, kluisje en het scorebord)\n\n" +
        "§5HELEMAAL ACHTERAAN:§r de arena met de startknop van de speedrun.\n\n" +
        "In elk lokaal staat een meester die alles uitlegt.");
}

function scoreRegels() {
    const uit = [];
    for (let i = 0; i < MAX_SCORES; i++) {
        const t = tijden[i];
        uit.push((i + 1) + ". " + (t ? klok(t.sec) + " - " + t.naam : "§8nog leeg"));
    }
    return uit;
}

function toonScores(p) {
    tekstForm(p, "Snelste tijden",
        "De snelste speedruns: van de gewone wereld tot de Ender Draak verslagen.\n\n" +
        scoreRegels().join("\n") +
        "\n\n§7Deze lijst staat ook op het bord naast de bedden.");
}

function naarSchool(p) {
    if (!klaar || !P) {
        p.sendMessage("§6[School] §fDe school staat er nog niet. Typ §f/function school_bouw§f waar je hem wilt hebben.");
        return;
    }
    try {
        p.teleport(P.plein, { dimension: overworld() });
        geefLesboek(p);
        if (loopt(p)) p.sendMessage("§7Let op: je speedrun-klok loopt gewoon door.");
    } catch (e) { p.sendMessage("§cHet teleporteren lukte niet: " + e); }
}

// ============================================================
//  HET SCOREBORD NAAST DE BEDDEN
// ============================================================
function schrijfScores() {
    if (!P) return;
    const dim = overworld();
    for (let i = 0; i < MAX_SCORES; i++) {
        const t = tijden[i];
        const regels = t
            ? ["§6" + (i + 1) + ".", "§l" + klok(t.sec), "§8" + t.naam.substring(0, 14), ""]
            : ["§7" + (i + 1) + ".", "§8- - -", "", ""];
        schrijfBord(dim, P.scoreBorden[i], regels);
    }
    const beste = tijden[0];
    schrijfBord(dim, P.recordBord, beste
        ? ["§eRECORD", "§l" + klok(beste.sec), "§8" + beste.naam.substring(0, 14), "kun jij sneller?"]
        : ["§eRECORD", "§8nog niemand", "", "wees de eerste!"]);
}

function nieuweTijd(naam, sec) {
    const afgerond = Math.round(sec * 10) / 10;
    tijden.push({ naam: naam, sec: afgerond });
    tijden.sort((a, b) => a.sec - b.sec);
    if (tijden.length > MAX_SCORES) tijden = tijden.slice(0, MAX_SCORES);
    bewaar();
    schrijfScores();
    return tijden.findIndex((t) => t.naam === naam && Math.abs(t.sec - afgerond) < 0.05);
}

// ============================================================
//  DE SPEEDRUN
//  De klok staat OP de speler zelf (dynamic property), zodat hij
//  een wereld afsluiten en weer openen overleeft. Hij telt alleen
//  door als je in de wereld bent.
// ============================================================
function loopt(p) {
    try { return p.getDynamicProperty(RUN_AAN) === true; } catch (e) { return false; }
}

function runTikken(p) {
    try {
        const t = p.getDynamicProperty(RUN_TIKKEN);
        return typeof t === "number" ? t : 0;
    } catch (e) { return 0; }
}

/** Al je spullen naar de twee tonnen in de slaapkamer. */
function stopInKluis(p) {
    const dim = overworld();
    const tonnen = [];
    for (const k of P.kluis) {
        try {
            const b = dim.getBlock(k);
            const c = b ? b.getComponent("minecraft:inventory") : undefined;
            if (c && c.container) tonnen.push(c.container);
        } catch (e) { /* ton niet geladen */ }
    }
    let opgeborgen = 0;
    let teVeel = 0;
    const berg = (item) => {
        let rest = item;
        for (const t of tonnen) {
            if (!rest) break;
            try { rest = t.addItem(rest); } catch (e) { /* volgende ton */ }
        }
        if (rest) {
            // Kluisje vol? Dan leggen we het naast de bedden neer.
            try {
                dim.spawnItem(rest, P.bed);
                teVeel++;
            } catch (e) { return false; }
        }
        opgeborgen++;
        return true;
    };

    const inv = p.getComponent("minecraft:inventory");
    if (inv && inv.container) {
        const c = inv.container;
        for (let i = 0; i < c.size; i++) {
            const it = c.getItem(i);
            if (!it || it.typeId === LESBOEK) continue;
            // Pas weghalen als het echt veilig opgeborgen is.
            if (berg(it)) c.setItem(i, undefined);
        }
    }
    try {
        const uitrust = p.getComponent("minecraft:equippable");
        if (uitrust) {
            for (const slot of ["Head", "Chest", "Legs", "Feet", "Offhand"]) {
                const it = uitrust.getEquipment(slot);
                if (it && berg(it)) uitrust.setEquipment(slot, undefined);
            }
        }
    } catch (e) { /* niet erg */ }
    return { opgeborgen: opgeborgen, teVeel: teVeel, tonnen: tonnen.length };
}

function startSpeedrun(p) {
    if (!klaar || !P) {
        p.sendMessage("§6[School] §fDe school staat er nog niet.");
        return;
    }
    if (teSnel(p, "start", 60) || aftellers.has(p.name)) return;
    if (loopt(p)) {
        p.sendMessage("§6[School] §fJe speedrun loopt al! Stoppen kan met je lesboek.");
        return;
    }
    if (oefenaars.has(p.name)) stopOefenen(p.name, "");

    const k = stopInKluis(p);
    if (k.tonnen === 0) {
        p.sendMessage("§cJe kluisje is niet te vinden. Doe §f/function school_test§c.");
        return;
    }
    if (k.opgeborgen > 0) {
        p.sendMessage("§6[School] §f" + k.opgeborgen + " spullen liggen veilig in je kluisje in de slaapkamer.");
    }
    if (k.teVeel > 0) {
        p.sendMessage("§7Het kluisje was vol: " + k.teVeel + " spullen liggen naast de bedden.");
    }

    // Fris beginnen, net als in een nieuwe wereld.
    try { p.runCommand("effect @s clear"); } catch (e) { /* niet erg */ }
    try {
        const h = p.getComponent("minecraft:health");
        if (h) h.resetToMaxValue();
    } catch (e) { /* niet erg */ }
    try { p.addEffect("saturation", 20, { amplifier: 20, showParticles: false }); } catch (e) { /* niet erg */ }

    // Ergens in de gewone wereld, een flink eind van school.
    const hoek = Math.random() * Math.PI * 2;
    const afstand = START_AFSTAND_MIN + Math.random() * (START_AFSTAND_MAX - START_AFSTAND_MIN);
    const sx = Math.floor(plek.x + Math.cos(hoek) * afstand);
    const sz = Math.floor(plek.z + Math.sin(hoek) * afstand);
    aftellers.add(p.name);
    try {
        p.addEffect("slow_falling", 200, { amplifier: 0, showParticles: false });
        p.addEffect("resistance", 200, { amplifier: 4, showParticles: false });
        p.teleport({ x: sx + 0.5, y: 200, z: sz + 0.5 }, { dimension: overworld() });
    } catch (e) { /* niet erg */ }
    // Even later, als het land er is: netjes op de grond zetten.
    system.runTimeout(() => {
        try { p.runCommand("spreadplayers " + sx + " " + sz + " 0 40 @s"); } catch (e) { /* dan zweef je gewoon naar beneden */ }
    }, 20);
    p.sendMessage("§6[School] §fJe start ergens in de gewone wereld. Geen spullen, geen school: alleen jij!");
    system.runTimeout(() => { aftellen(p, 3); }, 40);
}

function aftellen(p, n) {
    if (n > 0) {
        try {
            p.onScreenDisplay.setTitle("§c" + n, { fadeInDuration: 0, stayDuration: 15, fadeOutDuration: 5 });
            p.playSound("note.hat");
        } catch (e) { /* niet erg */ }
        system.runTimeout(() => { aftellen(p, n - 1); }, 20);
        return;
    }
    aftellers.delete(p.name);
    try {
        p.setDynamicProperty(RUN_TIKKEN, 0);
        p.setDynamicProperty(RUN_AAN, true);
        p.onScreenDisplay.setTitle("§a§lGO!", { subtitle: "§fversla de Ender Draak!", fadeInDuration: 0, stayDuration: 30, fadeOutDuration: 10 });
        p.playSound("random.anvil_use");
    } catch (e) { /* niet erg */ }
    zeg("§6[School] §f" + p.name + " begint aan een speedrun!");
}

function stopSpeedrun(p, reden) {
    try {
        p.setDynamicProperty(RUN_AAN, false);
        p.setDynamicProperty(RUN_TIKKEN, 0);
    } catch (e) { /* niet erg */ }
    if (reden) p.sendMessage("§6[School] §f" + reden + " §7Je spullen liggen in je kluisje.");
}

function speedrunGehaald(p) {
    const sec = runTikken(p) / 20;
    try { p.setDynamicProperty(RUN_AAN, false); } catch (e) { /* niet erg */ }
    const plaats = nieuweTijd(p.name, sec);
    try {
        p.onScreenDisplay.setTitle("§a§lGEHAALD!", { subtitle: "§f" + klok(sec), fadeInDuration: 0, stayDuration: 100, fadeOutDuration: 20 });
        p.playSound("random.levelup");
    } catch (e) { /* niet erg */ }
    zeg("§6[School] §f" + p.name + " versloeg de Ender Draak in §e" + klok(sec) + "§f!");
    if (plaats === 0) zeg("§e§lNIEUW RECORD! §rHet staat op het bord naast de bedden.");
    else if (plaats > 0) zeg("§7Dat is plek " + (plaats + 1) + " op het scorebord.");
    else zeg("§7Net niet snel genoeg voor de top 5. Nog een keer?");
    p.sendMessage("§7Je spullen liggen in je kluisje in de slaapkamer. Je lesboek brengt je naar school.");
}

// ============================================================
//  OEFENEN TEGEN DE DRAAK (in de arena, telt niet mee)
// ============================================================
const UITRUSTING = [
    ["minecraft:diamond_sword", 1],
    ["minecraft:bow", 1],
    ["minecraft:arrow", 64],
    ["minecraft:cooked_beef", 16],
    ["minecraft:golden_apple", 4]
];
const HARNAS = [
    ["Head", "minecraft:iron_helmet"],
    ["Chest", "minecraft:iron_chestplate"],
    ["Legs", "minecraft:iron_leggings"],
    ["Feet", "minecraft:iron_boots"]
];

function geefUitrusting(p) {
    const inv = p.getComponent("minecraft:inventory");
    for (const u of UITRUSTING) {
        try {
            if (inv && inv.container) inv.container.addItem(new ItemStack(u[0], u[1]));
        } catch (e) { /* item bestaat niet in deze versie */ }
    }
    try {
        const uitrust = p.getComponent("minecraft:equippable");
        if (!uitrust) return;
        for (const h of HARNAS) {
            // Draag je al iets? Dan laten we dat zitten: anders gooit
            // setEquipment jouw eigen harnas weg.
            if (uitrust.getEquipment(h[0])) continue;
            uitrust.setEquipment(h[0], new ItemStack(h[1], 1));
        }
    } catch (e) { /* niet erg */ }
}

function ruimOefendrakenOp() {
    for (const d of overworld().getEntities({ type: DRAAK, tags: [OEFENDRAAK_TAG] })) {
        try { d.remove(); } catch (e) { /* niet erg */ }
    }
}

function startOefenen(p) {
    if (!klaar || !P) return;
    if (loopt(p)) {
        p.sendMessage("§6[School] §fJe bent midden in een speedrun. Stop die eerst met je lesboek.");
        return;
    }
    if (teSnel(p, "oefen", 60)) return;
    ruimOefendrakenOp();
    oefenaars.add(p.name);
    try { p.teleport(P.arenaIn, { dimension: overworld() }); } catch (e) { /* niet erg */ }
    geefUitrusting(p);
    p.sendMessage("§5[Arena] §fOefenen! Je krijgt een zwaard, boog en eten. Dit telt niet mee voor het scorebord.");
    system.runTimeout(() => {
        const dim = overworld();
        let draak = null;
        try {
            draak = dim.spawnEntity(DRAAK, P.draakPlek);
        } catch (e) {
            p.sendMessage("§cDe oefendraak wilde niet komen: " + e);
            oefenaars.delete(p.name);
            return;
        }
        try {
            draak.addTag(OEFENDRAAK_TAG);
            draak.nameTag = "§5Oefendraak";
        } catch (e) { /* niet erg */ }
        try { p.onScreenDisplay.setTitle("§5OEFENDRAAK", { subtitle: "§fsla hem op zijn kop!", fadeInDuration: 0, stayDuration: 40, fadeOutDuration: 10 }); } catch (e) { /* niet erg */ }
    }, 40);
}

function stopOefenen(naam, reden) {
    if (!oefenaars.has(naam)) return;
    oefenaars.delete(naam);
    if (reden) zeg("§5[Arena] §f" + reden);
    ruimOefendrakenOp();
}

/** De oefendraak hoort in de arena te blijven, niet door de school te beuken. */
function houdOefendraakBinnen() {
    if (!P) return;
    const d = P.arenaDoos;
    for (const draak of overworld().getEntities({ type: DRAAK, tags: [OEFENDRAAK_TAG] })) {
        const l = draak.location;
        if (l.x < d.x1 || l.x > d.x2 || l.z < d.z1 || l.z > d.z2 || l.y < d.y1 || l.y > d.y2) {
            try { draak.teleport(P.draakPlek); } catch (e) { /* niet erg */ }
        }
    }
}

// ============================================================
//  DE KLOK EN DE COMMANDO'S (elke halve seconde)
// ============================================================
system.runInterval(() => {
    for (const p of world.getAllPlayers()) {
        if (!loopt(p)) continue;
        const t = runTikken(p) + 10;
        try { p.setDynamicProperty(RUN_TIKKEN, t); } catch (e) { /* niet erg */ }
        try { p.onScreenDisplay.setActionBar("§e⏱ " + klok(t / 20) + " §7speedrun"); } catch (e) { /* niet erg */ }
    }
    if (oefenaars.size > 0) houdOefendraakBinnen();
    kijkCommando();
}, 10);

function kijkCommando() {
    const obj = world.scoreboard.getObjective("school_cmd");
    if (!obj) return;
    const doe = (naam) => {
        let waarde = 0;
        try { waarde = obj.getScore(naam) || 0; } catch (e) { waarde = 0; }
        if (waarde > 0) {
            try { obj.setScore(naam, 0); } catch (e) { /* niet erg */ }
            return true;
        }
        return false;
    };
    const spelers = world.getAllPlayers();
    if (spelers.length === 0) return;
    const p = spelers[0];
    if (doe("naarschool")) naarSchool(p);
    if (doe("herbouw")) {
        zeg("§6[School] §fDe school wordt hier opnieuw gebouwd...");
        bouwSchool(p.location);
    }
    if (doe("race")) startSpeedrun(p);
    if (doe("scores")) {
        zeg("§6[School] §fSnelste tijden:");
        for (const r of scoreRegels()) zeg("§f  " + r);
    }
    if (doe("test")) zelftest(p);
}

// ============================================================
//  ZELFTEST
// ============================================================
function zelftest(p) {
    zeg("§6[Test] §fSpeedrun School versie " + VERSIE + " draait (bouwtekening " + bouwVersie + "/" + BOUW_VERSIE + ").");
    zeg("§fSchool gebouwd: " + (klaar ? "§aja" : "§cnee") + "§f, bezig: " + (bezig ? "ja" : "nee"));
    if (plek) zeg("§fPlek van de school: " + plek.x + " " + plek.y + " " + plek.z);
    try {
        new ItemStack(LESBOEK, 1);
        zeg("§fLesboek-item: §aok");
    } catch (e) {
        zeg("§fLesboek-item: §cniet gevonden §7(gedragspakket staat misschien niet aan)");
    }
    const meesters = overworld().getEntities({ type: MEESTER });
    zeg("§fMeesters in de school: " + meesters.length + " van de 7");
    if (P && meesters.length === 0) {
        const n = zetMeestersNeer();
        zeg("§f  ... opnieuw neergezet: " + n);
    }
    zeg("§fSpeedrun bezig: " + (loopt(p) ? "ja, " + klok(runTikken(p) / 20) : "nee") + ", opgeslagen tijden: " + tijden.length);
    if (P) {
        let tonnen = 0;
        for (const k of P.kluis) {
            try {
                const b = overworld().getBlock(k);
                if (b && b.getComponent("minecraft:inventory")) tonnen++;
            } catch (e) { /* niet geladen */ }
        }
        zeg("§fKluisje: " + tonnen + " van de 2 tonnen gevonden");
        const ok = schrijfBord(overworld(), P.recordBord, ["§eTEST", "het bord werkt", "", ""]);
        zeg("§fSchrijven op een bord: " + (ok ? "§aok" : "§cmislukt"));
        system.runTimeout(() => { schrijfScores(); }, 60);
    }
    const f = bouwFout();
    if (f) zeg("§8laatste foutmelding: " + f);
}

// ============================================================
//  GEBEURTENISSEN
// ============================================================
world.afterEvents.playerSpawn.subscribe((ev) => {
    const p = ev.player;
    if (!laadKlaar) { laad(); laadKlaar = true; }
    if (!klaar && !bezig && ev.initialSpawn) {
        // Eerste keer in deze wereld: hup, de school erbij.
        zeg("§6[School] §fDe bouwvakkers zijn begonnen... blijf even staan!");
        system.runTimeout(() => { bouwSchool(p.location); }, 40);
        return;
    }
    if (klaar && !bezig && ev.initialSpawn && bouwVersie < BOUW_VERSIE) {
        // Een school van een oudere versie: op dezelfde plek verbouwen.
        zeg("§6[School] §fDe school wordt verbouwd: vijf bedden, meesters in elk lokaal en een nieuwe speedrun-start!");
        zeg("§7(De kisten in de school worden opnieuw gevuld. Blijf even staan.)");
        system.runTimeout(() => { bouwSchool(plek); }, 60);
        return;
    }
    if (!klaar) return;
    system.runTimeout(() => {
        geefLesboek(p);
        if (loopt(p)) {
            if (ev.initialSpawn) p.sendMessage("§6[School] §fJe speedrun loopt nog: " + klok(runTikken(p) / 20) + ". Succes!");
            else p.sendMessage("§6[School] §fAu! De klok loopt gewoon door. Ga snel verder!");
            return;
        }
        if (!ev.initialSpawn) return;
        try { p.teleport(P.plein, { dimension: overworld() }); } catch (e) { /* niet erg */ }
    }, 20);
});

world.afterEvents.itemUse.subscribe((ev) => {
    const p = ev.source;
    if (!p || p.typeId !== "minecraft:player") return;
    if (!ev.itemStack || ev.itemStack.typeId !== LESBOEK) return;
    system.run(() => { menu(p); });
});

// De knop in de arena start de speedrun.
world.afterEvents.playerInteractWithBlock.subscribe((ev) => {
    if (!P || !ev.block) return;
    const b = ev.block;
    if (b.x === P.knop.x && b.y === P.knop.y && b.z === P.knop.z && b.dimension.id === "minecraft:overworld") {
        system.run(() => { startSpeedrun(ev.player); });
    }
});

// Tik op een meester (op een tablet kan dat ook een "slag" zijn).
world.afterEvents.playerInteractWithEntity.subscribe((ev) => {
    if (!ev.target || ev.target.typeId !== MEESTER) return;
    system.run(() => { meesterPraat(ev.player, ev.target); });
});

world.afterEvents.entityHitEntity.subscribe((ev) => {
    const p = ev.damagingEntity;
    if (!p || p.typeId !== "minecraft:player") return;
    if (!ev.hitEntity || ev.hitEntity.typeId !== MEESTER) return;
    system.run(() => { meesterPraat(p, ev.hitEntity); });
});

world.afterEvents.entityDie.subscribe((ev) => {
    const e = ev.deadEntity;
    if (!e) return;
    if (e.typeId === DRAAK) {
        let inEnd = false;
        let oefen = false;
        try {
            inEnd = e.dimension.id === "minecraft:the_end";
            oefen = e.hasTag(OEFENDRAAK_TAG);
        } catch (err) { /* niet erg */ }
        system.run(() => {
            if (oefen) {
                for (const naam of oefenaars) {
                    const p = vindSpeler(naam);
                    if (p) p.sendMessage("§5[Arena] §fGoed geoefend! Nu de echte: start een speedrun met je lesboek.");
                }
                oefenaars.clear();
                return;
            }
            if (!inEnd) return;
            // De echte draak in de End: iedereen met een lopende speedrun die in de End is, is klaar.
            for (const p of world.getAllPlayers()) {
                if (loopt(p) && p.dimension.id === "minecraft:the_end") speedrunGehaald(p);
            }
        });
        return;
    }
    if (e.typeId === "minecraft:player" && oefenaars.has(e.name)) {
        const naam = e.name;
        system.run(() => { stopOefenen(naam, naam + " ging eraan bij het oefenen. Probeer het nog eens!"); });
    }
});

world.afterEvents.playerLeave.subscribe((ev) => {
    if (oefenaars.has(ev.playerName)) stopOefenen(ev.playerName, "");
    aftellers.delete(ev.playerName);
});

system.run(() => {
    laad();
    laadKlaar = true;
    if (klaar) schrijfScores();
});
