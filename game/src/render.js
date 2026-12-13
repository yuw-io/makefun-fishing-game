// Tideledger rendering: the painted scene, angler, line, fish and feedback.
// Pure canvas drawing from game state; hud.js owns panels and text UI.

import { phaseOf } from "./data.js";
import { baitOf, lineOf, rodTip } from "./casting.js";

export const W = 1280, H = 800;

const PHASE_TINT = [
  "rgba(255,166,88,0.10)",   // dawn
  "rgba(255,255,255,0.00)",  // morning
  "rgba(255,246,200,0.05)",  // noon
  "rgba(255,190,110,0.08)",  // afternoon
  "rgba(214,110,80,0.16)",   // dusk
  "rgba(16,24,72,0.42)",     // night
];

export function fishDrawSize(f) {
  const sp = f.sp;
  const k = Math.sqrt(Math.max(0.02, f.kg / sp.kg[1]));
  const w = sp.size * (0.68 + 0.52 * k);
  return w;
}

function drawFishSprite(G, f, img, opts = {}) {
  const ctx = G.ctx;
  const w = fishDrawSize(f);
  const h = w * img.height / img.width;
  ctx.save();
  ctx.translate(f.x, f.y);
  const thrash = opts.thrash ? Math.sin(G.time * 21) * 0.34 : Math.sin(f.phase) * 0.055;
  ctx.rotate(thrash * (f.dir === 1 ? -1 : 1));
  if (f.dir === 1) ctx.scale(-1, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  return w;
}

function drawAngler(G) {
  const ctx = G.ctx;
  const c = G.cast;
  const reelPose = c.state === "fight" || c.state === "caught";
  const img = G.images[reelPose ? "angler-reel" : "angler-idle"];
  if (!img) return;
  const seat = G.spot.seat;
  const h = reelPose ? 302 : 336;
  const w = h * img.width / img.height;
  const anchorX = reelPose ? 0.40 : 0.45;
  const anchorY = reelPose ? 0.62 : 0.575;
  ctx.save();
  ctx.translate(seat.x, seat.y);
  let lean = Math.sin(G.time * 1.6) * 0.008;                 // breathing
  if (c.state === "charging") lean -= c.power * 0.07;        // wind up
  if (c.state === "flying" && c.t < 0.3) lean += (0.3 - c.t) * 0.35; // cast flick
  if (c.state === "fight") lean -= 0.02 + Math.sin(G.time * 17) * 0.006 * (c.tension / lineOf(G).cap);
  ctx.rotate(lean);
  ctx.drawImage(img, -anchorX * w, -anchorY * h, w, h);
  ctx.restore();
}

function drawLine(G) {
  const ctx = G.ctx;
  const c = G.cast;
  if (c.state === "idle" || c.state === "charging") {
    // line hangs from the rod tip, lure dangling
    const tip = rodTip(G);
    const sway = Math.sin(G.time * 1.8) * 7;
    const lx = tip.x + 12 + sway, ly = tip.y + 92;
    ctx.strokeStyle = "rgba(245,250,255,0.75)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 16, tip.y + 48, lx, ly);
    ctx.stroke();
    drawLure(G, lx, ly);
    return;
  }
  const tip = rodTip(G);
  const fighting = c.state === "fight" || c.state === "caught";
  const end = fighting && c.fish
    ? { x: c.fish.x - fishDrawSize(c.fish) * 0.42, y: c.fish.y }
    : fighting ? { x: c.lure.x, y: c.lure.y }
    : c.bobber;
  const tension01 = fighting ? c.tension / lineOf(G).cap : 0.25;
  const sag = (1 - Math.min(1, tension01)) * 46 + 4;
  const midX = (tip.x + end.x) / 2;
  const midY = (tip.y + end.y) / 2 + sag;
  const shake = fighting && tension01 > 0.72 ? (Math.random() - 0.5) * 3.4 : 0;
  ctx.strokeStyle = tension01 > 0.85 ? "rgba(255,120,90,0.95)"
    : tension01 > 0.62 ? "rgba(255,205,120,0.92)" : "rgba(245,250,255,0.85)";
  ctx.lineWidth = fighting ? 1.9 : 1.4;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX + shake, midY, end.x, end.y);
  ctx.stroke();
  if (!fighting && c.state !== "flying") {
    // leader from bobber down to the bait
    ctx.strokeStyle = "rgba(245,250,255,0.55)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(c.bobber.x, c.bobber.y + 4);
    ctx.quadraticCurveTo(c.bobber.x + 5, (c.bobber.y + c.lure.y) / 2, c.lure.x, c.lure.y);
    ctx.stroke();
    drawLure(G, c.lure.x, c.lure.y);
  }
}

