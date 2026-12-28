// Fast regression check with SYNTHETIC input. It writes the same input object the keyboard and the
// touch buttons write, but no key event and no finger is involved, so the listeners in input.js are
// never exercised. A pass here does not count as a playtest. Run it with ?selftest=1.
import { CHANNELS, PLAYER_HALF, OBSTACLE_HALF, START_Z } from './game.js'

const DEAD = 0.1 // stop steering this close to the target
const ALIGNED = 0.3 // close enough to the passing lane to drive past an obstacle
const SIDE = OBSTACLE_HALF + PLAYER_HALF + 1 // lane this far beside an obstacle's centre clears it
const PAST = OBSTACLE_HALF + PLAYER_HALF + 0.5 // this far beyond an obstacle, moving sideways is safe
const WAIT = 2.5 // line up this far before an obstacle row

// input: the object game.js reads. tick: advance one fixed step. read: a snapshot of the game.
// Returns { ok, steps: [{ name, ok, detail }] }. Stops at the first failed step.
export function runSelftest({ input, tick, read }) {
  const hold = (...channels) => { for (const c of CHANNELS) input[c] = channels.includes(c) }
  const run = (ticks) => { for (let i = 0; i < ticks; i++) tick() }
  const tap = (channel) => { input[channel] = true; tick(); input[channel] = false; tick() }
  // On or off per direction, which is all a keyboard can do.
  const steer = (p, x, z) => {
    input.left = p.x - x > DEAD
    input.right = x - p.x > DEAD
    input.up = z - p.z > DEAD
    input.down = p.z - z > DEAD
  }
  const playUntilOver = (drive, maxTicks) => {
    for (let i = 0; i < maxTicks && read().phase === 'playing'; i++) { drive(read()); tick() }
  }
  // Rows come in order: obstacle i, then marker i. Pass the obstacle in a clear lane, then take the marker.
  const collectNext = (s) => {
    const o = s.obstacles[s.score]
    const m = s.markers[s.score]
    const p = s.player
    if (p.z > o.z + PAST) return steer(p, m.x, m.z)
    const lane = o.x > 0 ? o.x - SIDE : o.x + SIDE
    const aligned = Math.abs(p.x - lane) < ALIGNED
    steer(p, lane, aligned ? o.z + PAST + 1 : Math.max(p.z, o.z - WAIT))
  }
  const isFresh = (s) => s.phase === 'ready' && s.score === 0 && s.time === 0 && s.held === '' && s.speed === 0
  const brief = (s) => `phase ${s.phase}, score ${s.score}/${s.total}, time ${s.time.toFixed(2)}, held "${s.held}", z ${s.player.z.toFixed(2)}`

  let baseline

  const script = [
    ['a fresh game is ready with nothing counted', () => {
      const s = read()
      baseline = JSON.stringify(s)
      return [isFresh(s) && s.player.z === START_Z, brief(s)]
    }],
    ['start begins play and the timer runs', () => {
      tap('start')
      run(10)
      const s = read()
      return [s.phase === 'playing' && s.time > 0, brief(s)]
    }],
    ['holding a direction moves the box', () => {
      hold('up')
      run(30)
      const s = read()
      return [s.held === 'up' && s.player.z > START_Z && s.speed > 0, brief(s)]
    }],
    ['touching an obstacle fails and freezes the run', () => {
      playUntilOver((s) => steer(s.player, s.obstacles[0].x, s.obstacles[0].z), 600)
      const failed = read()
      hold('up') // stays held through the restart in the next two steps
      run(30)
      const later = read()
      return [failed.phase === 'failed' && failed.score === 0 && later.time === failed.time && later.player.z === failed.player.z, brief(later)]
    }],
    ['restart gives back exactly the fresh state', () => {
      tap('restart')
      const s = read()
      return [isFresh(s) && JSON.stringify(s) === baseline, brief(s)]
    }],
    ['a direction held across the restart is ignored until pressed again', () => {
      tap('start')
      run(15)
      const stuck = read()
      input.up = false
      tick()
      input.up = true
      run(15)
      const moved = read()
      hold()
      return [stuck.phase === 'playing' && stuck.held === '' && stuck.player.z === START_Z && moved.held === 'up' && moved.player.z > START_Z,
        `held through restart: z ${stuck.player.z.toFixed(2)}, held "${stuck.held}"; pressed again: z ${moved.player.z.toFixed(2)}`]
    }],
    ['collecting every marker wins and stops the timer', () => {
      playUntilOver(collectNext, 6000)
      const won = read()
      hold()
      run(30)
      return [won.phase === 'won' && won.score === won.total && won.time > 0 && read().time === won.time, brief(won)]
    }],
    ['restart after a win gives back exactly the fresh state', () => {
      tap('restart')
      const s = read()
      return [isFresh(s) && JSON.stringify(s) === baseline, brief(s)]
    }],
  ]

  const steps = []
  for (const [name, check] of script) {
    let pass = false
    let detail
    try { [pass, detail] = check() } catch (error) { detail = `threw: ${error.message}` }
    steps.push({ name, ok: pass, detail })
    if (!pass) break
  }
  hold()
  return { ok: steps.length === script.length && steps.every((s) => s.ok), steps }
}
