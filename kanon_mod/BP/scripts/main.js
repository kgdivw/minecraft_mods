import { world, system, ItemStack } from "@minecraft/server";

// ============================================================
//  KANON MOD
//
//  1. Zet een KANON neer (klik met het kanon-item).
//  2. Tik op het kanon (of gebruik een BOM vlak ernaast):
//     de bom gaat erin.
//  3. Er komen groene LIJNTJES uit het kanon. Die laten zien
//     waar de bom gaat landen. Kijk ergens anders heen en het
//     kanon draait mee, en de lijntjes ook.
//  4. Druk op de LANCEERKNOP (rode knop in je hand) en de bom
//     vliegt precies over de lijntjes. BOEM!
//
//  Sluipen + lanceerknop = kracht wisselen (zacht/normaal/ver).
//  Sluipen + kanon slaan = kanon oppakken.
//  Nieuwe spullen: /function kanon
// ============================================================

const KANON = "kanon:kanon";
const KANON_ITEM = "kanon:kanon";
const BOM_ITEM = "kanon:bom";
const BOM_VLIEG = "kanon:bom_vlieg";
const KNOP = "kanon:lanceerknop";
const DIMENSIES = ["overworld", "nether", "the_end"];

// Natuurkunde van de bom (blokken per tik). De lijntjes en de echte
// vlucht gebruiken PRECIES dezelfde som, dus de bom volgt de lijntjes.
const ZWAARTEKRACHT = 0.05;
const KRACHTEN = [
    { naam: "§azacht", snelheid: 1.1 },
    { naam: "§enormaal", snelheid: 1.7 },
    { naam: "§cHEEL VER", snelheid: 2.4 }
];
const STANDAARD_KRACHT = 1;
const MAX_VLIEGTIJD = 240;      // tikken (12 seconden)
const ONTPLOFFING = 4;          // net zo groot als TNT
const RICHT_AFSTAND = 10;       // zo dichtbij moet je staan om te mikken
const LOOP_HOOGTE = 0.625;      // draaipunt van de loop boven de grond
const LOOP_LENGTE = 1.5;        // van draaipunt tot de mond van de loop

const schutters = new Map();    // kanon.id -> speler.id (wie het kanon laadde)
const richting = new Map();     // kanon.id -> { yaw, hoek }
const kracht = new Map();       // speler.id -> index in KRACHTEN
const vluchten = [];            // bommen in de lucht
const laatsteKlik = new Map();  // speler.id -> tik (tegen dubbele klikken)

// ------------------------------------------------------------
//  Hulpjes
// ------------------------------------------------------------
function zeg(speler, tekst) {
    try { speler.sendMessage(tekst); } catch (e) { }
}

function balk(speler, tekst) {
    try { speler.onScreenDisplay.setActionBar(tekst); } catch (e) { }
}

function geluid(dim, naam, plek, volume, toon) {
    try { dim.playSound(naam, plek, { volume: volume, pitch: toon }); } catch (e) { }
}

function deeltje(dim, naam, plek) {
    try { dim.spawnParticle(naam, plek); } catch (e) { }
}

