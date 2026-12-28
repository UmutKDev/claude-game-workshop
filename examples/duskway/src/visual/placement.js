// Where the pieces of stages 2 to 4 stand: the contact patches, the lantern posts, the ridge
// outlines and the dust. Pure: numbers in, numbers out, no three.js and no DOM, so node can test
// it. Lengths are metres; `distance` runs along the road and `offset` across it, as in route.js.

// ---- contact patches (row 4 of the layer table in design/art-bible.md)

export const PATCH_SPREAD = 0.5 // a patch reaches this far beyond its body along the road, so that it shows
// body: { width, depth, height } of what stands there. The patch is never wider than the body
// above it. A fallen body lies along the road, away from the runner, so its patch does too.
export function patchFor(body, fallen = false) {
  const length = fallen ? body.height : body.depth
  return { width: body.width, depth: length + PATCH_SPREAD, along: fallen ? body.height / 2 : 0 }
}

// ---- lantern posts: unlit, dark, on the verge. They alternate sides.

export const POST = Object.freeze({ spacing: 12, clear: 2.2, gateClear: 9, height: 2.6, width: 0.14, head: 0.36, headHeight: 0.46 })
// before and after: the road drawn behind the start and beyond the gate (1-blockout.js draws 40 and 80).
export function postPlacements(route, roadWidth, { before = 40, after = 80 } = {}) {
  const posts = []
  for (let distance = -before + POST.spacing / 2, i = 0; distance <= route.length + after; distance += POST.spacing, i++) {
    // None beside the gate: its pillars stand there.
    if (Math.abs(distance - route.length) >= POST.gateClear) posts.push({ distance, offset: (i % 2 ? 1 : -1) * (roadWidth / 2 + POST.clear) })
  }
  return posts
}

// ---- ridge outlines (row 8)

// The height of a ridge at `points` bearings round the route, from a few seeded waves. Bearing 0
// is the start direction of the road and grows to the right. Around `dipAt` (a bearing in radians)
// the ridge sinks to `dip` of its height, so the horizon band stays open where the gate stands.
export function ridgeProfile(random, { points = 180, low = 20, high = 60, dipAt = 0, dip = 0.35, dipWidth = 0.5 } = {}) {
  const waves = [3, 7, 13, 29].map((count, i) => ({ count, phase: random() * Math.PI * 2, weight: 1 / (i + 1) }))
  const total = waves.reduce((sum, wave) => sum + wave.weight, 0)
  return Array.from({ length: points }, (_, i) => {
    const bearing = (i / points) * Math.PI * 2
    const wave = waves.reduce((sum, w) => sum + w.weight * Math.sin(bearing * w.count + w.phase), 0) / total // -1 to 1
    const away = Math.abs(((bearing - dipAt + Math.PI * 3) % (Math.PI * 2)) - Math.PI) // 0 at the dip, pi opposite it
    const sink = dip + (1 - dip) * Math.min(1, away / dipWidth) ** 2
    return (low + (high - low) * (wave + 1) / 2) * sink
  })
}

// ---- dust (row 9)

// The dust lives in a box that travels with the runner: from `near` to `far` ahead of it, `half`
// to each side of the centre line, and no higher than `ceiling` above the road. Ahead of the
// runner a mote is behind it for the follow camera, and below the ceiling it is under every line
// of sight from that camera to a mark, so no mote is drawn over the runner or a mark.
export const DUST = Object.freeze({ count: 140, near: 1.5, far: 60, half: 7, floor: 0.08, ceiling: 0.9, fade: 6, drift: { along: -0.25, across: 0.4 }, bob: 0.06 })

export function dustField(random, count = DUST.count) {
  return Array.from({ length: count }, () => ({ along: random(), across: random(), height: random(), phase: random() * Math.PI * 2 }))
}

const wrap = (value, size) => ((value % size) + size) % size
// Where one mote is at `clock` seconds of the run, with the runner at `runnerDistance`. It drifts
// with the wind and wraps inside the box, so the same clock and distance give the same place.
// `fade` is 0 at the near and far ends of the box, where a mote comes and goes, and 1 between.
export function dustAt(mote, clock, runnerDistance, out = {}) {
  const span = DUST.far - DUST.near
  const ahead = wrap(mote.along * span + DUST.drift.along * clock - runnerDistance, span)
  out.distance = runnerDistance + DUST.near + ahead
  out.offset = wrap(mote.across * DUST.half * 2 + DUST.drift.across * clock, DUST.half * 2) - DUST.half
  const rest = DUST.floor + mote.height * (DUST.ceiling - DUST.floor - DUST.bob * 2) + DUST.bob
  out.height = rest + Math.sin(clock * 0.9 + mote.phase) * DUST.bob
  out.fade = Math.min(1, ahead / DUST.fade, (span - ahead) / DUST.fade)
  return out
}
