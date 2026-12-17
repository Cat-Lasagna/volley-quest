// ─────────────────────────────────────────────────────────────────────────────
// Drill generator: builds one complete "rep" — the setter's set, the hitter's
// approach & jump, the struck ball's launch state and the full predicted
// trajectory. All shot targets are solved through the real physics model, so
// where the ball goes is exactly where the simulation sends it.
// ─────────────────────────────────────────────────────────────────────────────
import { BALL, COURT, PLAYER, LEVELS } from './config.js';
import { simulate, solveLaunch, descentAtHeight } from './physics.js';

export const BASE = { x: 0, z: 5.4 };

// Spike contact geometry (men's net). Hitter approaches from the left pin
// (our right, x > 0) or the right pin (our left, x < 0, left-handed hitter).
const SPIKE = {
  contactY: 3.0,
  contactX: 3.64,
  contactZ: -1.68,
  plantX: 3.82,
  plantZ: -1.9,
  startX: 4.6,
  startZ: -4.9,
  jumpT: 0.86,
  jumpH: 0.72,
  contactU: 0.62,
  contactT: 2.0, // seconds from "go" to hand-ball contact
  approachStart: 0.58,
  setterReleaseT: 0.55,
};

export const SPIKE_TAKEOFF_T = SPIKE.contactT - SPIKE.contactU * SPIKE.jumpT;
export const SPIKE_LAND_T = SPIKE.contactT + (1 - SPIKE.contactU) * SPIKE.jumpT;

// Serve geometry
const SERVE = {
  contactT: 1.15,
  tossReleaseT: 0.25,
  standZ: -10.05,
  jumpStartZ: -10.95,
  jumpPlantZ: -10.08,
  jumpT: 0.72,
  jumpH: 0.62,
  floatHopH: 0.1,
  floatJumpT: 0.5,
  contactU: 0.62,
};

const rand = (rng, a, b) => a + (b - a) * rng();
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];

function netClearance(traj) {
  // lowest height at which the ball crosses the net plane z = 0
  const pts = traj.points;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if ((a.z < 0 && b.z >= 0) || (a.z > 0 && b.z <= 0)) {
      const f = (0 - a.z) / (b.z - a.z || 1e-9);
      return a.y + (b.y - a.y) * f;
    }
  }
  return null;
}

function clearsNet(traj, netHeight) {
  const y = netClearance(traj);
  return y !== null && y > netHeight + BALL.radius + 0.02;
}

const ALLOWANCE = { rookie: 0.55, club: 0.95, pro: 1.25 };

function reachable(crossing, tFromContact, base, level) {
  const d = Math.hypot(crossing.x - base.x, crossing.z - base.z);
  return d <= level.moveSpeed * tFromContact + ALLOWANCE[level.id];
}

// Shot templates. `x` and `z` are LANDING coordinates (centre of ball on floor)
// on the player's side (z > 0). `rel` values are relative to the attacking pin.
const SPIKE_TEMPLATES = [
  {
    kind: 'spike', name: 'Cross-court spike', weight: 3.0, speed: 12.6, spin: 0.2,
    sample: (rng) => ({ x: -rand(rng, 2.1, 3.3), z: rand(rng, 6.6, 8.1) }),
  },
  {
    kind: 'spike', name: 'Line spike', weight: 2.2, speed: 12.2, spin: 0.2,
    sample: (rng) => ({ x: rand(rng, 2.6, 3.6), z: rand(rng, 6.6, 8.2) }),
  },
  {
    kind: 'spike', name: 'Sharp cross spike', weight: 1.8, speed: 11.8, spin: 0.2,
    sample: (rng) => ({ x: -rand(rng, 1.0, 2.3), z: rand(rng, 4.4, 5.8) }),
  },
  {
    kind: 'spike', name: 'Seam spike', weight: 1.2, speed: 11.4, spin: 0.2,
    sample: (rng) => ({ x: rand(rng, -0.6, 0.9), z: rand(rng, 6.8, 8.2) }),
  },
  {
    kind: 'tip', name: 'Tip over the block', weight: 2.0, T: 1.18, spin: 0.02,
    sample: (rng) => ({ x: rand(rng, 0.3, 1.9), z: rand(rng, 2.5, 3.7) }),
  },
  {
    kind: 'roll', name: 'Roll shot deep', weight: 1.2, T: 1.38, spin: 0.1,
    sample: (rng) => ({ x: rand(rng, -0.8, 1.0), z: rand(rng, 7.2, 8.3) }),
  },
];

function pickWeighted(rng, items) {
  const total = items.reduce((s, it) => s + (it.weight ?? 1), 0);
  let r = rng() * total;
  for (const it of items) { r -= it.weight ?? 1; if (r <= 0) return it; }
  return items[items.length - 1];
}