function afstand(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function klem(w, min, max) {
    return Math.max(min, Math.min(max, w));
}

function isCreatief(speler) {
    try { return speler.getGameMode() === "Creative"; } catch (e) { return false; }
}

function teSnel(speler) {
    const nu = system.currentTick;
    const vorige = laatsteKlik.get(speler.id);
    if (vorige !== undefined && nu - vorige < 6) return true;
    laatsteKlik.set(speler.id, nu);
    return false;
}

function inventaris(speler) {
    try { return speler.getComponent("minecraft:inventory").container; } catch (e) { return undefined; }
}

function geef(speler, id, aantal) {
    const stapel = new ItemStack(id, aantal);
    const inv = inventaris(speler);
    let rest = stapel;
    try { if (inv) rest = inv.addItem(stapel); } catch (e) { rest = stapel; }
    if (rest) {
        try { speler.dimension.spawnItem(rest, speler.location); } catch (e) { }
    }
}

function heeftItem(speler, id) {
    const inv = inventaris(speler);
    if (!inv) return false;
    for (let i = 0; i < inv.size; i++) {
        const it = inv.getItem(i);
        if (it && it.typeId === id) return true;
    }
    return false;
}

// Haalt 1 item weg: eerst uit je hand, anders ergens uit je rugzak.
function pakEen(speler, id) {
    if (isCreatief(speler)) return true;
    const inv = inventaris(speler);
    if (!inv) return false;
    const volgorde = [speler.selectedSlotIndex];
    for (let i = 0; i < inv.size; i++) if (i !== speler.selectedSlotIndex) volgorde.push(i);
    for (const i of volgorde) {
        const it = inv.getItem(i);
        if (it && it.typeId === id) {
            if (it.amount > 1) {
                it.amount = it.amount - 1;
                inv.setItem(i, it);
            } else {
                inv.setItem(i, undefined);
            }
            return true;
        }
    }
    return false;
}

function isGeladen(kanon) {
    try { return kanon.getProperty("kanon:geladen") === true; } catch (e) { return false; }
}

function zetGeladen(kanon, aan) {
    try { kanon.setProperty("kanon:geladen", aan); } catch (e) { }
}

function alleKanonnen(dim) {
    try { return dim.getEntities({ type: KANON }); } catch (e) { return []; }
}

function dichtsteKanon(speler, maxAfstand, filter) {
    let beste;
    let besteAfstand = maxAfstand;
    for (const k of alleKanonnen(speler.dimension)) {
        if (filter && !filter(k)) continue;
        const a = afstand(k.location, speler.location);
        if (a <= besteAfstand) {
            beste = k;
            besteAfstand = a;
        }
    }
    return beste;
}

// ------------------------------------------------------------
//  De natuurkunde: waar gaat de bom heen?
// ------------------------------------------------------------
function kijkRichting(yaw, hoek) {
    const y = yaw * Math.PI / 180;
    const h = hoek * Math.PI / 180;
    return { x: -Math.sin(y) * Math.cos(h), y: Math.sin(h), z: Math.cos(y) * Math.cos(h) };
}

function mondVanDeLoop(kanon, yaw, hoek) {
    const r = kijkRichting(yaw, hoek);
    const p = kanon.location;
    return {
        x: p.x + r.x * LOOP_LENGTE,
        y: p.y + LOOP_HOOGTE + r.y * LOOP_LENGTE,
        z: p.z + r.z * LOOP_LENGTE
    };
}

function beginSnelheid(speler, yaw, hoek) {
    const r = kijkRichting(yaw, hoek);
    const k = kracht.has(speler.id) ? kracht.get(speler.id) : STANDAARD_KRACHT;
    const s = KRACHTEN[k].snelheid;
    return { x: r.x * s, y: r.y * s, z: r.z * s };
}

// 0 = lucht/water, 1 = raak (een blok), 2 = weet ik niet (stuk wereld niet geladen)
function watIsHier(dim, p) {
    if (p.y < -64) return 1;
    if (p.y > 318) return 0;
    let blok;
    try {
        blok = dim.getBlock({ x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z) });
    } catch (e) {
        return 2;
    }
    if (!blok) return 2;
    if (blok.isAir || blok.isLiquid) return 0;
    return 1;
}

// Eén tik vliegen. Kleine stapjes, zodat de bom niet door een muur heen vliegt.
function vliegEenTik(dim, pos, vel) {
    const lengte = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
    const stapjes = Math.max(1, Math.ceil(lengte / 0.3));
    let vorige = pos;
    for (let i = 1; i <= stapjes; i++) {
        const p = {
            x: pos.x + vel.x * i / stapjes,
            y: pos.y + vel.y * i / stapjes,
            z: pos.z + vel.z * i / stapjes
        };
        const wat = watIsHier(dim, p);
        if (wat === 1) return { raak: vorige };
        if (wat === 2) return { kwijt: true };
        vorige = p;
    }
    return {
        pos: { x: pos.x + vel.x, y: pos.y + vel.y, z: pos.z + vel.z },
        vel: { x: vel.x, y: vel.y - ZWAARTEKRACHT, z: vel.z }
    };
}

