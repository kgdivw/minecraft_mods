import { world, system, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { bouw, plekken, tikGebieden, schrijfBord, bouwFout } from "./school.js";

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
//    SLAAPKAMER      jouw bed, een kist met eten en het
//                    scorebord met je snelste tijden
//    ARENA           hier vecht je tegen de Ender Draak, en
//                    de klok loopt mee
//
//  In je rugzak zit een LESBOEK. Tik erop voor het menu.
//
//  Commando's:
//    /function school         breng me naar school
//    /function school_race    start meteen een drakenrace
//    /function school_scores  de snelste tijden in de chat
//    /function school_bouw    bouw de school hier opnieuw
//    /function school_test    zelftest (werkt alles?)
// ============================================================

const VERSIE = "1";
const LESBOEK = "school:lesboek";
const DRAAK = "minecraft:ender_dragon";
const DRAAKTAG = "schooldraak";
const BEWAAR_PLEK = "school:plek";
const BEWAAR_TIJDEN = "school:tijden";
const MAX_SCORES = 5;

let plek = null;        // de oorsprong van de school {x,y,z}
let P = null;           // alle belangrijke plekken in de school
let bezig = false;      // staat de bouw aan?
let klaar = false;      // staat de school er?
let tijden = [];        // [{naam, sec}, ...] van snel naar langzaam
let laadKlaar = false;  // is de opslag al ingelezen?
const races = new Map();  // spelernaam -> starttik

function overworld() { return world.getDimension("overworld"); }

function zeg(tekst) { world.sendMessage(tekst); }

function klok(sec) {
    const m = Math.floor(sec / 60);
    const s = sec - m * 60;
    return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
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
}

function bewaar() {
    try {
        if (plek) world.setDynamicProperty(BEWAAR_PLEK, JSON.stringify(plek));
        world.setDynamicProperty(BEWAAR_TIJDEN, JSON.stringify(tijden));
    } catch (e) { /* niet erg */ }
}

// ============================================================
//  DE SCHOOL NEERZETTEN
// ============================================================
function bouwSchool(speler) {
    if (bezig) return;
    bezig = true;
    klaar = false;
    const l = speler.location;
    plek = { x: Math.floor(l.x), y: Math.floor(l.y), z: Math.floor(l.z) };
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

    zeg("§6[School] §fDe bouwvakkers zijn begonnen... blijf even staan!");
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
                bewaar();
                afmaken(fouten, totaal);
            });
    }, 40);
}

function afmaken(fouten, totaal) {
    const dim = overworld();
    try { world.setDefaultSpawnLocation({ x: Math.floor(P.plein.x), y: P.plein.y, z: Math.floor(P.plein.z) }); } catch (e) { /* niet erg */ }
    schrijfScores();
    for (const p of world.getAllPlayers()) {
        try {
            p.teleport(P.plein, { dimension: dim });
            geefLesboek(p);
            p.onScreenDisplay.setTitle("§6SPEEDRUN SCHOOL", { subtitle: "§floop naar binnen!", fadeInDuration: 10, stayDuration: 70, fadeOutDuration: 20 });
        } catch (e) { /* niet erg */ }
    }
    zeg("§6[School] §fDe school staat! §7(" + totaal + " bouwstappen"
        + (fouten > 0 ? ", " + fouten + " mislukt" : "") + ")");
    zeg("§7Tik op je §6lesboek§7 voor het menu, of typ §f/function school§7 om terug te komen.");
    if (fouten > 0) zeg("§8laatste foutmelding: " + bouwFout());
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
    const form = new ActionFormData()
        .title("Speedrun School")
        .body("Wat wil je doen?")
        .button("Breng me naar school\n§7naar het voorplein")
        .button("Start de drakenrace\n§7de klok gaat lopen")
        .button("Snelste tijden\n§7het scorebord")
        .button("Het drakenplan\n§7de 12 stappen")
        .button("Waar is welk lokaal?\n§7de plattegrond");
    toon(form, p, (r) => {
        if (r.canceled || r.selection === undefined) return;
        if (r.selection === 0) naarSchool(p);
        else if (r.selection === 1) startRace(p);
        else if (r.selection === 2) toonScores(p);
        else if (r.selection === 3) toonPlan(p);
        else if (r.selection === 4) toonKaart(p);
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
    tekstForm(p, "Het drakenplan",
        "§l1.§r Hak 3 bomen om -> houten pikhouweel, bijl en zwaard\n" +
        "§l2.§r Hak 20 steen -> stenen gereedschap + oven\n" +
        "§l3.§r Sla koeien en varkens en bak het vlees\n" +
        "§l4.§r Zoek 8 ijzer -> emmer en harnas\n" +
        "§l5.§r Water op lava = obsidiaan (of zoek een ruine-portaal)\n" +
        "§l6.§r 10 obsidiaan = portaal naar de Nether\n" +
        "§l7.§r Zoek het nether-fort\n" +
        "§l8.§r Versla 7 blazes voor blaze poeder\n" +
        "§l9.§r Ruil goud met piglins voor 16 ender parels\n" +
        "§l10.§r Parel + poeder = oog van ender. Gooien en volgen!\n" +
        "§l11.§r Graaf naar de stronghold en vul alle 12 de ogen\n" +
        "§l12.§r Schiet de 10 kristallen stuk en sla de kop van de draak");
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
        "  achter: SLAAPKAMER (je bed, eten en het scorebord)\n\n" +
        "§5HELEMAAL ACHTERAAN:§r de drakenarena. Tik daar op de knop en de race begint.");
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
        "Ender Draak verslagen in de arena:\n\n" + scoreRegels().join("\n") +
        "\n\n§7Deze lijst staat ook op het bord naast je bed.");
}

