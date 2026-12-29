// Where the contact patches of stage 2 lie, and the ridge outlines of stage 6. Pure: numbers in, numbers out, no three.js and no DOM, so node can test
// it. Lengths are metres; `distance` runs along the road and `offset` across it, as in route.js.

// ---- contact patches (row 4 of the layer table in design/art-bible.md)

export const PATCH_SPREAD = 0.5 // a patch reaches this far beyond its body along the road, so that it shows
// body: { width, depth, height } of what stands there. The patch is never wider than the body
// above it. A fallen body lies along the road, away from the runner, so its patch does too.
export function patchFor(body, fallen = false) {
  const length = fallen ? body.height : body.depth
  return { width: body.width, depth: length + PATCH_SPREAD, along: fallen ? body.height / 2 : 0 }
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
