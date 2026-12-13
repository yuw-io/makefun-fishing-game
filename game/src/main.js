// Tideledger — cast, read the bite, settle the day.
// Boot, state, input and the game loop. Scene drawing lives in render.js,
// panels in hud.js, the cast/fight machine in casting.js, fish in world.js.

import { BAITS, DAY_END, DAY_SECONDS, DAY_START, JUNK, LINES, RODS, SPECIES, SPOTS } from "./data.js";
import { newCast, pressAction, reelInEmpty, releaseCast, startCharge, updateCasting } from "./casting.js";
import { stockPond, updateFish, updateParticles } from "./world.js";
import { renderScene } from "./render.js";
import { drawBaitRow, drawCatchCard, drawDayEnd, drawHintBar, drawJournal,
  drawLedger, drawPaused, drawShop, drawSpotTabs, drawTitle, drawTopBar } from "./hud.js";
import { initAudio, isMuted, setMuted, sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const G = {
  ctx, canvas,
  rng: mulberry32(params.get("seed") ? Number(params.get("seed")) : (Math.random() * 1e9) | 0),
  images: {}, buttons: [], mouse: { x: 0, y: 0 },
  screen: "title", panel: null, card: null, paused: false, frozen: false,
  time: 0, day: 1, minutes: DAY_START + 70, spot: SPOTS.pier,
  coins: 40, earnedToday: 0, ledger: [], journal: {},
  gear: { rod: 0, line: 0 }, owned: { rods: [0], lines: [0] },
  bait: "worm", baitStock: { worm: 14, corn: 4, shrimp: 0, spinner: 0, glow: 0 },
  fish: [], particles: [], ripples: [], toasts: [],
  cast: newCast(), holding: false, muted: false,
};

G.toast = (text, color = "#f4efe2") => {
  G.toasts.push({ text, color, t: 0, life: 2.6 });
  if (G.toasts.length > 3) G.toasts.shift();
};

G.togglePanel = (name) => {
  if (G.screen !== "play") return;
  if (G.cast.state === "charging") G.cast.state = "idle";
  G.panel = G.panel === name ? null : name;
  sfx.page();
};
G.toggleMute = () => { G.muted = !G.muted; setMuted(G.muted); };

G.travelTo = (id) => {
  if (G.spot.id === id || G.screen !== "play") return;
  if (["fight", "charging", "flying", "caught"].includes(G.cast.state)) {
    G.toast("Not mid-cast!", "#ffb4a2"); return;
  }
  if (G.cast.state === "waiting") reelInEmpty(G);
  G.spot = SPOTS[id];
  G.minutes = Math.min(DAY_END - 5, G.minutes + 25);
  stockPond(G);
  G.toast(`${G.spot.name} — ${G.spot.blurb}`, "#ffe3a3");
  sfx.page();
};

G.buyGear = (kind, i) => {
  const price = (kind === "rod" ? RODS : LINES)[i].price;
  if (G.coins < price) { sfx.denied(); return; }
  G.coins -= price;
  G.owned[kind + "s"].push(i);
  G.gear[kind] = i;
  sfx.buy(); save();
};
G.equipGear = (kind, i) => { G.gear[kind] = i; sfx.page(); save(); };
G.buyBait = (id) => {
  const bait = BAITS.find((b) => b.id === id);
  if (G.coins < bait.price) { sfx.denied(); return; }
  G.coins -= bait.price;
  G.baitStock[id] = (G.baitStock[id] || 0) + (id === "spinner" ? 1 : 5);
  G.bait = id;
  sfx.buy(); save();
};

G.onBaitSpent = () => save();
G.onCatch = (entry) => {
  G.coins += entry.price;
  G.earnedToday += entry.price;
  G.ledger.push(entry);
  entry.isNew = false;
  if (!entry.junk) {
    const j = G.journal[entry.id];
    if (!j) { G.journal[entry.id] = { best: entry.kg, count: 1 }; entry.isNew = true; }
    else { j.best = Math.max(j.best, entry.kg); j.count++; }
  }
  G.card = entry;
  sfx.catchJingle(entry.rarity);
  setTimeout(() => sfx.coin(), 420);
  save();
};

G.startDay = () => {
  G.screen = "play";
  G.paused = false;
  if (G.resume) {
    G.minutes = G.resume.minutes; G.ledger = G.resume.ledger;
    G.earnedToday = G.resume.earnedToday; G.spot = SPOTS[G.resume.spotId] || SPOTS.pier;
    G.resume = null;
  } else {
    G.minutes = DAY_START + 70;
    G.ledger = []; G.earnedToday = 0;
  }
  G.card = null; G.panel = null;
  G.cast = newCast();
  stockPond(G);
  G.toast(`Day ${G.day} — the fee is 600 coins by dark`, "#ffe3a3");
  sfx.bell();
};
G.nextDay = () => { G.day++; G.resume = null; G.ledger = []; G.earnedToday = 0; save(); G.startDay(); };

function endDay() {
  G.screen = "dayend";
  G.panel = null; G.card = null;
  if (G.cast.fish) G.cast.fish.state = "wander";
  G.cast = newCast();
  sfx.bell();
  save();
}

function save() {
  if (SHOT) return;
  try {
    localStorage.setItem("tideledger-save", JSON.stringify({
      coins: G.coins, day: G.day, gear: G.gear, owned: G.owned,
      baitStock: G.baitStock, journal: G.journal, muted: G.muted,
      resume: G.screen === "play" ? { minutes: G.minutes, ledger: G.ledger,
        earnedToday: G.earnedToday, spotId: G.spot.id } : null,
    }));
  } catch { /* private mode: play on without saving */ }
}
function load() {
  if (SHOT) return;
  try {
    const raw = localStorage.getItem("tideledger-save");
    if (!raw) return;
    const s = JSON.parse(raw);
    Object.assign(G, { coins: s.coins ?? 40, day: s.day ?? 1,
      baitStock: s.baitStock ?? G.baitStock,
      journal: s.journal ?? {}, muted: !!s.muted, resume: s.resume ?? null });
    if (s.gear && RODS[s.gear.rod] && LINES[s.gear.line]) G.gear = s.gear;
    if (s.owned && Array.isArray(s.owned.rods) && Array.isArray(s.owned.lines)) G.owned = s.owned;
    setMuted(G.muted);
  } catch { /* corrupted save: fresh ledger */ }
}

// ---- images -------------------------------------------------------------
const IMAGE_FILES = [
  ...Object.values(SPOTS).map((s) => [`bg-${s.id}`, s.bg]),
  ["angler-idle", "assets/angler-idle.png"],
  ["angler-reel", "assets/angler-reel.png"],
  ...SPECIES.map((s) => [s.id, `assets/${s.id}.png`]),
  ...JUNK.map((s) => [s.id, `assets/${s.id}.png`]),
];
for (const [name, src] of IMAGE_FILES) {
  const img = new Image();
  img.src = src;
  G.images[name] = img;
}

// ---- input --------------------------------------------------------------
function canvasPos(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (canvas.width / rect.width),
    y: (ev.clientY - rect.top) * (canvas.height / rect.height),
  };
}

