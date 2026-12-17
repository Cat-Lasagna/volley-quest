// Procedural animation poses. Each function returns a fresh pose object
// (see makePose in human.js). Character faces +Z; +X is the character's LEFT.
// Convention reminder: limbs hang down at rotation 0.
//   shoulder.rotation.x < 0  → arm forward/up       (x = -π ≈ straight up)
//   shoulder.rotation.z > 0  → left arm out / right arm out is z < 0
//   hip.rotation.x < 0       → thigh forward (flexion)
//   knee > 0                 → knee flexion
//   spine/chest.rotation.x > 0 → lean forward
//   chest.rotation.y < 0     → torso opens to the character's RIGHT
import { makePose } from './human.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3);
export const easeIn = (k) => Math.pow(clamp(k), 3);
export const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

const mix = (p, a, b, k) => {
  // mix a target pose (partial) into p
  for (const key of Object.keys(b)) {
    if (Array.isArray(b[key])) p[key] = lerp3(a[key] ?? p[key], b[key], k);
    else p[key] = lerp(a[key] ?? p[key], b[key], k);
  }
  return p;
};

// ── Standing / ready ────────────────────────────────────────────────────────
export function idlePose(t = 0, seed = 0) {
  const br = Math.sin(t * 1.5 + seed * 2.1);
  const sway = Math.sin(t * 0.7 + seed);
  return makePose({
    spine: [0.04 + 0.015 * br, 0.03 * sway, 0],
    chest: [-0.02 + 0.02 * br, 0.03 * sway, 0],
    head: [0.02 * Math.sin(t * 0.6 + seed * 3), 0.12 * Math.sin(t * 0.4 + seed), 0],
    armL: [0.05 * br, 0, 0.12 + 0.015 * br],
    armR: [0.05 * br, 0, -0.12 - 0.015 * br],
    elbowL: 0.16, elbowR: 0.16,
    legL: [0, 0, 0.05], legR: [0, 0, -0.05],
    kneeL: 0.04, kneeR: 0.04,
  });
}

/** Low defensive stance: knees bent, chest forward, arms out in front. */
export function readyPose(t = 0, seed = 0) {
  const b = Math.sin(t * 2.0 + seed * 1.7);
  const sh = Math.sin(t * 0.9 + seed);
  return makePose({
    spine: [0.36 + 0.02 * b, 0.05 * sh, 0],
    chest: [0.12 + 0.02 * b, 0.05 * sh, 0],
    head: [-0.34, 0.04 * sh, 0],
    armL: [-0.62 + 0.04 * b, 0.15, 0.26],
    armR: [-0.62 + 0.04 * b, -0.15, -0.26],
    elbowL: 0.85, elbowR: 0.85,
    handL: [-0.25, 0, 0], handR: [-0.25, 0, 0],
    legL: [-0.55 - 0.03 * b, 0, 0.16],
    legR: [-0.55 - 0.03 * b, 0, -0.16],
    kneeL: 0.98 + 0.05 * b, kneeR: 0.98 + 0.05 * b,
  });
}

/** Hands on knees, catching breath. */
export function tiredPose(t = 0, seed = 0) {
  const b = Math.sin(t * 1.8 + seed);
  return makePose({
    spine: [0.62 + 0.03 * b, 0, 0],
    chest: [0.28, 0, 0],
    head: [-0.45, 0.05 * Math.sin(t * 0.5 + seed), 0],
    armL: [-0.55, 0.1, 0.18], armR: [-0.55, -0.1, -0.18],
    elbowL: 0.35, elbowR: 0.35,
    legL: [-0.48, 0, 0.12], legR: [-0.48, 0, -0.12],
    kneeL: 0.9, kneeR: 0.9,
  });
}

/** Arms-up celebration with a little bounce. */
export function celebratePose(t = 0, seed = 0) {
  const b = Math.abs(Math.sin(t * 5 + seed));
  return makePose({
    lift: 0.06 * b,
    spine: [-0.08, 0, 0],
    chest: [-0.1, 0, 0],
    head: [-0.15, 0.1 * Math.sin(t * 2 + seed), 0],
    armL: [-2.75, 0, 0.38 + 0.12 * Math.sin(t * 9 + seed)],
    armR: [-2.75, 0, -0.38 - 0.12 * Math.sin(t * 9 + seed)],
    elbowL: 0.25, elbowR: 0.25,
    legL: [-0.1, 0, 0.1], legR: [-0.1, 0, -0.1],
    kneeL: 0.2 + 0.25 * b, kneeR: 0.2 + 0.25 * b,
    footL: [0.2 * b, 0, 0], footR: [0.2 * b, 0, 0],
  });
}

