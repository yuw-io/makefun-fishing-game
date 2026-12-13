// Tideledger world: the ambient fish population, particles and ripples.
// Fish wander their depth band; the casting module borrows one when it bites.

import { SPECIES, phaseOf } from "./data.js";

export const FIELD = { left: 430, right: 1006, bottom: 736 };

export function depthY(spot, depth, jitter = 0) {
  const top = spot.waterY + 44;
  const span = FIELD.bottom - top;
  return top + span * [0.16, 0.48, 0.82][depth] + jitter;
}

export function rollSpecies(spotId, minutes, baitId, rng = Math.random) {
  const phase = phaseOf(minutes);
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotId)) continue;
    let w = sp.phases[phase];
    if (w <= 0) continue;
    if (baitId && sp.baits.includes(baitId)) w *= 3.2;
    else if (baitId) w *= 0.35;
    w *= [10, 4.2, 1.5, 0.42][sp.rarity];
    pool.push([sp, w]);
  }
  let total = pool.reduce((a, [, w]) => a + w, 0);
  let roll = rng() * total;
  for (const [sp, w] of pool) { roll -= w; if (roll <= 0) return sp; }
  return pool[0][0];
}

export function rollWeight(sp, rng = Math.random) {
  const [lo, hi] = sp.kg;
  const t = Math.pow(rng(), 1.6);            // most fish modest, a few are prizes
  return lo + (hi - lo) * t;
}

export function makeFish(sp, spot, rng = Math.random) {
  const dir = rng() < 0.5 ? -1 : 1;
  return {
    sp, x: FIELD.left + rng() * (FIELD.right - FIELD.left),
    y: depthY(spot, sp.depth, (rng() - 0.5) * 36),
    dir, speed: 14 + rng() * 22, phase: rng() * Math.PI * 2,
    state: "wander", targetX: 0, targetY: 0, kg: rollWeight(sp, rng),
    wiggle: 2 + rng() * 2,
  };
}

export function stockPond(G) {
  G.fish = [];
  for (let i = 0; i < 8; i++) {
    const sp = rollSpecies(G.spot.id, G.minutes, null, G.rng);
    G.fish.push(makeFish(sp, G.spot, G.rng));
  }
}

export function updateFish(G, dt) {
  const spot = G.spot;
  for (const f of G.fish) {
    f.phase += dt * f.wiggle;
    if (f.state === "wander") {
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(f.phase * 0.7) * 6 * dt;
      const homeY = depthY(spot, f.sp.depth);
      f.y += (homeY - f.y) * 0.12 * dt;
      if (f.x < FIELD.left + 30) f.dir = 1;
      if (f.x > FIELD.right - 30) f.dir = -1;
      if (G.rng() < dt * 0.02) f.dir *= -1;
    } else if (f.state === "approach" || f.state === "hooked") {
      const dx = f.targetX - f.x, dy = f.targetY - f.y;
      const dist = Math.hypot(dx, dy) || 1;
      const speed = f.state === "hooked" ? 340 : 95;
      const step = Math.min(dist, speed * dt);
      f.x += (dx / dist) * step;
      f.y += (dy / dist) * step;
      if (Math.abs(dx) > 4) f.dir = dx > 0 ? 1 : -1;
    }
    if (f.state !== "hooked") f.y = Math.max(spot.waterY + 30, Math.min(FIELD.bottom, f.y));
  }
  // keep the pond stocked as fish are caught or scared off
  while (G.fish.length < 8) {
    const sp = rollSpecies(G.spot.id, G.minutes, null, G.rng);
    const f = makeFish(sp, G.spot, G.rng);
    f.x = G.rng() < 0.5 ? FIELD.left + 10 : FIELD.right - 10;
    G.fish.push(f);
  }
}

export function splash(G, x, y, count = 26, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (G.rng() - 0.5) * 1.7;
    const v = (60 + G.rng() * 190) * power;
    G.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.55 + G.rng() * 0.5, t: 0, size: 1.6 + G.rng() * 3.2,
      kind: "drop", color: "rgba(220,244,255,",
    });
  }
  G.ripples.push({ x, y, r: 6, t: 0, life: 1.5 });
  G.ripples.push({ x, y, r: 2, t: -0.22, life: 1.5 });
}

export function sparkle(G, x, y, count = 22, color = "rgba(255,214,110,") {
  for (let i = 0; i < count; i++) {
    const a = G.rng() * Math.PI * 2;
    const v = 24 + G.rng() * 90;
    G.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 36,
      life: 0.7 + G.rng() * 0.7, t: 0, size: 1.8 + G.rng() * 2.6,
      kind: "spark", color,
    });
  }
}

export function bubbles(G, x, y, count = 8) {
  for (let i = 0; i < count; i++) {
    G.particles.push({
      x: x + (G.rng() - 0.5) * 26, y: y + (G.rng() - 0.5) * 14,
      vx: (G.rng() - 0.5) * 12, vy: -26 - G.rng() * 34,
      life: 0.9 + G.rng() * 0.8, t: 0, size: 1.4 + G.rng() * 2.8,
      kind: "bubble", color: "rgba(200,238,255,",
    });
  }
}

export function updateParticles(G, dt) {
  for (const p of G.particles) {
    p.t += dt;
    if (p.kind === "drop") p.vy += 620 * dt;
    if (p.kind === "spark") { p.vy += 60 * dt; p.vx *= 0.985; }
    if (p.kind === "bubble") p.x += Math.sin(p.t * 9 + p.y) * 14 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  G.particles = G.particles.filter((p) => p.t < p.life);
  for (const r of G.ripples) { r.t += dt; if (r.t > 0) r.r += 46 * dt; }
  G.ripples = G.ripples.filter((r) => r.t < r.life);
}
