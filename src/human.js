import * as THREE from 'three';
import { makeCanvasTexture, blobShadowTexture } from './textures.js';

// ─────────────────────────────────────────────────────────────────────────────
// Procedural rigged athlete. Built from capsules/spheres with a real joint
// hierarchy (hips → spine → chest → neck/head, shoulders → elbows → hands,
// hips → knees → ankles), posed by FK and animated procedurally in anim.js.
// Character faces +Z in local space; +X is the character's LEFT side.
// ─────────────────────────────────────────────────────────────────────────────

const _numberCache = new Map();
function numberTexture(number, color = '#ffffff') {
  const key = `${number}:${color}`;
  if (_numberCache.has(key)) return _numberCache.get(key);
  const tex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.font = '900 96px -apple-system, "Arial Black", Helvetica, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(number), w / 2, h / 2 + 6);
  });
  _numberCache.set(key, tex);
  return tex;
}

export function makePose(overrides = {}) {
  return {
    lift: 0,
    hips: [0, 0, 0],
    spine: [0, 0, 0],
    chest: [0, 0, 0],
    neck: [0, 0, 0],
    head: [0, 0, 0],
    armL: [0, 0, 0.08],
    armR: [0, 0, -0.08],
    elbowL: 0.12,
    elbowR: 0.12,
    handL: [0, 0, 0],
    handR: [0, 0, 0],
    legL: [0, 0, 0.03],
    legR: [0, 0, -0.03],
    kneeL: 0,
    kneeR: 0,
    footL: [0, 0, 0],
    footR: [0, 0, 0],
    ...overrides,
  };
}

