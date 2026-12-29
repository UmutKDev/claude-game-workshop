// tools/capture-points.mjs: the step number of each capture point, read from the event log of the
// demo run. The expected steps are worked out here from the log and the tuning, never typed in.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { STEP, STEPS_PER_SECOND, HIT_POINTS, tuning } from '../src/state.js'
import { centreAt, createRoute, regionAt } from '../src/route.js'
import { createRun } from '../src/run.js'
import { FIRST_PRESS, demoPresses, playList } from '../src/demo.js'
import { foePose } from '../src/cast/poses.js'
import { READ_ZONE_SECONDS, capturePoints, format } from '../tools/capture-points.mjs'

const route = createRoute()
const points = capturePoints(route, tuning)
const stepOf = (name) => points.find((p) => p.point === name).step

// The demo run's events, played here apart from the tool.
const run = createRun(route, tuning)
playList(run, demoPresses(route, tuning))
run.restart('demo')
const offsets = [0] // the runner's offset after every step
const keepers = [] // the keeper after every step: its gap, what it is doing and what its arms show
const limit = (route.length * STEPS_PER_SECOND) / tuning.runSpeed // the last step a run can have
do {
  run.tick(STEP)
  const { state } = run.record
  const keeper = state.enemies.find((e) => e.kind === 'keeper')
  offsets[state.step] = state.runner.offset
  keepers[state.step] = { gap: keeper.distance - state.runner.distance, mode: keeper.mode, hp: keeper.hp, arms: foePose(keeper, state, tuning, { clock: 0 }).arms }
} while (run.record.state.phase === 'running' && run.record.state.step < limit)
const hitOn = (id, hpLeft = 0) => run.log.events.find((e) => e.name === 'hit' && e.targetId === id && e.hpLeft === hpLeft).step

test('each capture point is named by its event and carries the step of that event', () => {
  assert.deepEqual(points.map((p) => p.point), ['P1', 'P2', 'P3', 'P4', 'P5', 'P5 end', 'P6', 'P7', 'P8', 'bolt', 'shield', 'forest', 'graveyard', 'court', 'C1', 'C2', 'C3'])
  assert.equal(run.log.events.at(-1).name, 'run-won')
  assert.ok(points.every((p) => Number.isInteger(p.step) && p.step >= 1 && typeof p.what === 'string' && p.what.length > 10))
  assert.equal(stepOf('P1'), 1, 'the first step after run-started')
  assert.equal(stepOf('P2'), hitOn('husk-11'))
  assert.equal(stepOf('P3'), hitOn('husk-7'))
  assert.equal(stepOf('P5'), hitOn('keeper', HIT_POINTS.keeper - 2), 'its second hit')
  assert.equal(stepOf('P5 end'), stepOf('P5') + tuning.knockbackTime)
  assert.deepEqual([keepers[stepOf('P5 end')].mode, keepers[stepOf('P5 end') + 1].mode], ['thrown', 'guard'])
  assert.equal(stepOf('P6'), hitOn('keeper', 0))
  assert.equal(stepOf('P7'), FIRST_PRESS + tuning.swingWindup + tuning.swingActive - 1, 'the swing-missed of the first press')
  assert.equal(stepOf('P8'), hitOn('husk-4'))
  assert.equal(stepOf('bolt'), run.log.events.find((e) => e.name === 'bolt-struck').step)
})

// What each point is for: what stands ahead of the runner in that step.
const aheadOf = (step, thing) => (thing.meet ?? thing.distance) - (step * tuning.runSpeed) / STEPS_PER_SECOND
const enemyNamed = (id) => route.enemies.find((e) => e.id === id)

test('P2, the comparison frame: the runner on the centre line, the next two husks on the outer lines, a block and a bend in the read zone', () => {
  assert.equal(offsets[stepOf('P2')], 0)
  const next = ['husk-12', 'husk-13'].map(enemyNamed)
  assert.deepEqual(next.map((e) => e.offset), [-route.laneOffset, route.laneOffset])
  const readZone = READ_ZONE_SECONDS * tuning.runSpeed
  assert.ok(route.blocks.some((b) => aheadOf(stepOf('P2'), b) > 0 && aheadOf(stepOf('P2'), b) <= readZone))
  for (const husk of next) assert.ok(aheadOf(stepOf('P2'), husk) > 0 && aheadOf(stepOf('P2'), husk) <= readZone, husk.id)
  const at = (stepOf('P2') * tuning.runSpeed) / STEPS_PER_SECOND
  assert.notEqual(centreAt(route, at + readZone).heading, centreAt(route, at).heading)
})