// De hele vlucht vooruit uitrekenen (voor de lijntjes).
function voorspel(dim, start, vel) {
    const punten = [start];
    let pos = start;
    let v = vel;
    for (let t = 0; t < MAX_VLIEGTIJD; t++) {
        const r = vliegEenTik(dim, pos, v);
        if (r.raak) return { punten: punten, landing: r.raak };
        if (r.kwijt) return { punten: punten, landing: undefined };
        pos = r.pos;
        v = r.vel;
        punten.push(pos);
    }
    return { punten: punten, landing: pos };
}

// ------------------------------------------------------------
//  Mikken: het kanon draait mee met waar jij kijkt
// ------------------------------------------------------------
function wieRicht(kanon) {
    const id = schutters.get(kanon.id);
    let dichtste;
    let dichtsteAfstand = RICHT_AFSTAND;
    for (const p of world.getAllPlayers()) {
        if (p.dimension.id !== kanon.dimension.id) continue;
        const a = afstand(p.location, kanon.location);
        if (p.id === id && a <= RICHT_AFSTAND + 6) return p;
        if (a <= dichtsteAfstand) {
            dichtste = p;
            dichtsteAfstand = a;
        }
    }
    return dichtste;
}

function richt(kanon, speler) {
    const rot = speler.getRotation();
    const yaw = rot.y;
    const hoek = klem(-rot.x, -10, 80);
    const oud = richting.get(kanon.id);
    if (!oud || Math.abs(oud.yaw - yaw) > 1) {
        try { kanon.teleport(kanon.location, { rotation: { x: 0, y: yaw } }); } catch (e) { }
    }
    if (!oud || Math.abs(oud.hoek - hoek) > 0.5) {
        try { kanon.setProperty("kanon:hoek", hoek); } catch (e) { }
    }
    const nieuw = { yaw: yaw, hoek: hoek };
    richting.set(kanon.id, nieuw);
    return nieuw;
}

function tekenLijntjes(kanon, speler, r) {
    const dim = kanon.dimension;
    const start = mondVanDeLoop(kanon, r.yaw, r.hoek);
    const uitkomst = voorspel(dim, start, beginSnelheid(speler, r.yaw, r.hoek));
    // Een stip om de 0,8 blok langs de baan.
    let nogTeGaan = 0;
    let stippen = 0;
    for (let i = 1; i < uitkomst.punten.length && stippen < 160; i++) {
        const a = uitkomst.punten[i - 1];
        const b = uitkomst.punten[i];
        const stuk = afstand(a, b);
        let t = nogTeGaan;
        while (t < stuk && stippen < 160) {
            const f = t / stuk;
            deeltje(dim, "minecraft:villager_happy", {
                x: a.x + (b.x - a.x) * f,
                y: a.y + (b.y - a.y) * f,
                z: a.z + (b.z - a.z) * f
            });
            stippen++;
            t += 0.8;
        }
        nogTeGaan = t - stuk;
    }
    // Een vurig rondje waar de bom landt.
    if (uitkomst.landing) {
        const l = uitkomst.landing;
        for (let i = 0; i < 12; i++) {
            const h = i / 12 * Math.PI * 2;
            deeltje(dim, "minecraft:basic_flame_particle", {
                x: l.x + Math.cos(h) * 1.5,
                y: l.y + 0.2,
                z: l.z + Math.sin(h) * 1.5
            });
        }
        deeltje(dim, "minecraft:basic_flame_particle", { x: l.x, y: l.y + 0.3, z: l.z });
    }
}

// ------------------------------------------------------------
//  Laden, lanceren en ontploffen
// ------------------------------------------------------------
function laad(kanon, speler) {
    if (isGeladen(kanon)) {
        zeg(speler, "§eHet kanon is al geladen! Druk op de §cLANCEERKNOP§e.");
        return;
    }
    if (!pakEen(speler, BOM_ITEM)) {
        zeg(speler, "§cJe hebt geen bommen! §fMaak ze van 1 buskruit + 1 ijzer (je krijgt er 4).");
        return;
    }
    zetGeladen(kanon, true);
    schutters.set(kanon.id, speler.id);
    richting.delete(kanon.id);
    geluid(kanon.dimension, "random.click", kanon.location, 1, 0.6);
    if (!heeftItem(speler, KNOP)) geef(speler, KNOP, 1);
    zeg(speler, "§aBom zit erin! §fDe §agroene lijntjes§f laten zien waar hij landt. " +
        "Kijk waar je heen wilt schieten en druk op de §cLANCEERKNOP§f!");
}