// ── Hitter ──────────────────────────────────────────────────────────────────
/** Three-step spike approach. u ∈ [0,1]: 0 = start, 1 = planted, arms back. */
export function approachPose(u = 0, opts = {}) {
  const plant = smooth(clamp((u - 0.55) / 0.45));
  const run = 1 - plant;
  const phi = u * Math.PI * 4; // 4 footfalls across the approach
  const s = Math.sin(phi), c = Math.cos(phi);
  const bounce = Math.abs(Math.cos(phi));

  // stride: both thighs swing around a forward-leaning mean
  const legAmp = 0.55 * run;
  const hipL = -0.2 - legAmp * s;
  const hipR = -0.2 + legAmp * s;
  const kneeL = 0.25 + run * (0.85 * clamp(-s) + 0.25 * clamp(s));
  const kneeR = 0.25 + run * (0.85 * clamp(s) + 0.25 * clamp(-s));

  // plant phase: both knees load, chest rises, arms sweep back together
  const legL = [lerp(hipL, -0.42, plant), 0, lerp(0.06, 0.14, plant)];
  const legR = [lerp(hipR, -0.18, plant), 0, lerp(-0.06, -0.14, plant)];
  const kneePlant = lerp(0, 0.82, plant);

  const armSwing = run * 0.35 * Math.sin(phi + Math.PI * 0.2);
  const armBack = 0.2 + 0.78 * smooth(clamp((u - 0.25) / 0.75));

  return makePose({
    lift: run * 0.035 * bounce,
    hips: [0, 0.05 * s * run, 0],
    spine: [0.2 + 0.12 * plant + run * 0.05 * s, -0.05 * s * run, 0],
    chest: [0.06, lerp(-0.28, -0.34, plant), 0],
    head: [-0.22, 0.12 * plant, 0],
    armL: [armBack + armSwing, 0.1, lerp(0.22, 0.3, plant)],
    armR: [armBack - armSwing, -0.1, lerp(-0.22, -0.3, plant)],
    elbowL: 0.35 + 0.3 * plant,
    elbowR: 0.35 + 0.3 * plant,
    legL, legR,
    kneeL: lerp(kneeL, kneePlant, plant),
    kneeR: lerp(kneeR, kneePlant * 0.92, plant),
    footL: [run * 0.25 * clamp(s), 0, 0],
    footR: [run * 0.25 * clamp(-s), 0, 0],
  });
}

/**
 * Airborne spike: jump, bow-and-arrow wind-up, whip at contact, landing.
 * u ∈ [0,1], contact happens at CONTACT_U. Game supplies lift through `lift`.
 */