function naarSchool(p) {
    if (!klaar || !P) {
        p.sendMessage("§6[School] §fDe school staat er nog niet. Typ §f/function school_bouw§f waar je hem wilt hebben.");
        return;
    }
    try {
        p.teleport(P.plein, { dimension: overworld() });
        geefLesboek(p);
    } catch (e) { p.sendMessage("§cHet teleporteren lukte niet: " + e); }
}

// ============================================================
//  HET SCOREBORD NAAST JE BED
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
        ? ["§eRECORD", "§l" + klok(beste.sec), "§8" + beste.naam.substring(0, 14), "kun jij het sneller?"]
        : ["§eRECORD", "§8nog niemand", "", "wees de eerste!"]);
}

function nieuweTijd(naam, sec) {
    tijden.push({ naam: naam, sec: Math.round(sec * 10) / 10 });
    tijden.sort((a, b) => a.sec - b.sec);
    if (tijden.length > MAX_SCORES) tijden = tijden.slice(0, MAX_SCORES);
    bewaar();
    schrijfScores();
    return tijden.findIndex((t) => t.naam === naam && Math.abs(t.sec - Math.round(sec * 10) / 10) < 0.05);
}

// ============================================================
//  DE DRAKENRACE
// ============================================================
const UITRUSTING = [
    ["minecraft:diamond_sword", 1],
    ["minecraft:bow", 1],
    ["minecraft:arrow", 64],
    ["minecraft:cooked_beef", 16],
    ["minecraft:golden_apple", 4],
    ["minecraft:water_bucket", 1]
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
            // Draag je al iets? Dan laten we dat lekker zitten: anders gooit
            // setEquipment jouw eigen harnas weg.
            if (uitrust.getEquipment(h[0])) continue;
            uitrust.setEquipment(h[0], new ItemStack(h[1], 1));
        }
    } catch (e) { /* niet erg */ }
}

function ruimDrakenOp() {
    for (const d of overworld().getEntities({ type: DRAAK })) {
        try { d.remove(); } catch (e) { /* niet erg */ }
    }
}

const laatsteStart = new Map();

function startRace(p) {
    if (!klaar || !P) {
        p.sendMessage("§6[School] §fDe school staat er nog niet.");
        return;
    }
    // Een klik op de knop kan twee keer binnenkomen; dan niet twee races starten.
    const vorige = laatsteStart.get(p.name) || -1000;
    if (system.currentTick - vorige < 60) return;
    laatsteStart.set(p.name, system.currentTick);
    ruimDrakenOp();
    races.delete(p.name);
    try {
        p.teleport(P.arenaIn, { dimension: overworld() });
    } catch (e) { /* niet erg */ }
    geefUitrusting(p);
    p.sendMessage("§5[Arena] §fKlaarmaken... de draak komt eraan!");
    aftellen(p, 3);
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
    const dim = overworld();
    let draak = null;
    try {
        draak = dim.spawnEntity(DRAAK, P.draakPlek);
    } catch (e) {
        try {
            dim.runCommand("summon ender_dragon " + Math.floor(P.draakPlek.x) + " "
                + Math.floor(P.draakPlek.y) + " " + Math.floor(P.draakPlek.z));
            const lijst = dim.getEntities({ type: DRAAK });
            draak = lijst.length > 0 ? lijst[0] : null;
        } catch (e2) {
            p.sendMessage("§cDe draak wilde niet komen: " + e2);
            return;
        }
    }
    if (draak) {
        try {
            draak.addTag(DRAAKTAG);
            draak.nameTag = "§5Ender Draak";
        } catch (e) { /* niet erg */ }
    }
    races.set(p.name, system.currentTick);
    try {
        p.onScreenDisplay.setTitle("§a§lGO!", { subtitle: "§fversla de draak!", fadeInDuration: 0, stayDuration: 20, fadeOutDuration: 10 });
        p.playSound("random.anvil_use");
    } catch (e) { /* niet erg */ }
    zeg("§5[Arena] §f" + p.name + " begint aan de drakenrace!");
}

function stopRace(naam, reden) {
    if (!races.has(naam)) return;
    races.delete(naam);
    if (reden) zeg("§5[Arena] §f" + reden);
    ruimDrakenOp();
}

