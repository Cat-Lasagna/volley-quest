// ─────────────────────────────────────────────────────────────────────────────
// Volleyball flight model: gravity + quadratic air drag (+ optional Magnus).
//   a = (0, -g, 0) - kd·|v|·v + km·Cl·|v|²·unit(ω × v)
//   kd = ½ρ·Cd·A / m,   km = ½ρ·A / m
// Integrated with RK4 at 240 Hz. At ~20 m/s a spike loses roughly 15–20 % of
// its speed by the time it reaches the defender, which is what you see in
// real indoor volleyball.
// ─────────────────────────────────────────────────────────────────────────────
import { BALL } from './config.js';

const RHO = BALL.airDensity;
const AREA = BALL.area;
const MASS = BALL.mass;
const G = BALL.gravity;
export const K_DRAG = 0.5 * RHO * BALL.dragCoeff * AREA / MASS;
export const K_MAGNUS = 0.5 * RHO * AREA / MASS;

// spin: null | { x, y, z, cl }   (x,y,z = spin axis · angular speed in rad/s)
export function accel(v, spin, out) {
  const sp = Math.hypot(v.x, v.y, v.z);
  let ax = -K_DRAG * sp * v.x;
  let ay = -G - K_DRAG * sp * v.y;
  let az = -K_DRAG * sp * v.z;
  if (spin && spin.cl) {
    // ω × v
    const cx = spin.y * v.z - spin.z * v.y;
    const cy = spin.z * v.x - spin.x * v.z;
    const cz = spin.x * v.y - spin.y * v.x;
    const cl = Math.hypot(cx, cy, cz);
    if (cl > 1e-6) {
      const f = (K_MAGNUS * spin.cl * sp * sp) / cl;
      ax += f * cx;
      ay += f * cy;
      az += f * cz;
    }
  }
  out.x = ax; out.y = ay; out.z = az;
  return out;
}

const _a1 = { x: 0, y: 0, z: 0 };
const _a2 = { x: 0, y: 0, z: 0 };
const _a3 = { x: 0, y: 0, z: 0 };
const _a4 = { x: 0, y: 0, z: 0 };

function deriv(p, v, spin, out) {
  out.px = v.x; out.py = v.y; out.pz = v.z;
  accel(v, spin, out);
  return out;
}

// One RK4 step. Writes new position/velocity into outP/outV and returns them.
const _d1 = { px: 0, py: 0, pz: 0, x: 0, y: 0, z: 0 };
const _d2 = { px: 0, py: 0, pz: 0, x: 0, y: 0, z: 0 };
const _d3 = { px: 0, py: 0, pz: 0, x: 0, y: 0, z: 0 };
const _d4 = { px: 0, py: 0, pz: 0, x: 0, y: 0, z: 0 };

export function rk4(p, v, spin, h, outP = {}, outV = {}) {
  deriv(p, v, spin, _d1);
  deriv({ x: p.x + 0.5 * h * _d1.px, y: p.y + 0.5 * h * _d1.py, z: p.z + 0.5 * h * _d1.pz },
        { x: v.x + 0.5 * h * _d1.x, y: v.y + 0.5 * h * _d1.y, z: v.z + 0.5 * h * _d1.z }, spin, _d2);
  deriv({ x: p.x + 0.5 * h * _d2.px, y: p.y + 0.5 * h * _d2.py, z: p.z + 0.5 * h * _d2.pz },
        { x: v.x + 0.5 * h * _d2.x, y: v.y + 0.5 * h * _d2.y, z: v.z + 0.5 * h * _d2.z }, spin, _d3);
  deriv({ x: p.x + h * _d3.px, y: p.y + h * _d3.py, z: p.z + h * _d3.pz },
        { x: v.x + h * _d3.x, y: v.y + h * _d3.y, z: v.z + h * _d3.z }, spin, _d4);
  outP.x = p.x + (h / 6) * (_d1.px + 2 * _d2.px + 2 * _d3.px + _d4.px);
  outP.y = p.y + (h / 6) * (_d1.py + 2 * _d2.py + 2 * _d3.py + _d4.py);
  outP.z = p.z + (h / 6) * (_d1.pz + 2 * _d2.pz + 2 * _d3.pz + _d4.pz);
  outV.x = v.x + (h / 6) * (_d1.x + 2 * _d2.x + 2 * _d3.x + _d4.x);
  outV.y = v.y + (h / 6) * (_d1.y + 2 * _d2.y + 2 * _d3.y + _d4.y);
  outV.z = v.z + (h / 6) * (_d1.z + 2 * _d2.z + 2 * _d3.z + _d4.z);
  return { p: outP, v: outV };
}

