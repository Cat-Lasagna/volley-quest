// Run with: node test/physics.test.mjs
import assert from 'node:assert/strict';
import { BALL, COURT } from '../src/config.js';
import { simulate, solveLaunch, predict, K_DRAG } from '../src/physics.js';

const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) < eps, `${msg}: ${a} vs ${b} (eps ${eps})`);

// ── Ball spec ────────────────────────────────────────────────────────────────
near(BALL.diameter, 0.21, 0.002, 'ball diameter ≈ 21 cm');
near(BALL.circumference, 0.66, 0.0001, 'circumference 66 cm');
assert.ok(BALL.mass >= 0.26 && BALL.mass <= 0.28, 'ball mass 260–280 g');
console.log(`ball: d=${(BALL.diameter * 100).toFixed(1)} cm, m=${BALL.mass * 1000} g, k_drag=${K_DRAG.toFixed(4)}`);

// ── Vacuum sanity (drag ≈ 0 cannot be switched off, so check short drop) ────
{
  // straight drop from 2 m: drag makes it slightly slower than free fall
  const tVac = Math.sqrt(2 * (2.0 - BALL.radius) / BALL.gravity);
  const r = simulate({ x: 0, y: 2.0, z: 0 }, { x: 0, y: 0, z: 0 });
  assert.ok(r.landing.t > tVac && r.landing.t < tVac * 1.03, `drop time ${r.landing.t} vs vacuum ${tVac}`);
  console.log(`drop from 2 m: ${r.landing.t.toFixed(3)} s (vacuum ${tVac.toFixed(3)} s)`);
}

// ── Launch solver accuracy: spike-like & serve-like shots ───────────────────
const cases = [
  { name: 'cross spike', from: { x: 3.5, y: 3.05, z: -1.2 }, tx: -3.0, tz: 7.2, T: 0.85, spin: { x: 28, y: 0, z: 0, cl: 0.18 } },
  { name: 'line spike', from: { x: 3.5, y: 3.05, z: -1.2 }, tx: 3.5, tz: 7.8, T: 0.82, spin: { x: 28, y: 0, z: 0, cl: 0.18 } },
  { name: 'float serve', from: { x: -2.0, y: 2.2, z: -10.2 }, tx: 2.5, tz: 5.4, T: 1.35, spin: null },
  { name: 'jump serve', from: { x: 1.0, y: 2.95, z: -10.6 }, tx: -2.6, tz: 7.6, T: 1.15, spin: { x: 22, y: 0, z: 0, cl: 0.15 } },
  {
    name: 'opposite spin (backspin)',
    from: { x: 0, y: 2.5, z: -5 },
    tx: 1, tz: 4, T: 1.2,
    spin: { x: -25, y: 0, z: 0, cl: 0.18 },
  },
];

for (const c of cases) {
  const sol = solveLaunch(c.from, c.tx, BALL.radius, c.tz, c.T, c.spin);
  assert.ok(sol.residual < 2e-3, `${c.name}: solver residual ${sol.residual}`);
  const pred = predict(c.from, sol.v0, c.spin, 1.0);
  assert.ok(pred.landing, `${c.name}: landed`);
  near(pred.landing.pos.x, c.tx, 0.02, `${c.name} landing x`);
  near(pred.landing.pos.z, c.tz, 0.02, `${c.name} landing z`);
  near(pred.landing.t, c.T, 0.02, `${c.name} landing t`);
  const speed = Math.hypot(sol.v0.x, sol.v0.y, sol.v0.z);
  const impact = Math.hypot(pred.landing.vel.x, pred.landing.vel.y, pred.landing.vel.z);
  assert.ok(pred.crossing, `${c.name}: crosses 1.0 m on the way down`);
  console.log(
    `${c.name.padEnd(18)} v0=${(speed * 3.6).toFixed(0).padStart(3)} km/h → impact ${(impact * 3.6).toFixed(0).padStart(3)} km/h, ` +
    `T=${pred.landing.t.toFixed(3)} s, crosses 1 m at x=${pred.crossing.x.toFixed(2)} z=${pred.crossing.z.toFixed(2)} (t=${pred.crossing.t.toFixed(2)})`
  );
}

// ── Volleyball-specific realism checks ──────────────────────────────────────
{
  const c = cases[0];
  const sol = solveLaunch(c.from, c.tx, BALL.radius, c.tz, c.T, c.spin);
  const speed = Math.hypot(sol.v0.x, sol.v0.y, sol.v0.z);
  assert.ok(speed > 12 && speed < 35, `spike speed ${speed} m/s should be game-realistic`);
  // net clearance: the ball must cross z=0 above the net (2.43 m + ball radius)
  const traj = simulate(c.from, sol.v0, c.spin);
  let cross = null;
  for (let i = 1; i < traj.points.length; i++) {
    const a = traj.points[i - 1], b = traj.points[i];
    if (a.z < 0 && b.z >= 0) { const f = -a.z / (b.z - a.z); cross = a.y + (b.y - a.y) * f; break; }
  }
  assert.ok(cross !== null, 'ball crossed the net plane');
  assert.ok(cross > COURT.netHeightMen, `ball crosses net at ${cross.toFixed(2)} m (above 2.43 m)`);
  console.log(`cross spike clears net at ${cross.toFixed(2)} m, launch ${(speed * 3.6).toFixed(0)} km/h`);
}

// ── Court geometry sanity ───────────────────────────────────────────────────
assert.equal(COURT.length / COURT.width, 2, 'court is 18 × 9 m');
assert.equal(COURT.attackLineFromNet, 3, 'attack line 3 m from net');
assert.equal(COURT.netHeightMen, 2.43);
assert.equal(COURT.netHeightWomen, 2.24);

console.log('\nAll physics checks passed ✓');
