// Tideledger HUD: top bar, the ledger book, shop, journal, catch card,
// title screen and the day-end reckoning. Buttons register click regions on G.

import { BAITS, HARBOUR_FEE, LINES, PHASE_NAMES, RARITY, RODS, SPECIES,
  SPOT_ORDER, SPOTS, phaseOf } from "./data.js";
import { label, panel } from "./render.js";

const PARCH = "rgba(247,239,219,0.96)";
const INK = "#3b2d1a";
const INK_SOFT = "#6d5a3d";

export function fmtClock(minutes) {
  const h = Math.floor(minutes / 60), m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function button(G, x, y, w, h, text, action, opts = {}) {
  const ctx = G.ctx;
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.save();
  ctx.fillStyle = opts.active ? "#f2b04a" : hover ? "rgba(255,227,163,0.9)" : (opts.fill || "rgba(24,38,48,0.82)");
  ctx.strokeStyle = "rgba(255,227,163,0.55)";
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + (opts.size || 15) * 0.36,
    opts.active || hover ? "#3b2d1a" : (opts.color || "#f4efe2"), opts.size || 15, "center", 700);
  ctx.restore();
  if (!opts.disabled) G.buttons.push({ x, y, w, h, action });
  return hover;
}

function parchment(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = PARCH;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(122,90,46,0.6)";
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
}