function draakVerslagen() {
    if (races.size === 0) return;
    const nu = system.currentTick;
    for (const [naam, start] of races) {
        const sec = (nu - start) / 20;
        const plaats = nieuweTijd(naam, sec);
        const speler = world.getAllPlayers().find((p) => p.name === naam);
        if (speler) {
            try {
                speler.onScreenDisplay.setTitle("§a§lKLAAR!", { subtitle: "§f" + klok(sec), fadeInDuration: 0, stayDuration: 80, fadeOutDuration: 20 });
                speler.playSound("random.levelup");
            } catch (e) { /* niet erg */ }
        }
        zeg("§6[School] §f" + naam + " versloeg de Ender Draak in §e" + klok(sec) + "§f!");
        if (plaats === 0) zeg("§e§lNIEUW RECORD! §rHet staat op het bord naast je bed.");
        else if (plaats > 0) zeg("§7Dat is plek " + (plaats + 1) + " op het scorebord.");
    }
    races.clear();
}

/** De draak hoort in de arena te blijven, niet door de school te beuken. */
function houdDraakBinnen() {
    if (!P) return;
    const d = P.arenaDoos;
    for (const draak of overworld().getEntities({ type: DRAAK })) {
        const l = draak.location;
        if (l.x < d.x1 || l.x > d.x2 || l.z < d.z1 || l.z > d.z2 || l.y < d.y1 || l.y > d.y2) {
            try { draak.teleport(P.draakPlek); } catch (e) { /* niet erg */ }
        }
    }
}

// ============================================================
//  DE KLOK EN DE COMMANDO'S
// ============================================================
system.runInterval(() => {
    if (races.size > 0) {
        houdDraakBinnen();
        const nu = system.currentTick;
        for (const [naam, start] of races) {
            const speler = world.getAllPlayers().find((p) => p.name === naam);
            if (!speler) continue;
            try { speler.onScreenDisplay.setActionBar("§e⏱ " + klok((nu - start) / 20)); } catch (e) { /* niet erg */ }
        }
    }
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
    if (doe("herbouw")) bouwSchool(p);
    if (doe("race")) startRace(p);
    if (doe("scores")) {
        zeg("§6[School] §fSnelste tijden:");
        for (const r of scoreRegels()) zeg("§f  " + r);
    }
    if (doe("test")) zelftest(p);
}

// ============================================================
//  ZELFTEST
//  Handig als er iets niet lijkt te werken: dit zegt precies
//  wat er wel en niet staat.
// ============================================================
function zelftest(p) {
    zeg("§6[Test] §fSpeedrun School versie " + VERSIE + " draait.");
    zeg("§fSchool gebouwd: " + (klaar ? "§aja" : "§cnee") + "§f, bezig: " + (bezig ? "ja" : "nee"));
    if (plek) zeg("§fPlek van de school: " + plek.x + " " + plek.y + " " + plek.z);
    try {
        const b = new ItemStack(LESBOEK, 1);
        zeg("§fLesboek-item: §aok§f (" + b.typeId + ")");
    } catch (e) {
        zeg("§fLesboek-item: §cniet gevonden §7(gedragspakket staat misschien niet aan)");
    }
    zeg("§fDraken in de wereld: " + overworld().getEntities({ type: DRAAK }).length);
    zeg("§fRaces bezig: " + races.size + ", opgeslagen tijden: " + tijden.length);
    if (P) {
        const ok = schrijfBord(overworld(), P.recordBord, ["§eTEST", "het bord werkt", "", ""]);
        zeg("§fSchrijven op een bord: " + (ok ? "§aok" : "§cmislukt §7(sta je wel in de buurt?)"));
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
        system.runTimeout(() => { bouwSchool(p); }, 40);
        return;
    }
    if (klaar) {
        system.runTimeout(() => {
            geefLesboek(p);
            if (!ev.initialSpawn) return;
            try { p.teleport(P.plein, { dimension: overworld() }); } catch (e) { /* niet erg */ }
        }, 20);
    }
});

world.afterEvents.itemUse.subscribe((ev) => {
    const p = ev.source;
    if (!p || p.typeId !== "minecraft:player") return;
    if (!ev.itemStack || ev.itemStack.typeId !== LESBOEK) return;
    system.run(() => { menu(p); });
});

// De knop in de arena start de race.
world.afterEvents.playerInteractWithBlock.subscribe((ev) => {
    if (!P || !ev.block) return;
    const b = ev.block;
    if (b.x === P.knop.x && b.y === P.knop.y && b.z === P.knop.z) {
        system.run(() => { startRace(ev.player); });
    }
});

world.afterEvents.entityDie.subscribe((ev) => {
    const e = ev.deadEntity;
    if (!e) return;
    if (e.typeId === DRAAK) {
        system.run(() => { draakVerslagen(); });
        return;
    }
    if (e.typeId === "minecraft:player" && races.has(e.name)) {
        system.run(() => {
            stopRace(e.name, e.name + " ging eraan. De draak is weg, probeer het nog eens!");
        });
    }
});

world.afterEvents.playerLeave.subscribe((ev) => {
    if (races.has(ev.playerName)) stopRace(ev.playerName, "");
});

system.run(() => {
    laad();
    laadKlaar = true;
    if (klaar) schrijfScores();
});