export class Athlete {
  constructor(opts = {}) {
    const s = (opts.height ?? 1.9) / 1.9;
    this.s = s;
    this.opts = opts;
    const skinCol = opts.skin ?? 0xc08a66;
    const hairCol = opts.hair ?? 0x1d1712;
    const jerseyCol = opts.jersey ?? 0x1c2f63;
    const shortsCol = opts.shorts ?? 0x141a2c;
    const accentCol = opts.accent ?? 0xffffff;
    const numberCol = opts.numberColor ?? '#ffffff';
    const female = !!opts.female;

    const M = (color, rough = 0.78) => new THREE.MeshStandardMaterial({ color, roughness: rough });
    const skin = M(skinCol, 0.68);
    const hair = M(hairCol, 0.85);
    const jersey = M(jerseyCol, 0.82);
    const shorts = M(shortsCol, 0.85);
    const accent = M(accentCol, 0.7);
    const white = M(0xf2f2ee, 0.8);
    const dark = M(0x14171e, 0.7);

    this.root = new THREE.Group();
    this.root.name = opts.name ?? 'athlete';

    // pelvis
    const pelvis = new THREE.Group();
    pelvis.position.y = 0.99 * s;
    this.root.add(pelvis);
    this.pelvis = pelvis;
    this.baseHipY = 0.99 * s;

    // shorts block
    const shortsMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.156 * s, 0.07 * s, 5, 16), shorts);
    shortsMesh.scale.set(1.12, 1, 0.84);
    shortsMesh.position.y = -0.045 * s;
    pelvis.add(shortsMesh);
    // waistband
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.168 * s, 0.172 * s, 0.05 * s, 18), accent);
    waist.scale.set(1.1, 1, 0.78);
    waist.position.y = 0.075 * s;
    pelvis.add(waist);

    // spine → chest
    const spine = new THREE.Group();
    pelvis.add(spine);
    this.spine = spine;

    const chest = new THREE.Group();
    chest.position.y = 0.30 * s;
    spine.add(chest);
    this.chest = chest;

    // torso (jersey) — slightly athletic V shape
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.156 * s, 0.27 * s, 6, 18), jersey);
    torso.scale.set((female ? 1.08 : 1.2), 1, 0.7);
    torso.position.y = -0.025 * s;
    chest.add(torso);
    // side accent stripes on the torso
    for (const side of [-1, 1]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.018 * s, 0.34 * s, 0.12 * s), accent);
      stripe.position.set(side * 0.178 * s, -0.03 * s, 0);
      chest.add(stripe);
    }

    // chest / back numbers
    const numMat = new THREE.MeshStandardMaterial({
      map: numberTexture(opts.number ?? 7, numberCol), transparent: true, alphaTest: 0.35, roughness: 0.85,
    });
    const backNum = new THREE.Mesh(new THREE.PlaneGeometry(0.27 * s, 0.27 * s), numMat);
    backNum.position.set(0, -0.02 * s, -0.125 * s);
    backNum.rotation.y = Math.PI;
    chest.add(backNum);
    const frontNum = new THREE.Mesh(new THREE.PlaneGeometry(0.15 * s, 0.15 * s), numMat);
    frontNum.position.set(0, 0.03 * s, 0.122 * s);
    chest.add(frontNum);

    // neck + head
    const neck = new THREE.Group();
    neck.position.set(0, 0.315 * s, 0);
    chest.add(neck);
    this.neck = neck;
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.058 * s, 0.11 * s, 12), skin);
    neckMesh.position.y = 0.035 * s;
    neck.add(neckMesh);

    const head = new THREE.Group();
    head.position.set(0, 0.085 * s, 0);
    neck.add(head);
    this.head = head;

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105 * s, 22, 18), skin);
    skull.scale.set(0.93, 1.14, 1.0);
    skull.position.y = 0.10 * s;
    head.add(skull);
    // jaw
    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.078 * s, 16, 12), skin);
    jaw.scale.set(0.95, 0.85, 0.95);
    jaw.position.set(0, 0.035 * s, 0.012 * s);
    head.add(jaw);
    // hair cap
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.109 * s, 22, 14, 0, Math.PI * 2, 0, Math.PI * (female ? 0.62 : 0.5)),
      hair
    );
    hairCap.scale.set(0.96, 1.14, 1.03);
    hairCap.position.set(0, 0.108 * s, -0.006 * s);
    head.add(hairCap);
    // back of hair
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.095 * s, 16, 12), hair);
    hairBack.scale.set(0.95, 1.0, 0.72);
    hairBack.position.set(0, 0.085 * s, -0.045 * s);
    head.add(hairBack);
    if (female) {
      const tie = new THREE.Mesh(new THREE.CapsuleGeometry(0.032 * s, 0.17 * s, 4, 10), hair);
      tie.position.set(0, 0.01 * s, -0.115 * s);
      tie.rotation.x = 0.35;
      head.add(tie);
    }
    // face features
    const eyeWhite = M(0xf4f1ea, 0.5);
    const iris = M(0x2a1d14, 0.4);
    for (const side of [-1, 1]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.0145 * s, 10, 8), eyeWhite);
      ew.scale.set(1.25, 0.8, 0.6);
      ew.position.set(side * 0.036 * s, 0.112 * s, 0.092 * s);
      head.add(ew);
      const ir = new THREE.Mesh(new THREE.SphereGeometry(0.0085 * s, 8, 6), iris);
      ir.position.set(side * 0.036 * s, 0.112 * s, 0.1015 * s);
      head.add(ir);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.036 * s, 0.0075 * s, 0.008 * s), hair);
      brow.position.set(side * 0.037 * s, 0.139 * s, 0.096 * s);
      brow.rotation.z = side * -0.1;
      head.add(brow);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024 * s, 8, 8), skin);
      ear.scale.set(0.45, 1, 0.7);
      ear.position.set(side * 0.096 * s, 0.095 * s, 0.0);
      head.add(ear);
    }
    const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.014 * s, 0.03 * s, 3, 8), skin);
    nose.position.set(0, 0.083 * s, 0.103 * s);
    nose.rotation.x = -0.35;
    head.add(nose);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.042 * s, 0.008 * s, 0.008 * s), M(0x7d3f38, 0.6));
    mouth.position.set(0, 0.045 * s, 0.092 * s);
    head.add(mouth);

    // ── arms ────────────────────────────────────────────────────────────────
    const UP = 0.33 * s, FO = 0.29 * s;
    this.upperLen = UP; this.foreLen = FO;
    const limb = (r, len, mat, radial = 12) => {
      const g = new THREE.CapsuleGeometry(r, len, 4, radial);
      g.translate(0, -len / 2, 0);
      return new THREE.Mesh(g, mat);
    };
    const mkArm = (side) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * (female ? 0.198 : 0.214) * s, 0.262 * s, 0);
      chest.add(shoulder);
      const delt = new THREE.Mesh(new THREE.SphereGeometry(0.074 * s, 14, 12), jersey);
      delt.scale.set(1.0, 1.05, 0.95);
      shoulder.add(delt);
      const sleeve = limb(0.058 * s, 0.10 * s, jersey);
      sleeve.position.y = 0.015 * s;
      shoulder.add(sleeve);
      const upper = limb(0.046 * s, UP, skin);
      shoulder.add(upper);
      const elbow = new THREE.Group();
      elbow.position.y = -UP;
      shoulder.add(elbow);
      const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.047 * s, 10, 8), skin);
      elbow.add(elbowBall);
      const fore = limb(0.039 * s, FO, skin);
      elbow.add(fore);
      // wristband
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.043 * s, 0.043 * s, 0.045 * s, 12), accent);
      band.position.y = -FO + 0.055 * s;
      elbow.add(band);
      const hand = new THREE.Group();
      hand.position.y = -FO;
      elbow.add(hand);
      const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.043 * s, 0.06 * s, 3, 10), skin);
      palm.scale.set(1.05, 1, 0.58);
      palm.position.y = -0.055 * s;
      hand.add(palm);
      const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.036 * s, 0.04 * s, 3, 10), skin);
      fingers.scale.set(1.0, 1, 0.52);
      fingers.position.y = -0.15 * s;
      hand.add(fingers);
      return { shoulder, elbow, hand };
    };
    this.armL = mkArm(1);
    this.armR = mkArm(-1);

    // ── legs ────────────────────────────────────────────────────────────────
    const TH = 0.455 * s, SH = 0.455 * s;
    this.thighLen = TH; this.shinLen = SH;
    const mkLeg = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.098 * s, -0.02 * s, 0);
      pelvis.add(hip);
      const shortLeg = limb(0.093 * s, 0.12 * s, shorts, 14);
      hip.add(shortLeg);
      const thigh = limb(0.076 * s, TH, skin, 14);
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -TH;
      hip.add(knee);
      // knee pad
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.08 * s, 14, 12), dark);
      pad.scale.set(0.96, 1.22, 0.98);
      pad.position.set(0, 0, 0.012 * s);
      knee.add(pad);
      const shin = limb(0.054 * s, SH, skin, 14);
      knee.add(shin);
      // sock
      const sock = limb(0.057 * s, 0.07 * s, white, 12);
      sock.position.y = -SH + 0.11 * s;
      knee.add(sock);
      const foot = new THREE.Group();
      foot.position.y = -SH;
      knee.add(foot);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.038 * s, 0.27 * s), white);
      sole.position.set(0, -0.055 * s, 0.065 * s);
      foot.add(sole);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.05 * s, 0.13 * s, 3, 10), side > 0 ? accent : accent);
      upper.rotation.x = Math.PI / 2;
      upper.scale.set(1.02, 1.0, 0.86);
      upper.position.set(0, -0.022 * s, 0.055 * s);
      foot.add(upper);
      return { hip, knee, foot };
    };
    this.legL = mkLeg(1);
    this.legR = mkLeg(-1);

    // blob shadow
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15 * s, 0.85 * s),
      new THREE.MeshBasicMaterial({
        map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.8,
        polygonOffset: true, polygonOffsetFactor: -2,
      })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.011;
    this.root.add(this.shadow);

    this.pose = makePose();
    this.applyPose(this.pose);
  }

  addTo(parent) { parent.add(this.root); return this; }

  setPosition(x, z, facingY = 0) {
    this.root.position.set(x, 0, z);
    this.root.rotation.y = facingY;
  }

  /** Forward-kinematics application. Angles in radians; see makePose(). */
  applyPose(p) {
    this.pose = p;
    const s = this.s;
    const setR = (obj, a) => obj.rotation.set(a[0], a[1], a[2], 'XYZ');

    // automatic crouch: lower the pelvis so both feet stay on the floor
    let drop = 0;
    for (const [leg, knee] of [[p.legL, p.kneeL], [p.legR, p.kneeR]]) {
      const alpha = -leg[0]; // hip flexion (forward)
      const beta = knee; // knee flexion
      const d = (this.thighLen + this.shinLen) - (this.thighLen * Math.cos(alpha) + this.shinLen * Math.cos(alpha - beta));
      drop += d * 0.5;
    }
    this.pelvis.position.y = this.baseHipY - drop + p.lift * s;
    setR(this.pelvis, p.hips);
    setR(this.spine, p.spine);
    setR(this.chest, p.chest);
    setR(this.neck, p.neck);
    setR(this.head, p.head);

    setR(this.armL.shoulder, p.armL);
    setR(this.armR.shoulder, p.armR);
    this.armL.elbow.rotation.set(-Math.abs(p.elbowL), 0, 0);
    this.armR.elbow.rotation.set(-Math.abs(p.elbowR), 0, 0);
    setR(this.armL.hand, p.handL);
    setR(this.armR.hand, p.handR);

    setR(this.legL.hip, p.legL);
    setR(this.legR.hip, p.legR);
    this.legL.knee.rotation.set(Math.abs(p.kneeL), 0, 0);
    this.legR.knee.rotation.set(Math.abs(p.kneeR), 0, 0);
    setR(this.legL.foot, [-(p.legL[0] + p.kneeL) + p.footL[0], p.footL[1], p.footL[2]]);
    setR(this.legR.foot, [-(p.legR[0] + p.kneeR) + p.footR[0], p.footR[1], p.footR[2]]);

    // shadow fades as the athlete leaves the floor
    const lift = Math.max(0, p.lift);
    const k = 1 + lift * 0.35;
    this.shadow.scale.set(k, k, 1);
    this.shadow.material.opacity = Math.max(0.08, 0.8 * Math.exp(-lift * 1.4));
  }
}