// ── Spike rep ───────────────────────────────────────────────────────────────
export function buildSpikeRep(level, rng = Math.random, base = BASE, opts = {}) {
  const side = opts.side ?? (rng() < 0.5 ? 1 : -1);
  const netH = opts.netHeight ?? COURT.netHeightMen;
  const C = { x: side * SPIKE.contactX, y: SPIKE.contactY, z: SPIKE.contactZ };

  let chosen = null;
  for (let attempt = 0; attempt < 80 && !chosen; attempt++) {
    const tpl = pickWeighted(rng, SPIKE_TEMPLATES);
    const rel = tpl.sample(rng);
    // mirror x for the right pin so each shot type maps onto its own side
    const tx = side > 0 ? rel.x : -rel.x;
    const tz = rel.z;
    if (Math.abs(tx) > 4.0 || tz < 2.0 || tz > 8.4) continue;
    // tip only over the front zone; spikes never land in front of the attack line
    if (tpl.kind === 'tip' && tz > 3.8) continue;
    if (tpl.kind !== 'tip' && tz < 4.0) continue;

    const horiz = Math.hypot(tx - C.x, tz - C.z);
    let T;
    if (tpl.T) T = tpl.T * level.flight;
    else T = Math.max(0.62, (horiz / tpl.speed) * level.flight);
    T *= 0.97 + rng() * 0.06;
    T = Math.max(0.58, T);

    const cl = tpl.spin ?? 0.18;
    // topspin for the travelling direction +Z: ω = (+|ω|, 0, 0)
    const spin = cl ? { x: 26, y: (rng() - 0.5) * 6, z: (rng() - 0.5) * 4, cl } : null;
    const sol = solveLaunch(C, tx, BALL.radius, tz, T, spin);
    if (sol.residual > 0.02) continue;
    const traj = simulate(C, sol.v0, spin);
    if (!traj.landing) continue;
    if (!clearsNet(traj, netH)) continue;
    const cross = descentAtHeight(traj.points, PLAYER.contactHeight);
    if (!cross) continue;
    const tFromContact = cross.t;
    if (!reachable(cross, tFromContact, base, level)) continue;
    // the ball must actually be on the player's side when it is played
    if (cross.z < 1.2) continue;

    chosen = { tpl, tx, tz, T, spin, sol, traj, cross, tFromContact };
  }
  if (!chosen) {
    // extremely defensive fallback (shouldn't happen)
    return buildSpikeRep(level, rng, base, { ...opts, side: 1 });
  }

  const { tpl, tx, tz, T, spin, sol, traj, cross, tFromContact } = chosen;

  // Setter & the set
  const setterX = side * 0.85;
  const setterZ = -0.55;
  const R = { x: side * 0.55, y: 2.36, z: -0.42 };
  const Tset = SPIKE.contactT - SPIKE.setterReleaseT;
  const setSol = solveLaunch(R, C.x, C.y, C.z, Tset, null);
  // we don't care about the set continuing past contact

  const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  const plant = { x: side * SPIKE.plantX, z: SPIKE.plantZ };
  const start = { x: side * SPIKE.startX, z: SPIKE.startZ };
  // Approach runs toward the net with a slight angle toward the middle.
  const hitterYaw = side > 0 ? -0.2 : 0.2;

  const speed0 = Math.hypot(sol.v0.x, sol.v0.y, sol.v0.z);
  const impact = traj.landing ? Math.hypot(traj.landing.vel.x, traj.landing.vel.y, traj.landing.vel.z) : 0;

  return {
    drill: 'spike',
    kind: tpl.kind,
    name: tpl.name,
    side,
    pinName: side > 0 ? 'attacker on your right' : 'attacker on your left', // +X is the defender's right
    level: level.id,
    contactT: SPIKE.contactT,
    timeline: {
      approachStart: SPIKE.approachStart,
      takeoffT: SPIKE_TAKEOFF_T,
      contactT: SPIKE.contactT,
      landT: SPIKE_LAND_T,
      setterReleaseT: SPIKE.setterReleaseT,
    },
    setter: { x: setterX, z: setterZ, yaw: yawTo({ x: setterX, z: setterZ }, C), releasePoint: R, releaseT: SPIKE.setterReleaseT, set: { v0: setSol.v0, spin: null } },
    hitter: { side, start, plant, yaw: hitterYaw, jumpT: SPIKE.jumpT, jumpH: SPIKE.jumpH, handed: side > 0 ? 'R' : 'L' },
    hit: { from: C, v0: sol.v0, spin, T, launchSpeed: speed0, impactSpeed: impact },
    predicted: { points: traj.points, crossing: cross, landing: traj.landing },
    target: { x: cross.x, z: cross.z, t: cross.t, fromContact: tFromContact },
    landing: { x: traj.landing.pos.x, z: traj.landing.pos.z, t: traj.landing.t },
    hintText: `${tpl.name} · ${side > 0 ? 'from your right' : 'from your left'}`,
  };
}

