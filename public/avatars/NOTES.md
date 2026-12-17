# Volleyball Quest — Human Athlete Avatars

Acquired: 2026-12-17. Everything in this folder is self-contained/offline: all geometry,
materials and textures are embedded in the `.glb` (no sidecar files, no CDN, no Draco/KTX2/meshopt).
All files are plain glTF 2.0 with `extensionsUsed` absent/empty; no external URIs.

## Files

| File | What it is | Size | Verts* | Tris | Height | Embedded textures | Animation clips |
|---|---|---|---|---|---|---|---|
| `athlete_male_white_tee.glb` | Ready Player Me avatar, athletic build, white tee / dark joggers / white sneakers, shaved head + stubble | 857,428 B (0.86 MB) | 6,265 | 10,371 | 1.833 m | 13 JPEG | none |
| `athlete_male_black_tee.glb` | Ready Player Me avatar, dark tee / dark joggers / white sneakers, red hair + beard | 1,013,504 B (1.01 MB) | 7,704 | 13,085 | 1.862 m | 16 JPEG | none |
| `athlete_male_navy_tee_tpose.glb` | Ready Player Me avatar, navy tee / dark joggers / white sneakers, short hair, true T-pose rest pose | 3,788,500 B (3.79 MB) | 6,678 | 11,129 | 1.839 m | 14 JPEG + 1 PNG | none |
| `fallback_soldier_animated.glb` | Three.js "Soldier" (Mixamo Vanguard) — low-poly military human, **animated fallback** | 2,160,468 B (2.16 MB) | 7,434 | 11,376 | 1.83 m | 2 JPEG | 4 (see below) |
| `preview.png` | Contact-sheet render of the four GLBs above, loaded with `GLTFLoader` (Chrome/WebGL) | 261 KB | — | — | — | — | — |

\* "Verts" is the sum of per-primitive POSITION counts (what you iterate over in Three.js); GPU vertex count
after seam splitting is somewhat higher. Triangle counts are exact index counts / 3. All primitives are
mode 4 (TRIANGLES) and every mesh node is skinned (`JOINTS_0`, `WEIGHTS_0`, `NORMAL`,
`TEXCOORD_0`, `POSITION`; RPM avatars also carry `TANGENT`, the fallback carries `TEXCOORD_1..6`).

SHA-256:
- `athlete_male_white_tee.glb` — `18aaf4bdd4ba9288716101f989072c32625fa6334c7e5858a4aa15f381a279d5`
- `athlete_male_black_tee.glb` — `8f060d3c5fc470c2c0ee3f9698ed3d8e9390fc3c88b51c0b12d516f437081133`
- `athlete_male_navy_tee_tpose.glb` — `c2cb25eea108b56cb5b27b38fe609edb6dc1c36c05f04318cc4adb95bc3a10aa`
- `fallback_soldier_animated.glb` — `dfb230fc1f942f259dd00281a1186953ad602fc5d69067ce63e24b2aa439736b`

## Source URLs

Ready Player Me's hosted model CDN/API (`models.readyplayer.me`, `api.readyplayer.me`, `readyplayer.me`)
does **not resolve** from this machine (NXDOMAIN, 2026-12-17), so the RPM avatars were pulled from Ready
Player Me's own official GitHub demo repository `readyplayerme/animation-library-demo` (branch `master`).
Raw base: `https://raw.githubusercontent.com/readyplayerme/animation-library-demo/master/`

- `athlete_male_white_tee.glb` ← `Assets/Ready Player Me/Avatars/64e49ef0cb0dbe5f8449d1da/2fac66e374c947c41bc74325c6e3d934/64e49ef0cb0dbe5f8449d1da.glb`
  - full URL: `https://raw.githubusercontent.com/readyplayerme/animation-library-demo/master/Assets/Ready%20Player%20Me/Avatars/64e49ef0cb0dbe5f8449d1da/2fac66e374c947c41bc74325c6e3d934/64e49ef0cb0dbe5f8449d1da.glb`