// ── Roster ──────────────────────────────────────────────────────────────────
// Team colours: opponents in deep navy with white numbers, your side in white
// with red numbers, like home vs. away.
export const ROSTER = {
  setter: {
    name: 'opp_setter', height: 1.9, skin: 0xb07a55, hair: 0x1a1410, jersey: 0x152a5c, shorts: 0x101728,
    accent: 0xffffff, number: 6, numberColor: '#ffffff',
  },
  hitterL: {
    name: 'opp_hitter', height: 1.98, skin: 0x8a5a3c, hair: 0x0f0d0c, jersey: 0x152a5c, shorts: 0x101728,
    accent: 0xffffff, number: 9, numberColor: '#ffffff',
  },
  hitterR: {
    name: 'opp_hitter_r', height: 1.96, skin: 0xd09a72, hair: 0x5a3a22, jersey: 0x152a5c, shorts: 0x101728,
    accent: 0xffffff, number: 11, numberColor: '#ffffff',
  },
  oppIdleA: {
    name: 'opp_idle_a', height: 1.94, skin: 0x74492f, hair: 0x120f0d, jersey: 0x152a5c, shorts: 0x101728,
    accent: 0xffffff, number: 4, numberColor: '#ffffff',
  },
  oppIdleB: {
    name: 'opp_idle_b', height: 1.86, skin: 0xc08a66, hair: 0x3a2a1c, jersey: 0x152a5c, shorts: 0x101728,
    accent: 0xffffff, number: 14, numberColor: '#ffffff',
  },
  blocker: {
    name: 'home_blocker', height: 1.97, skin: 0x9c6a48, hair: 0x15100d, jersey: 0xf1f0ea, shorts: 0x9c1c24,
    accent: 0xc71f2b, number: 7, numberColor: '#b01722',
  },
  defender: {
    name: 'home_defender', height: 1.88, skin: 0xcfa07c, hair: 0x6b4a2a, jersey: 0xf1f0ea, shorts: 0x9c1c24,
    accent: 0xc71f2b, number: 12, numberColor: '#b01722',
  },
  server: {
    name: 'opp_server', height: 1.93, skin: 0xc9956f, hair: 0x2c1e14, jersey: 0x152a5c, shorts: 0x101728,
    accent: 0xffffff, number: 2, numberColor: '#ffffff',
  },
};
