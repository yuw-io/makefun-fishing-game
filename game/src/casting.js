// Tideledger casting: charge, cast, read the nibble, hook, and the reel fight.
// One state machine; render.js draws whatever state it finds here.

import { BAITS, JUNK, LINES, RODS, phaseOf } from "./data.js";
import { FIELD, depthY, rollSpecies, rollWeight, splash, sparkle, bubbles } from "./world.js";
import { sfx } from "./audio.js";

export function rodOf(G) { return RODS[G.gear.rod]; }
export function lineOf(G) { return LINES[G.gear.line]; }
export function baitOf(G) { return BAITS.find((b) => b.id === G.bait); }

export function newCast() {
  return {
    state: "idle", power: 0, chargeDir: 1, t: 0,
    bobber: { x: 0, y: 0 }, lure: { x: 0, y: 0 },
    from: { x: 0, y: 0 }, toX: 0, fish: null, junk: null,
    waitT: 0, nibblesLeft: 0, nibbleT: 0, dip: 0, biteT: 0,
    dist: 0, tension: 0, stamina: 0, slackT: 0,
    surge: "calm", surgeT: 2, leapT: 0, perfect: false, baitId: null, caughtPos: null,
  };
}

export function rodTip(G) {
  const seat = G.spot.seat;
  const reelPose = G.cast.state === "fight" || G.cast.state === "caught";
  const bob = Math.sin(G.time * 1.6) * 2.5;
  const bend = G.cast.state === "charging" ? G.cast.power * 22
    : G.cast.state === "fight" ? 10 + (G.cast.tension / lineOf(G).cap) * 26 : 0;
  // offsets measured from the painted sprites: idle rod stands near-vertical,
  // the reel pose leans into a bent rod reaching farther right
  return {
    x: seat.x + (reelPose ? 76 : 6) - bend * 0.35,
    y: seat.y - 145 + bob + bend,
  };
}

export function startCharge(G) {
  if (G.cast.state !== "idle" || G.panel || G.card) return;
  if ((G.baitStock[G.bait] || 0) <= 0) {
    G.toast("Out of " + baitOf(G).name + " — open the shop (B)", "#ffb4a2");
    sfx.denied();
    return;
  }
  G.cast.state = "charging";
  G.cast.power = 0; G.cast.chargeDir = 1;
}

export function releaseCast(G) {
  const c = G.cast;
  if (c.state !== "charging") return;
  const rod = rodOf(G);
  c.perfect = c.power >= 0.72 && c.power <= 0.94;
  c.toX = Math.min(FIELD.right - 14, G.spot.seat.x + 170 + c.power * rod.cast);
  c.from = rodTip(G);
  c.state = "flying"; c.t = 0;
  c.baitId = G.bait;
  if (G.bait !== "spinner") { G.baitStock[G.bait]--; if (G.onBaitSpent) G.onBaitSpent(); }
  sfx.cast();
  if (c.perfect) G.toast("Perfect cast ✦", "#ffe3a3");
}

function landCast(G) {
  const c = G.cast;
  c.state = "waiting";
  c.bobber = { x: c.toX, y: G.spot.waterY };
  const bait = baitOf(G);
  c.lure = { x: c.toX, y: depthY(G.spot, bait.depth) };
  splash(G, c.toX, G.spot.waterY, 30, 1);
  sfx.splash();
  // decide who comes to look: junk on the bottom, else a rolled species
  c.junk = null; c.fish = null;
  const junkChance = bait.depth === 2 ? 0.11 : 0.03;
  if (G.rng() < junkChance) {
    const roll = G.rng();
    c.junk = roll < 0.62 ? JUNK[0] : roll < 0.86 ? JUNK[1]
      : roll < 0.97 || G.spot.id !== "reef" ? JUNK[2] : JUNK[3];
    c.waitT = 2.2 + G.rng() * 2.6;
    c.nibblesLeft = 0;
    return;
  }
  const sp = rollSpecies(G.spot.id, G.minutes, G.bait, G.rng);
  let fish = G.fish.find((f) => f.sp.id === sp.id && f.state === "wander");
  if (!fish) {  // dress the farthest wanderer as the rolled species
    fish = G.fish.filter((f) => f.state === "wander")
      .sort((a, b) => Math.abs(b.x - c.toX) - Math.abs(a.x - c.toX))[0];
    fish.sp = sp; fish.kg = rollWeight(sp, G.rng);
  }
  c.fish = fish;
  fish.state = "approach";
  fish.targetX = c.lure.x + (fish.x < c.lure.x ? -34 : 34);
  fish.targetY = c.lure.y;
  const activity = sp.phases[phaseOf(G.minutes)] || 1;
  c.waitT = Math.max(0.8, (3.6 - activity * 0.4) * (0.7 + G.rng() * 0.7) * (c.perfect ? 0.55 : 1));
  c.nibblesLeft = Math.floor(G.rng() * 3.4);
}