const holdSources = new Set();
function pressDown(source) {
  initAudio();
  if (G.screen !== "play" || G.paused) return;
  if (G.card) { G.card = null; sfx.page(); return; }
  if (G.panel) return;
  holdSources.add(source);
  G.holding = true;
  if (G.cast.state === "waiting") pressAction(G);   // hook attempt only, no charge
  else startCharge(G);
}
function pressUp(source) {
  holdSources.delete(source);
  G.holding = holdSources.size > 0;
  if (G.holding) return;
  if (G.cast.state === "charging" && (G.panel || G.paused || G.card || G.screen !== "play")) {
    G.cast.state = "idle";   // charge cancelled by a modal, never auto-cast
    return;
  }
  if (G.screen === "play" && !G.paused && !G.panel && !G.card) releaseCast(G);
}
window.addEventListener("blur", () => { holdSources.clear(); pressUp("blur"); });

canvas.addEventListener("mousemove", (ev) => { G.mouse = canvasPos(ev); });
canvas.addEventListener("mousedown", (ev) => {
  G.mouse = canvasPos(ev);
  initAudio();
  const hit = [...G.buttons].reverse().find((b) =>
    G.mouse.x >= b.x && G.mouse.x <= b.x + b.w && G.mouse.y >= b.y && G.mouse.y <= b.y + b.h);
  if (hit) { hit.action(); return; }
  pressDown("mouse");
});
window.addEventListener("mouseup", () => pressUp("mouse"));
canvas.addEventListener("touchstart", (ev) => {
  ev.preventDefault();
  const t = ev.touches[0];
  G.mouse = canvasPos(t);
  const hit = [...G.buttons].reverse().find((b) =>
    G.mouse.x >= b.x && G.mouse.x <= b.x + b.w && G.mouse.y >= b.y && G.mouse.y <= b.y + b.h);
  if (hit) { initAudio(); hit.action(); return; }
  pressDown("touch");
}, { passive: false });
canvas.addEventListener("touchend", (ev) => { ev.preventDefault(); pressUp("touch"); }, { passive: false });