- `athlete_male_black_tee.glb` ← `Assets/Ready Player Me/Avatars/64e49f0ce0d08c465057866c/2fac66e374c947c41bc74325c6e3d934/64e49f0ce0d08c465057866c.glb`
  - full URL: `https://raw.githubusercontent.com/readyplayerme/animation-library-demo/master/Assets/Ready%20Player%20Me/Avatars/64e49f0ce0d08c465057866c/2fac66e374c947c41bc74325c6e3d934/64e49f0ce0d08c465057866c.glb`
- `athlete_male_navy_tee_tpose.glb` ← `Assets/Samples/Ready Player Me Core/3.1.1/QuickStart/PreviewAvatar/PreviewMesh.glb`
  - full URL: `https://raw.githubusercontent.com/readyplayerme/animation-library-demo/master/Assets/Samples/Ready%20Player%20Me%20Core/3.1.1/QuickStart/PreviewAvatar/PreviewMesh.glb`
- `fallback_soldier_animated.glb` ← `https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb`
  (upstream of `three.js/examples/models/gltf/Soldier.glb`)

Other full-body RPM avatars in the same demo repo (not copied, verified valid & renderable, same rig/format):
`Assets/Ready Player Me/Avatars/64d6034717883fd73ebe3dea/.../64d6034717883fd73ebe3dea.glb` (woman, summer dress, 1.0 MB),
`64e359ea58f50a12df573a70` (man, orange puffer jacket, 1.5 MB), `64e35a43c603b299c00dfeba` (woman, pink dress, 1.07 MB),
`64e49fd93bf46b6b7fb28764` (woman, green hair, streetwear, 1.66 MB) — all under the same `Avatars/<id>/2fac66e374c947c41bc74325c6e3d934/<id>.glb` path.
These dress/streetwear ones were skipped because they don't read as "athlete".

## License / attribution

- **Ready Player Me avatars** (`athlete_male_*.glb`): created by Ready Player Me (Wolf3D). The
  `readyplayerme/animation-library-demo` repo has **no LICENSE file**; the avatars are RPM assets and are
  governed by Ready Player Me's Terms of Service (free to use in personal/commercial apps, including
  offline/self-hosted use; you may not resell/redistribute the avatars as standalone assets). Keep the
  attribution in your credits: "Avatars created with Ready Player Me — readyplayer.me". The `generator`
  field in each GLB reads `"Ready Player Me"`. (`readyplayerme/visage` is MIT, but it only ships
  `half-body.glb`, so not used here.)
- **Soldier** (`fallback_soldier_animated.glb`): shipped in the Three.js examples repo
  (`mrdoob/three.js`, MIT), original character is Mixamo's "Vanguard" (Adobe Mixamo). Fine for a local
  prototype; check Mixamo/Adobe terms before commercial redistribution.

## Rig / skeleton

### Ready Player Me avatars (identical rig on all three)
- 1 skin, **67 joints**, root node `Armature` → `Hips` → … (exported from RPM's current "Wolf3D" full-body
  rig; same naming as Mixamo **without** the `mixamorig:` prefix). No `Armature`/`Root` scale or rotation
  hacks: the root node has no transform; bones carry their own transforms. Bind/rest pose is an A-pose
  (arms out and down ~45°, fingers spread) — `athlete_male_navy_tee_tpose.glb` is closer to a true T-pose.
- First 25 joint names (in skin order):
  `Hips`, `Spine`, `Spine1`, `Spine2`, `Neck`, `Head`, `HeadTop_End`, `LeftEye`, `RightEye`,
  `LeftShoulder`, `LeftArm`, `LeftForeArm`, `LeftHand`, `LeftHandThumb1`, `LeftHandThumb2`,
  `LeftHandThumb3`, `LeftHandThumb4`, `LeftHandIndex1`, `LeftHandIndex2`, `LeftHandIndex3`,
  `LeftHandIndex4`, `LeftHandMiddle1`, `LeftHandMiddle2`, `LeftHandMiddle3`, `LeftHandMiddle4`
- Remaining 42: `LeftHandRing1..4`, `LeftHandPinky1..4`, `RightShoulder`, `RightArm`, `RightForeArm`,
  `RightHand`, `RightHandThumb1..4`, `RightHandIndex1..4`, `RightHandMiddle1..4`, `RightHandRing1..4`,
  `RightHandPinky1..4`, `LeftUpLeg`, `LeftLeg`, `LeftFoot`, `LeftToeBase`, `LeftToe_End`, `RightUpLeg`,
  `RightLeg`, `RightFoot`, `RightToeBase`, `RightToe_End`.