function inkLabel(ctx, text, x, y, size = 16, align = "left", color = INK, weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawTopBar(G) {
  const ctx = G.ctx;
  ctx.fillStyle = "rgba(16,30,40,0.78)";
  ctx.fillRect(0, 0, 1280, 58);
  ctx.fillStyle = "rgba(255,227,163,0.4)";
  ctx.fillRect(0, 58, 1280, 1.6);
  label(ctx, "TIDELEDGER", 18, 37, "#ffe3a3", 24, "left", 800);
  label(ctx, `Day ${G.day}`, 196, 37, "#cfe6ef", 18, "left", 700);
  // clock + phase + sun arc
  const phase = phaseOf(G.minutes);
  label(ctx, `${fmtClock(G.minutes)} · ${PHASE_NAMES[phase]}`, 300, 37, "#f4efe2", 19, "left", 700);
  const frac = (G.minutes - 360) / 960;
  ctx.strokeStyle = "rgba(255,227,163,0.5)";
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(492, 42, 26, Math.PI, Math.PI * 2); ctx.stroke();
  const ang = Math.PI + frac * Math.PI;
  ctx.fillStyle = phase === 5 ? "#dfe9ff" : "#ffd94d";
  ctx.beginPath();
  ctx.arc(492 + Math.cos(ang) * 26, 42 + Math.sin(ang) * 26, 5, 0, Math.PI * 2);
  ctx.fill();
  // coins, caught, fee progress
  label(ctx, `◉ ${G.coins} coins`, 548, 37, "#ffd94d", 19, "left", 800);
  label(ctx, `🐟 ${G.ledger.length} caught`, 712, 37, "#cfe6ef", 18, "left", 700);
  const feeFrac = Math.min(1, G.earnedToday / HARBOUR_FEE);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(852, 24, 150, 12);
  ctx.fillStyle = feeFrac >= 1 ? "#7fd1a8" : "#f2b04a";
  ctx.fillRect(852, 24, 150 * feeFrac, 12);
  label(ctx, feeFrac >= 1 ? "Fee paid ✓" : `Harbour fee ${G.earnedToday}/${HARBOUR_FEE}`,
    852, 50, "#cfe6ef", 12.5, "left", 600);
  button(G, 1024, 11, 86, 36, "Shop  B", () => G.togglePanel("shop"), { size: 15 });
  button(G, 1118, 11, 92, 36, "Journal  L", () => G.togglePanel("journal"), { size: 15 });
  button(G, 1218, 11, 26, 36, G.paused ? "▶" : "⏸", () => { G.paused = !G.paused; }, { size: 14 });
  button(G, 1248, 11, 26, 36, G.muted ? "🔇" : "🔊", () => G.toggleMute(), { size: 13 });
}

export function drawSpotTabs(G) {
  const ctx = G.ctx;
  SPOT_ORDER.forEach((id, i) => {
    const spot = SPOTS[id];
    const x = 16 + i * 152, y = 68;
    button(G, x, y, 144, 40, `${i + 1} · ${spot.name}`, () => G.travelTo(id),
      { active: G.spot.id === id, size: 16 });
  });
  label(ctx, G.spot.blurb, 16, 132, "rgba(244,239,226,0.92)", 15, "left", 600);
}

export function drawBaitRow(G) {
  const ctx = G.ctx;
  label(ctx, "BAIT", 16, 688, "#ffe3a3", 13, "left", 800);
  BAITS.forEach((bait, i) => {
    const x = 16 + i * 94, y = 696;
    const stock = bait.id === "spinner" ? (G.baitStock.spinner ? "∞" : "shop") : (G.baitStock[bait.id] || 0);
    button(G, x, y, 88, 40, `${bait.name.split(" ")[0]} ×${stock}`,
      () => { if (G.cast.state === "idle") G.bait = bait.id; },
      { active: G.bait === bait.id, size: 13.5, disabled: (G.baitStock[bait.id] || 0) <= 0 });
  });
  const bait = BAITS.find((b) => b.id === G.bait);
  label(ctx, `${bait.name}: ${bait.blurb}`, 16, 752, "rgba(244,239,226,0.85)", 13.5, "left", 600);
}

export function drawLedger(G) {
  const ctx = G.ctx;
  const x = 1036, y = 68, w = 228, h = 672;
  parchment(ctx, x, y, w, h);
  // red margin line like a ruled account book
  ctx.strokeStyle = "rgba(200,90,80,0.55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 18, y + 12); ctx.lineTo(x + 18, y + h - 12); ctx.stroke();
  inkLabel(ctx, "Today's Ledger", x + w / 2 + 6, y + 34, 20, "center", INK, 800);
  inkLabel(ctx, `Day ${G.day} · ${G.spot.name}`, x + w / 2 + 6, y + 56, 13, "center", INK_SOFT);
  ctx.strokeStyle = "rgba(122,90,46,0.45)";
  ctx.beginPath(); ctx.moveTo(x + 28, y + 66); ctx.lineTo(x + w - 14, y + 66); ctx.stroke();

  // faint ruled lines down the whole page, like an account book
  ctx.strokeStyle = "rgba(122,90,46,0.16)";
  ctx.lineWidth = 1;
  for (let ly = y + 102; ly < y + h - 108; ly += 40) {
    ctx.beginPath(); ctx.moveTo(x + 28, ly); ctx.lineTo(x + w - 14, ly); ctx.stroke();
  }
  const rows = [...G.ledger].reverse().slice(0, 11);
  if (rows.length === 0) {
    inkLabel(ctx, "Nothing yet.", x + 30, y + 96, 15, "left", INK_SOFT);
    inkLabel(ctx, "The water is patient.", x + 30, y + 118, 15, "left", INK_SOFT);
    inkLabel(ctx, "Cast when ready.", x + 30, y + 140, 15, "left", INK_SOFT);
  }
  rows.forEach((e, i) => {
    const ry = y + 94 + i * 40;
    ctx.strokeStyle = "rgba(122,90,46,0.22)";
    ctx.beginPath(); ctx.moveTo(x + 28, ry + 8); ctx.lineTo(x + w - 14, ry + 8); ctx.stroke();
    const star = e.prize ? " ★" : "";
    inkLabel(ctx, e.name + star, x + 30, ry, 14.5, "left", INK, 700);
    inkLabel(ctx, e.kg ? `${e.kg.toFixed(2)} kg` : "—", x + 30, ry + 16, 12, "left", INK_SOFT);
    inkLabel(ctx, `+${e.price}`, x + w - 16, ry + 4, 15, "right",
      e.price >= 90 ? "#9a6a00" : INK, 800);
  });

  const footY = y + h - 120;
  ctx.strokeStyle = "rgba(122,90,46,0.6)";
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(x + 28, footY); ctx.lineTo(x + w - 14, footY); ctx.stroke();
  inkLabel(ctx, "Earned today", x + 30, footY + 26, 14, "left", INK_SOFT);
  inkLabel(ctx, `${G.earnedToday} ◉`, x + w - 16, footY + 28, 20, "right", INK, 800);
  const best = G.ledger.reduce((a, e) => (!a || e.price > a.price ? e : a), null);
  inkLabel(ctx, best ? `Best: ${best.name}` : "Best: —", x + 30, footY + 52, 13, "left", INK_SOFT);
  inkLabel(ctx, G.earnedToday >= HARBOUR_FEE ? "Harbour fee covered ✓"
    : `${HARBOUR_FEE - G.earnedToday} to the harbour fee`,
    x + 30, footY + 74, 13, "left", G.earnedToday >= HARBOUR_FEE ? "#2e7d4f" : "#a3542e", 700);
  const journalCount = SPECIES.filter((s) => G.journal[s.id]).length;
  inkLabel(ctx, `${RODS[G.gear.rod].name.split(" ")[0]} · ${LINES[G.gear.line].name.split(" ")[0]}`,
    x + 30, footY + 98, 11.5, "left", INK_SOFT);
  inkLabel(ctx, `Journal ${journalCount}/${SPECIES.length}`, x + w - 16, footY + 98, 11.5, "right", INK_SOFT, 700);
}

export function drawHintBar(G) {
  const ctx = G.ctx;
  ctx.fillStyle = "rgba(16,30,40,0.78)";
  ctx.fillRect(0, 760, 1280, 40);
  const c = G.cast;
  let hint = "Hold mouse / SPACE to charge a cast · 1-3 travel · B shop · L journal";
  if (c.state === "charging") hint = "Release in the gold for a perfect cast…";
  else if (c.state === "waiting" && c.biteT > 0) hint = "NOW! Click / SPACE to hook!";
  else if (c.state === "waiting") hint = "Watch the bobber — nibbles tease, the plunge is the bite. X reels in.";
  else if (c.state === "fight") hint = "Hold to reel · release through the surge · keep tension in the green";
  else if (G.card) hint = "Click / SPACE to enter it in the ledger";
  label(ctx, hint, 640, 786, "#f4efe2", 16.5, "center", 600);
}

function shopRow(G, x, y, w, title, blurb, rightText, action, state) {
  const ctx = G.ctx;
  inkLabel(ctx, title, x, y, 17, "left", INK, 800);
  inkLabel(ctx, blurb, x, y + 20, 13.5, "left", INK_SOFT);
  if (state === "equipped") {
    inkLabel(ctx, "Equipped ✓", x + w, y + 6, 15, "right", "#2e7d4f", 800);
  } else if (state === "owned") {
    button(G, x + w - 96, y - 16, 96, 34, "Equip", action, { size: 14 });
  } else {
    button(G, x + w - 96, y - 16, 96, 34, rightText, action,
      { size: 14, disabled: !action });
  }
}

export function drawShop(G) {
  const ctx = G.ctx;
  ctx.fillStyle = "rgba(8,18,26,0.45)";
  ctx.fillRect(0, 0, 1280, 800);
  const x = 196, y = 84, w = 888, h = 632;
  parchment(ctx, x, y, w, h);
  inkLabel(ctx, "The Tackle Shop", x + 36, y + 50, 30, "left", INK, 800);
  inkLabel(ctx, `◉ ${G.coins} coins`, x + w - 84, y + 50, 20, "right", "#9a6a00", 800);
  button(G, x + w - 56, y + 20, 38, 38, "✕", () => G.togglePanel(null), { size: 16 });
  ctx.strokeStyle = "rgba(122,90,46,0.35)";
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 84); ctx.lineTo(x + w / 2, y + h - 28); ctx.stroke();

  const colW = w / 2 - 64;
  let ry = y + 108;
  inkLabel(ctx, "RODS — cast farther, reel faster", x + 36, ry, 14, "left", "#a3542e", 800); ry += 36;
  RODS.forEach((rod, i) => {
    const state = G.gear.rod === i ? "equipped" : G.owned.rods.includes(i) ? "owned" : "buy";
    shopRow(G, x + 36, ry, colW, rod.name, rod.blurb, `◉ ${rod.price}`,
      state === "buy" ? (G.coins >= rod.price ? () => G.buyGear("rod", i) : null)
        : () => G.equipGear("rod", i), state);
    ry += 56;
  });
  ry += 10;
  inkLabel(ctx, "LINES — hold through the surge", x + 36, ry, 14, "left", "#a3542e", 800); ry += 36;
  LINES.forEach((line, i) => {
    const state = G.gear.line === i ? "equipped" : G.owned.lines.includes(i) ? "owned" : "buy";
    shopRow(G, x + 36, ry, colW, line.name, line.blurb, `◉ ${line.price}`,
      state === "buy" ? (G.coins >= line.price ? () => G.buyGear("line", i) : null)
        : () => G.equipGear("line", i), state);
    ry += 56;
  });

  let by = y + 108;
  const bx = x + w / 2 + 32;
  inkLabel(ctx, "BAIT — who comes to look, how deep", bx, by, 14, "left", "#a3542e", 800); by += 36;
  BAITS.forEach((bait) => {
    const stock = bait.id === "spinner" ? (G.baitStock.spinner ? "owned ∞" : "reusable")
      : `×${G.baitStock[bait.id] || 0} in tin`;
    const canBuy = G.coins >= bait.price && !(bait.id === "spinner" && G.baitStock.spinner);
    shopRow(G, bx, by, colW, `${bait.name}  ·  ${stock}`, bait.blurb,
      `◉ ${bait.price}${bait.id === "spinner" ? "" : " /5"}`,
      canBuy ? () => G.buyBait(bait.id) : null,
      bait.id === "spinner" && G.baitStock.spinner ? "equipped" : "buy");
    by += 56;
  });
  by += 10;
  inkLabel(ctx, "KEEPER'S NOTES", bx, by, 14, "left", "#a3542e", 800); by += 30;
  const notes = [
    "Dawn and dusk bite best.",
    "Glow grubs wake the deep ones.",
    "Corn for carp and koi; spinners",
    "for pike and trout. A prize fish",
    "pays 60% more. ★",
  ];
  notes.forEach((n) => { inkLabel(ctx, n, bx, by, 15, "left", INK_SOFT); by += 24; });
}