test('P3 is the middle of three husks on three lines; P8 is a husk from line L, inside a bend; both have the runner in the middle and a block ahead', () => {
  assert.deepEqual(['husk-6', 'husk-7', 'husk-8'].map((id) => enemyNamed(id).offset), [route.laneOffset, 0, -route.laneOffset])
  assert.equal(enemyNamed('husk-4').offset, -route.laneOffset)
  for (const point of ['P3', 'P8']) assert.ok(route.blocks.some((b) => aheadOf(stepOf(point), b) > 0 && aheadOf(stepOf(point), b) <= READ_ZONE_SECONDS * tuning.runSpeed), point)
  assert.deepEqual([offsets[stepOf('P3')], offsets[stepOf('P8')]], [0, 0])
  const at = (stepOf('P8') * tuning.runSpeed) / STEPS_PER_SECOND
  assert.ok(route.centre.find((range) => at < range.to).turn !== 0)
})

test('one point in each region, on its first stalker, and one at each checkpoint', () => {
  for (const { id } of route.regions) {
    const event = run.log.events.find((e) => e.name === 'hit' && e.step === stepOf(id))
    assert.deepEqual([event.targetKind, regionAt(event.point.distance).id, regionAt((event.step * tuning.runSpeed) / STEPS_PER_SECOND).id], ['stalker', id, id])
    assert.ok(!run.log.events.some((e) => e.name === 'hit' && e.targetKind === 'stalker' && e.step < event.step && regionAt(e.point.distance).id === id), `${id}: the first one`)
  }
  const checkpoints = points.filter((p) => /^C\d$/.test(p.point))
  assert.deepEqual(checkpoints.map((p) => p.step), route.checkpoints.slice(1).map((d) => (d * STEPS_PER_SECOND) / tuning.runSpeed))
  checkpoints.forEach((p, i) => assert.ok(p.what.includes(`${route.stops[i + 1].at} m: ${route.stops[i + 1].title}`), p.what))
})

test('the shield point shows the shield: wholly up, with the keeper on its way back after its second hit', () => {
  const at = keepers[stepOf('shield')]
  assert.deepEqual([at.mode, at.hp], ['guard', HIT_POINTS.keeper - 2])
  assert.deepEqual(at.arms.map((p) => [p.clip, p.weight]), [['Blocking', 1]])
  assert.ok(at.gap > tuning.swingReach && at.gap < READ_ZONE_SECONDS * tuning.runSpeed, `${at.gap.toFixed(1)} m ahead`)
})

test('P4 is the first step in which the keeper stands inside the read zone', () => {
  const readZone = READ_ZONE_SECONDS * tuning.runSpeed
  const post = route.length - route.keeperPost
  const gapAfter = (steps) => post - (steps * tuning.runSpeed) / STEPS_PER_SECOND
  assert.equal(READ_ZONE_SECONDS, 4)
  assert.ok(gapAfter(stepOf('P4')) <= readZone + 1e-9 && gapAfter(stepOf('P4') - 1) > readZone - 1e-9)
})

test('the points come in the order of the run, and the list follows the route', () => {
  const order = ['P1', 'P7', 'P8', 'P3', 'forest', 'C1', 'bolt', 'P2', 'graveyard', 'C2', 'court', 'C3', 'P4', 'P5', 'P5 end', 'shield', 'P6'].map(stepOf)
  assert.deepEqual(order, [...order].sort((a, b) => a - b))
  // Another route: the keeper's post 4 m nearer the start.
  const moved = { ...route, enemies: route.enemies.map((e) => (e.kind === 'keeper' ? { ...e, distance: e.distance - 4 } : e)) }
  assert.equal(capturePoints(moved, tuning).find((p) => p.point === 'P4').step, stepOf('P4') - (4 * STEPS_PER_SECOND) / tuning.runSpeed)
  // And one that has lost what a point is named by.
  assert.throws(() => capturePoints({ ...route, enemies: route.enemies.filter((e) => e.id !== 'husk-11') }, tuning), /the demo run raised no hit on husk-11 with hpLeft 0/)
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