window.addEventListener("keydown", (ev) => {
  if (ev.repeat) return;
  const key = ev.key.toLowerCase();
  if (key === " ") { ev.preventDefault(); pressDown("space"); }
  else if (key === "1") G.travelTo("pier");
  else if (key === "2") G.travelTo("reeds");
  else if (key === "3") G.travelTo("reef");
  else if (key === "b") G.togglePanel("shop");
  else if (key === "l") G.togglePanel("journal");
  else if (key === "p" && G.screen === "play") G.paused = !G.paused;
  else if (key === "m") G.toggleMute();
  else if (key === "x" && G.screen === "play") reelInEmpty(G);
  else if (key === "tab") {
    ev.preventDefault();
    if (G.cast.state === "idle") {
      const ids = BAITS.filter((b) => (G.baitStock[b.id] || 0) > 0).map((b) => b.id);
      if (ids.length) G.bait = ids[(ids.indexOf(G.bait) + 1) % ids.length];
    }
  } else if (key === "escape") G.panel = null;
});
window.addEventListener("keyup", (ev) => { if (ev.key === " ") pressUp("space"); });

// ---- screenshot staging (real states, frozen clock) ---------------------
function stageShot(name) {
  G.frozen = true;
  const entry = (id, kg, price, extra = {}) => {
    const sp = SPECIES.find((s) => s.id === id) || JUNK.find((s) => s.id === id);
    return { id, name: sp.name, kg, price, rarity: sp.rarity ?? 0,
      junk: !SPECIES.includes(sp), prize: false, note: sp.note, ...extra };
  };
  if (name === "cover") {
    G.screen = "play"; G.spot = SPOTS.pier; G.minutes = 7 * 60 + 40; G.day = 3;
    G.coins = 342; G.earnedToday = 268;
    G.ledger = [entry("glass-minnow", 0.21, 5), entry("pebble-perch", 0.64, 22),
      entry("mudskipper", 0.38, 17), entry("copper-trout", 1.62, 117),
      entry("lantern-eel", 1.12, 107)];
    stockPond(G);
    const sp = SPECIES.find((s) => s.id === "copper-trout");
    const fish = { sp, x: 586, y: SPOTS.pier.waterY - 58, dir: -1, kg: 1.94,
      phase: 1.2, state: "hooked", speed: 0, wiggle: 3, targetX: 586, targetY: SPOTS.pier.waterY - 58 };
    G.fish.push(fish);
    Object.assign(G.cast, { state: "fight", fish, dist: 268, tension: 66,
      stamina: 46, surge: "telegraph", bobber: { x: 578, y: SPOTS.pier.waterY },
      lure: { x: 570, y: SPOTS.pier.waterY - 52 } });
  } else if (name === "shop") {
    G.screen = "play"; G.spot = SPOTS.reeds; G.minutes = 10 * 60 + 20; G.day = 3;
    G.coins = 486; G.earnedToday = 183;
    G.ledger = [entry("reed-dace", 0.44, 17), entry("moonbelly-carp", 2.86, 166)];
    G.owned = { rods: [0, 1], lines: [0] }; G.gear = { rod: 1, line: 0 };
    G.baitStock = { worm: 9, corn: 7, shrimp: 0, spinner: 0, glow: 0 };
    stockPond(G);
    G.panel = "shop";
  } else if (name === "reef") {
    G.screen = "play"; G.spot = SPOTS.reef; G.minutes = 21 * 60 + 10; G.day = 4;
    G.coins = 618; G.earnedToday = 493; G.bait = "glow";
    G.baitStock = { worm: 6, corn: 2, shrimp: 5, spinner: 1, glow: 8 };
    G.owned = { rods: [0, 1], lines: [0, 1] }; G.gear = { rod: 1, line: 1 };
    G.ledger = [entry("storm-catfish", 4.12, 313), entry("lantern-eel", 0.94, 90),
      entry("pearl-oyster", null, 90)];
    stockPond(G);
    const eel = SPECIES.find((s) => s.id === "lantern-eel");
    const fish = { sp: eel, x: 742, y: 699, dir: -1, kg: 1.44, phase: 0.6,
      state: "approach", speed: 0, wiggle: 3, targetX: 700, targetY: 699 };
    const abyss = SPECIES.find((s) => s.id === "abyss-lanternfish");
    G.fish.push(fish, { sp: abyss, x: 868, y: 682, dir: -1, kg: 1.8, phase: 2.1,
      state: "wander", speed: 12, wiggle: 2, targetX: 0, targetY: 0 });
    Object.assign(G.cast, { state: "waiting", fish, biteT: 0.9, dip: 15,
      bobber: { x: 706, y: SPOTS.reef.waterY + 13 }, lure: { x: 700, y: 699 } });
  } else if (name === "ledger") {
    G.screen = "dayend"; G.spot = SPOTS.pier; G.minutes = 22 * 60; G.day = 3;
    G.coins = 1284; G.earnedToday = 1179;
    G.ledger = [entry("glass-minnow", 0.18, 5), entry("pebble-perch", 0.71, 24),
      entry("copper-trout", 1.88, 135), entry("lantern-eel", 1.31, 126),
      entry("storm-catfish", 5.02, 382), entry("gilded-sturgeon", 3.9, 507)];
    stockPond(G);
  }
  for (const e of G.ledger) if (!e.junk)
    G.journal[e.id] = { best: e.kg, count: (G.journal[e.id]?.count || 0) + 1 };
}

