import * as THREE from 'three';
import { BALL } from './config.js';
import { ballTexture, blobShadowTexture } from './textures.js';

const _axis = new THREE.Vector3();
const _q = new THREE.Quaternion();

/** Size-5 volleyball at real dimensions (21 cm diameter) with a blob shadow. */
export class Ball {
  constructor() {
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(BALL.radius, 32, 24),
      new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.52, metalness: 0.0 })
    );
    this.mesh.name = 'volleyball';

    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.5),
      new THREE.MeshBasicMaterial({
        map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.85,
        polygonOffset: true, polygonOffsetFactor: -2,
      })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.012;

    this.trail = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x7fdcff, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false })
    );
    this.trail.visible = false;
    this.trail.frustumCulled = false;
  }

  addTo(scene) {
    scene.add(this.mesh, this.shadow, this.trail);
  }

  setPosition(p) {
    this.mesh.position.set(p.x, p.y, p.z);
    this.updateShadow();
  }

  updateShadow() {
    const p = this.mesh.position;
    const h = Math.max(0, p.y - BALL.radius);
    const s = 1 + h * 0.22;
    this.shadow.position.set(p.x, 0.012, p.z);
    this.shadow.scale.set(s, s, 1);
    this.shadow.material.opacity = Math.max(0.05, 0.8 * Math.exp(-h * 0.35));
  }

  /** Visual only: integrate the ball's attitude from its angular velocity. */
  spin(dt, omega) {
    if (!omega) return;
    const w = Math.hypot(omega.x, omega.y, omega.z);
    if (w < 1e-4) return;
    _axis.set(omega.x / w, omega.y / w, omega.z / w);
    _q.setFromAxisAngle(_axis, w * dt);
    this.mesh.quaternion.premultiply(_q);
  }

  setTrail(points, opts = {}) {
    if (!points || points.length < 2 || opts.visible === false) {
      this.trail.visible = false;
      return;
    }
    this.trail.geometry.dispose();
    const pts = points.map((p) => new THREE.Vector3(p.x, p.y, p.z));
    this.trail.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    this.trail.material.color.set(opts.color ?? 0x7fdcff);
    this.trail.material.opacity = opts.opacity ?? 0.9;
    this.trail.visible = true;
  }
}