export function drawJournal(G) {
  const ctx = G.ctx;
  ctx.fillStyle = "rgba(8,18,26,0.45)";
  ctx.fillRect(0, 0, 1280, 800);
  const x = 190, y = 92, w = 900, h = 616;
  parchment(ctx, x, y, w, h);
  const found = SPECIES.filter((s) => G.journal[s.id]).length;
  inkLabel(ctx, "The Fish Journal", x + 36, y + 48, 30, "left", INK, 800);
  inkLabel(ctx, `${found} / ${SPECIES.length} species entered`, x + w - 36, y + 48, 17, "right", INK_SOFT, 700);
  button(G, x + w - 52, y + 62, 36, 36, "✕", () => G.togglePanel(null), { size: 16 });
  SPECIES.forEach((sp, i) => {
    const cx = x + 36 + (i % 4) * 212, cy = y + 92 + Math.floor(i / 4) * 168;
    const entry = G.journal[sp.id];
    ctx.strokeStyle = "rgba(122,90,46,0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(cx, cy, 196, 152, 10); ctx.stroke();
    const img = G.images[sp.id];
    if (img) {
      const iw = 168, ih = iw * img.height / img.width;
      ctx.save();
      if (!entry) { ctx.globalAlpha = 0.28; ctx.filter = "brightness(0.12) sepia(0.6)"; }
      ctx.drawImage(img, cx + 14, cy + 52 - ih / 2, iw, Math.min(ih, 86));
      ctx.restore();
    }
    inkLabel(ctx, entry ? sp.name : "· · ·", cx + 98, cy + 116, 16, "center", INK, 800);
    inkLabel(ctx, entry ? `best ${entry.best.toFixed(2)} kg · ×${entry.count}` : "not yet caught",
      cx + 98, cy + 138, 12.5, "center", INK_SOFT);
    inkLabel(ctx, RARITY[sp.rarity].star, cx + 98, cy + 24, 14, "center", "#9a6a00", 800);
  });
}

