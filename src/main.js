import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { PLAYER } from './config.js';
import { Game } from './game.js';
import { loadRpmTemplates } from './rpm.js';
import { GameAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

// ── Renderer / scene / camera ───────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b12);
scene.fog = new THREE.Fog(0x0a1220, 30, 88);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 130);
camera.rotation.order = 'YXZ';

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  const f = $('fatal');
  f.hidden = false;
  f.textContent = 'WebGL could not be started in this browser. Open this page in Meta Quest Browser over HTTPS (or localhost via adb reverse) to enter VR.';
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.prepend(renderer.domElement);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const audio = new GameAudio();
let game = null;
let mode = 'menu'; // 'menu' | 'desktop' | 'xr'

// ── Input ───────────────────────────────────────────────────────────────────
const input = { moveX: 0, moveZ: 0, turn: 0, triggerEdge: false, recenterEdge: false, look: { dx: 0, dy: 0 } };
const keys = new Set();
let triggerPrev = false;
let recenterPrev = false;

const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE']);

window.addEventListener('keydown', (e) => {
  if (mode === 'menu') return;
  if (e.code === 'Escape') { if (mode === 'desktop') stopPreview(); return; }
  if (MOVE_KEYS.has(e.code)) { keys.add(e.code); e.preventDefault(); }
  if (e.code === 'Space') { if (mode === 'desktop') input.triggerEdge = true; e.preventDefault(); }
  if (e.code === 'KeyR') input.recenterEdge = true;
});
window.addEventListener('keyup', (e) => { keys.delete(e.code); });
window.addEventListener('blur', () => { keys.clear(); });

