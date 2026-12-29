// What a blow or a foot throws up, as numbers: a fixed pool, no three.js, no clock and no random
// number of its own. The caller hands in the time and the seeded generator, so the same hit throws
// the same pieces on every run and in every recording. src/stages/7-feel.js draws them: the sparks
// and the dust as points, the bones as small models.
import { FEEL } from './values.js'

// values: { pool, speed, spread, lift, gravity, life } and, for pieces that land, `floor`: the
// height they bounce at.
export function createSparks(values = FEEL.sparks, size = values.pool) {
  const positions = new Float32Array(size * 3) // the live pieces, packed at the front: what is drawn
  const colours = new Float32Array(size * 4).fill(1) // white, and how much of its time each has left
  const slots = new Uint16Array(size) // which piece each of them is, for one that keeps a look of its own
  const at = new Float32Array(size * 3)
  const velocity = new Float32Array(size * 3)
  const ends = new Float64Array(size) // the time each piece ends at
  const lives = new Float64Array(size)
  const alive = new Uint8Array(size)
  let next = 0 // the slot the next piece takes: a burst into a full pool takes over the oldest

  return {
    size,
    positions,
    colours,
    slots,
    get live() { return alive.reduce((sum, one) => sum + one, 0) },
    clear() { alive.fill(0) },

    // Throws `count` pieces from `from` along the unit vector `along`, which lies flat on the road.
    // Both are { x, y, z } in world space. Four draws of `random` a piece.
    burst(from, along, count, random, now) {
      for (let n = 0; n < count; n++, next = (next + 1) % size) {
        const speed = values.speed[0] + (values.speed[1] - values.speed[0]) * random()
        const side = (random() * 2 - 1) * values.spread
        const i = next * 3
        at[i] = from.x
        at[i + 1] = from.y
        at[i + 2] = from.z
        velocity[i] = along.x * speed + along.z * side // (z, 0, -x) is the road's width at that point
        velocity[i + 1] = random() * values.lift
        velocity[i + 2] = along.z * speed - along.x * side
        lives[next] = values.life[0] + (values.life[1] - values.life[0]) * random()
        ends[next] = now + lives[next]
        alive[next] = 1
      }
    },

    // Moves the live pieces on by `seconds`, drops the ones whose time is over and returns how many to draw.
    update(seconds, now) {
      let live = 0
      for (let s = 0; s < size; s++) {
        if (!alive[s]) continue
        if (now >= ends[s]) { alive[s] = 0; continue }
        const i = s * 3
        velocity[i + 1] -= values.gravity * seconds
        for (let k = 0; k < 3; k++) at[i + k] += velocity[i + k] * seconds
        if (at[i + 1] < values.floor) { // it lands, and jumps up again with less
          at[i + 1] = values.floor
          velocity[i + 1] *= -0.4
          velocity[i] *= 0.6
          velocity[i + 2] *= 0.6
        }
        for (let k = 0; k < 3; k++) positions[live * 3 + k] = at[i + k]
        colours[live * 4 + 3] = (ends[s] - now) / lives[s]
        slots[live] = s
        live++
      }
      return live
    },
  }
}