// ── Serve rep ───────────────────────────────────────────────────────────────
export function buildServeRep(level, rng = Math.random, base = BASE, opts = {}) {
  const netH = opts.netHeight ?? COURT.netHeightMen;

  let chosen = null;
  for (let attempt = 0; attempt < 80 && !chosen; attempt++) {
    const jump = rng() < 0.45;
    const sx = rand(rng, -3.0, 3.0);
    const rootZ = jump ? SERVE.jumpPlantZ : SERVE.standZ;

    // serve types: standing float (no spin), jump float (no spin), jump topspin
    const topspin = jump && rng() < 0.55;
    const spin = topspin ? { x: 26, y: (rng() - 0.5) * 4, z: 0, cl: 0.16 } : null;

    const tx = rand(rng, -3.5, 3.5);
    const tz = rand(rng, 2.2, 7.6);
    if (Math.abs(tx) > 3.8 || tz < 2.0 || tz > 7.9) continue;

    // contact point (right hand overhead, slightly in front of the server)
    const liftContact = jump ? 4 * SERVE.jumpH * SERVE.contactU * (1 - SERVE.contactU)
                             : 4 * SERVE.floatHopH * SERVE.contactU * (1 - SERVE.contactU);
    const C = {
      x: sx - 0.214,
      y: 1.56 * (1.0) + liftContact + 0.76,
      z: rootZ + 0.22,
    };
    // Real serve flight: jump serves ~15–18 m/s crossing speed, standing
    // floats ~10–12 m/s (≈ 40–45 km/h off the hand) with gravity + drag.
    const Tbase = jump
      ? Math.max(0.86, Math.hypot(tx - C.x, tz - C.z) / 14.5)
      : Math.max(1.0, Math.hypot(tx - C.x, tz - C.z) / 11.2);
    let T = Tbase * level.flight * (0.96 + rng() * 0.08);
    T = Math.max(0.85, T);

    const sol = solveLaunch(C, tx, BALL.radius, tz, T, spin);
    if (sol.residual > 0.02) continue;
    const traj = simulate(C, sol.v0, spin);
    if (!traj.landing) continue;
    if (!clearsNet(traj, netH)) continue;
    const cross = descentAtHeight(traj.points, PLAYER.contactHeight);
    if (!cross) continue;
    const tFromContact = cross.t;
    if (!reachable(cross, tFromContact, base, level)) continue;
    if (cross.z < 1.2) continue;

    chosen = { jump, sx, rootZ, topspin, spin, tx, tz, T, C, sol, traj, cross, tFromContact, liftContact };
  }
  if (!chosen) return buildServeRep(level, rng, base, opts);

  const { jump, sx, rootZ, topspin, spin, tx, tz, T, C, sol, traj, cross, tFromContact, liftContact } = chosen;

  const Tj = jump ? SERVE.jumpT : SERVE.floatJumpT;
  const takeoffT = SERVE.contactT - SERVE.contactU * Tj;
  const landT = takeoffT + Tj;

  // Toss: ball leaves the left hand at tossReleaseT and arrives at C at contactT
  const tossT = SERVE.contactT - SERVE.tossReleaseT;
  const P0 = { x: sx + 0.22, y: 1.95, z: rootZ + 0.36 };
  const tossSol = solveLaunch(P0, C.x, C.y, C.z, tossT, null);
  const tossTraj = simulate(P0, tossSol.v0, null, { maxT: tossT + 0.05 });

  const speed0 = Math.hypot(sol.v0.x, sol.v0.y, sol.v0.z);
  const impact = Math.hypot(traj.landing.vel.x, traj.landing.vel.y, traj.landing.vel.z);
  const kindName = topspin ? 'Jump topspin serve' : jump ? 'Jump float serve' : 'Standing float serve';

  return {
    drill: 'serve',
    kind: topspin ? 'jumpTopspin' : jump ? 'jumpFloat' : 'float',
    name: kindName,
    side: 0,
    pinName: '',
    level: level.id,
    jump,
    contactT: SERVE.contactT,
    timeline: {
      tossReleaseT: SERVE.tossReleaseT,
      takeoffT,
      contactT: SERVE.contactT,
      landT,
    },
    server: {
      x: sx, z: rootZ, startZ: jump ? SERVE.jumpStartZ : rootZ,
      yaw: Math.atan2(C.x - sx, C.z - rootZ), handed: 'R',
      tossReleaseT: SERVE.tossReleaseT, tossFrom: P0, toss: { v0: tossSol.v0, spin: null },
      jumpT: Tj, jumpH: jump ? SERVE.jumpH : SERVE.floatHopH,
    },
    hit: { from: C, v0: sol.v0, spin, T, launchSpeed: speed0, impactSpeed: impact },
    predicted: { points: traj.points, crossing: cross, landing: traj.landing },
    target: { x: cross.x, z: cross.z, t: cross.t, fromContact: tFromContact },
    landing: { x: traj.landing.pos.x, z: traj.landing.pos.z, t: traj.landing.t },
    hintText: `${kindName} · ${(traj.landing.t).toFixed(2)} s flight`,
  };
}

export function buildRep(drill, levelId, rng = Math.random, base = BASE, opts = {}) {
  const level = typeof levelId === 'string' ? LEVELS[levelId] : levelId;
  if (drill === 'mix') {
    const d = rng() < (level.serveRatio ?? 0.45) ? 'serve' : 'spike';
    return buildRep(d, level, rng, base, opts);
  }
  return drill === 'serve' ? buildServeRep(level, rng, base, opts) : buildSpikeRep(level, rng, base, opts);
}