export function pressAction(G) {
  const c = G.cast;
  if (c.state === "waiting") {
    if (c.biteT > 0) hookFish(G);
    else if (c.fish && nearLure(G)) scareFish(G, "Too soon — it spooked!");
  }
}

function nearLure(G) {
  const c = G.cast;
  return c.fish && Math.hypot(c.fish.x - c.lure.x, c.fish.y - c.lure.y) < 90;
}

function scareFish(G, why) {
  const c = G.cast;
  if (c.fish) { c.fish.state = "wander"; c.fish.dir = c.fish.x < c.lure.x ? -1 : 1; c.fish = null; }
  splash(G, c.bobber.x, G.spot.waterY, 16, 0.7);
  sfx.escape();
  G.toast(why, "#ffb4a2");
  endCast(G);
}

function hookFish(G) {
  const c = G.cast;
  c.biteT = 0;
  c.state = "fight";
  const strength = c.junk ? 0.05 : c.fish.sp.strength;
  c.dist = Math.max(150, c.bobber.x - G.spot.seat.x);
  c.tension = lineOf(G).cap * 0.32;
  c.stamina = 26 + strength * 78;
  c.slackT = 0; c.surge = "calm"; c.surgeT = 1.6 + G.rng() * 1.6; c.leapT = 0;
  if (c.fish) c.fish.state = "hooked";
  splash(G, c.bobber.x, G.spot.waterY, 34, 1.15);
  sfx.hook(); sfx.splash(true);
  G.toast(c.junk ? "Something heavy…" : "Hooked! Hold to reel, ease off on the surge", "#ffe3a3");
}

export function reelInEmpty(G) {
  const c = G.cast;
  if (c.state !== "waiting") return;
  if (c.fish) { c.fish.state = "wander"; c.fish = null; }
  if (c.baitId && c.baitId !== "spinner") G.baitStock[c.baitId] = (G.baitStock[c.baitId] || 0) + 1;
  G.toast("Reeled in — bait saved", "#b9c6c2");
  endCast(G);
}

function endCast(G) {
  const keep = { state: "idle" };
  Object.assign(G.cast, newCast(), keep);
}

function landCatch(G) {
  const c = G.cast;
  c.state = "caught"; c.t = 0;
  const seat = G.spot.seat;
  c.from = { x: seat.x + c.dist, y: G.spot.waterY - 6 };
  splash(G, c.from.x, G.spot.waterY, 40, 1.3);
  sfx.splash(true);
}

function finishCatch(G) {
  const c = G.cast;
  let entry;
  if (c.junk) {
    entry = { id: c.junk.id, name: c.junk.name, kg: null, price: c.junk.price,
      rarity: c.junk.price >= 90 ? 2 : 0, junk: true, note: c.junk.note, prize: false };
  } else {
    const sp = c.fish.sp;
    const kg = c.fish.kg;
    const prize = kg >= sp.kg[0] + (sp.kg[1] - sp.kg[0]) * 0.82;
    entry = { id: sp.id, name: sp.name, kg, rarity: sp.rarity, junk: false,
      price: Math.max(1, Math.round(sp.price * kg * (prize ? 1.6 : 1))),
      note: sp.note, prize };
    G.fish = G.fish.filter((f) => f !== c.fish);
  }
  endCast(G);
  G.onCatch(entry);
}

function loseFish(G, why, snap = false) {
  const c = G.cast;
  if (c.fish) {
    const fleeing = c.fish;
    fleeing.state = "wander";
    fleeing.dir = 1; fleeing.speed = 90;
    setTimeout(() => { fleeing.speed = 26; }, 900);
    c.fish = null;
  }
  if (snap) sfx.snap(); else sfx.escape();
  splash(G, G.spot.seat.x + c.dist, G.spot.waterY, 22, 0.9);
  G.toast(why, "#ffb4a2");
  endCast(G);
}

