// The slash of the rigged warden as numbers: a crescent of light that the staff drags through the
// air. The staff is 1.3 m long and the rule strikes at 3.4 m, so the light reaches where the staff
// does not: what looks in reach is in reach. No three.js and no clock, as in arc.js, which draws the
// swing of the blockout's plain staff.
//
// A sample is the hand and the direction of the staff at one moment, in the runner's space. The
// strip runs from `inner` to `outer` metres along that direction, and gets thinner and darker with age.
import { FEEL } from './values.js'

export function createSlash(values = FEEL.slash) {
  const size = values.samples
  const samples = [] // { hand, dir, born }, oldest first
  const positions = new Float32Array(size * 6)
  const colours = new Float32Array(size * 6)
  const index = []
  for (let i = 0; i < size - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)

  const flat = ([x, y, z]) => { const l = Math.hypot(x, z) || 1; return [x / l, Math.max(-0.12, Math.min(0.12, y)), z / l] } // nearly level: seen from above it opens like a fan
  return {
    positions, colours, index,
    get live() { return samples.length },
    clear() { samples.length = 0 },
    // Adds the directions between two poses { hand, dir }, the second one included.
    sweep(a, b, now) {
      const [from, to] = [flat(a.dir), flat(b.dir)]
      const start = Math.atan2(from[0], -from[2])
      let turn = Math.atan2(to[0], -to[2]) - start
      if (turn > Math.PI) turn -= 2 * Math.PI
      if (turn < -Math.PI) turn += 2 * Math.PI
      const parts = Math.max(1, Math.min(size - 1, Math.ceil(Math.abs(turn) / values.angle)))
      for (let k = samples.length ? 1 : 0; k <= parts; k++) {
        const t = k / parts
        const angle = start + turn * t
        samples.push({ hand: a.hand.map((v, i) => v + (b.hand[i] - v) * t), dir: [Math.sin(angle), from[1] + (to[1] - from[1]) * t, -Math.cos(angle)], born: now - (parts - k) * values.spread })
      }
      if (samples.length > size) samples.splice(0, samples.length - size)
    },
    // Writes the strip for the samples still alive and returns how many indices to draw.
    write(now) {
      while (samples.length && now - samples[0].born >= values.seconds) samples.shift()
      samples.forEach(({ hand, dir, born }, n) => {
        const taper = Math.min(1, (samples.length - 1 - n) / values.tip) // the newest end runs out to a point, as the oldest does by its age
        const left = Math.max(0, 1 - (now - born) / values.seconds) * taper
        const inner = values.outer - (values.outer - values.inner) * left // the inner edge runs out to the outer one
        for (const [side, reach] of [[0, inner], [1, values.outer]]) {
          const at = n * 6 + side * 3
          for (let i = 0; i < 3; i++) {
            positions[at + i] = hand[i] + dir[i] * reach
            colours[at + i] = values.colour[i] * left * (side ? 1 : 0.06)
          }
        }
      })
      return Math.max(0, samples.length - 1) * 6
    },
  }
}