export const SPIKE_CONTACT_U = 0.62;
export function spikePose(u = 0, lift = 0, kind = 'spike') {
  const cu = SPIKE_CONTACT_U;
  const uu = clamp(u);
  // wind-up 0..1 until contact, then follow-through 0..1 after contact
  const w = smooth(clamp(uu / (cu * 0.92)));
  const f = smooth(clamp((uu - cu * 0.94) / (1 - cu * 0.94)));
  const after = uu > cu * 0.94;

  // wind-up targets
  const wind = {
    lift,
    spine: [-0.16, -0.2, 0.05],
    chest: [-0.12, -0.42, 0.05],
    head: [-0.38, 0.15, 0],
    armR: [-2.45, -0.35, -1.0], // hitting arm cocked back and out ("bow")
    elbowR: 1.15,
    handR: [0.45, 0, 0],
    armL: [-2.62, 0.2, 0.3], // off arm points up at the ball
    elbowL: 0.18,
    handL: [-0.2, 0, 0],
    legL: [-0.42, 0, 0.12], legR: [0.12, 0, -0.12],
    kneeL: 0.85, kneeR: 0.35,
    footL: [0.55, 0, 0], footR: [0.55, 0, 0],
  };
  // contact targets (hitting arm fully extended, torso crunched through)
  const hit = {
    lift,
    spine: [0.22, 0.16, -0.04],
    chest: [0.16, 0.38, -0.04],
    head: [-0.2, -0.08, 0],
    armR: [-2.86, 0.12, -0.12],
    elbowR: 0.04,
    handR: [-0.55, 0, 0],
    armL: [-0.55, 0.25, 0.42],
    elbowL: 1.05,
    handL: [-0.2, 0, 0],
    legL: [-0.2, 0, 0.1], legR: [0.25, 0, -0.1],
    kneeL: 0.55, kneeR: 0.45,
    footL: [0.6, 0, 0], footR: [0.6, 0, 0],
  };
  // follow-through
  const thru = {
    lift,
    spine: [0.34, 0.3, -0.05],
    chest: [0.2, 0.42, -0.05],
    head: [-0.12, -0.1, 0],
    armR: [-1.15, 0.4, 0.55], // arm sweeps down across the body
    elbowR: 0.35,
    handR: [-0.3, 0, 0],
    armL: [-0.25, 0.2, 0.35],
    elbowL: 1.2,
    handL: [0, 0, 0],
    legL: [-0.3, 0, 0.1], legR: [0.18, 0, -0.1],
    kneeL: 0.75, kneeR: 0.6,
    footL: [0.35, 0, 0], footR: [0.35, 0, 0],
  };

  // Shot-type tells: a tip is reached for with a bent arm (no full bow-and-arrow);
  // a roll shot is a soft, low-armed sweep instead of a hard whip.
  if (kind === 'tip') {
    wind.armR = [-2.05, -0.2, -0.5]; wind.elbowR = 1.2;
    hit.armR = [-2.38, 0.22, -0.12]; hit.elbowR = 0.7; hit.handR = [-0.95, 0, 0];
    hit.spine = [0.26, 0.2, -0.03]; hit.chest = [0.18, 0.34, -0.03];
    thru.armR = [-1.5, 0.35, 0.35]; thru.elbowR = 0.85;
  } else if (kind === 'roll') {
    wind.armR = [-2.15, -0.3, -0.68]; wind.elbowR = 1.05;
    hit.armR = [-2.3, 0.22, -0.18]; hit.elbowR = 0.38; hit.handR = [-0.35, 0, 0];
    hit.spine = [0.2, 0.1, -0.02]; hit.chest = [0.12, 0.26, -0.02];
    thru.armR = [-1.0, 0.3, 0.35]; thru.elbowR = 0.55;
  }

  // base neutral pose blended through wind → hit → follow-through
  let p = makePose({
    spine: [0.05, -0.1, 0], chest: [0, -0.2, 0], head: [-0.25, 0.1, 0],
    armL: [0.7, 0.1, 0.25], armR: [0.75, -0.1, -0.25],
    elbowL: 0.3, elbowR: 0.4,
    legL: [-0.1, 0, 0.08], legR: [-0.1, 0, -0.08], kneeL: 0.2, kneeR: 0.2,
    footL: [0.5, 0, 0], footR: [0.5, 0, 0],
  });
  p = mix(p, p, wind, w);
  if (after) {
    const k1 = smooth(clamp((uu - cu * 0.94) / 0.07));
    const k2 = smooth(clamp((uu - cu) / (1 - cu)));
    p = mix(p, p, hit, k1);
    p = mix(p, p, thru, k2 * 0.9);
  }
  // landing: knees absorb once lift is back at 0
  p.lift = lift;
  return p;
}

/** Landing crouch after a jump, blended by k ∈ [0,1]. */
export function landingPose(base, k = 0) {
  const kk = smooth(clamp(k));
  const p = makePose({ ...base });
  p.lift = base.lift ?? 0;
  p.spine = lerp3(base.spine, [0.42, 0.05, 0], kk);
  p.chest = lerp3(base.chest, [0.16, 0, 0], kk);
  p.head = lerp3(base.head, [-0.3, 0, 0], kk);
  p.armL = lerp3(base.armL, [-0.35, 0.1, 0.3], kk);
  p.armR = lerp3(base.armR, [-0.35, -0.1, -0.3], kk);
  p.elbowL = lerp(base.elbowL, 0.7, kk);
  p.elbowR = lerp(base.elbowR, 0.7, kk);
  p.legL = lerp3(base.legL, [-0.5, 0, 0.16], kk);
  p.legR = lerp3(base.legR, [-0.5, 0, -0.16], kk);
  p.kneeL = lerp(base.kneeL, 0.95, kk);
  p.kneeR = lerp(base.kneeR, 0.95, kk);
  p.footL = [0, 0, 0]; p.footR = [0, 0, 0];
  return p;
}