// mouse: drag to look, click = trigger / hint
let dragging = false, dragMoved = 0;
const canvas = renderer.domElement;
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'desktop' || e.button !== 0) return;
  dragging = true; dragMoved = 0;
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging || mode !== 'desktop') return;
  input.look.dx += e.movementX || 0;
  input.look.dy += e.movementY || 0;
  dragMoved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
});
canvas.addEventListener('pointerup', (e) => {
  if (!dragging) return;
  dragging = false;
  if (mode === 'desktop' && dragMoved < 6) input.triggerEdge = true;
  canvas.releasePointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointercancel', () => { dragging = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function pollKeys() {
  const k = (c) => (keys.has(c) ? 1 : 0);
  input.moveX = (k('KeyD') + k('ArrowRight')) - (k('KeyA') + k('ArrowLeft'));
  input.moveZ = (k('KeyW') + k('ArrowUp')) - (k('KeyS') + k('ArrowDown'));
  input.turn = k('KeyE') - k('KeyQ');
  const len = Math.hypot(input.moveX, input.moveZ);
  if (len > 1) { input.moveX /= len; input.moveZ /= len; }
}

function pollXR() {
  input.moveX = 0; input.moveZ = 0; input.turn = 0;
  let trigger = false, recenter = false;
  const session = renderer.xr.getSession();
  if (!session) return;
  const dz = (v) => (Math.abs(v) > 0.16 ? v : 0);
  for (const src of session.inputSources) {
    const gp = src.gamepad;
    if (!gp) continue;
    const axes = gp.axes || [];
    const x = axes.length >= 4 ? axes[2] : (axes[0] || 0);
    const y = axes.length >= 4 ? axes[3] : (axes[1] || 0);
    if (src.handedness === 'left') {
      input.moveX = dz(x); input.moveZ = -dz(y);
    } else if (src.handedness === 'right') {
      input.turn = dz(x);
      // also allow the right stick to shuffle if the left controller is asleep
      if (input.moveX === 0 && input.moveZ === 0 && src.targetRayMode !== 'gaze') {
        // no vertical movement from the right stick; keep it for turning
      }
    }
    const b = gp.buttons || [];
    if (b[0] && b[0].pressed) trigger = true;
    if ((b[5] && b[5].pressed) || (b[3] && b[3].pressed)) recenter = true;
  }
  if (trigger && !triggerPrev) input.triggerEdge = true;
  triggerPrev = trigger;
  if (recenter && !recenterPrev) input.recenterEdge = true;
  recenterPrev = recenter;
}

const _fwd = new THREE.Vector3();
function getView() {
  if (renderer.xr.isPresenting) {
    const xrCam = renderer.xr.getCamera();
    const p = xrCam.position;
    _fwd.set(0, 0, -1).applyQuaternion(xrCam.quaternion);
    return {
      xr: true,
      phys: {
        x: p.x || 0,
        y: Math.max(0.9, p.y || 1.65),
        z: p.z || 0,
        yaw: Math.atan2(-_fwd.x, -_fwd.z),
      },
    };
  }
  return { xr: false, phys: { x: 0, y: PLAYER.eyeHeightDesktop, z: 0, yaw: 0 } };
}

// ── Overlay / UI wiring ─────────────────────────────────────────────────────
const overlay = $('overlay');
const hintBar = $('hint-bar');
const loading = $('loading');
const previewBtn = $('preview-btn');
const selDrill = $('sel-drill');
const selLevel = $('sel-level');
const selNet = $('sel-net');

if (params.has('drill')) selDrill.value = params.get('drill');
if (params.has('level')) selLevel.value = params.get('level');
if (params.has('net')) selNet.value = params.get('net');

function settings() {
  return {
    drill: selDrill.value,
    level: selLevel.value,
    women: selNet.value === 'women',
  };
}

function hideOverlay() { overlay.classList.add('hidden'); }
function showOverlay() { overlay.classList.remove('hidden'); }

function startDesktop() {
  audio.unlock();
  mode = 'desktop';
  hideOverlay();
  keys.clear();
  input.moveX = input.moveZ = input.turn = 0;
  input.triggerEdge = false; input.recenterEdge = false;
  input.look.dx = input.look.dy = 0;
  game.start(settings());
  hintBar.hidden = false;
  hintBar.textContent = 'WASD / arrows shuffle · drag mouse to look · Click / Space = hint or next · R = back to base · Esc = menu';
}

function stopPreview() {
  mode = 'menu';
  keys.clear();
  dragging = false;
  input.moveX = input.moveZ = input.turn = 0;
  input.triggerEdge = false; input.recenterEdge = false;
  input.look.dx = input.look.dy = 0;
  game.stop();
  hintBar.hidden = true;
  selDrill.value = game.drill;
  selLevel.value = game.levelId;
  selNet.value = game.women ? 'women' : 'men';
  showOverlay();
}

previewBtn.addEventListener('click', () => { if (game) startDesktop(); });

// ── WebXR session lifecycle ─────────────────────────────────────────────────
function onSessionStart() {
  audio.unlock();
  hideOverlay();
  hintBar.hidden = true;
  mode = 'xr';
  triggerPrev = false; recenterPrev = false;
  input.moveX = input.moveZ = input.turn = 0;
  input.triggerEdge = false; input.recenterEdge = false;
  input.look.dx = input.look.dy = 0;
  game.start(settings());
  const session = renderer.xr.getSession();
  if (session) {
    session.addEventListener('selectstart', () => { input.triggerEdge = true; });
  }
}

function onSessionEnd() {
  mode = 'menu';
  triggerPrev = false; recenterPrev = false;
  input.triggerEdge = false; input.recenterEdge = false;
  game.stop();
  showOverlay();
  const vrBtn = document.getElementById('vr-btn');
  if (vrBtn) vrBtn.textContent = 'Enter VR on Quest';
}

renderer.xr.addEventListener('sessionstart', onSessionStart);
renderer.xr.addEventListener('sessionend', onSessionEnd);

// ── Boot ────────────────────────────────────────────────────────────────────
const clock = { last: performance.now() };

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - clock.last) / 1000));
  clock.last = now;
  const t = now / 1000;

  if (game) {
    if (mode === 'xr') pollXR();
    else if (mode === 'desktop') pollKeys();
    else { input.moveX = 0; input.moveZ = 0; input.turn = 0; }

    game.update(dt, t, input, getView());

    if (!renderer.xr.isPresenting) {
      if (mode === 'desktop') {
        camera.position.set(0, PLAYER.eyeHeightDesktop, 0);
        camera.rotation.set(game.player.pitch, game.player.lookYaw, 0, 'YXZ');
      } else if (window.__volley?.cameraOverride) {
        const o = window.__volley.cameraOverride;
        camera.position.set(o.x, o.y, o.z);
        camera.rotation.set(o.pitch || 0, o.yaw || 0, 0, 'YXZ');
        if (o.fov) { camera.fov = o.fov; camera.updateProjectionMatrix(); }
      } else {
        // menu hero shot from behind the baseline
        camera.position.set(0, 2.05, 5.3);
        camera.rotation.set(-0.07, 0, 0, 'YXZ');
      }
    }
  }
  renderer.render(scene, camera);
}

