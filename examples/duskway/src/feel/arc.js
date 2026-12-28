// The staff arc as numbers: the recent positions of the staff's tip, kept in a fixed pool and
// written out as a strip. No three.js, no clock: the caller hands in the poses and the time.
// src/stages/5-feel.js reads the staff's pose once a step, hands in the two poses the strike lies
// between, and draws `positions` with `index`.
//
// The follow camera looks along the swing's own plane, so a strip lying in that plane would be seen
// edge on. The strip is therefore as wide as `width` across the road, in the runner's own x.
import { FEEL } from './values.js'

export function createArc(size = FEEL.arc.samples, values = FEEL.arc) {
  const tips = new Float32Array(size * 3)
  const born = new Float64Array(size)
  const positions = new Float32Array(size * 6) // two vertices a sample, the live samples packed at the front
  const index = []
  for (let i = 0; i < size - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)
  let first = 0 // the oldest live sample: the pool is a ring
  let count = 0

  const push = (x, y, z, at) => {
    const slot = ((first + count) % size) * 3
    if (count === size) first = (first + 1) % size // the pool is full: the oldest sample gives way
    else count++
    tips[slot] = x
    tips[slot + 1] = y
    tips[slot + 2] = z
    born[slot / 3] = at
  }

  return {
    size,
    positions,
    index,
    get live() { return count },
    clear() { count = 0 },

    // Adds the tip positions between two poses of the staff, the second one included and, on an
    // empty pool, the first one too. A pose is { hand: [x, y, z], dir: [x, y, z] } with `dir` a unit
    // vector along the staff; the tip is `length` along it from the hand. The direction turns on
    // the shortest way and the hand moves straight, so one step of a fast swing still gives a curve.
    sweep(a, b, length, now) {
      const dot = a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1] + a.dir[2] * b.dir[2]
      const angle = Math.acos(Math.min(1, Math.max(-1, dot)))
      const parts = Math.max(1, Math.min(size - 1, Math.ceil(angle / values.angle)))
      const sine = Math.sin(angle)
      for (let k = count ? 1 : 0; k <= parts; k++) {
        const t = k / parts
        const wa = sine < 1e-6 ? 1 - t : Math.sin((1 - t) * angle) / sine
        const wb = sine < 1e-6 ? t : Math.sin(t * angle) / sine
        const tip = (i) => a.hand[i] + (b.hand[i] - a.hand[i]) * t + (a.dir[i] * wa + b.dir[i] * wb) * length
        push(tip(0), tip(1), tip(2), now - (parts - k) * values.spread)
      }
    },

    // Writes the strip for the samples still alive and returns how many indices to draw.
    write(now) {
      while (count && now - born[first] >= values.seconds) { first = (first + 1) % size; count-- }
      for (let n = 0; n < count; n++) {
        const slot = (first + n) % size
        const half = (values.width / 2) * Math.max(0, 1 - (now - born[slot]) / values.seconds)
        const [s, v] = [slot * 3, n * 6]
        positions[v] = tips[s] - half
        positions[v + 3] = tips[s] + half
        positions[v + 1] = positions[v + 4] = tips[s + 1]
        positions[v + 2] = positions[v + 5] = tips[s + 2]
      }
      return Math.max(0, count - 1) * 6
    },
  }
}