function lanceer(kanon, speler) {
    const dim = kanon.dimension;
    const r = richt(kanon, speler);
    const start = mondVanDeLoop(kanon, r.yaw, r.hoek);
    const vel = beginSnelheid(speler, r.yaw, r.hoek);
    zetGeladen(kanon, false);

    let bom;
    try {
        bom = dim.spawnEntity(BOM_VLIEG, start);
    } catch (e) {
        bom = undefined;  // geen model? De bom vliegt dan als vuurstreep.
    }
    let bomId;
    try { bomId = bom ? bom.id : undefined; } catch (e) { bomId = undefined; }
    vluchten.push({ bom: bom, bomId: bomId, dim: dim, pos: start, vel: vel, tik: 0, schutter: speler.id });

    geluid(dim, "random.explode", start, 0.7, 1.6);
    for (let i = 0; i < 8; i++) {
        deeltje(dim, "minecraft:basic_flame_particle", {
            x: start.x + (Math.random() - 0.5) * 0.6,
            y: start.y + (Math.random() - 0.5) * 0.6,
            z: start.z + (Math.random() - 0.5) * 0.6
        });
    }
    balk(speler, "§c§lBOEM! §r§fDaar gaat ie!");
}

function ontplof(vlucht, plek) {
    try { if (vlucht.bom && vlucht.bom.isValid) vlucht.bom.remove(); } catch (e) { }
    try {
        vlucht.dim.createExplosion(plek, ONTPLOFFING, {
            breaksBlocks: true,
            causesFire: false,
            allowUnderwater: true
        });
    } catch (e) {
        // Lukt de ontploffing niet (stuk wereld niet geladen)? Dan alleen vuurwerk.
        deeltje(vlucht.dim, "minecraft:basic_flame_particle", plek);
    }
}

function vliegAlleBommen() {
    for (let i = vluchten.length - 1; i >= 0; i--) {
        const v = vluchten[i];
        const r = vliegEenTik(v.dim, v.pos, v.vel);
        v.tik++;
        if (r.kwijt) {
            try { if (v.bom && v.bom.isValid) v.bom.remove(); } catch (e) { }
            vluchten.splice(i, 1);
            continue;
        }
        if (r.raak) {
            ontplof(v, r.raak);
            vluchten.splice(i, 1);
            continue;
        }
        v.pos = r.pos;
        v.vel = r.vel;

        // Raakt hij een mob of een andere speler? Ook BOEM.
        if (v.tik > 3) {
            let geraakt = false;
            try {
                for (const e of v.dim.getEntities({ location: v.pos, maxDistance: 1.4 })) {
                    if (e.typeId === KANON || e.typeId === BOM_VLIEG || e.typeId === "minecraft:item") continue;
                    if (e.id === v.schutter) continue;
                    geraakt = true;
                    break;
                }
            } catch (e) { }
            if (geraakt) {
                ontplof(v, v.pos);
                vluchten.splice(i, 1);
                continue;
            }
        }
        if (v.tik > MAX_VLIEGTIJD) {
            ontplof(v, v.pos);
            vluchten.splice(i, 1);
            continue;
        }
        try { if (v.bom && v.bom.isValid) v.bom.teleport(v.pos); } catch (e) { }
        deeltje(v.dim, "minecraft:basic_flame_particle", v.pos);  // vuurstaartje
    }
}

// Bommen die nog in de lucht hingen toen de wereld werd afgesloten, opruimen.
function ruimOp() {
    const actief = new Set();
    for (const v of vluchten) if (v.bomId) actief.add(v.bomId);
    for (const naam of DIMENSIES) {
        try {
            for (const e of world.getDimension(naam).getEntities({ type: BOM_VLIEG })) {
                if (!actief.has(e.id)) e.remove();
            }
        } catch (e) { }
    }
}

