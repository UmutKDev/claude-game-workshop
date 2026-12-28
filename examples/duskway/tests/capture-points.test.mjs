// tools/capture-points.mjs: the step number of each capture point of design/levels.md, read from
// the event log of the demo run. The expected steps are worked out from the log and the tuning.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { STEP, STEPS_PER_SECOND, tuning } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun } from '../src/run.js'
import { FIRST_PRESS, demoPresses, playList } from '../src/demo.js'
import { READ_ZONE_SECONDS, capturePoints, format } from '../tools/capture-points.mjs'

const route = createRoute()
const points = capturePoints(route, tuning)
const stepOf = (name) => points.find((p) => p.point === name).step

// The demo run's events, played here apart from the tool.
const run = createRun(route, tuning)
playList(run, demoPresses(route, tuning))
run.restart('demo')
const offsets = [0] // the runner's offset after every step
do { run.tick(STEP); offsets[run.record.state.step] = run.record.state.runner.offset } while (run.record.state.phase === 'running')
const hitOn = (id, hpLeft = 0) => run.log.events.find((e) => e.name === 'hit' && e.targetId === id && e.hpLeft === hpLeft).step

test('each capture point is named by its event and carries the step of that event', () => {
  assert.deepEqual(points.map((p) => p.point), ['P1', 'P2', 'P3', 'P4', 'P5', 'P5 end', 'P6', 'P7', 'P8'])
  assert.ok(points.every((p) => Number.isInteger(p.step) && p.step >= 1 && typeof p.what === 'string' && p.what.length > 10))
  assert.equal(stepOf('P1'), 1, 'the first step after run-started')
  assert.equal(stepOf('P2'), hitOn('husk-11'))
  assert.equal(stepOf('P3'), hitOn('husk-7'))
  assert.equal(stepOf('P5'), hitOn('keeper', 1))
  assert.equal(stepOf('P5 end'), hitOn('keeper', 1) + tuning.knockbackTime)
  assert.equal(stepOf('P6'), hitOn('keeper', 0))
  assert.equal(stepOf('P7'), FIRST_PRESS + tuning.swingWindup + tuning.swingActive - 1, 'the swing-missed of the first press')
  assert.equal(stepOf('P8'), hitOn('husk-4'))
})

test('P8 finds the runner on line L, and P2 back on the centre line with block 4 about 8 m behind', () => {
  assert.equal(offsets[stepOf('P8')], -route.laneOffset)
  assert.equal(offsets[stepOf('P2')], 0)
  const behind = (stepOf('P2') * tuning.runSpeed) / STEPS_PER_SECOND - route.blocks[3].distance
  assert.ok(behind > 6 && behind < 10, `block 4 is ${behind.toFixed(1)} m behind at P2`)
})

test('P4 is the first step in which the keeper stands inside the read zone', () => {
  const readZone = READ_ZONE_SECONDS * tuning.runSpeed
  const post = route.length - route.keeperPost
  const gapAfter = (steps) => post - (steps * tuning.runSpeed) / STEPS_PER_SECOND
  assert.equal(READ_ZONE_SECONDS, 4)
  assert.ok(gapAfter(stepOf('P4')) <= readZone + 1e-9 && gapAfter(stepOf('P4') - 1) > readZone - 1e-9)
})

test('the points come in the order of the run, and the list follows the route', () => {
  const order = ['P1', 'P7', 'P8', 'P3', 'P2', 'P4', 'P5', 'P5 end', 'P6'].map(stepOf)
  assert.deepEqual(order, [...order].sort((a, b) => a - b))
  assert.ok(Math.abs(stepOf('P2') / STEPS_PER_SECOND - 25) < 1.5, 'the level plan expects P2 near 25 s')
  assert.notEqual(capturePoints(createRoute(route.seed + 1), tuning).find((p) => p.point === 'P2').step, stepOf('P2'))
})

test('the command prints one line for each point, with the option that records from it', () => {
  const lines = format(points).split('\n')
  assert.equal(lines.length, points.length)
  assert.match(lines[1], new RegExp(`^P2 +step +${stepOf('P2')} +\\?fromStep=${stepOf('P2')} +the hit on husk 11`))
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/capture-points.mjs', import.meta.url))], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stdout.trim(), format(points))
  const json = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/capture-points.mjs', import.meta.url)), '--json'], { encoding: 'utf8' })
  assert.deepEqual(JSON.parse(json.stdout), { seed: route.seed, points })
  const bad = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/capture-points.mjs', import.meta.url)), '--jsno'], { encoding: 'utf8' })
  assert.equal(bad.status, 2)
  assert.match(bad.stderr, /^Usage: capture-points\.mjs \[--json\]/)
})
