# READ & REACT — Volleyball Anticipation Trainer for Meta Quest

A first-person WebXR volleyball trainer on a true-scale indoor court. You are the defender / receiver:
read the setter and the attacker's arm, take your first step at contact, and be under the ball when it
drops through your platform. Every shot is flown through a real physics model (size-5 ball, gravity,
air drag, optional spin) rather than teleported to a scripted spot — where the ball lands is where the
simulation sends it.

Built with Three.js + WebXR, served locally, opened in **Meta Quest Browser**. No store, no accounts.

---

## 1. Run it on your Quest

### Live right now — nothing to install

Open this URL in **Meta Quest Browser** and tap **Enter VR on Quest**:

**https://cat-lasagna.github.io/volley-quest/**

It is already deployed over HTTPS (GitHub Pages, source at
<https://github.com/Cat-Lasagna/volley-quest>), so no USB cable, adb or Developer Mode is needed.
Works in the desktop browser too — click *Preview on this screen*.

### Re-deploying after code changes

```bash
cd volley-quest
npm install
npm run deploy       # builds dist/ and pushes it to the gh-pages branch
```

The build is relocatable (`base: './'`), so you can also upload `dist/` to any other static HTTPS host
(Netlify Drop, Cloudflare Pages, Vercel, your own server) and it works there without changes.

### Option B — Live from your Mac/PC over USB (`adb reverse`, no deploy)

1. On the Quest: enable **Developer Mode** (free Meta Developer organisation in the Meta Horizon phone
   app → Settings → Developer Mode) and plug the headset into your computer with USB-C.
2. Install `adb` if you don't have it:
   ```bash
   brew install --cask android-platform-tools
   ```
3. Start the dev server:
   ```bash
   cd volley-quest
   npm install
   npm run dev          # http://localhost:5173
   ```
4. Forward the port over USB and open the URL in Quest Browser:
   ```bash
   adb reverse tcp:5173 tcp:5173
   ```
   Then in the headset browser go to **`http://localhost:5173`** (use `localhost`, not your computer's
   LAN IP — only localhost counts as a secure context over plain HTTP). Tap **Enter VR on Quest**.

> A plain `http://192.168.x.x:5173` link will load the menu but WebXR will be blocked by the browser
> ("VR needs HTTPS"). A self-signed cert is usually rejected by Quest Browser too, so use the GitHub
> Pages URL above or the `adb reverse` route. You can also run `npm run preview` and
> `adb reverse tcp:4173 tcp:4173` to test the production build locally.

**Space:** you can play standing or take a small step; ~2 × 2 m of clear space is comfortable. Your real
headset motion is 1:1 with the virtual floor. The left thumbstick shuffles you across the court at a
realistic shuffle speed (3.4–4.0 m/s depending on level) so a large gym isn't required.

---

## 2. Controls

**In the headset**

| Input | Action |
|---|---|
| Left thumbstick | Shuffle across the court (capped at match-realistic speed) |
| Right thumbstick ← → | 30° snap turn |
| Trigger / pinch | Reveal the landing hint during ball flight (Club), or advance to the next rep on the result card |
| B / Y | Snap back to base and face the net (recentre) |

**On this screen (desktop preview for testing, no headset needed)**

| Input | Action |
|---|---|
| W A S D / arrows | Shuffle |
| Drag mouse | Look around (Q / E also turn) |
| Click / Space | Hint during flight (Club), next rep on the result card |
| R | Back to base |
| Esc | Back to the menu and change drill / level / net |

---

## 3. The drills

Choose before entering VR (or in the preview menu):

- **Spike Defense** — the setter sets, the hitter approaches and jumps; read the arm and the shot type,
  then cover the landing spot. Tells: a **cross-court / line / sharp cross / seam spike** comes off a
  full bow-and-arrow arm swing; a **tip** is reached for with a bent arm; a **roll shot** is a soft,
  low-armed sweep. The attacker works from either pin (right-handed from your right, left-handed from
  your left).
- **Serve Receive** — read the server: **standing float**, **jump float** (no spin, knuckle action
  ignored by design) or **jump topspin** (dipping ball). Watch the toss and hitting shoulder, commit
  to a floor spot, then go.
- **Game Mix** — spikes and serves called at random.

**Levels**

| Level | Flight time | Shuffle speed | Hints |
|---|---|---|---|
| Rookie | ×1.28 slower | 3.4 m/s | Landing ring + predicted path shown from contact |
| Club | real time | 3.7 m/s | Hidden — pull the trigger during flight for one hint (costs nothing but is noted on the card) |
| Pro | ×0.86 faster | 4.0 m/s | None during play (the path is revealed in the result card) |

**Scoring** — the ball is evaluated the moment it descends through 1.0 m on your side: the distance
between that crossing point and your platform point (0.32 m in front of your headset, along the
direction you are facing) is the error. `≤ 0.35 m` **Perfect +3**, `≤ 0.80 m` **Good +2**,
`≤ 1.35 m` **Reach +1**, otherwise **Miss 0**. After each rep the result card shows the error, the
launch speed off the hand and speed at the floor, your first-step reaction time, the trajectory and
two floor rings (green = where the ball actually came down, red = where you were), and a coaching cue.
Between reps you are walked back to base and squared up automatically.

---

## 4. What is simulated (and how realistic the numbers are)

| Item | Value used | Source / sanity check |
|---|---|---|
| Court | 18 × 9 m, 3 m attack line, 5 cm lines, free zone | FIVB rules |
| Net | 2.43 m men / 2.24 m women, 1 m deep, 9.5 m between posts, antennas 0.8 m above net | FIVB rules |
| Ball | Ø 21.0 cm (66 cm circumference), 270 g, Cd 0.50, air density 1.225 | FIVB size-5 specs |
| Flight | RK4 integration at 240 Hz, gravity + quadratic drag + optional Magnus lift from spin | e.g. drop from 2 m takes 0.629 s vs 0.622 s in vacuum |
| Contact timing | Ball played as it descends through 1.0 m (`y = 1.0 m`) | Realistic forearm-pass contact height |

Representative trajectories from the automated tests (`npm test`):

| Shot | Launch speed | Speed at floor | Flight time | Notes |
|---|---|---|---|---|
| Cross-court spike | 57 km/h | 44 km/h | 0.85 s | clears net at 3.12 m |
| Line spike | 48 km/h | 41 km/h | 0.82 s | |
| Standing float serve | 64 km/h | 40 km/h | 1.35 s | from 10 m behind the net, no spin |
| Jump topspin serve | 89 km/h | 49 km/h | 1.15 s | dipping due to topspin |

Drill generator averages over 240 generated reps per level and drill:

| Level · Drill | Avg launch speed | Time from contact to your 1 m plane | Avg travel from base |
|---|---|---|---|
| Rookie · Spike | 40 km/h | 1.10 s | 2.30 m |
| Rookie · Serve | 56 km/h | 1.49 s | 2.20 m |
| Club · Spike | 44 km/h | 0.85 s | 2.24 m |
| Club · Serve | 66 km/h | 1.20 s | 1.97 m |
| Pro · Spike | 54 km/h | 0.68 s | 2.24 m |
| Pro · Serve | 75 km/h | 1.04 s | 1.82 m |

Every generated rep is filtered so the ball clears the net, lands inside the court (or in the front
zone for tips), reaches 1 m on your side, and is physically reachable from base at the level's shuffle
speed. Launch speeds include tips (~20–30 km/h) and float serves (~40–65 km/h), which is why the
averages sit below the hardest spikes.

**Not simulated (honest limits):** the ball does not interact with the net, block or players; a rep
ends when it reaches your contact plane, and there is no physics collision with teammates. The
"knuckle" flutter of a float serve is not modelled (it flies as a spin-free projectile with drag).
Your pass quality is judged purely on where you are standing/facing when the ball drops through the
contact plane — there is no tracked arm swing or hand tracking.

---

## 5. Realistic humans

All eight people on court are real skinned characters, not capsules:

- **Ready Player Me** full-body avatars (Mixamo-compatible skeleton, embedded textures) for the
  opponents, teammates, setter, hitters and server. White tees for your team, black/navy for the
  opponents. Attribution: *"Avatars created with Ready Player Me — readyplayer.me".*
- The RPM files ship **no animation clips**, so the game drives their bones directly with a small
  character-space delta-FK solver (`src/rpm.js`): the same procedural poses used by the fallback rig
  (`src/anim.js`) — low defensive stance, setter's overhead hands, three-step approach, jump, bow-and-arrow
  wind-up, whip, follow-through, landing crouch, serve toss and swing, celebration — are applied to the
  real skeleton, including mirrored poses for the left-handed right-pin hitter and distinct tip/roll
  swing tells.
- If an avatar fails to load, the game falls back to the fully procedural capsule athlete (`src/human.js`).
- Sounds (ball thump, platform pass, floor bounce, rating chimes) are synthesised in Web Audio; no audio
  files are shipped.

**About the "mega swarm" idea for lifelike humans:** the avatar research fetched and verified
Ready Player Me's own demo avatars (plus a Three.js/Mixamo animated fallback) and documented sources,
hashes and terms in `public/avatars/NOTES.md`. A swarm cannot generate true photogrammetry, so what is
in the build is the best free, offline, self-hostable realistic-rig option: real skinned humans with
custom procedural volleyball motion. The next realism jump would be switching the same rig driver to a
photoreal human library (e.g. Renderpeople / Rocketbox with Mixamo clips) or building characters and
environments from real match footage (video → 3D reconstruction). The pose system is already decoupled
from the mesh, so swapping models is straightforward.

---

## 6. Project layout

```
volley-quest/
├── index.html            menu overlay + VR button + settings
├── src/
│   ├── main.js           renderer, WebXR session, controllers, desktop controls, loop
│   ├── game.js           drill state machine, ball timeline, scoring, actors, markers
│   ├── config.js         FIVB constants, levels, drills, scoring bands
│   ├── physics.js        drag/spin flight model, RK4, launch solver, trajectory prediction
│   ├── shots.js          generates reachable, net-clearing spikes/serves and their timelines
│   ├── arena.js          court, net, posts, referee stand, LED boards, bleachers, hall
│   ├── textures.js       procedural canvas textures (court, ball panels, net, boards, banners)
│   ├── human.js          procedural capsule athlete + roster (fallback)
│   ├── rpm.js            Ready Player Me loader + procedural bone driver
│   ├── anim.js           pose library (ready, approach, spike variants, set, serve, celebrate…)
│   ├── ball.js           ball mesh, panel texture, spin, trail
│   ├── fx.js             floor rings, target marker, predicted path line
│   ├── hud.js            in-world canvas HUD: scoreboard + floating result card
│   ├── audio.js          Web Audio sound design
│   └── style.css         landing/preview UI
├── public/
│   ├── favicon.svg
│   └── avatars/          RPM GLBs, fallback soldier, NOTES.md (sources, hashes, licenses)
└── test/
    ├── physics.test.mjs  ball specs + realistic trajectory checks
    └── shots.test.mjs    240 generated reps per level/drill: in bounds, net clearance, reachable…
```

Commands:

```bash
npm run dev       # dev server on 0.0.0.0:5173
npm run build     # production build in dist/
npm run preview   # serve dist/ on 0.0.0.0:4173
npm run deploy    # build + publish dist/ to GitHub Pages (gh-pages branch)
npm test          # physics + drill generator test suites
```

---

## 7. Troubleshooting

- **"VR needs HTTPS" / "Open on Meta Quest for VR" on the button** — you opened the page over plain
  HTTP from a LAN IP, or on a desktop browser. Use `http://localhost:5173` with `adb reverse` in Quest
  Browser, or open the HTTPS GitHub Pages URL above.
- **`adb: command not found`** — `brew install --cask android-platform-tools`, then reconnect USB and
  accept the "Allow USB debugging" prompt inside the headset.
- **`adb reverse` says no devices** — make sure Developer Mode is on and the headset is unlocked and
  connected; `adb devices` should list it.
- **Enter VR does nothing** — WebXR immersive sessions need Quest Browser (not the in-headset store or
  a WebView), and the page must be in a secure context.
- **Avatar loading fails offline** — everything is bundled locally in `public/avatars/`; the game falls
  back to the procedural athlete and continues if a model cannot be decoded.
- **Debugging in the headset** — remote-inspect the Quest Browser tab with desktop Chrome
  (`chrome://inspect`) to see console logs. `window.__volley` exposes `{ game, camera, renderer, scene }`.

---

## 8. Credits & licenses

- Ready Player Me avatars — *"Avatars created with Ready Player Me — readyplayer.me"*; used under the
  Ready Player Me Terms of Service for personal/non-redistributed use. Details in
  `public/avatars/NOTES.md`.
- Three.js (MIT) — rendering, WebXR and GLTFLoader.
- Everything else (court, textures, physics, shot generation, pose library, HUD, audio) was written for
  this project. Not affiliated with FIVB or Meta.