// ------------------------------------------------------------
//  Kanon neerzetten en oppakken
// ------------------------------------------------------------
function zetKanonNeer(speler) {
    const rot = speler.getRotation();
    const r = kijkRichting(rot.y, 0);
    const plek = {
        x: speler.location.x + r.x * 2,
        y: speler.location.y,
        z: speler.location.z + r.z * 2
    };
    let kanon;
    try {
        kanon = speler.dimension.spawnEntity(KANON, plek);
    } catch (e) {
        zeg(speler, "§cHet kanon kon niet verschijnen. Staat het Kanon Mod gedragspakket aan?");
        return;
    }
    try { kanon.teleport(plek, { rotation: { x: 0, y: rot.y } }); } catch (e) { }
    pakEen(speler, KANON_ITEM);
    geluid(speler.dimension, "random.anvil_land", plek, 0.5, 1.2);
    zeg(speler, "§aKanon staat klaar! §fKlik erop met een §ebom§f om hem te laden.");
}

function pakKanonOp(kanon, speler) {
    const geladen = isGeladen(kanon);
    schutters.delete(kanon.id);
    richting.delete(kanon.id);
    try { kanon.remove(); } catch (e) { return; }
    if (!isCreatief(speler)) geef(speler, KANON_ITEM, 1);
    if (geladen) geef(speler, BOM_ITEM, 1);
    zeg(speler, "§eKanon opgepakt.");
}

// ------------------------------------------------------------
//  De lanceerknop
// ------------------------------------------------------------
function drukOpKnop(speler) {
    if (speler.isSneaking) {
        const oud = kracht.has(speler.id) ? kracht.get(speler.id) : STANDAARD_KRACHT;
        const nieuw = (oud + 1) % KRACHTEN.length;
        kracht.set(speler.id, nieuw);
        balk(speler, "§fKracht: " + KRACHTEN[nieuw].naam);
        geluid(speler.dimension, "random.click", speler.location, 1, 1.4);
        return;
    }
    // Eerst het kanon dat JIJ geladen hebt, anders het dichtstbijzijnde geladen kanon.
    let kanon = dichtsteKanon(speler, RICHT_AFSTAND + 6,
        (k) => isGeladen(k) && schutters.get(k.id) === speler.id);
    if (!kanon) kanon = dichtsteKanon(speler, RICHT_AFSTAND, (k) => isGeladen(k));
    if (kanon) {
        lanceer(kanon, speler);
        return;
    }
    if (dichtsteKanon(speler, RICHT_AFSTAND)) {
        zeg(speler, "§eEr zit nog geen bom in! §fKlik met een bom op het kanon.");
    } else {
        zeg(speler, "§eGeen kanon in de buurt. §fZet er eerst een neer (klik met het kanon-item).");
    }
}

// Bom gebruikt zonder precies op het kanon te mikken: laad het dichtstbijzijnde lege kanon.
function bomGebruikt(speler) {
    const kanon = dichtsteKanon(speler, 5, (k) => !isGeladen(k));
    if (kanon) {
        laad(kanon, speler);
        return;
    }
    if (dichtsteKanon(speler, 5)) {
        zeg(speler, "§eHet kanon is al geladen! Druk op de §cLANCEERKNOP§e.");
    } else {
        zeg(speler, "§eGa vlak bij een kanon staan en gebruik dan de bom.");
    }
}

// ------------------------------------------------------------
//  Startpakket
// ------------------------------------------------------------
function geefStartpakket(speler) {
    geef(speler, KANON_ITEM, 1);
    geef(speler, BOM_ITEM, 16);
    if (!heeftItem(speler, KNOP)) geef(speler, KNOP, 1);
    zeg(speler, "§6§lKANON MOD§r §fJe hebt een §ekanon§f, §e16 bommen§f en de §cLANCEERKNOP§f gekregen!");
    zeg(speler, "§f1) Klik met het kanon om hem neer te zetten. " +
        "2) Klik op het kanon met een bom. 3) Mik met de lijntjes. 4) Druk op de knop!");
}

