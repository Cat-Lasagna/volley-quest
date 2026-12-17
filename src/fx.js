import * as THREE from 'three';

/** Flat glowing ring on the floor used to mark target / player positions. */
export class FloorMarker {
  constructor(scene, color = 0x7fdcff, { radius = 0.5, width = 0.07 } = {}) {
    this.color = new THREE.Color(color);
    this.radius = radius;
    this.group = new THREE.Group();

    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(radius - width, radius, 56),
      new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.95, side: THREE.DoubleSide,
        depthWrite: false, toneMapped: false,
      })
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.02;

    this.disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius - width, 40),
      new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.16, side: THREE.DoubleSide,
        depthWrite: false, toneMapped: false,
      })
    );
    this.disc.rotation.x = -Math.PI / 2;
    this.disc.position.y = 0.019;

    // small centre dot
    this.dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.045, 16),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false })
    );
    this.dot.rotation.x = -Math.PI / 2;
    this.dot.position.y = 0.021;

    this.group.add(this.ring, this.disc, this.dot);
    this.group.visible = false;
    this.group.renderOrder = 5;
    this._pulse = 0;
    scene.add(this.group);
  }

  setColor(hex) {
    this.color.set(hex);
    this.ring.material.color.set(hex);
    this.disc.material.color.set(hex);
    this.dot.material.color.set(hex);
  }

  show(x, z, { color, radius, pulse = true, opacity = 1 } = {}) {
    if (color !== undefined) this.setColor(color);
    const s = radius ? radius / this.radius : 1;
    this.group.scale.set(s, 1, s);
    this.group.position.set(x, 0, z);
    this.group.visible = true;
    this._pulse = pulse;
    this._opacity = opacity;
    this.baseScale = s;
    this.ring.userData.baseOpacity = 0.95 * opacity;
    this.disc.userData.baseOpacity = 0.16 * opacity;
    if (!pulse) {
      this.ring.material.opacity = 0.95 * opacity;
      this.disc.material.opacity = 0.16 * opacity;
      this.dot.material.opacity = opacity;
    }
  }

  hide() { this.group.visible = false; this._pulse = false; }

  update(dt, t) {
    if (!this.group.visible) return;
    if (this._pulse) {
      const k = 0.5 + 0.5 * Math.sin(t * 5.0);
      const op = this._opacity ?? 1;
      this.ring.material.opacity = (0.55 + 0.4 * k) * op;
      this.disc.material.opacity = 0.16 * op;
      this.dot.material.opacity = op;
    }
  }
}

/** Translucent predicted flight path line. */
export class PredictedPath {
  constructor(scene, color = 0x7fdcff) {
    this.line = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false })
    );
    this.line.frustumCulled = false;
    this.line.visible = false;
    scene.add(this.line);
  }

  show(points, color = 0x7fdcff) {
    if (!points || points.length < 2) { this.hide(); return; }
    this.line.geometry.dispose();
    this.line.geometry = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(p.x, p.y, p.z)));
    this.line.material.color.set(color);
    this.line.visible = true;
  }

  hide() { this.line.visible = false; }
}
