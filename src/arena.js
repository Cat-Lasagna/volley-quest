import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COURT } from './config.js';
import {
  courtTexture, freeZoneTexture, woodTexture, wallTexture, netTexture,
  antennaTexture, ledBoardTexture, bannerTexture,
} from './textures.js';

function rectGeom(cx, cz, sx, sz, y = 0.007) {
  const g = new THREE.PlaneGeometry(sx, sz);
  g.rotateX(-Math.PI / 2);
  g.translate(cx, y, cz);
  return g;
}

function box(w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

/**
 * Builds the full indoor volleyball arena at true 1:1 scale (1 unit = 1 m).
 * Court centre is the origin; the net lies in the z = 0 plane.
 * The player's half is z ∈ [0, 9]; the opponents' half is z ∈ [-9, 0].
 */
export function buildArena() {
  const group = new THREE.Group();
  group.name = 'arena';

  // ── Floor layers ──────────────────────────────────────────────────────────
  const wood = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 40),
    new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.9 })
  );
  wood.rotation.x = -Math.PI / 2;
  wood.position.y = -0.012;
  group.add(wood);

  const free = new THREE.Mesh(
    new THREE.PlaneGeometry(19, 28),
    new THREE.MeshStandardMaterial({ map: freeZoneTexture(), roughness: 0.82 })
  );
  free.rotation.x = -Math.PI / 2;
  free.position.y = 0.0;
  group.add(free);

  const court = new THREE.Mesh(
    new THREE.PlaneGeometry(COURT.width, COURT.length),
    new THREE.MeshStandardMaterial({ map: courtTexture(), roughness: 0.55, metalness: 0.0 })
  );
  court.rotation.x = -Math.PI / 2;
  court.position.y = 0.004;
  group.add(court);

  // ── Court lines: merged into a single mesh ────────────────────────────────
  const LW = COURT.lineWidth;
  const HW = COURT.halfWidth;
  const HL = COURT.halfLength;
  const geoms = [];
  // sidelines (inside the 9 m width)
  for (const s of [-1, 1]) geoms.push(rectGeom(s * (HW - LW / 2), 0, LW, COURT.length));
  // baselines (inside the 18 m length)
  for (const s of [-1, 1]) geoms.push(rectGeom(0, s * (HL - LW / 2), COURT.width, LW));
  // centre line
  geoms.push(rectGeom(0, 0, COURT.width, LW));
  // attack lines at 3 m from the centre line
  for (const s of [-1, 1]) {
    geoms.push(rectGeom(0, s * COURT.attackLineFromNet, COURT.width, LW));
    // dashed extensions: 15 cm dashes, 20 cm gaps, 1.75 m in total
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const start = HW + i * 0.35;
        const cx = side * (start + 0.075);
        geoms.push(rectGeom(cx, s * COURT.attackLineFromNet, 0.15, LW));
      }
    }
  }
  // service-zone marks: 15 cm long, 20 cm behind the end line, in line with sidelines
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      geoms.push(rectGeom(sx * HW, sz * (HL + 0.2 + 0.075), LW, 0.15));
    }
  }
  const lines = new THREE.Mesh(
    mergeGeometries(geoms, false),
    new THREE.MeshStandardMaterial({ color: 0xf5f4ec, roughness: 0.6 })
  );
  lines.position.y = 0.002;
  group.add(lines);

  // ── Net (origin = bottom of net at the top band, netHeight applied on Y) ──
  const netGroup = new THREE.Group();
  netGroup.name = 'net';
  const NW = COURT.netWidth;
  const TOP = COURT.topTape;
  const BOT = COURT.bottomTape;
  const meshH = COURT.netDepth - TOP - BOT;
  const white = new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: 0.75 });

  // mesh
  const meshMat = new THREE.MeshStandardMaterial({
    map: netTexture(), alphaTest: 0.32, transparent: false, side: THREE.DoubleSide,
    roughness: 0.9, color: 0xdfe5ee,
  });
  const netMesh = new THREE.Mesh(new THREE.PlaneGeometry(NW, meshH), meshMat);
  netMesh.position.y = -(TOP + meshH / 2);
  netGroup.add(netMesh);

  // top tape (7 cm), bottom tape (5 cm), side bands
  const topTape = box(NW + 0.04, TOP, 0.022, 0, -TOP / 2, 0, white);
  const botTape = box(NW, BOT, 0.016, 0, -COURT.netDepth + BOT / 2, 0, white);
  const bandL = box(0.05, COURT.netDepth, 0.024, -NW / 2, -COURT.netDepth / 2, 0, white);
  const bandR = box(0.05, COURT.netDepth, 0.024, NW / 2, -COURT.netDepth / 2, 0, white);
  netGroup.add(topTape, botTape, bandL, bandR);

  // antennas at the sidelines: 1.8 m long, 0.8 m above the net
  const antMat = new THREE.MeshStandardMaterial({ map: antennaTexture(), roughness: 0.6 });
  for (const s of [-1, 1]) {
    const ant = new THREE.Mesh(
      new THREE.CylinderGeometry(COURT.antennaRadius, COURT.antennaRadius, 1.8, 8),
      antMat
    );
    ant.position.set(s * HW, COURT.antennaHeightAboveNet - 0.9, 0);
    netGroup.add(ant);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(COURT.antennaRadius * 1.6, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xe0262f, roughness: 0.5 })
    );
    cap.position.set(s * HW, COURT.antennaHeightAboveNet, 0);
    netGroup.add(cap);
  }
  netGroup.position.y = COURT.netHeightMen;
  group.add(netGroup);

  // ── Posts with padding ────────────────────────────────────────────────────
  const padMat = new THREE.MeshStandardMaterial({ color: 0x1f4f8f, roughness: 0.85 });
  const padStripe = new THREE.MeshStandardMaterial({ color: 0xf0f0ea, roughness: 0.85 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a303a, roughness: 0.5, metalness: 0.5 });
  const postX = HW + COURT.postOffset;
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, COURT.postHeight, 16), padMat);
    post.position.set(s * postX, COURT.postHeight / 2, 0);
    group.add(post);
    for (const y of [0.6, 1.45, 2.3]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.08, 16), padStripe);
      band.position.set(s * postX, y, 0);
      group.add(band);
    }
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 16), steel);
    base.position.set(s * postX, 0.025, 0);
    group.add(base);
  }

  // ── Referee stand at the right-hand post ──────────────────────────────────
  const stand = new THREE.Group();
  stand.position.set(postX + 1.35, 0, 0);
  const platY = 1.95;
  stand.add(box(1.1, 0.07, 0.85, 0, platY, 0, steel));
  for (const dx of [-0.48, 0.48]) {
    for (const dz of [-0.36, 0.36]) {
      stand.add(box(0.05, platY, 0.05, dx, platY / 2, dz, steel));
    }
  }
  stand.add(box(0.05, 0.05, 0.8, 0.5, platY + 0.95, 0, steel));
  stand.add(box(0.05, 0.05, 0.8, 0.5, platY + 0.5, 0, steel));
  for (const dz of [-0.36, 0.36]) stand.add(box(0.05, 1.0, 0.05, 0.5, platY + 0.5, dz, steel));
  for (let i = 0; i < 4; i++) stand.add(box(0.42, 0.04, 0.05, 0.72, 0.4 + i * 0.42, 0, steel));
  stand.add(box(0.04, 0.04, 0.9, 0.05, 0.4, 0.02, steel));
  stand.add(box(0.04, 0.04, 0.9, 0.05, 1.2, 0.02, steel));
  group.add(stand);

  // ── LED perimeter boards ──────────────────────────────────────────────────
  const boardTex = ledBoardTexture();
  const boardMat = new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false });
  const boardDark = new THREE.MeshStandardMaterial({ color: 0x0b1322, roughness: 0.7 });
  const boardH = 0.95, boardW = 28;
  const sideBoardGeo = new THREE.PlaneGeometry(boardW, boardH);
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(sideBoardGeo, boardMat);
    b.position.set(s * 10.4, 0.5, 0);
    b.rotation.y = -s * Math.PI / 2;
    group.add(b);
    const back = box(0.12, boardH + 0.12, boardW, s * 10.49, 0.5, 0, boardDark);
    group.add(back);
  }
  const endW = 20.8;
  const endGeo = new THREE.PlaneGeometry(endW, boardH);
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(endGeo, boardMat);
    b.position.set(0, 0.5, s * 14.5);
    b.rotation.y = s < 0 ? 0 : Math.PI;
    group.add(b);
    group.add(box(endW, boardH + 0.12, 0.12, 0, 0.5, s * 14.59, boardDark));
  }

  // ── Bleachers behind the end boards ───────────────────────────────────────
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x3b475e, roughness: 0.9 });
  const rowGeos = [];
  const seatGeos = [];
  const seatColorList = [0x1f3a66, 0x72222a, 0x2e4057, 0x7d5a24, 0x27496a, 0x1d3147];
  for (const s of [-1, 1]) {
    for (let r = 0; r < 7; r++) {
      const top = 0.42 * (r + 1);
      const z = s * (15.5 + r * 0.62 + 0.31);
      const g = new THREE.BoxGeometry(30, top, 0.62);
      g.translate(0, top / 2, z);
      rowGeos.push(g);
    }
  }
  const bleachers = new THREE.Mesh(mergeGeometries(rowGeos, false), stepMat);
  group.add(bleachers);

  // simple backs/seat blocks on the steps (instanced, 1 draw call)
  const seatGeo = new THREE.BoxGeometry(0.44, 0.5, 0.12);
  const seatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const seatsPerRow = 44;
  const totalSeats = seatsPerRow * 7 * 2;
  const seatMesh = new THREE.InstancedMesh(seatGeo, seatMat, totalSeats);
  const m4 = new THREE.Matrix4();
  const col = new THREE.Color();
  let si = 0;
  for (const s of [-1, 1]) {
    for (let r = 0; r < 7; r++) {
      const y = 0.42 * (r + 1) + 0.27;
      const z = s * (15.5 + r * 0.62 + 0.5);
      for (let k = 0; k < seatsPerRow; k++) {
        const x = -10.75 + k * 0.5;
        m4.makeTranslation(x, y, z);
        seatMesh.setMatrixAt(si, m4);
        col.setHex(seatColorList[(Math.random() * seatColorList.length) | 0]);
        col.multiplyScalar(0.6 + Math.random() * 0.35);
        seatMesh.setColorAt(si, col);
        si++;
      }
    }
  }
  seatMesh.instanceMatrix.needsUpdate = true;
  if (seatMesh.instanceColor) seatMesh.instanceColor.needsUpdate = true;
  group.add(seatMesh);

  // ── Hall shell ────────────────────────────────────────────────────────────
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 0.95, side: THREE.FrontSide });
  const wallH = 11;
  const mkWall = (w, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, wallH), wallMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    return m;
  };
  group.add(mkWall(46, 0, wallH / 2, -21, 0));
  group.add(mkWall(46, 0, wallH / 2, 21, Math.PI));
  group.add(mkWall(42, -23, wallH / 2, 0, Math.PI / 2));
  group.add(mkWall(42, 23, wallH / 2, 0, -Math.PI / 2));

  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 42),
    new THREE.MeshStandardMaterial({ color: 0x1a2333, roughness: 1, side: THREE.DoubleSide })
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = wallH;
  group.add(ceil);

  // ceiling light panels (emissive, merged)
  const lightGeos = [];
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff3dc, toneMapped: false });
  for (const x of [-5.4, -1.8, 1.8, 5.4]) {
    for (const z of [-10, -5, 0, 5, 10]) {
      const g = new THREE.PlaneGeometry(2.4, 1.0);
      g.rotateX(Math.PI / 2);
      g.translate(x, wallH - 0.06, z);
      lightGeos.push(g);
    }
  }
  group.add(new THREE.Mesh(mergeGeometries(lightGeos, false), lightMat));

  // hanging banners on the far wall
  const banners = [
    { title: 'READ & REACT', sub: 'VOLLEYBALL INTELLIGENCE', bg: '#0f2f5c', accent: '#7fdcff', x: -7.5 },
    { title: 'READ THE GAME', sub: 'SEE IT EARLY · MOVE FIRST', bg: '#7a1b22', accent: '#ffd166', x: -4.0 },
    { title: 'PASS · SET · SPIKE', sub: 'TRAIN YOUR EYES', bg: '#123b31', accent: '#9ff0d0', x: -0.5 },
  ];
  for (const b of banners) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(3.3, 0.83),
      new THREE.MeshStandardMaterial({ map: bannerTexture(b.title, b.sub, b.bg, '#ffffff', b.accent), roughness: 0.9 })
    );
    m.position.set(b.x, 7.6, -20.9);
    group.add(m);
  }

  // ── Lighting ──────────────────────────────────────────────────────────────
  const hemi = new THREE.HemisphereLight(0xeaf2ff, 0x8c96a8, 1.85);
  group.add(hemi);
  const ambient = new THREE.AmbientLight(0xa9bedf, 0.55);
  group.add(ambient);
  const key = new THREE.DirectionalLight(0xfff1de, 2.3);
  key.position.set(5, 14, 4);
  group.add(key);
  const fill = new THREE.DirectionalLight(0xbfd6ff, 0.85);
  fill.position.set(-6, 9, -8);
  group.add(fill);
  const back = new THREE.DirectionalLight(0xcfe2ff, 0.5);
  back.position.set(0, 10, 14);
  group.add(back);

  return {
    group,
    netGroup,
    setNetHeight(h) { netGroup.position.y = h; },
  };
}