function drawLure(G, x, y) {
  const ctx = G.ctx;
  const bait = baitOf(G);
  const colors = { worm: "#c96f4a", corn: "#ffd94d", shrimp: "#ff9d8a", spinner: "#dfe9f2", glow: "#9dff6e" };
  if (bait.id === "glow") {
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 30);
    glow.addColorStop(0, "rgba(157,255,110,0.55)");
    glow.addColorStop(1, "rgba(157,255,110,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = colors[bait.id] || "#fff";
  ctx.beginPath(); ctx.arc(x, y, bait.id === "spinner" ? 5 : 4.2, 0, Math.PI * 2); ctx.fill();
  if (bait.id === "spinner") {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(G.time * 9);
    ctx.fillStyle = "rgba(223,233,242,0.9)";
    ctx.fillRect(-9, -1.6, 18, 3.2);
    ctx.restore();
  }
}

function drawBobber(G) {
  const c = G.cast;
  if (c.state === "idle" || c.state === "charging") return;
  const ctx = G.ctx;
  const { x, y } = c.bobber;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(G.time * 2.4) * 0.12);
  ctx.fillStyle = "#e8e2d4";
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d64541";
  ctx.beginPath(); ctx.arc(0, -1.5, 7, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-1.1, -15, 2.2, 9);
  ctx.fillStyle = "#ffd94d";
  ctx.beginPath(); ctx.arc(0, -16, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMeters(G) {
  const ctx = G.ctx;
  const c = G.cast;
  const x = 502, w = 384, y = 700, h = 17;
  if (c.state === "charging") {
    panel(ctx, x - 12, y - 30, w + 24, 62, "rgba(20,34,44,0.72)");
    label(ctx, "CAST POWER — release in the gold", x, y - 10, "#ffe3a3", 14, "left");
    bar(ctx, x, y, w, h, c.power, "#f2b04a");
    ctx.fillStyle = "rgba(255,214,110,0.5)";
    ctx.fillRect(x + w * 0.72, y, w * 0.22, h);
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.strokeRect(x + w * 0.72, y, w * 0.22, h);
  }
  if (c.state === "fight") {
    const cap = lineOf(G).cap;
    const zone = c.tension / cap;
    panel(ctx, x - 12, y - 34, w + 24, 68, "rgba(20,34,44,0.72)");
    const title = c.surge === "surge" ? "SURGE! Ease off!" : c.surge === "telegraph" ? "It gathers itself…" : "LINE TENSION";
    label(ctx, title, x, y - 13, c.surge === "calm" ? "#cfe6ef" : "#ffb4a2", 15, "left");
    // zones: slack | sweet | danger
    ctx.fillStyle = "rgba(150,170,180,0.55)"; ctx.fillRect(x, y, w * 0.09, h);
    ctx.fillStyle = "rgba(110,205,150,0.75)"; ctx.fillRect(x + w * 0.09, y, w * 0.71, h);
    ctx.fillStyle = "rgba(230,90,70,0.85)"; ctx.fillRect(x + w * 0.8, y, w * 0.2, h);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x + Math.min(1, zone) * w - 2, y - 4, 4, h + 8);
    if (c.slackT > 0.4) label(ctx, "SLACK!", x + w, y - 13, "#ffb4a2", 15, "right");
    // fish stamina
    const stam = Math.max(0, c.stamina) / 104;
    ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(x, y + h + 6, w, 6);
    ctx.fillStyle = "#6fb7ff"; ctx.fillRect(x, y + h + 6, w * stam, 6);
  }
}

export function panel(ctx, x, y, w, h, fill = "rgba(24,38,48,0.86)") {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = "rgba(255,227,163,0.35)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function label(ctx, text, x, y, color = "#f4efe2", size = 16, align = "left", weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 3;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

export function renderScene(G) {
  const ctx = G.ctx;
  const spot = G.spot;
  const bg = G.images["bg-" + spot.id];
  if (bg) ctx.drawImage(bg, 0, 0, W, H);
  else { ctx.fillStyle = "#17455c"; ctx.fillRect(0, 0, W, H); }

  // ambient fish under the surface tint
  for (const f of G.fish) {
    if (f === G.cast.fish && (G.cast.state === "fight" || G.cast.state === "caught")) continue;
    const img = G.images[f.sp.id];
    if (img) drawFishSprite(G, f, img, { alpha: 0.94 });
  }
  // underwater depth tint + phase mood
  const grad = ctx.createLinearGradient(0, spot.waterY, 0, H);
  grad.addColorStop(0, "rgba(24,90,110,0.10)");
  grad.addColorStop(1, "rgba(8,34,58,0.34)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, spot.waterY, W, H - spot.waterY);
  ctx.fillStyle = PHASE_TINT[phaseOf(G.minutes)];
  ctx.fillRect(0, 0, W, H);
  if (phaseOf(G.minutes) === 5) {  // night vignette keeps the lantern pool of light
    const v = ctx.createRadialGradient(spot.seat.x + 60, spot.seat.y - 40, 120, 640, 420, 900);
    v.addColorStop(0, "rgba(0,0,20,0)");
    v.addColorStop(1, "rgba(2,6,26,0.4)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  // ripples on the surface
  for (const r of G.ripples) {
    if (r.t < 0) continue;
    ctx.strokeStyle = `rgba(230,248,255,${0.5 * (1 - r.t / r.life)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // hooked fish / junk, bright above the tint
  const c = G.cast;
  if ((c.state === "fight" || c.state === "caught")) {
    if (c.fish && G.images[c.fish.sp.id]) {
      drawFishSprite(G, c.fish, G.images[c.fish.sp.id], { thrash: true });
    } else if (c.junk && G.images[c.junk.id]) {
      const img = G.images[c.junk.id];
      const pos = c.state === "caught" && c.caughtPos ? c.caughtPos : c.lure;
      const w = 92, h = w * img.height / img.width;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(Math.sin(G.time * 3) * 0.14);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }

  drawLine(G);
  drawBobber(G);
  drawAngler(G);

  // bite callout
  if (c.state === "waiting" && c.biteT > 0) {
    const bx = c.bobber.x, by = spot.waterY - 56 + Math.sin(G.time * 14) * 3;
    ctx.save();
    ctx.fillStyle = "#ffd94d";
    ctx.strokeStyle = "#7a4a12";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    label(ctx, "!", bx, by + 11, "#7a4a12", 30, "center", 800);
    ctx.restore();
  }
  if (c.state === "fight" && c.surge === "telegraph") {
    label(ctx, "⚠", G.spot.seat.x + c.dist, spot.waterY - 44, "#ffb4a2", 30, "center", 800);
  }

  // particles
  for (const p of G.particles) {
    const a = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color + (a * 0.9) + ")";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  drawMeters(G);

  // toasts
  G.toasts.forEach((t, i) => {
    const alpha = Math.min(1, t.t / 0.25) * Math.min(1, (t.life - t.t) / 0.5);
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    label(ctx, t.text, 512, 156 + i * 30, t.color, 21, "center", 700);
    ctx.restore();
  });
}
