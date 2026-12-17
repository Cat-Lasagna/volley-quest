// ─────────────────────────────────────────────────────────────────────────────
// Realistic human athletes: Ready Player Me skinned GLB avatars driven by our
// procedural pose system. The avatars ship no animation clips, so we compute
// bone rotations directly with a small character-space delta-FK solver:
//
//   W_bone(current) = D_accum · W_bone(rest)
//   D_accum = D_parent_accum · D_own
//
// D_own rotations are expressed in character axes (+X = character's left,
// +Y = up, +Z = forward) which is exactly the convention anim.js uses, so the
// same poses (approach, spike, set, serve, celebrate) drive the real humans.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import { blobShadowTexture } from './textures.js';
import { Athlete, ROSTER } from './human.js';

const Q = () => new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();

const eulerQ = (x, y, z) => Q().setFromEuler(_e.set(x, y, z, 'XYZ'));
const axisQ = (axis, angle) => Q().setFromAxisAngle(axis, angle);
const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);

function scaleEuler(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
function addEuler(a, b, kb = 1) { return [a[0] + b[0] * kb, a[1] + b[1] * kb, a[2] + b[2] * kb]; }

// Bone → pose mapping. Parent links reflect the RPM skeleton.
const JOINTS = [
  { key: 'Hips', parent: null, type: 'hips' },
  { key: 'Spine', parent: 'Hips', type: 'spine', w: { spine: 0.45 } },
  { key: 'Spine1', parent: 'Spine', type: 'spine', w: { spine: 0.35, chest: 0.45 } },
  { key: 'Spine2', parent: 'Spine1', type: 'spine', w: { spine: 0.2, chest: 0.65 } },
  { key: 'Neck', parent: 'Spine2', type: 'spine', w: { neck: 0.5 } },
  { key: 'Head', parent: 'Neck', type: 'spine', w: { neck: 0.5, head: 1.0 } },

  // Clavicles: present in the RPM rig between Spine2 and the arms. They are
  // driven (slight shrug) so the arm chain's parent link matches the skeleton.
  { key: 'LeftShoulder', parent: 'Spine2', type: 'shoulder', side: 1 },
  { key: 'RightShoulder', parent: 'Spine2', type: 'shoulder', side: -1 },

  { key: 'LeftArm', parent: 'LeftShoulder', type: 'arm', side: 1, pose: 'armL' },
  { key: 'LeftForeArm', parent: 'LeftArm', type: 'elbow', pose: 'elbowL', sign: -1 },
  { key: 'LeftHand', parent: 'LeftForeArm', type: 'hinge', pose: 'handL' },
  { key: 'RightArm', parent: 'RightShoulder', type: 'arm', side: -1, pose: 'armR' },
  { key: 'RightForeArm', parent: 'RightArm', type: 'elbow', pose: 'elbowR', sign: -1 },
  { key: 'RightHand', parent: 'RightForeArm', type: 'hinge', pose: 'handR' },

  { key: 'LeftUpLeg', parent: 'Hips', type: 'hip', side: 1, pose: 'legL' },
  { key: 'LeftLeg', parent: 'LeftUpLeg', type: 'knee', pose: 'kneeL' },
  { key: 'LeftFoot', parent: 'LeftLeg', type: 'foot', pose: 'footL' },
  { key: 'RightUpLeg', parent: 'Hips', type: 'hip', side: -1, pose: 'legR' },
  { key: 'RightLeg', parent: 'RightUpLeg', type: 'knee', pose: 'kneeR' },
  { key: 'RightFoot', parent: 'RightLeg', type: 'foot', pose: 'footR' },
];

/** Load the three Ready Player Me athlete templates once. */
export async function loadRpmTemplates(base = '/avatars/') {
  const loader = new GLTFLoader();
  const files = {
    white: 'athlete_male_white_tee.glb',
    black: 'athlete_male_black_tee.glb',
    navy: 'athlete_male_navy_tee_tpose.glb',
  };
  const out = {};
  await Promise.all(Object.entries(files).map(async ([k, f]) => {
    const gltf = await loader.loadAsync(base + f);
    out[k] = gltf.scene;
  }));
  return out;
}

export class RpmAthlete {
  constructor(template, opts = {}) {
    this.opts = opts;
    this.root = new THREE.Group();
    this.root.name = opts.name ?? 'rpm_athlete';
    const scene = skeletonClone(template);
    // try to scale the athlete towards a volleyball-player frame
    const targetH = opts.height ?? 1.92;
    this.bodyScale = targetH / (opts.restHeight ?? 1.84);
    scene.scale.setScalar(this.bodyScale);
    scene.traverse((o) => {
      if (o.isSkinnedMesh) {
        o.frustumCulled = false;
        o.castShadow = false;
        o.receiveShadow = false;
        // Slightly softer shading for indoor sports lighting
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) { m.roughness = Math.min(1, (m.roughness ?? 0.7) + 0.08); m.needsUpdate = false; }
        }
      }
    });
    this.scene = scene;
    this.root.add(scene);
    scene.updateMatrixWorld(true);

    // index joints
    this.joints = [];
    const byKey = new Map();
    for (const def of JOINTS) {
      const bone = scene.getObjectByName(def.key);
      if (!bone) { console.warn('RPM bone missing:', def.key); continue; }
      const restLocalQ = bone.quaternion.clone();
      const restLocalPos = bone.position.clone();
      const restWorldQ = bone.getWorldQuaternion(Q());
      const parent = def.parent ? byKey.get(def.parent) : null;
      const j = {
        def, bone, restLocalQ, restLocalPos, restWorldQ, parent,
        accum: Q(), current: Q(), own: Q(), tmp: Q(),
      };
      // rest world position (for limb direction calibration and lengths)
      j.restWorldPos = bone.getWorldPosition(new THREE.Vector3());
      byKey.set(def.key, j);
      this.joints.push(j);
    }
    this.byKey = byKey;
    this.hips = byKey.get('Hips');

    // A-pose calibration: abduction angle of the arms / legs in the rest pose.
    for (const [key, parentKey] of [['LeftArm', 'LeftForeArm'], ['RightArm', 'RightForeArm'], ['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg']]) {
      const j = byKey.get(key), c = byKey.get(parentKey);
      if (!j || !c) continue;
      const dx = (c.restWorldPos.x - j.restWorldPos.x) / this.bodyScale;
      const dy = (c.restWorldPos.y - j.restWorldPos.y) / this.bodyScale;
      const a = Math.atan2(j.def.side * dx, -dy);
      j.calibAngle = a;
      j.calibQ = axisQ(Z, -j.def.side * a);
    }
    // limb lengths in unscaled rest space
    const dist = (a, b) => this.byKey.get(a).restWorldPos.distanceTo(this.byKey.get(b).restWorldPos) / this.bodyScale;
    this.thighLen = dist('LeftUpLeg', 'LeftLeg');
    this.shinLen = dist('LeftLeg', 'LeftFoot');
    this.hipRestY = this.hips.restWorldPos.y / this.bodyScale;

    // blob shadow
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.85),
      new THREE.MeshBasicMaterial({
        map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.8,
        polygonOffset: true, polygonOffsetFactor: -2,
      })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.013;
    this.root.add(this.shadow);

    this._poseApplied = false;
  }

  addTo(parent) { parent.add(this.root); return this; }

  setPosition(x, z, facingY = 0) {
    this.root.position.set(x, 0, z);
    this.root.rotation.y = facingY;
  }

  applyPose(p) {
    const s = this.bodyScale;
    const byKey = this.byKey;

    // pelvis drop so feet stay grounded while the knees are bent
    let drop = 0;
    for (const [leg, knee] of [[p.legL, p.kneeL], [p.legR, p.kneeR]]) {
      const alpha = -leg[0];
      const beta = Math.abs(knee);
      drop += 0.5 * ((this.thighLen + this.shinLen) - (this.thighLen * Math.cos(alpha) + this.shinLen * Math.cos(alpha - beta)));
    }

    for (const j of this.joints) {
      const d = j.def;
      const Dpar = j.parent ? j.parent.accum : null;
      const own = j.own.identity();

      switch (d.type) {
        case 'hips': {
          own.setFromEuler(_e.set(p.hips[0], p.hips[1], p.hips[2], 'XYZ'));
          j.accum.copy(own);
          // translate the pelvis (armature-space +Y is up)
          j.bone.position.set(
            j.restLocalPos.x,
            j.restLocalPos.y + (-drop + (p.lift || 0)) * s,
            j.restLocalPos.z
          );
          break;
        }
        case 'spine': {
          let e = [0, 0, 0];
          for (const name of Object.keys(d.w)) e = addEuler(e, p[name] || [0, 0, 0], d.w[name]);
          own.setFromEuler(_e.set(e[0], e[1], e[2], 'XYZ'));
          j.accum.copy(Dpar).multiply(own);
          break;
        }
        case 'shoulder': {
          // subtle clavicle shrug when the arm is raised overhead
          const a = p[d.side > 0 ? 'armL' : 'armR'] || [0, 0, 0];
          const up = Math.max(0, Math.min(1, (-a[0] - 0.4) / 2.0));
          const sh = axisQ(Z, -d.side * up * 0.22);
          own.copy(sh);
          j.accum.copy(Dpar).multiply(own);
          break;
        }
        case 'arm': {
          const a = p[d.pose] || [0, 0, 0];
          const poseQ = eulerQ(a[0], a[1], a[2]);
          own.copy(poseQ).multiply(j.calibQ);
          j.accum.copy(Dpar).multiply(own);
          break;
        }
        case 'hip': {
          const a = p[d.pose] || [0, 0, 0];
          const poseQ = eulerQ(a[0], a[1], a[2]);
          own.copy(poseQ).multiply(j.calibQ);
          j.accum.copy(Dpar).multiply(own);
          break;
        }
        case 'elbow': {
          const q = axisQ(X, d.sign * Math.abs(p[d.pose] || 0));
          j.accum.copy(Dpar).multiply(q);
          break;
        }
        case 'knee': {
          const q = axisQ(X, Math.abs(p[d.pose] || 0));
          j.accum.copy(Dpar).multiply(q);
          break;
        }
        case 'hinge': {
          const a = p[d.pose] || [0, 0, 0];
          const q = eulerQ(a[0], a[1] * 0.5, a[2]);
          j.accum.copy(Dpar).multiply(q);
          break;
        }
        case 'foot': {
          // keep the shoes level with the floor, plus natural toe point
          const a = p[d.pose] || [0, 0, 0];
          const desired = axisQ(X, a[0]);
          j.accum.copy(desired);
          break;
        }
        default: break;
      }

      // world orientation = D_accum · W_rest; convert to a local quaternion
      j.current.copy(j.accum).multiply(j.restWorldQ);
      const parentCurrent = j.parent ? j.parent.current : j.restWorldQParent;
      if (!j.parent) {
        // parent (Armature) is unrotated at rest: its world quaternion is identity
        j.bone.quaternion.copy(j.current);
      } else {
        j.tmp.copy(parentCurrent).invert().multiply(j.current);
        j.bone.quaternion.copy(j.tmp);
      }
    }

    // shadow fades with height
    const lift = Math.max(0, p.lift || 0);
    const k = 1 + lift * 0.35;
    this.shadow.scale.set(k, k, 1);
    this.shadow.material.opacity = Math.max(0.08, 0.8 * Math.exp(-lift * 1.4));
  }
}

// Which RPM template each roster role wears (white = home, dark = opponents).
export const RPM_ROLE_MODEL = {
  setter: { model: 'black', height: 1.9 },
  hitterL: { model: 'navy', height: 1.98 },
  hitterR: { model: 'navy', height: 1.96 },
  oppIdleA: { model: 'black', height: 1.95 },
  oppIdleB: { model: 'navy', height: 1.88 },
  blocker: { model: 'white', height: 1.97 },
  defender: { model: 'white', height: 1.88 },
  server: { model: 'black', height: 1.93 },
};

/**
 * Create an athlete for a roster role. Uses the realistic Ready Player Me
 * skinned avatar when the templates are available, otherwise falls back to
 * the procedural capsule athlete.
 */
export function createAthlete(role, templates) {
  const spec = RPM_ROLE_MODEL[role];
  const cfg = { ...(ROSTER[role] || {}), name: role };
  if (templates && spec && templates[spec.model]) {
    return new RpmAthlete(templates[spec.model], { ...cfg, height: spec.height, restHeight: 1.84 });
  }
  return new Athlete(cfg);
}
