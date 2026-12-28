// The scripted demo of design/levels.md, "Repeatable test route", with the steps of milestone 2.
// Synthetic: it shows that the route can be won by the rule of steps 3 to 3c, not that a player
// can win it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STEP, STEPS_PER_SECOND, HIT_POINTS, tuning } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun, createRecord } from '../src/run.js'
import { FIRST_PRESS, STEER_FROM, PAST_BLOCK, demoPresses, demoExpected, playList, countEvents, digest } from '../src/demo.js'
import { runSelftest, stageDigests } from '../src/selftest.js'

const T = tuning
const NEAR = 1e-9
const route = createRoute()
const list = demoPresses(route, T)
const swings = list.filter((e) => e.action === 'swing')
const steers = list.filter((e) => e.action === 'steer')
const LINE_STEPS = (route.laneOffset * STEPS_PER_SECOND) / T.steerSpeed // a held key, one line to the next
const STRUCK = [1, 2, 4, 5, 7, 11, 14, 16, 18].map((n) => `husk-${n}`) // the husks on the runner's line (design/levels.md, step 3)
const [block1, block2, block3, block4] = route.blocks
const runnerAfter = (steps) => (steps * T.runSpeed) / STEPS_PER_SECOND
const fresh = () => createRecord(route, T)

// Plays a list to the end of the run. offsets: the runner's offset after every step, by step.
function playDemo(entries = list, run = createRun(route)) {
  playList(run, entries)
  run.restart('demo')
  const offsets = [0]
  const keeperDistances = []
  for (let i = 0; i < 4000 && (run.runNumber === 0 || run.record.state.phase === 'running'); i++) {
    run.tick(STEP)
    offsets[run.record.state.step] = run.record.state.runner.offset
    keeperDistances.push(run.record.state.enemies.at(-1).distance)
  }
  return { run, events: run.log.events, offsets, keeperDistances }
}

test('the demo list is plain data derived from the route: swing presses and steer holds, each the input of the step it names', () => {
  assert.deepEqual(demoPresses(route, T), list)
  assert.deepEqual(list, JSON.parse(JSON.stringify(list)))
  assert.equal(swings.length + steers.length, list.length)
  assert.ok(list.every((e) => Number.isInteger(e.step) && e.step >= 1))
  assert.ok(swings.every((e) => Object.keys(e).length === 2))
  assert.ok(steers.every((e) => Object.keys(e).length === 3 && [-1, 0, 1].includes(e.value)))
  assert.deepEqual(list.map((e) => e.step), list.map((e) => e.step).sort((a, b) => a - b), 'in the order of the run')
  assert.equal(FIRST_PRESS, 60)
  assert.equal(swings[0].step, FIRST_PRESS)
  assert.equal(swings.length, 1 + STRUCK.length * HIT_POINTS.husk + HIT_POINTS.keeper)
  for (let i = 1; i < swings.length; i++) assert.ok(swings[i].step - swings[i - 1].step >= T.swingWindup + T.swingActive + T.swingRecovery, 'no press waits in the buffer')
  assert.notDeepEqual(demoPresses(createRoute(route.seed + 1), T), list, 'another route gives another list')
})

test('the demo list wins with the event counts the level plan expects for milestone 2', () => {
  const { events } = playDemo()
  const counts = countEvents(events)
  assert.deepEqual(counts, { 'run-started': 1, 'swing-started': 13, 'swing-missed': 1, hit: 12, 'run-failed': 0, 'run-won': 1 })
  assert.deepEqual(counts, demoExpected(list), 'the counts worked out from the list are the level plan\'s')
  assert.equal(events.at(-1).name, 'run-won')
  assert.equal(events.at(-1).step, (route.length * STEPS_PER_SECOND) / T.runSpeed, 'the run lasts the route length over the run speed, with steering too: 45 s')
  const hits = events.filter((e) => e.name === 'hit')
  assert.deepEqual(hits.slice(0, STRUCK.length).map((e) => [e.targetId, e.hpLeft, e.felled]), STRUCK.map((id) => [id, 0, true]), 'one hit for each husk on the runner\'s line, in road order')
  assert.deepEqual(hits.slice(STRUCK.length).map((e) => [e.targetId, e.hpLeft, e.felled]), [['keeper', 2, false], ['keeper', 1, false], ['keeper', 0, true]])
  assert.deepEqual(hits.map((e) => e.point.offset), hits.map((e) => (e.targetId === 'husk-4' ? -route.laneOffset : 0)), 'the hit on husk 4 carries line L in its point')
})

test('the demo list wins on other seeds too, whichever side block 2 stands on', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const other = createRoute(seed)
    const run = createRun(other)
    const entries = demoPresses(other, T)
    playList(run, entries)
    run.restart('demo')
    do run.tick(STEP); while (run.record.state.phase === 'running')
    assert.deepEqual(countEvents(run.log.events), demoExpected(entries), `seed ${seed}`)
    assert.equal(demoExpected(entries).hit, 12, `seed ${seed}`)
  }
})