// ── Setter ──────────────────────────────────────────────────────────────────
/** Overhead set. u ∈ [0,1]: 0 = ready, 0.58 = ball arrives, 0.68 = release. */
export function setPose(u = 0) {
  const up = smooth(clamp(u / 0.45));
  const push = smooth(clamp((u - 0.56) / 0.14));
  const rel = smooth(clamp((u - 0.68) / 0.32));
  let p = readyPose(0, 0);
  p.spine = [0.22, 0, 0];
  p.armL = [-0.4, 0.1, 0.2]; p.armR = [-0.4, -0.1, -0.2];
  p.elbowL = 0.6; p.elbowR = 0.6;
  p.legL = [-0.35, 0, 0.14]; p.legR = [-0.35, 0, -0.14];
  p.kneeL = 0.7; p.kneeR = 0.7;
  const ready = { ...p, armL: p.armL.slice(), armR: p.armR.slice(), legL: p.legL.slice(), legR: p.legR.slice() };
  // hands come up above the forehead, elbows bent
  p = mix(p, ready, {
    lift: 0.02,
    spine: [-0.04, 0, 0], chest: [-0.06, 0, 0], head: [-0.32, 0, 0],
    armL: [-2.5, 0.12, 0.28], armR: [-2.5, -0.12, -0.28],
    elbowL: 0.95, elbowR: 0.95, handL: [0.75, 0, 0], handR: [0.75, 0, 0],
    kneeL: 0.35, kneeR: 0.35, legL: [-0.18, 0, 0.12], legR: [-0.18, 0, -0.12],
  }, up);
  // extend: arms straighten and wrists flick forward
  p = mix(p, p, {
    lift: 0.07,
    spine: [0.06, 0, 0], chest: [0.04, 0, 0], head: [-0.25, 0, 0],
    armL: [-2.92, 0.05, 0.16], armR: [-2.92, -0.05, -0.16],
    elbowL: 0.08, elbowR: 0.08, handL: [-0.55, 0, 0], handR: [-0.55, 0, 0],
    kneeL: 0.12, kneeR: 0.12, legL: [-0.06, 0, 0.1], legR: [-0.06, 0, -0.1],
  }, push);
  // relax back down
  p = mix(p, p, { ...ready, armL: [-0.6, 0.1, 0.25], armR: [-0.6, -0.1, -0.25], elbowL: 0.8, elbowR: 0.8 }, rel * 0.85);
  return p;
}

// ── Server ──────────────────────────────────────────────────────────────────
/** Right-handed serve: left arm tosses, right arm hits overhead.
 *  u ∈ [0,1]; contact at u = 0.62. */
export const SERVE_CONTACT_U = 0.62;
export function servePose(u = 0, lift = 0) {
  const cu = SERVE_CONTACT_U;
  const uu = clamp(u);
  // stance
  let p = makePose({
    lift,
    spine: [0.12, 0, 0], chest: [0.04, 0.1, 0], head: [-0.12, 0, 0],
    armL: [-0.3, 0, 0.2], armR: [0.25, 0, -0.2],
    elbowL: 0.5, elbowR: 0.5,
    legL: [-0.1, 0, 0.12], legR: [0.05, 0, -0.12], kneeL: 0.2, kneeR: 0.2,
  });
  const toss = smooth(clamp(uu / (cu * 0.75)));
  // toss: left arm reaches up/forward, right arm draws back behind the head
  p = mix(p, p, {
    spine: [-0.12, 0.12, 0],
    chest: [-0.1, 0.22, 0],
    head: [-0.42, 0, 0],
    armL: [-2.15, 0.2, 0.18],
    elbowL: 0.12,
    handL: [-0.3, 0, 0],
    armR: [-2.1, -0.25, -0.85],
    elbowR: 1.25,
    handR: [0.4, 0, 0],
    legL: [-0.12, 0, 0.12], legR: [0.1, 0, -0.12],
    kneeL: 0.25, kneeR: 0.25,
  }, toss);
  // hit: right arm whips overhead, left arm tucks down
  const hit = smooth(clamp((uu - cu * 0.88) / 0.1));
  p = mix(p, p, {
    spine: [0.26, -0.12, 0],
    chest: [0.16, -0.22, 0],
    head: [-0.25, 0, 0],
    armL: [-0.35, 0.2, 0.4],
    elbowL: 1.25,
    handL: [0, 0, 0],
    armR: [-2.86, 0.1, -0.1],
    elbowR: 0.04,
    handR: [-0.5, 0, 0],
    legL: [-0.28, 0, 0.12], legR: [0.2, 0, -0.12],
    kneeL: 0.5, kneeR: 0.35,
  }, hit);
  // follow-through
  const ft = smooth(clamp((uu - cu) / (1 - cu)));
  p = mix(p, p, {
    spine: [0.36, -0.2, 0], chest: [0.2, -0.25, 0],
    armR: [-0.9, 0.35, 0.5], elbowR: 0.4, handR: [-0.2, 0, 0],
    armL: [-0.15, 0.15, 0.3], elbowL: 0.9,
    kneeL: 0.7, kneeR: 0.45,
  }, ft * 0.85);
  p.lift = lift;
  return p;
}

/** Mirror a pose left↔right (for the left-handed right-pin hitter). */
export function mirrorPose(p) {
  const out = { ...p };
  const swap = (a, b) => { out[a] = p[b].slice(); out[b] = p[a].slice(); };
  swap('armL', 'armR'); swap('legL', 'legR'); swap('handL', 'handR'); swap('footL', 'footR');
  out.elbowL = p.elbowR; out.elbowR = p.elbowL;
  out.kneeL = p.kneeR; out.kneeR = p.kneeL;
  for (const k of ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'armR', 'handL', 'handR', 'legL', 'legR', 'footL', 'footR']) {
    out[k] = [p[k][0], -p[k][1], -p[k][2]];
  }
  return out;
}

/** Formatting helpers for floats. */
export const fmt = (x, d = 2) => Number(x).toFixed(d);
