// Run with: node test/shots.test.mjs
import assert from 'node:assert/strict';
import { BALL, COURT, PLAYER, LEVELS, SCORE } from '../src/config.js';
import { buildRep, BASE, SPIKE_TAKEOFF_T } from '../src/shots.js';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;

for (const levelId of Object.keys(LEVELS)) {
  const level = LEVELS[levelId];
  for (const drill of ['spike', 'serve']) {
    const rng = mulberry32(12345 + levelId.length * 7 + drill.length);
    const N = 240;
    const speeds = [], flights = [], dists = [];
    let kinds = {};
    for (let i = 0; i < N; i++) {
      const rep = buildRep(drill, level, rng, BASE, { netHeight: COURT.netHeightMen });
      kinds[rep.kind] = (kinds[rep.kind] || 0) + 1;
      const land = rep.landing, cross = rep.target;
      // lands in bounds with realistic margins
      assert.ok(Math.abs(land.x) <= 4.35, `${levelId}/${drill}: landing x ${land.x} in bounds`);
      assert.ok(land.z >= 1.6 && land.z <= 8.7, `${levelId}/${drill}: landing z ${land.z} in bounds`);
      // crossing point at 1 m is on our side and playable
      assert.ok(cross.z >= 1.2 && cross.z <= 9.2, `${levelId}/${drill}: crossing z ${cross.z}`);
      assert.ok(Math.abs(cross.x) <= 4.2, `${levelId}/${drill}: crossing x ${cross.x}`);
      // reachable from base given the flight time to the platform plane
      const d = Math.hypot(cross.x - BASE.x, cross.z - BASE.z);
      assert.ok(d <= level.moveSpeed * cross.fromContact + { rookie: 0.55, club: 0.95, pro: 1.25 }[levelId] + 1e-6,
        `${levelId}/${drill}: target too far from base (${d.toFixed(2)} m in ${cross.fromContact.toFixed(2)} s)`);
      // speeds
      const kmh = rep.hit.launchSpeed * 3.6;
      const minKmh = rep.kind === 'tip' ? 18 : 30;
      assert.ok(kmh > minKmh && kmh < 120, `${levelId}/${drill}/${rep.kind}: launch speed ${kmh.toFixed(1)} km/h realistic`);
      // timing
      assert.ok(rep.target.t > 0.25 && rep.target.t < 2.4, `${levelId}/${drill}: flight time ${rep.target.t}`);
      if (drill === 'spike') {
        assert.ok(rep.kind !== 'tip' || land.z < 4.2, 'tips land in the front zone');
        const uContact = (rep.contactT - SPIKE_TAKEOFF_T) / rep.hitter.jumpT;
        assert.ok(Math.abs(uContact - 0.62) < 1e-6, 'contact happens at the jump apex window');
      }
      speeds.push(kmh); flights.push(rep.target.t); dists.push(d);
    }
    console.log(
      `${levelId.padEnd(6)} ${drill.padEnd(5)} | launch ${avg(speeds).toFixed(0)} km/h (max ${Math.max(...speeds).toFixed(0)}) | ` +
      `1 m-crossing after ${avg(flights).toFixed(2)} s | player travel ${avg(dists).toFixed(2)} m | ${JSON.stringify(kinds)}`
    );
  }
}

// Determinism / reproducibility sanity: same seed → same rep
{
  const a = buildRep('spike', LEVELS.club, mulberry32(99), BASE);
  const b = buildRep('spike', LEVELS.club, mulberry32(99), BASE);
  assert.deepEqual(a.target, b.target);
  assert.equal(a.kind, b.kind);
  console.log(`reproducible rep: ${a.kind} at (${a.target.x.toFixed(2)}, ${a.target.z.toFixed(2)})`);
}

// Scoring bands make sense relative to reach
assert.ok(SCORE.perfect < SCORE.good && SCORE.good < SCORE.reach);
assert.ok(SCORE.reach < 1.5, 'reach radius stays within a realistic dig');
assert.equal(PLAYER.contactHeight, 1.0);

console.log('\nAll drill-generation checks passed ✓');