test('each press comes in the first step in which its target is in reach, and the first press strikes nothing', () => {
  const { events } = playDemo()
  const missed = events.filter((e) => e.name === 'swing-missed')
  assert.deepEqual(missed.map((e) => [e.swingId, e.step]), [[1, FIRST_PRESS + T.swingWindup + T.swingActive - 1]])
  const hits = events.filter((e) => e.name === 'hit')
  hits.forEach((hit, i) => assert.equal(hit.step, swings[i + 1].step + T.swingWindup, `${hit.targetId}: struck in the first step of the active window`))
  // A husk's gap is its placed distance less what run speed plus husk speed close in each step. The press is the
  // input of the step after the first one in which that gap is at or below swingReach.
  STRUCK.forEach((id, i) => {
    const husk = route.enemies.find((e) => e.id === id)
    const gapAfter = (steps) => husk.distance - (steps * (T.runSpeed + T.huskSpeed)) / STEPS_PER_SECOND
    const seen = swings[i + 1].step - 1
    assert.ok(gapAfter(seen) <= T.swingReach + 1e-6 && gapAfter(seen - 1) > T.swingReach - 1e-6, `${id}: gap ${gapAfter(seen)} at step ${seen}`)
  })
})

test('the list steers round the two blocks on the centre line, by the holds of the level plan, and gives no steer for the two beside it', () => {
  const { events, offsets } = playDemo()
  assert.ok(Number.isInteger(LINE_STEPS))
  assert.deepEqual([block1.offset, block4.offset], [0, 0])
  assert.deepEqual(steers.map((e) => e.value), [-1, 0, 1, 0, -1, 0, 1, 0], 'two holds for each of them: out to the left and back')
  for (let i = 0; i < steers.length; i += 2) assert.equal(steers[i + 1].step - steers[i].step, LINE_STEPS, 'a hold lasts the steps of one line')
  const [out1, , back1, , out4, , back4] = steers
  // 3a and 3c: the left hold is the input of the step after the first one in which the block's gap is at or below STEER_FROM.
  for (const [out, block] of [[out1, block1], [out4, block4]]) {
    assert.ok(block.distance - runnerAfter(out.step - 1) <= STEER_FROM + NEAR && block.distance - runnerAfter(out.step - 2) > STEER_FROM - NEAR, block.id)
    assert.equal(offsets[out.step - 1 + LINE_STEPS], -route.laneOffset, `${block.id}: the runner is on line L when the hold ends`)
    assert.ok(runnerAfter(out.step - 1 + LINE_STEPS) < block.distance - T.blockDepth / 2 - T.runnerHalfWidth, `${block.id}: and it is there before it is beside the block`)
  }
  // 3a: back from the step after the hit on husk 4, which the runner struck from line L.
  const hit4 = events.find((e) => e.targetId === 'husk-4')
  assert.equal(back1.step, hit4.step + 1)
  assert.equal(offsets[hit4.step], -route.laneOffset)
  // 3c: back from the step after the first one in which the runner is PAST_BLOCK beyond block 4, and
  // on the centre line again before husk 11 is in reach.
  assert.ok(runnerAfter(back4.step - 1) >= block4.distance + PAST_BLOCK - NEAR && runnerAfter(back4.step - 2) < block4.distance + PAST_BLOCK + NEAR)
  assert.ok(back4.step + LINE_STEPS < swings[1 + STRUCK.indexOf('husk-11')].step)
  for (const at of [back1.step - 1 + LINE_STEPS, back4.step - 1 + LINE_STEPS, events.at(-1).step]) assert.equal(offsets[at], 0, 'back on the centre line')
  // 3b: blocks 2 and 3 stand beside the centre line, and the runner passes them in the middle.
  for (const block of [block2, block3]) {
    assert.notEqual(block.offset, 0)
    assert.equal(offsets[Math.round((block.distance * STEPS_PER_SECOND) / T.runSpeed)], 0, block.id)
  }
  assert.equal(Math.max(...offsets.map(Math.abs)), route.laneOffset, 'the runner never goes beyond an outer line')
})