- Mesh/material names: `EyeLeft`, `EyeRight`, `Wolf3D_Head`, `Wolf3D_Teeth`, `Wolf3D_Body`, `Wolf3D_Hair`,
  `Wolf3D_Beard` (black-tee avatar only), `Wolf3D_Outfit_Bottom`, `Wolf3D_Outfit_Footwear`,
  `Wolf3D_Outfit_Top`; materials `Wolf3D_Eye`, `Wolf3D_Skin`, `Wolf3D_Teeth`, `Wolf3D_Body`,
  `Wolf3D_Outfit_*`, `Wolf3D_Hair`, `Wolf3D_Beard`.
- Morph targets (shape keys), same set on every mesh of an avatar (only simple controls, **not** full
  ARKit 52 blendshapes): `mouthOpen`, `mouthSmile`; the navy-tee avatar additionally has `eyesClosed`,
  `eyesLookUp`, `eyesLookDown`.
- No animation clips (`animations` is empty) and no `KHR_animation_pointer`.

### Fallback Soldier
- 2 skins, 49 joints each, Mixamo naming **with** prefix: `mixamorig:Hips`, `mixamorig:Spine`,
  `mixamorig:Spine1`, `mixamorig:Spine2`, `mixamorig:Neck`, `mixamorig:Head`, `mixamorig:LeftShoulder`,
  `mixamorig:LeftArm`, `mixamorig:LeftForeArm`, `mixamorig:LeftHand`, `mixamorig:LeftHandThumb1`,
  `mixamorig:LeftHandThumb2`, `mixamorig:LeftHandIndex1..3`, `mixamorig:LeftHandMiddle1..3`,
  `mixamorig:LeftHandRing1..3`, `mixamorig:LeftHandPinky1..2`, `mixamorig:RightShoulder`, `RightArm`,
  `RightForeArm`, `RightHand`, right-hand fingers, `mixamorig:LeftUpLeg`, `LeftLeg`, `LeftFoot`,
  `LeftToeBase`, `RightUpLeg`, `RightLeg`, `RightFoot`, `RightToeBase`.
- Mesh nodes: `vanguard_Mesh`, `vanguard_visor`. Root node `Character` has rotation
  `[-0.7071, 0, 0, 0.7071]` (−90° about X) and scale `0.01` (source data is Z-up centimetres), so the
  object renders upright at ~1.83 m as-is — don't "fix" its scale.
- Animation clips (156 channels each): `Idle` (1.967 s), `Run` (0.700 s), `TPose` (0.033 s),
  `Walk` (1.033 s). Play with `THREE.AnimationMixer` + `mixer.clipAction(clip).play()`.

## Orientation & scale (verified by parsing node transforms + rendered with GLTFLoader)

### Ready Player Me avatars
- **Units:** metres (1 unit = 1 m). No node scale anywhere.
- **Origin / up:** feet on the ground at y ≈ 0 (bbox min y = 0.000–0.001 m), Y up.
- **Facing:** **+Z**. Character's left side is +X (`LeftEye` x = +0.03, `RightEye` x = −0.03;
  toes z = +0.11 in front of ankles at z = −0.02; face/eyes at z = +0.10).
  So an avatar with rotation 0 faces a camera placed on +Z looking toward the origin.
  To make it face −Z (same direction a player at +Z is looking), set `avatar.rotation.y = Math.PI`.
- **Rest-pose bounds (object space):** x ≈ ±0.53 m (arms out), y ≈ 0.00–1.86 m, z ≈ −0.14…+0.24 m.
- **Bind pose:** A-pose; arms roughly horizontal/down 30–45° with fingers spread, so there is visible
  arm sweep (x ±0.53). You'll want to pose the arms (e.g. drive `LeftArm`/`RightArm` rotation or apply
  a clip) for a ready stance.

### Fallback Soldier
- **Facing:** **−Z** (renders with its back to a camera at +Z in default pose — see `preview.png`).
  Rotate `rotation.y = Math.PI` to have it face +Z.
