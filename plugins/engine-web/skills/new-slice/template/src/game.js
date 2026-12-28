// Pure game state for the slice. No three.js, no DOM, no clock: the caller passes input and dt in,
// so node runs the same rules the browser runs and a seed replays the same level.
//
// The slice: one action (move the box), one goal (collect every marker), one fail condition
// (touch an obstacle), fast retry (restart gives a fresh state without reloading the page).

// Tuning values. Change one at a time and replay the same seed.
export const STEP = 1 / 60 // fixed simulation step, seconds
export const HALF_WIDTH = 4 // the strip runs from x = -4 to x = 4
export const LENGTH = 60 // and from z = 0 to z = 60; z grows forward
export const PLAYER_HALF = 0.5
export const OBSTACLE_HALF = 0.75
export const MARKER_RADIUS = 0.4
export const MARKER_COUNT = 5
export const START_Z = 2
export const FIRST_ROW_Z = 8
export const ROW_SPACING = 10 // obstacle row, then a marker row half a spacing later
export const SPEED = 7 // units per second at full input
export const RESPONSE = 12 // how fast velocity follows input, per second

export const CHANNELS = ['left', 'right', 'up', 'down', 'start', 'restart']

// Small seeded generator, so "the same seed" means the same level on every machine.
export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Everything a run can change lives in the object this returns. Restart calls it again and throws
// the old object away, so there is no list of fields to remember to clear.
export function reset(seed = 1) {
  const rand = mulberry32(seed)
  const across = (margin) => (rand() * 2 - 1) * (HALF_WIDTH - margin)
  const obstacles = []
  const markers = []
  for (let i = 0; i < MARKER_COUNT; i++) {
    const z = FIRST_ROW_Z + i * ROW_SPACING
    obstacles.push({ x: across(OBSTACLE_HALF), z })
    markers.push({ x: across(PLAYER_HALF), z: z + ROW_SPACING / 2, taken: false })
  }
  return {
    seed,
    phase: 'ready', // ready -> playing -> failed | won -> (restart) -> ready
    time: 0,
    score: 0,
    held: '', // channels counted on the last update, for example "left+up"
    player: { x: 0, z: START_Z, vx: 0, vz: 0 },
    obstacles,
    markers,
    // A channel counts only after it has been seen released. See the restart branch in update().
    live: Object.fromEntries(CHANNELS.map((c) => [c, true])),
  }
}

// Advances the game by dt seconds. Always use the return value: a restart returns a new object.
export function update(state, input, dt) {
  const on = {}
  for (const c of CHANNELS) {
    if (!input[c]) state.live[c] = true
    on[c] = Boolean(input[c]) && state.live[c]
  }

  if (on.restart) {
    const fresh = reset(state.seed)
    // Whatever is held at the moment of restart stays ignored until it is released and pressed again.
    for (const c of CHANNELS) fresh.live[c] = !input[c]
    return fresh
  }

  state.held = CHANNELS.filter((c) => on[c]).join('+')
  if (state.phase === 'ready' && on.start) state.phase = 'playing'
  if (state.phase !== 'playing') return state

  const p = state.player
  const dx = (on.right ? 1 : 0) - (on.left ? 1 : 0)
  const dz = (on.up ? 1 : 0) - (on.down ? 1 : 0)
  const length = Math.hypot(dx, dz) || 1 // a diagonal is not faster than a straight line
  const follow = Math.min(1, RESPONSE * dt)
  p.vx += ((dx / length) * SPEED - p.vx) * follow
  p.vz += ((dz / length) * SPEED - p.vz) * follow
  p.x += p.vx * dt
  p.z += p.vz * dt

  const maxX = HALF_WIDTH - PLAYER_HALF
  if (Math.abs(p.x) > maxX) { p.x = Math.sign(p.x) * maxX; p.vx = 0 }
  if (p.z < PLAYER_HALF) { p.z = PLAYER_HALF; p.vz = 0 }
  if (p.z > LENGTH - PLAYER_HALF) { p.z = LENGTH - PLAYER_HALF; p.vz = 0 }

  state.time += dt

  const touches = (other, reach) => Math.abs(p.x - other.x) < reach && Math.abs(p.z - other.z) < reach
  if (state.obstacles.some((o) => touches(o, PLAYER_HALF + OBSTACLE_HALF))) {
    state.phase = 'failed'
    return state
  }
  for (const m of state.markers) {
    if (!m.taken && touches(m, PLAYER_HALF + MARKER_RADIUS)) { m.taken = true; state.score++ }
  }
  if (state.score === state.markers.length) state.phase = 'won'
  return state
}

// A detached copy for the overlay and for automated checks. Writing to it changes nothing in the game.
// Two snapshots that compare equal as JSON are the same game situation.
export function snapshot(state) {
  const { live, markers, ...rest } = state
  return JSON.parse(JSON.stringify({
    ...rest,
    total: markers.length,
    speed: Math.hypot(state.player.vx, state.player.vz),
    markers,
  }))
}
