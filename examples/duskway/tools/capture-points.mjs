#!/usr/bin/env node
// Prints the step number of each capture point P1 to P8 of design/levels.md. A point is named by an
// event of the demo run, never by a frame number, because a hit stop adds frames that run no step.
// The steps are read from the game's own pure modules, so they follow the route and the tuning.
// Record a point with ?record=<set>&post=<origin>&fromStep=<step>&frames=1.
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { STEP, STEPS_PER_SECOND, tuning as startValues } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun } from '../src/run.js'
import { demoPresses, playList } from '../src/demo.js'

// The read zone of design/art-bible.md: the road the runner covers in this many seconds.
export const READ_ZONE_SECONDS = 4

export function capturePoints(route = createRoute(), tuning = startValues) {
  const run = createRun(route, tuning)
  playList(run, demoPresses(route, tuning))
  run.restart('demo')
  const readZone = READ_ZONE_SECONDS * tuning.runSpeed
  let keeperRead = null // the first step in which the keeper's gap is at or below the read zone
  const limit = (route.length / tuning.runSpeed) * STEPS_PER_SECOND + 1
  do {
    run.tick(STEP)
    const { step, runner, enemies } = run.record.state
    keeperRead ??= enemies.find((e) => e.kind === 'keeper').distance - runner.distance <= readZone ? step : null
  } while (run.record.state.phase === 'running' && run.record.state.step < limit)

  const first = (what, test) => {
    const event = run.log.events.find(test)
    if (!event) throw new Error(`the demo run raised no ${what}: it no longer plays the route of design/levels.md`)
    return event.step
  }
  const hit = (targetId, hpLeft = 0) => first(`hit on ${targetId} with hpLeft ${hpLeft}`, (e) => e.name === 'hit' && e.targetId === targetId && e.hpLeft === hpLeft)
  const secondKeeperHit = hit('keeper', 1)
  return [
    { point: 'P1', step: 1, what: 'the first step after run-started' },
    { point: 'P2', step: hit('husk-11'), what: 'the hit on husk 11: the comparison frame of design/art-bible.md' },
    { point: 'P3', step: hit('husk-7'), what: 'the hit on husk 7, inside bend 2' },
    { point: 'P4', step: keeperRead, what: 'the step the keeper\'s gap equals the read zone' },
    { point: 'P5', step: secondKeeperHit, what: 'the keeper\'s second hit' },
    { point: 'P5 end', step: secondKeeperHit + tuning.knockbackTime, what: 'the end of that knockback' },
    { point: 'P6', step: hit('keeper', 0), what: 'the keeper\'s hit with felled true' },
    { point: 'P7', step: first('swing-missed', (e) => e.name === 'swing-missed'), what: 'the swing-missed of the demo\'s first press' },
    { point: 'P8', step: hit('husk-4'), what: 'the hit on husk 4, with the runner on line L' },
  ]
}

export const format = (points) => points.map((p) => `${p.point.padEnd(6)} step ${String(p.step).padStart(4)}  ?fromStep=${String(p.step).padEnd(4)}  ${p.what}`).join('\n')

function main(argv) {
  if (argv.some((a) => a !== '--json')) throw Object.assign(new Error('Usage: capture-points.mjs [--json]'), { exitCode: 2 })
  const route = createRoute()
  const points = capturePoints(route)
  console.log(argv.length ? JSON.stringify({ seed: route.seed, points }, null, 2) : format(points))
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = e.exitCode ?? 1 }
}