export function drawCatchCard(G) {
  const ctx = G.ctx;
  const e = G.card;
  if (!e) return;
  ctx.fillStyle = "rgba(8,18,26,0.38)";
  ctx.fillRect(0, 0, 1280, 800);
  const x = 420, y = 168, w = 440, h = 420;
  parchment(ctx, x, y, w, h);
  if (e.prize) {
    ctx.fillStyle = "#c0392b";
    ctx.save();
    ctx.translate(x + w - 64, y + 40); ctx.rotate(0.22);
    ctx.fillRect(-72, -17, 144, 34);
    label(ctx, "PRIZE ★", 0, 7, "#fff7e0", 19, "center", 800);
    ctx.restore();
  }
  const img = G.images[e.id];
  if (img) {
    const iw = 320, ih = Math.min(210, iw * img.height / img.width);
    ctx.drawImage(img, x + (w - iw) / 2, y + 118 - ih / 2, iw, ih);
  }
  inkLabel(ctx, e.name, x + w / 2, y + 258, 32, "center", INK, 800);
  inkLabel(ctx, `${RARITY[e.rarity].name} ${RARITY[e.rarity].star}`, x + w / 2, y + 286, 16,
    "center", e.rarity >= 2 ? "#9a6a00" : INK_SOFT, 700);
  inkLabel(ctx, e.kg ? `${e.kg.toFixed(2)} kg` : "no weight to speak of",
    x + w / 2, y + 320, 20, "center", INK, 700);
  inkLabel(ctx, `+${e.price} ◉ entered in the ledger`, x + w / 2, y + 352, 19, "center", "#2e7d4f", 800);
  inkLabel(ctx, e.note, x + w / 2, y + 384, 14.5, "center", INK_SOFT);
  if (e.isNew) inkLabel(ctx, "✦ New species in the journal! ✦", x + w / 2, y + 410, 15, "center", "#a3542e", 800);
}