export function updateCasting(G, dt) {
  const c = G.cast;
  c.t += dt;
  c.dip = Math.max(0, c.dip - dt * 26);

  if (c.state === "charging") {
    c.power += c.chargeDir * dt / 1.05;
    if (c.power >= 1) { c.power = 1; c.chargeDir = -0.55; }
    if (c.power <= 0.08 && c.chargeDir < 0) c.chargeDir = 1;
    return;
  }

  if (c.state === "flying") {
    const k = Math.min(1, c.t / 0.78);
    const x = c.from.x + (c.toX - c.from.x) * k;
    const arc = Math.sin(k * Math.PI) * (90 + (c.toX - c.from.x) * 0.22);
    c.bobber = { x, y: c.from.y + (G.spot.waterY - c.from.y) * k - arc };
    c.lure = { x: x - 6, y: c.bobber.y + 16 };
    if (k >= 1) landCast(G);
    return;
  }

  if (c.state === "waiting") {
    c.bobber.y = G.spot.waterY + Math.sin(G.time * 2.2) * 2.4 + c.dip;
    const bait = baitOf(G);
    c.lure.x += (c.bobber.x - c.lure.x) * dt * 2;
    c.lure.y += (depthY(G.spot, bait.depth) - c.lure.y) * dt * 1.4;
    if (c.fish) { c.fish.targetX = c.lure.x + (c.fish.x < c.lure.x ? -30 : 30); c.fish.targetY = c.lure.y; }

    if (c.biteT > 0) {
      c.biteT -= dt;
      c.dip = 15;
      if (c.biteT <= 0) scareFish(G, "It took the bait and left…");
      return;
    }
    const arrived = c.junk ? true : nearLure(G);
    if (!arrived) return;
    c.waitT -= dt;
    if (c.waitT > 0) return;
    if (c.nibblesLeft > 0) {
      c.nibblesLeft--;
      c.dip = 6;
      c.waitT = 0.55 + G.rng() * 0.85;
      G.ripples.push({ x: c.bobber.x, y: G.spot.waterY, r: 4, t: 0, life: 1.1 });
      bubbles(G, c.lure.x, c.lure.y, 4);
      sfx.nibble();
      return;
    }
    // the real bite
    const rarity = c.junk ? 0 : c.fish.sp.rarity;
    c.biteT = 1.08 - rarity * 0.1;
    c.dip = 15;
    splash(G, c.bobber.x, G.spot.waterY, 14, 0.6);
    sfx.bite();
    return;
  }

  if (c.state === "fight") {
    const cap = lineOf(G).cap;
    const strength = (c.junk ? 0.05 : c.fish.sp.strength) * (c.stamina <= 0 ? 0.45 : 1);
    // surge cycle: calm -> telegraph -> surge
    c.surgeT -= dt;
    if (c.surgeT <= 0) {
      if (c.surge === "calm") { c.surge = "telegraph"; c.surgeT = 0.55; }
      else if (c.surge === "telegraph") { c.surge = "surge"; c.surgeT = 0.8 + G.rng() * 0.7; bubbles(G, G.spot.seat.x + c.dist, G.spot.waterY + 30, 10); }
      else { c.surge = "calm"; c.surgeT = (1.7 + G.rng() * 1.8) * (c.stamina <= 0 ? 1.7 : 1); }
    }
    const surging = c.surge === "surge";
    if (G.holding) {
      c.dist -= rodOf(G).reel * dt * (surging ? 0.25 : 1);
      c.tension += (22 + strength * 36 + (surging ? 54 : 0)) * dt;
      if (G.rng() < dt * 14) sfx.reelClick();
    } else {
      c.tension -= 60 * dt;
      if (surging) c.dist += (34 + strength * 66) * dt;
      else c.dist += 5 * dt;
    }
    c.tension = Math.max(0, c.tension);
    if (c.tension > cap * 0.55 && G.rng() < dt * 6) sfx.creak(c.tension / cap);
    const zone = c.tension / cap;
    if (zone > 0.2 && zone < 0.92) c.stamina -= dt * 8;
    if (zone < 0.09) { c.slackT += dt; if (c.slackT > 2.4) return loseFish(G, "Slack line — it shook the hook free"); }
    else c.slackT = Math.max(0, c.slackT - dt * 2);
    if (c.tension >= cap) return loseFish(G, "The line snapped!", true);
    c.dist = Math.min(c.dist, FIELD.right - G.spot.seat.x);
    // fish position: deep when far, surfacing and leaping when close
    const fx = G.spot.seat.x + c.dist;
    const surfaceK = Math.max(0, Math.min(1, (230 - c.dist) / 160));
    let fy = c.lure.y + (G.spot.waterY + 16 - c.lure.y) * surfaceK;
    c.leapT -= dt;
    if (surfaceK > 0.55 && c.leapT <= 0 && G.rng() < dt * 0.8) {
      c.leapT = 0.62;
      splash(G, fx, G.spot.waterY, 26, 1.1);
      sfx.splash();
    }
    if (c.leapT > 0) fy -= Math.sin((0.62 - c.leapT) / 0.62 * Math.PI) * 74;
    if (c.fish) { c.fish.x = fx; c.fish.y = fy; c.fish.dir = -1; }
    c.bobber = { x: fx - 8, y: Math.min(G.spot.waterY + c.dip, fy - 10) };
    c.lure = { x: fx - 16, y: fy };
    if (c.dist <= 66) landCatch(G);
    return;
  }

  if (c.state === "caught") {
    const k = Math.min(1, c.t / 0.85);
    const seat = G.spot.seat;
    const tx = seat.x + 44, ty = seat.y + 6;
    const x = c.from.x + (tx - c.from.x) * k;
    const y = c.from.y + (ty - c.from.y) * k - Math.sin(k * Math.PI) * 130;
    if (c.fish) { c.fish.x = x; c.fish.y = y; }
    c.caughtPos = { x, y, k };
    if (k >= 1) {
      sparkle(G, tx, ty - 10, 26);
      finishCatch(G);
    }
  }
}