// ------------------------------------------------------------
//  Events
// ------------------------------------------------------------
world.afterEvents.itemUse.subscribe((ev) => {
    const speler = ev.source;
    const item = ev.itemStack;
    if (!speler || !item) return;
    if (item.typeId !== KNOP && item.typeId !== KANON_ITEM && item.typeId !== BOM_ITEM) return;
    system.run(() => {
        try {
            if (teSnel(speler)) return;
            if (item.typeId === KNOP) drukOpKnop(speler);
            else if (item.typeId === BOM_ITEM) bomGebruikt(speler);
            else zetKanonNeer(speler);
        } catch (e) {
            zeg(speler, "§cKanon Mod fout: " + e);
        }
    });
});

function inHand(speler) {
    const inv = inventaris(speler);
    if (!inv) return "";
    try {
        const it = inv.getItem(speler.selectedSlotIndex);
        return it ? it.typeId : "";
    } catch (e) {
        return "";
    }
}

// Tikken, klikken of slaan op het kanon (op een tablet is een tik vaak een "slag").
//   sluipen               -> kanon oppakken
//   knop in je hand       -> lanceren (als hij geladen is)
//   al het andere         -> een bom erin (uit je hand of uit je rugzak)
function tikOpKanon(speler, kanon) {
    if (teSnel(speler)) return;
    if (speler.isSneaking) {
        pakKanonOp(kanon, speler);
        return;
    }
    if (isGeladen(kanon)) {
        if (inHand(speler) === KNOP) lanceer(kanon, speler);
        else zeg(speler, "§eHet kanon is al geladen! Druk op de §cLANCEERKNOP§e.");
        return;
    }
    laad(kanon, speler);
}

world.afterEvents.playerInteractWithEntity.subscribe((ev) => {
    const speler = ev.player;
    const doel = ev.target;
    if (!speler || !doel || doel.typeId !== KANON) return;
    system.run(() => {
        try { tikOpKanon(speler, doel); } catch (e) { zeg(speler, "§cKanon Mod fout: " + e); }
    });
});

world.afterEvents.entityHitEntity.subscribe((ev) => {
    const speler = ev.damagingEntity;
    const doel = ev.hitEntity;
    if (!speler || !doel || speler.typeId !== "minecraft:player" || doel.typeId !== KANON) return;
    system.run(() => {
        try { tikOpKanon(speler, doel); } catch (e) { zeg(speler, "§cKanon Mod fout: " + e); }
    });
});

world.afterEvents.playerSpawn.subscribe((ev) => {
    if (!ev.initialSpawn) return;
    const speler = ev.player;
    system.runTimeout(() => {
        try {
            if (speler.getDynamicProperty("kanon_kit") === true) return;
            speler.setDynamicProperty("kanon_kit", true);
            geefStartpakket(speler);
        } catch (e) { }
    }, 40);
});

// /function kanon zet dit scorebord op 1; het script ziet dat en geeft spullen.
function checkFunctie() {
    let doel;
    try { doel = world.scoreboard.getObjective("kanoncmd"); } catch (e) { return; }
    if (!doel) return;
    let w;
    try { w = doel.getScore("kit"); } catch (e) { return; }
    if (w !== 1) return;
    try { doel.setScore("kit", 0); } catch (e) { }
    for (const p of world.getAllPlayers()) geefStartpakket(p);
}

// ------------------------------------------------------------
//  Elke tik
// ------------------------------------------------------------
system.runInterval(() => {
    vliegAlleBommen();

    const tik = system.currentTick;
    if (tik % 2 !== 0) return;
    for (const naam of DIMENSIES) {
        let dim;
        try { dim = world.getDimension(naam); } catch (e) { continue; }
        for (const kanon of alleKanonnen(dim)) {
            if (!isGeladen(kanon)) continue;
            const speler = wieRicht(kanon);
            if (!speler) continue;
            try {
                const r = richt(kanon, speler);
                if (tik % 4 === 0) tekenLijntjes(kanon, speler, r);
                if (tik % 20 === 0) {
                    const k = kracht.has(speler.id) ? kracht.get(speler.id) : STANDAARD_KRACHT;
                    balk(speler, "§fMik met de lijntjes en druk op de §cLANCEERKNOP§f!  Kracht: " +
                        KRACHTEN[k].naam + " §7(sluipen + knop = wisselen)");
                }
            } catch (e) { }
        }
    }
    if (tik % 40 === 0) {
        ruimOp();
        checkFunctie();
    }
}, 1);