test('the four fails on purpose of the level plan end the run with their cause', () => {
  const lost = (entries) => {
    const { events } = playDemo(entries)
    assert.equal(events.at(-1).name, 'run-failed')
    return events
  }
  const within = (event, seconds) => assert.ok(Math.abs(event.step - seconds * STEPS_PER_SECOND) <= 1, `${event.cause} at step ${event.step}, expected within one of ${seconds * STEPS_PER_SECOND}`)

  // (a) Nothing after the start input: husk 1, on the centre line, touches.
  const a = lost([]).at(-1)
  assert.deepEqual([a.cause, a.byId], ['husk', 'husk-1'])
  within(a, (route.enemies[0].distance - T.touchDistance) / (T.runSpeed + T.huskSpeed))

  // (b) The list as far as the first press at the keeper, and nothing more: the keeper comes back and touches.
  const b = lost(list.filter((e) => e.step <= swings[1 + STRUCK.length].step))
  assert.deepEqual([b.at(-1).cause, b.at(-1).byId], ['keeper', 'keeper'])
  assert.deepEqual(b.filter((e) => e.targetId === 'keeper').map((e) => e.hpLeft), [2])

  // (c) The list as far as husk 2, then no steer: block 1. A swing at it on the way strikes nothing.
  const atBlock = Math.ceil(((block1.distance - T.swingReach) * STEPS_PER_SECOND) / T.runSpeed) + 1
  const c = lost([...swings.slice(0, 3), { step: atBlock, action: 'swing' }])
  assert.deepEqual(c.slice(-3).map((e) => [e.name, e.cause ?? '', e.byId ?? '']), [['swing-started', '', ''], ['swing-missed', '', ''], ['run-failed', 'block', block1.id]])
  assert.deepEqual(c.filter((e) => e.name === 'hit').map((e) => e.targetId), ['husk-1', 'husk-2'])
  within(c.at(-1), (block1.distance - T.blockDepth / 2 - T.runnerHalfWidth) / T.runSpeed)

  // (d) The right steer key held from the start input: the road edge, with an empty byId.
  const d = lost([{ step: 1, action: 'steer', value: 1 }])
  assert.deepEqual(d.map((e) => [e.name, e.cause ?? '', e.byId ?? '']), [['run-started', '', ''], ['run-failed', 'edge', '']])
  within(d.at(-1), T.roadWidth / 2 / T.steerSpeed)
})

test('the keeper waits at its post, is thrown back twice and never reaches the gate line', () => {
  const { events, keeperDistances } = playDemo()
  const firstHit = events.find((e) => e.targetId === 'keeper').step
  assert.ok(keeperDistances.slice(0, firstHit - 1).every((d) => d === route.length - route.keeperPost))
  assert.ok(Math.max(...keeperDistances) < route.length)
  const approach = (firstHit - events.findLast((e) => e.targetId === 'husk-18').step) / STEPS_PER_SECOND
  assert.ok(approach > 5 && approach < 9, `the quiet approach lasts ${approach.toFixed(1)} s`)
})

test('the digest names one event list by step and changes with it', () => {
  const a = playDemo().events
  const b = playDemo().events
  assert.match(digest(a), /^[0-9a-f]{8}$/)
  assert.equal(digest(a), digest(b))
  assert.notEqual(digest(a), digest(a.slice(0, -1)))
  assert.notEqual(digest(a), digest(a.map((e, i) => (i === 5 ? { ...e, step: e.step + 1 } : e))))
})

test('the self-test plays the demo, counts the events against the expected ones and checks the restart', () => {
  const run = createRun(route)
  playList(run, list)
  const report = runSelftest({ run, expected: demoExpected(list), fresh })
  assert.equal(report.ok, true, JSON.stringify(report.checks))
  assert.deepEqual(report.counts, report.expected)
  assert.equal(report.digest, digest(playDemo().events))
  assert.equal(report.steps, (route.length * STEPS_PER_SECOND) / T.runSpeed)
  assert.equal(report.ticks, report.steps, 'with no stage that freezes, a tick is a step')
  assert.deepEqual(report.checks.map((c) => c.ok), [true, true, true, true])
  assert.match(report.synthetic, /not a playtest/)

  // A subscriber that freezes, as stage 5 will: more ticks, the same steps, the same digest.
  const frozen = createRun(route)
  playList(frozen, list)
  frozen.subscribe((e) => { if (e.name === 'hit') frozen.freeze(0.05) })
  const second = runSelftest({ run: frozen, expected: demoExpected(list), fresh })
  assert.equal(second.ok, true)
  assert.equal(second.digest, report.digest)
  assert.ok(second.ticks > second.steps)

  // A run that loses is reported as failed.
  const silent = runSelftest({ run: createRun(route), expected: demoExpected(list), fresh })
  assert.equal(silent.ok, false)
  assert.equal(silent.counts['run-failed'], 1)
})

test('stageDigests plays the list once at each stage and says whether the event lists by step are the same', () => {
  const run = createRun(route)
  const switched = []
  const result = stageDigests({ run, list, stages: [1, 2, 3], setStage: (n) => switched.push(n), fresh })
  assert.deepEqual(switched, [1, 2, 3])
  assert.equal(result.same, true)
  assert.match(result.synthetic, /not a playtest/)
  assert.deepEqual(result.stages.map((s) => [s.stage, s.ok, s.digest, s.steps]), [1, 2, 3].map((n) => [n, true, digest(playDemo().events), (route.length * STEPS_PER_SECOND) / T.runSpeed]))
  assert.equal(run.beforeStep, null, 'afterwards the run plays what it played before')
  assert.deepEqual(run.record, fresh(), 'and a fresh run is left started')

  // A stage that changes what happens: with stage 2 on, something swings by itself at the start of the run.
  const broken = createRun(route)
  let on = false
  broken.subscribe((e) => { if (on && e.name === 'run-started') broken.press('stage') })
  const bad = stageDigests({ run: broken, list, stages: [1, 2], setStage: (n) => { on = n === 2 }, fresh })
  assert.equal(bad.same, false)
  assert.equal(bad.stages[0].digest, result.stages[0].digest)
  assert.notEqual(bad.stages[1].digest, bad.stages[0].digest)
})
