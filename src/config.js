// ─────────────────────────────────────────────────────────────────────────────
// Real-world constants. Everything in the simulation is in metres, seconds, kg.
// Sources: FIVB Official Volleyball Rules (court & net), FIVB ball specs
// (circumference 65–67 cm, weight 260–280 g, pressure 0.30–0.325 kg/cm²).
// ─────────────────────────────────────────────────────────────────────────────

export const COURT = {
  length: 18,
  width: 9,
  halfLength: 9,
  halfWidth: 4.5,
  attackLineFromNet: 3, // 3 m line
  lineWidth: 0.05, // all lines 5 cm wide
  netHeightMen: 2.43,
  netHeightWomen: 2.24,
  netWidth: 9.5, // between posts (rules: 9.5–10 m)
  postOffset: 0.75, // posts 0.5–1 m outside the sidelines
  postHeight: 2.55,
  netDepth: 1.0, // 1 m deep, top tape 7 cm + bottom tape 5 cm
  topTape: 0.07,
  bottomTape: 0.05,
  antennaHeightAboveNet: 0.8, // antenna is 1.8 m long, 0.8 m above the net
  antennaBelowNet: 1.0,
  antennaRadius: 0.012,
  freeZone: 5,
};

// A size-5 indoor volleyball (e.g. Mikasa V200W / MVA200 class).
export const BALL = {
  circumference: 0.66, // 65–67 cm
  radius: 0.66 / (2 * Math.PI), // ≈ 0.105 m → 21.0 cm diameter
  mass: 0.27, // 260–280 g
  gravity: 9.81,
  airDensity: 1.225, // sea level, 15 °C
  dragCoeff: 0.5,
};
BALL.diameter = BALL.radius * 2;
BALL.area = Math.PI * BALL.radius * BALL.radius;

// Where the player's platform (forearm passing surface) sits relative to the
// headset, in metres. We score positioning at the moment the ball drops
// through CONTACT_HEIGHT.
export const PLAYER = {
  contactHeight: 1.0, // ball height when a defender plays it
  platformForward: 0.32, // platform point is this far in front of the headset
  platformHeight: 0.95,
  eyeHeightDesktop: 1.68,
  bounds: { minX: -6.9, maxX: 6.9, minZ: 0.8, maxZ: 11.8 },
};

// Skill presets. `speed` multiplies shot speed; `flight` scales flight time;
// `hint` controls when the predicted landing ring is allowed:
//   'always' – shown from the moment the ball is struck (training wheels)
//   'trigger' – hidden until you pull the trigger to ask for it
//   'never'  – only revealed after the rep (test yourself)
export const LEVELS = {
  rookie: {
    id: 'rookie',
    label: 'Rookie',
    speed: 0.82,
    flight: 1.28,
    hint: 'always',
    moveSpeed: 3.4,
    serveRatio: 0.55,
  },
  club: {
    id: 'club',
    label: 'Club',
    speed: 1.0,
    flight: 1.0,
    hint: 'trigger',
    moveSpeed: 3.7,
    serveRatio: 0.5,
  },
  pro: {
    id: 'pro',
    label: 'Pro',
    speed: 1.12,
    flight: 0.86,
    hint: 'never',
    moveSpeed: 4.0,
    serveRatio: 0.65,
  },
};

export const DRILLS = {
  spike: { id: 'spike', label: 'Spike Defense', blurb: 'Read the hitter, cover the court' },
  serve: { id: 'serve', label: 'Serve Receive', blurb: 'Track the serve, get under it' },
  mix: { id: 'mix', label: 'Game Mix', blurb: 'Spikes and serves, called at random' },
};

export const SCORE = {
  perfect: 0.35, // m error
  good: 0.8,
  reach: 1.35,
  points: { perfect: 3, good: 2, reach: 1, miss: 0 },
  labels: { perfect: 'PERFECT', good: 'GOOD', reach: 'REACH', miss: 'MISS' },
};