- **Units:** metres after the root `Character` node's 0.01 scale + −90° X rotation; renders ~1.83 m tall,
  feet at y ≈ 0, origin at the feet.

## Loading notes for Three.js (tested with the project's three ^0.187 via `GLTFLoader`)

- Plain `GLTFLoader` is enough; no DRACOLoader/KTX2Loader/Meshopt needed. Total download per athlete is
  0.86–3.8 MB, textures are small JPEG/PNG (the 3.8 MB navy-tee avatar is the only with a 1.5 MB PNG
  normal map; the other two are Quest-friendly < 1.1 MB).
- External URI list is empty in all files — single-file, offline-safe.
- Every mesh is skinned; set `o.frustumCulled = false` on `SkinnedMesh` if you teleport/scale avatars
  to avoid culling glitches, or let Three compute skinned bounds.
- To find joints for procedural posing: `avatar.getObjectByName('RightArm')`, `'RightForeArm'`,
  `'RightHand'`, `'LeftHand'`, `'Head'`, `'Spine2'`, `'Hips'`, `'LeftUpLeg'`, `'RightUpLeg'`, etc.
  (exact names above, no prefix).

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

new GLTFLoader().load('/avatars/athlete_male_white_tee.glb', (gltf) => {
  const avatar = gltf.scene;                 // metres, feet at y=0, faces +Z, rest A-pose
  avatar.traverse((o) => { if (o.isSkinnedMesh) o.frustumCulled = false; });
  avatar.rotation.y = Math.PI;               // face -Z (away from a player looking down -Z)
  avatar.position.set(0, 0, -2);             // on the floor (y=0 is the soles)
  scene.add(avatar);
  // const mixer = new THREE.AnimationMixer(avatar); // only fallback_soldier_animated.glb has clips
});
```

Vite serves `public/` at the site root, so files are requested as `/avatars/<file>.glb`.

## Realism assessment & what was not done

- The RPM avatars are realistic-proportioned adult humans (athletic body type, normal clothing, human
  faces/skin/hair, human eyes/teeth), not robots/cartoon/chibi — but they are RPM's semi-stylized
  "social avatar" look, **not** photogrammetry. In a VR headset at 1–3 m they read as convincing people;
  at arm's length you can tell they're stylized. `athlete_male_white_tee.glb` and
  `athlete_male_black_tee.glb` are the best "athlete" fits (RPM body type `body-athletic-m` /
  `fullbody-template-m-v2`, sporty build, tees, joggers, sneakers). `athlete_male_navy_tee_tpose.glb`
  is a third variant / T-pose reference.
- None of the RPM avatars ship animation clips (RPM's hosted animation service is down and the
  `readyplayerme/animation-library` FBX clips are Git-LFS pointers under a no-redistribution license).
  Options if you want canned motion:
  1. `fallback_soldier_animated.glb` in this folder already has `Idle`/`Walk`/`Run`/`TPose`.
  2. RPM's official mocap library (idle/locomotion/dance/talking FBX, LFS):
     `https://github.com/readyplayerme/animation-library` — e.g.
     `masculine/fbx/idle/M_Standing_Idle_001.fbx`; fetch via
     `https://media.githubusercontent.com/media/readyplayerme/animation-library/master/<path>`
     (raw URLs return 132-byte LFS pointers). License: RPM Animation Library License — free for use
     **with RPM avatars**, no redistribution of the clips themselves. Import in Godot/Blender and
     export GLB matching the `Hips`/`Spine`/… names above.
  3. The Soldier's `mixamorig:` clips target an almost identical bone set; stripping the `mixamorig:`
     prefix from track names might retarget onto the RPM rig (untested, rest poses are both T/A-pose).
- Microsoft Rocketbox (MIT, FBX+TGA, ~115 realistic avatars) was **not** pursued: RPM succeeded first
  and the 10–12 min timebox was nearly used up. If you later want more photoreal adults,
  `https://github.com/microsoft/Microsoft-Rocketbox` + an FBX→GLB conversion (Godot `/Applications/Godot.app`
  is installed locally) is the next step; avatars there are bigger and use an older rig, so budget time
  for retargeting.