export function drawTitle(G) {
  const ctx = G.ctx;
  ctx.fillStyle = "rgba(10,24,34,0.34)";
  ctx.fillRect(0, 0, 1280, 800);
  const x = 96, y = 120, w = 600, h = 540;
  parchment(ctx, x, y, w, h);
  inkLabel(ctx, "TIDELEDGER", x + w / 2, y + 92, 58, "center", INK, 800);
  inkLabel(ctx, "cast · read the bite · settle the day", x + w / 2, y + 128, 18, "center", "#a3542e", 700);
  const lines = [
    "You keep the harbour ledger, and the harbour",
    "fee is 600 coins a day. Fish dawn to dark across",
    "three spots — pier, reed bank, deep reef — and",
    "write every catch in the book.",
    "",
    "Hold to charge a cast, release in the gold.",
    "Nibbles tease; the plunge is the bite — click!",
    "Hold to reel, ease off when it surges, and",
    "mind the line: slack frees it, strain snaps it.",
    "",
    "Gear and bait change who comes to look.",
    "Twelve species wait for the journal.",
  ];
  lines.forEach((line, i) => inkLabel(ctx, line, x + w / 2, y + 176 + i * 26, 17, "center", INK));
  button(G, x + w / 2 - 130, y + h - 92, 260, 56,
    G.day > 1 || G.resume ? `Continue Day ${G.day}` : "Start Day 1",
    () => G.startDay(), { size: 21, active: true });
}