// ---- loop ---------------------------------------------------------------
window.TIDELEDGER = G;   // for curious players and automated playtests
load();
stockPond(G);
if (SHOT) stageShot(SHOT);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  G.buttons = [];
  for (const t of G.toasts) t.t += dt;
  G.toasts = G.toasts.filter((t) => t.t < t.life);

  if (!G.paused) {
    if (!G.panel && !G.card) updateFish(G, dt);
    updateParticles(G, dt);
    if (G.screen === "play" && !G.frozen) {
      if (!G.panel && !G.card) {
        G.minutes += dt * ((DAY_END - DAY_START) / DAY_SECONDS);
        if (G.minutes >= DAY_END) endDay();
        updateCasting(G, dt);
      }
    }
  }

  renderScene(G);
  if (G.screen === "title") {
    drawTitle(G);
  } else {
    drawTopBar(G);
    drawSpotTabs(G);
    drawBaitRow(G);
    drawLedger(G);
    drawHintBar(G);
    if (G.panel || G.card || G.screen === "dayend" || G.paused) G.buttons = [];
    if (G.panel === "shop") drawShop(G);
    if (G.panel === "journal") drawJournal(G);
    drawCatchCard(G);
    if (G.screen === "dayend") drawDayEnd(G);
    if (G.paused) { G.buttons = []; drawPaused(G); }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