// Integrate a trajectory until the ball's centre drops to floorY.
// Returns densely sampled points (for trails / predictions) and landing data.
export function simulate(p0, v0, spin = null, opts = {}) {
  const dt = opts.dt ?? 1 / 240;
  const sampleDt = opts.sampleDt ?? 1 / 90;
  const maxT = opts.maxT ?? 8;
  const floorY = opts.floorY ?? BALL.radius;

  const points = [];
  let p = { x: p0.x, y: p0.y, z: p0.z };
  let v = { x: v0.x, y: v0.y, z: v0.z };
  let t = 0;
  let nextSample = 0;
  points.push({ t: 0, x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z });

  let landing = null;
  const tmpP = {}; const tmpV = {};
  while (t < maxT) {
    const prev = { x: p.x, y: p.y, z: p.z };
    const prevV = { x: v.x, y: v.y, z: v.z };
    rk4(p, v, spin, dt, tmpP, tmpV);
    const np = { x: tmpP.x, y: tmpP.y, z: tmpP.z };
    const nv = { x: tmpV.x, y: tmpV.y, z: tmpV.z };
    if (np.y <= floorY) {
      // linear interpolation to the exact floor contact
      const f = (prev.y - floorY) / (prev.y - np.y || 1e-9);
      const ft = t + dt * Math.min(1, Math.max(0, f));
      const fp = {
        x: prev.x + (np.x - prev.x) * f,
        y: floorY,
        z: prev.z + (np.z - prev.z) * f,
      };
      const fv = {
        x: prevV.x + (nv.x - prevV.x) * f,
        y: prevV.y + (nv.y - prevV.y) * f,
        z: prevV.z + (nv.z - prevV.z) * f,
      };
      points.push({ t: ft, x: fp.x, y: fp.y, z: fp.z, vx: fv.x, vy: fv.y, vz: fv.z });
      landing = { pos: fp, vel: fv, t: ft };
      p = fp; v = fv; t = ft;
      break;
    }
    p = np; v = nv; t += dt;
    if (t >= nextSample) {
      points.push({ t, x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z });
      nextSample = t + sampleDt;
    }
  }
  return { points, landing, spin };
}

// Position + velocity at exactly time T (used by the launch solver).
export function stateAt(p0, v0, spin, T) {
  const dt = 1 / 480;
  const n = Math.max(0, Math.floor(T / dt));
  let p = { x: p0.x, y: p0.y, z: p0.z };
  let v = { x: v0.x, y: v0.y, z: v0.z };
  const tp = {}; const tv = {};
  for (let i = 0; i < n; i++) {
    rk4(p, v, spin, dt, tp, tv);
    p = { x: tp.x, y: tp.y, z: tp.z }; v = { x: tv.x, y: tv.y, z: tv.z };
  }
  const rem = T - n * dt;
  if (rem > 1e-9) {
    rk4(p, v, spin, rem, tp, tv);
    p = { x: tp.x, y: tp.y, z: tp.z }; v = { x: tv.x, y: tv.y, z: tv.z };
  }
  return { p, v };
}

// Find launch velocity v0 such that the ball, launched from `from` with the
// given spin, arrives at (targetX, targetY, targetZ) at exactly time T.
export function solveLaunch(from, targetX, targetY, targetZ, T, spin = null) {
  let v = {
    x: (targetX - from.x) / T,
    y: (targetY - from.y + 0.5 * G * T * T) / T,
    z: (targetZ - from.z) / T,
  };
  let residual = Infinity;
  let last = null;
  for (let i = 0; i < 40; i++) {
    const s = stateAt(from, v, spin, T);
    last = s;
    const ex = targetX - s.p.x, ey = targetY - s.p.y, ez = targetZ - s.p.z;
    residual = Math.hypot(ex, ey, ez);
    if (residual < 2e-4) break;
    // the dynamics are close to affine in v0, so a plain proportional update
    // converges in a handful of iterations
    const damp = 0.9;
    v = { x: v.x + damp * ex / T, y: v.y + damp * ey / T, z: v.z + damp * ez / T };
  }
  return { v0: v, residual, end: last };
}

// First time after the apex that the descending ball crosses height `h`.
export function descentAtHeight(points, h) {
  let apexIdx = 0;
  for (let i = 1; i < points.length; i++) {
    if (points[i].y >= points[apexIdx].y) apexIdx = i;
    else break;
  }
  // search from the highest point onward for a descending crossing of h
  for (let i = Math.max(1, apexIdx + 1); i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (a.y >= h && b.y <= h) {
      const f = (a.y - h) / (a.y - b.y || 1e-9);
      return {
        t: a.t + (b.t - a.t) * f,
        x: a.x + (b.x - a.x) * f,
        y: h,
        z: a.z + (b.z - a.z) * f,
      };
    }
  }
  return null;
}

// Convenience: full prediction for a launch state.
export function predict(p0, v0, spin = null, height = 1.0) {
  const traj = simulate(p0, v0, spin);
  const crossing = descentAtHeight(traj.points, height);
  return { traj, crossing, landing: traj.landing };
}