export function drawDayEnd(G) {
  const ctx = G.ctx;
  ctx.fillStyle = "rgba(8,16,30,0.5)";
  ctx.fillRect(0, 0, 1280, 800);
  const x = 340, y = 96, w = 600, h = 600;
  parchment(ctx, x, y, w, h);
  inkLabel(ctx, `Day ${G.day} — Ledger Closed`, x + w / 2, y + 58, 32, "center", INK, 800);
  const grade = G.earnedToday >= 1200 ? "S" : G.earnedToday >= 900 ? "A"
    : G.earnedToday >= HARBOUR_FEE ? "B" : "C";
  ctx.save();
  ctx.translate(x + 92, y + 118); ctx.rotate(-0.14);
  ctx.strokeStyle = grade === "C" ? "#a3542e" : "#2e7d4f";
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
  inkLabel(ctx, grade, 0, 20, 56, "center", grade === "C" ? "#a3542e" : "#2e7d4f", 800);
  ctx.restore();
  const best = G.ledger.reduce((a, e) => (!a || e.price > a.price ? e : a), null);
  const rows = [
    ["Catches entered", `${G.ledger.length}`],
    ["Earned today", `${G.earnedToday} ◉`],
    ["Harbour fee", G.earnedToday >= HARBOUR_FEE ? `${HARBOUR_FEE} ◉ — paid ✓` : `${HARBOUR_FEE} ◉ — short ${HARBOUR_FEE - G.earnedToday}`],
    ["Best entry", best ? `${best.name} (+${best.price})` : "—"],
    ["Coins in purse", `${G.coins} ◉`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 196 + i * 42;
    ctx.strokeStyle = "rgba(122,90,46,0.25)";
    ctx.beginPath(); ctx.moveTo(x + 48, ry + 12); ctx.lineTo(x + w - 48, ry + 12); ctx.stroke();
    inkLabel(ctx, k, x + 52, ry, 18, "left", INK_SOFT);
    inkLabel(ctx, v, x + w - 52, ry, 18, "right", INK, 800);
  });
  inkLabel(ctx, "Today's stamps", x + 52, y + 424, 15, "left", "#a3542e", 800);
  const stamps = [...new Map(G.ledger.filter((e) => !e.junk).map((e) => [e.id, e])).values()].slice(0, 8);
  stamps.forEach((e, i) => {
    const img = G.images[e.id];
    if (!img) return;
    const sx = x + 52 + i * 64, sy = y + 436;
    ctx.strokeStyle = "rgba(122,90,46,0.4)";
    ctx.beginPath(); ctx.roundRect(sx, sy, 56, 56, 8); ctx.stroke();
    const iw = 50, ih = Math.min(44, iw * img.height / img.width);
    ctx.drawImage(img, sx + 3, sy + 28 - ih / 2, iw, ih);
  });
  if (stamps.length === 0) inkLabel(ctx, "an empty page — tomorrow, then", x + 52, y + 464, 15, "left", INK_SOFT);
  inkLabel(ctx, G.earnedToday >= HARBOUR_FEE
    ? "The harbour master nods. The book balances."
    : "The harbour master taps the page. Tomorrow.",
    x + w / 2, y + 510, 16, "center", INK_SOFT);
  button(G, x + w / 2 - 140, y + h - 78, 280, 54, `Start Day ${G.day + 1}`,
    () => G.nextDay(), { size: 20, active: true });
}

export function drawPaused(G) {
  const ctx = G.ctx;
  ctx.fillStyle = "rgba(8,18,26,0.45)";
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 490, 330, 300, 130);
  label(ctx, "Paused", 640, 392, "#ffe3a3", 34, "center", 800);
  label(ctx, "P to resume", 640, 428, "#cfe6ef", 16, "center", 600);
}