renderer.setAnimationLoop(frame);

async function boot() {
  let templates = null;
  try {
    templates = await Promise.race([
      loadRpmTemplates(new URL('avatars/', document.baseURI).href),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout loading avatars')), 12000)),
    ]);
  } catch (err) {
    console.warn('[read-react] realistic avatars unavailable, using procedural fallback:', err?.message || err);
    templates = null;
  }

  game = new Game({ scene, camera, renderer, audio, templates });
  // debugging / automated visual checks hook
  window.__volley = { game, camera, renderer, scene, cameraOverride: null, setCameraOverride(v) { this.cameraOverride = v; } };

  // VR entry button (VRButton manages session request + errors)
  const vrBtn = VRButton.createButton(renderer, {
    optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'],
  });
  vrBtn.id = 'vr-btn';
  vrBtn.textContent = window.isSecureContext ? 'Enter VR on Quest' : 'VR needs HTTPS';
  if (!window.isSecureContext) vrBtn.disabled = true;
  $('vr-slot').appendChild(vrBtn);
  // VRButton rewrites its label after its async capability check; keep the
  // copy friendly when opened in a normal (non-XR) desktop browser.
  let vrFixed = false;
  const vrTimer = setInterval(() => {
    if (vrFixed) { clearInterval(vrTimer); return; }
    const t = (vrBtn.textContent || '').toUpperCase();
    if (!t) return;
    if (t.includes('NOT SUPPORTED') || t.includes('NOT AVAILABLE') || t.includes('NEEDS HTTPS') || !window.isSecureContext) {
      vrBtn.textContent = window.isSecureContext ? 'Open on Meta Quest for VR' : 'VR needs HTTPS — see README';
      vrBtn.classList.add('no-xr');
      vrBtn.setAttribute('aria-disabled', 'true');
      vrBtn.addEventListener('click', (e) => e.preventDefault());
      vrFixed = true;
    } else if (t === 'ENTER VR') {
      vrBtn.textContent = 'Enter VR on Quest';
      vrFixed = true;
    }
  }, 250);
  setTimeout(() => clearInterval(vrTimer), 15000);

  // Simple controller visuals so you can see your hands in the headset.
  const ctrlRayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1.2)]);
  const ctrlRayMat = new THREE.LineBasicMaterial({ color: 0x7fdcff, transparent: true, opacity: 0.55 });
  const ctrlDotGeo = new THREE.SphereGeometry(0.016, 12, 10);
  const ctrlDotMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  for (let i = 0; i < 2; i++) {
    const ctrl = renderer.xr.getController(i);
    const ray = new THREE.Line(ctrlRayGeo, ctrlRayMat);
    ray.scale.z = 1.0; ray.visible = false; ctrl.add(ray);
    const dot = new THREE.Mesh(ctrlDotGeo, ctrlDotMat); ctrl.add(dot);
    ctrl.addEventListener('connected', () => { ray.visible = true; });
    ctrl.addEventListener('disconnected', () => { ray.visible = false; });
    scene.add(ctrl);
  }

  previewBtn.disabled = false;
  loading.classList.add('done');

  if (params.get('autostart') === 'desktop') startDesktop();
  if (params.get('autostart') === 'game') { startDesktop(); }
}

boot().catch((err) => {
  console.error(err);
  const f = $('fatal');
  f.hidden = false;
  f.textContent = 'Something went wrong while starting the trainer: ' + (err?.message || err);
});
