// The sparks of a hit as numbers: a fixed pool, no three.js, no clock and no random number of its
// own. The caller hands in the time and the seeded generator, so the same hit throws the same
// sparks on every run and in every recording. src/stages/5-feel.js draws `positions` as points.
import { FEEL } from './values.js'

export function createSparks(size = FEEL.sparks.pool, values = FEEL.sparks) {
  const positions = new Float32Array(size * 3) // the live sparks, packed at the front: what is drawn
  const at = new Float32Array(size * 3)
  const velocity = new Float32Array(size * 3)
  const ends = new Float64Array(size) // the time each spark ends at
  const alive = new Uint8Array(size)
  let next = 0 // the slot the next spark takes: a burst into a full pool takes over the oldest

  return {
    size,
    positions,
    get live() { return alive.reduce((sum, one) => sum + one, 0) },
    clear() { alive.fill(0) },

    // Throws `count` sparks from `from` along the unit vector `along`, which lies flat on the road.
    // Both are { x, y, z } in world space. Four draws of `random` a spark.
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
        ends[next] = now + values.life[0] + (values.life[1] - values.life[0]) * random()
        alive[next] = 1
      }
    },

    // Moves the live sparks on by `seconds`, drops the ones whose time is over and returns how many to draw.
    update(seconds, now) {
      let live = 0
      for (let s = 0; s < size; s++) {
        if (!alive[s]) continue
        if (now >= ends[s]) { alive[s] = 0; continue }
        const i = s * 3
        velocity[i + 1] -= values.gravity * seconds
        for (let k = 0; k < 3; k++) positions[live * 3 + k] = at[i + k] += velocity[i + k] * seconds
        live++
      }
      return live
    },
  }
}
