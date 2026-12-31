#!/usr/bin/env node
// Prints the step number of each capture point: P1 to P8 of design/levels.md, a bolt struck away, the
// keeper's raised shield, one in each region and one at each checkpoint. A point is named by what
// happens in the demo run, never by a frame number, because a hit stop adds frames that run no step. The steps are read from the game's own pure
// modules, so they follow the route and the tuning.
// Record a point with ?record=<set>&post=<origin>&fromStep=<step>&frames=1.
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { STEP, STEPS_PER_SECOND, tuning as startValues, guarded } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun } from '../src/run.js'
import { demoPresses, playList } from '../src/demo.js'

// The read zone of design/art-bible-first-build.md: the road the runner covers in this many seconds.
export const READ_ZONE_SECONDS = 4

export function capturePoints(route = createRoute(), tuning = startValues) {
  const run = createRun(route, tuning)
  playList(run, demoPresses(route, tuning))
  run.restart('demo')
  const readZone = READ_ZONE_SECONDS * tuning.runSpeed
  let keeperRead = null // the first step in which the keeper's gap is at or below the read zone
  const shield = [] // the steps between the keeper's second and third hit in which its shield is up
  const limit = (route.length / tuning.runSpeed) * STEPS_PER_SECOND + 1
  do {
    run.tick(STEP)
    const { step, runner, enemies } = run.record.state
    const keeper = enemies.find((e) => e.kind === 'keeper')
    keeperRead ??= keeper.distance - runner.distance <= readZone ? step : null
    if (keeper.hp === 2 && guarded(run.record.state, keeper)) shield.push(step)
  } while (run.record.state.phase === 'running' && run.record.state.step < limit)

  const first = (what, test) => {
    const event = run.log.events.find(test)
    if (!event) throw new Error(`the demo run raised no ${what}: a capture point of this file has lost its event`)
    return event.step
  }
  const hit = (targetId, hpLeft = 0) => first(`hit on ${targetId} with hpLeft ${hpLeft}`, (e) => e.name === 'hit' && e.targetId === targetId && e.hpLeft === hpLeft)
  const secondKeeperHit = hit('keeper', 2)
  if (!shield.length) throw new Error('the keeper of the demo run raised no shield after its second hit: a capture point of this file has lost its moment')
  return [
    { point: 'P1', step: 1, what: 'the first step after run-started' },
    { point: 'P2', step: hit('husk-11'), what: 'the hit on husk 11: the comparison frame of design/art-bible-first-build.md' },
    { point: 'P3', step: hit('husk-7'), what: 'the hit on husk 7, the middle of the first group of three' },
    { point: 'P4', step: keeperRead, what: 'the step the keeper\'s gap equals the read zone' },
    { point: 'P5', step: secondKeeperHit, what: 'the keeper\'s second hit' },
    { point: 'P5 end', step: secondKeeperHit + tuning.knockbackTime, what: 'the end of that knockback' },
    { point: 'P6', step: hit('keeper', 0), what: 'the keeper\'s hit with felled true' },
    { point: 'P7', step: first('swing-missed', (e) => e.name === 'swing-missed'), what: 'the swing-missed of the demo\'s first press' },
    { point: 'P8', step: hit('husk-4'), what: 'the hit on husk 4, which came down line L, inside bend 2, with the runner on the centre line' },
    { point: 'bolt', step: first('bolt-struck', (e) => e.name === 'bolt-struck'), what: 'the first bolt struck out of the air' },
    { point: 'shield', step: shield[shield.length >> 1], what: 'the keeper half way back to the runner, behind its raised shield' },
    // The first stalker of a region comes alone or first, so the frame shows the region and one enemy.
    ...route.regions.map(({ id, title, from, to }) => ({
      point: id, what: `the first hit on a stalker in ${title}`,
      step: first(`hit on a stalker from ${from} m to ${to} m`, (e) => e.name === 'hit' && e.targetKind === 'stalker' && e.point.distance >= from && e.point.distance < to),
    })),
    ...route.checkpoints.slice(1).map((distance, i) => ({ point: `C${i + 1}`, step: first(`checkpoint ${i + 1}`, (e) => e.name === 'checkpoint' && e.index === i + 1), what: `checkpoint ${i + 1}, at ${distance} m: ${route.stops[i + 1].title}` })),
  ]
}

export const format = (points) => points.map((p) => `${p.point.padEnd(9)} step ${String(p.step).padStart(4)}  ?fromStep=${String(p.step).padEnd(4)}  ${p.what}`).join('\n')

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
