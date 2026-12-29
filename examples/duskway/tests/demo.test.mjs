// The scripted demo of src/demo.js on the route of src/route.js. Synthetic: it shows that the route
// can be won by the rules of src/demo.js, not that a player can win it. What the demo strikes and
// steers round is worked out from the run, never typed in.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { STEP, STEPS_PER_SECOND, HEARTS, HIT_POINTS, tuning, guarded, strikeable } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun, createRecord } from '../src/run.js'
import { EVENT_NAMES, FIRST_PRESS, demoPresses, demoExpected, playList, countEvents, digest } from '../src/demo.js'
import { runSelftest, stageDigests } from '../src/selftest.js'

const T = tuning
const route = createRoute()
const list = demoPresses(route, T)
const swings = list.filter((e) => e.action === 'swing')
const steers = list.filter((e) => e.action === 'steer')
const WON_AT = (route.length * STEPS_PER_SECOND) / T.runSpeed // the run lasts the route length over the run speed, steering or not
const PACE = T.steerSpeed / STEPS_PER_SECOND // metres of one step of steering
const SWING = T.swingWindup + T.swingActive + T.swingRecovery
const ROOM = T.blockWidth / 2 + T.runnerHalfWidth // nearer than this to the middle of a block is a blow
const fresh = () => createRecord(route, T)

// Plays a list to the end of the run. By step: the runner's offset, what a swing would strike now
// (null while the keeper's shield is up), whether a swing is on, and enemies[id], how far ahead of
// the runner and how far across the road that enemy is.
function playDemo(entries = list, on = route) {
  const run = createRun(on)
  playList(run, entries)
  run.restart('demo')
  const offsets = [0]
  const targets = [null]
  const swinging = [false]
  const enemies = Object.fromEntries(on.enemies.map((e) => [e.id, []]))
  const keeper = []
  do {
    run.tick(STEP)
    const { state } = run.record
    const target = strikeable(state)
    offsets[state.step] = state.runner.offset
    targets[state.step] = target && !guarded(state, target) ? `${target.id} ${target.hp ?? ''}` : null
    swinging[state.step] = Boolean(state.swing)
    for (const e of state.enemies) enemies[e.id][state.step] = { gap: e.distance - state.runner.distance, across: Math.abs(e.offset - state.runner.offset) }
    const { distance, line, mode } = state.enemies.find((e) => e.kind === 'keeper')
    keeper[state.step] = { distance, line, mode }
  } while (run.record.state.phase === 'running' && run.record.state.step < WON_AT + 1)
  return { run, events: run.log.events, offsets, targets, swinging, enemies, keeper }
}
const played = playDemo()
const hitsOf = (events) => events.filter((e) => e.name === 'hit')
const blowsOf = (events) => events.filter((e) => e.name === 'hurt' || e.name === 'run-failed')
// What each swing came to, by its number: the event that carries its swingId.
const endOf = (swingId, events = played.events) => events.find((e) => e.swingId === swingId && e.name !== 'swing-started')
const missedAfterTheFirst = played.events.filter((e) => e.name === 'swing-missed' && e.swingId > 1)

test('the demo list is plain data derived from the route: swing presses and steer holds, each the input of the step it names', () => {
  assert.deepEqual(demoPresses(route, T), list)
  assert.deepEqual(list, JSON.parse(JSON.stringify(list)))
  assert.equal(swings.length + steers.length, list.length)
  assert.ok(list.every((e) => Number.isInteger(e.step) && e.step >= 1))
  assert.ok(swings.every((e) => Object.keys(e).length === 2))
  assert.ok(steers.every((e) => Object.keys(e).length === 3 && [-1, 0, 1].includes(e.value)))
  assert.deepEqual(list.map((e) => e.step), list.map((e) => e.step).sort((a, b) => a - b), 'in the order of the run')
  assert.equal(swings[0].step, FIRST_PRESS)
  for (let i = 1; i < swings.length; i++) assert.ok(swings[i].step - swings[i - 1].step >= SWING, 'no press waits in the buffer')
  // Each entry is taken in the step it names: a swing starts in it, and a steer key moves the runner from it on.
  assert.deepEqual(played.events.filter((e) => e.name === 'swing-started').map((e) => e.step), swings.map((e) => e.step))
  for (const { step, value } of steers) assert.ok(Math.abs(played.offsets[step] - played.offsets[step - 1] - value * PACE) < 1e-9, `the steer of step ${step}`)
  // A seed moves the bends and the blocks beside the centre line, and the demo answers neither.
  assert.deepEqual(demoPresses(createRoute(route.seed + 1), T), list)
  assert.notDeepEqual(demoPresses({ ...route, blocks: route.blocks.slice(1) }, T), list, 'another route gives another list')
})

test('EVENT_NAMES holds the name of every event the rules raise, and no other', () => {
  const source = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8')
  const raised = [...source('state.js').matchAll(/raise\('([a-z-]+)'/g), ...source('run.js').matchAll(/emit\(.*name: '([a-z-]+)'/g)].map((m) => m[1])
  assert.deepEqual([...EVENT_NAMES].sort(), [...new Set(raised)].sort())
  assert.deepEqual(Object.keys(countEvents([])), EVENT_NAMES)
})

test('the demo list wins without a scratch: it strikes all four kinds and the bolts, and brings the keeper down hit by hit', () => {
  const { events, enemies } = played
  const counts = countEvents(events)
  assert.deepEqual(counts, demoExpected(list, route), 'the counts are the ones worked out from the list')
  assert.deepEqual([counts['run-won'], counts['run-failed'], counts.hurt], [1, 0, 0])
  assert.equal(counts.blocked, 0, 'it waits until the shield is down')
  assert.equal(counts['enemy-dodged'], 0, 'and never swings at a stalker too early')
  assert.equal(counts['enemy-woke'], route.enemies.length)
  assert.equal(counts.checkpoint, route.checkpoints.length - 1)
  assert.deepEqual([events.at(-1).name, events.at(-1).step], ['run-won', WON_AT])

  const hits = hitsOf(events)
  const [others, keeper] = [hits.filter((e) => e.targetId !== 'keeper'), hits.filter((e) => e.targetId === 'keeper')]
  assert.ok(others.every((e) => e.hpLeft === 0 && e.felled) && new Set(others.map((e) => e.targetId)).size === others.length, 'one hit each')
  assert.deepEqual([...new Set(others.map((e) => e.targetKind))].sort(), ['archer', 'husk', 'stalker'])
  assert.deepEqual(keeper.map((e) => [e.hpLeft, e.felled]), Array.from({ length: HIT_POINTS.keeper }, (_, i) => [HIT_POINTS.keeper - 1 - i, i === HIT_POINTS.keeper - 1]))
  assert.deepEqual(hits.slice(-keeper.length), keeper, 'and the keeper last')
  assert.ok(counts['bolt-struck'] > 0 && counts['bolt-struck'] < counts['bolt-loosed'], 'some bolts are struck away and some go by')
  assert.ok(others.length < route.enemies.length - 1, 'and so do some enemies')
  for (const { targetId, step } of hits) assert.ok(enemies[targetId][step].across <= T.swingHalfWidth, targetId)
  assert.ok(hits.some((e) => e.targetKind === 'husk' && e.point.offset < 0) && hits.some((e) => e.targetKind === 'husk' && e.point.offset > 0), 'a hit off the centre line carries its place in the point')
})

test('the demo list wins on 200 seeds of the route and keeps every heart', () => {
  const lost = []
  for (let seed = 1; seed <= 200; seed++) {
    const other = createRoute(seed)
    const entries = demoPresses(other, T)
    const { events } = playDemo(entries, other)
    const counts = countEvents(events)
    if (counts.hurt || !counts['run-won'] || JSON.stringify(counts) !== JSON.stringify(demoExpected(entries, other))) lost.push(`seed ${seed}: ${counts.hurt} blows, ${events.at(-1).name} at step ${events.at(-1).step}`)
  }
  assert.deepEqual(lost, [])
})

test('each press after the first is the input of the step after the first one in which its target can be struck, and each target gets one', () => {
  const { targets, swinging } = played
  const answered = swings.slice(1).map(({ step }) => {
    const target = targets[step - 1]
    assert.ok(target && !swinging[step - 1], `step ${step}: something to strike, and the staff is free`)
    assert.ok(targets[step - 2] !== target || swinging[step - 2], `${target}: it could have been struck a step before ${step}`)
    return target
  })
  assert.equal(new Set(answered).size, answered.length, 'once for each enemy, each bolt and each hit point of the keeper')
  // The first press strikes nothing, and what the others strike they strike in the first step they can.
  const first = endOf(1)
  assert.deepEqual([first.name, first.step], ['swing-missed', FIRST_PRESS + T.swingWindup + T.swingActive - 1])
  swings.slice(1).forEach(({ step }, i) => {
    const end = endOf(i + 2)
    if (end.name === 'swing-missed') return
    assert.equal(`${end.targetId ?? end.boltId} ${end.name === 'hit' ? end.hpLeft + 1 : ''}`, answered[i])
    assert.equal(end.step, step + T.swingWindup, `${answered[i]}: struck in the first step of the active window`)
  })
  // A swing that misses is one the runner steered away from, and what it was meant for goes by without a blow.
  for (const { swingId, step } of missedAfterTheFirst) assert.notEqual(played.offsets[step], played.offsets[swings[swingId - 1].step], `swing ${swingId}`)
})

test('a press the demo makes at a target strikes it', () => {
  assert.deepEqual(missedAfterTheFirst.map((e) => `swing ${e.swingId}, pressed in step ${swings[e.swingId - 1].step}`), [])
})

test('the demo stands in the middle, steers round each block in its way and back, and goes to the keeper\'s line in each exchange', () => {
  const { events, offsets, keeper } = played
  const middle = route.blocks.filter((b) => b.offset === 0)
  assert.ok(middle.length > 0 && middle.length < route.blocks.length)
  assert.ok(steers.length % 2 === 0 && steers.every((e, i) => (i % 2 ? e.value === 0 : e.value !== 0)), 'every key that is held is let go')
  const holds = steers.filter((_, i) => i % 2 === 0).map((e, i) => ({ from: e.step, value: e.value, to: steers[2 * i + 1].step }))
  // Out and back once for each block on the centre line, then once for each hit on the keeper but the last.
  assert.equal(holds.length, 2 * middle.length + HIT_POINTS.keeper - 1)
  middle.forEach((block, i) => {
    const [out, back] = holds.slice(2 * i, 2 * i + 2)
    const passes = (block.distance * STEPS_PER_SECOND) / T.runSpeed
    assert.ok(out.to < passes && back.from > passes, `${block.id}: beside it before it comes and until it is past`)
    assert.equal(back.value, -out.value)
    assert.equal(offsets[back.to], 0, `${block.id}: in the middle again`)
  })
  holds.slice(2 * middle.length).forEach((hold, i) => {
    const hit = events.filter((e) => e.targetId === 'keeper')[i]
    assert.equal(hold.from, hit.step + 1, 'as soon as the keeper is thrown back')
    assert.ok(Math.abs(offsets[hold.to] - keeper[hit.step].line) <= PACE, `on the line of exchange ${i + 2}`)
  })
  // Past every block with room to spare, for as long as the two boxes are side by side.
  for (const block of route.blocks) {
    const beside = offsets.filter((_, step) => Math.abs((step * T.runSpeed) / STEPS_PER_SECOND - block.distance) < T.blockDepth / 2 + T.runnerHalfWidth)
    assert.ok(beside.length > 0 && beside.every((offset) => Math.abs(offset - block.offset) > ROOM), block.id)
  }
  assert.ok(Math.max(...offsets.map(Math.abs)) < T.roadWidth / 2 - T.runnerHalfWidth, 'and never near the road edge')
})

test('round a block the demo takes the side with fewer enemies, and the left one when both are alike', () => {
  const keeper = route.enemies.at(-1)
  const side = (...offsets) => {
    const enemies = offsets.map((offset, i) => ({ id: `husk-${i + 1}`, kind: 'husk', distance: 76 + 4 * i, offset }))
    return demoPresses({ ...route, enemies: [...enemies, keeper], blocks: [{ id: 'block-1', distance: 66, offset: 0 }] }, T).find((e) => e.action === 'steer').value
  }
  const { laneOffset: lane } = route
  assert.deepEqual([side(), side(-lane), side(lane), side(-lane, lane), side(lane, lane, -lane)], [-1, 1, -1, -1, -1])
})

test('the four fails on purpose of the level plan: each blow names its cause, and the last heart ends the run', () => {
  const lost = (entries) => {
    const run = playDemo(entries)
    const blows = blowsOf(run.events)
    assert.equal(run.events.at(-1).name, 'run-failed')
    const since = run.events.findLast((e) => e.name === 'checkpoint')?.step ?? 0 // a checkpoint gives the hearts back
    assert.deepEqual(blows.filter((e) => e.step > since).map((e) => e.left ?? 0), Array.from({ length: HEARTS }, (_, i) => HEARTS - 1 - i))
    for (let i = 1; i < blows.length; i++) assert.ok(blows[i].step - blows[i - 1].step > T.mercy, 'a blow is followed by a moment of mercy')
    return { ...run, blows }
  }
  const within = (event, seconds) => assert.ok(Math.abs(event.step - seconds * STEPS_PER_SECOND) <= 1, `${event.cause} at step ${event.step}, expected within one of ${seconds * STEPS_PER_SECOND}`)

  // (a) Nothing after the start input: husk 1, on the centre line, touches first.
  const a = lost([])
  assert.deepEqual([a.blows[0].cause, a.blows[0].byId], ['husk', 'husk-1'])
  assert.equal(a.blows[0].step, a.enemies['husk-1'].findIndex((at) => at?.gap <= T.touchDistance), 'in the first step in which it is near enough')

  // (b) The list as far as the first hit on the keeper, and nothing more: the keeper comes back, again and again.
  const b = lost(list.filter((e) => e.step < hitsOf(played.events).find((hit) => hit.targetId === 'keeper').step))
  assert.deepEqual(b.events.filter((e) => e.targetId === 'keeper').map((e) => e.hpLeft), [HIT_POINTS.keeper - 1])
  assert.deepEqual(b.blows.map((e) => [e.cause, e.byId]), Array(HEARTS).fill(['keeper', 'keeper']))

  // (c) The swings as far as block 1, and no steer. A swing at the block on the way strikes nothing.
  const block1 = route.blocks.find((block) => block.offset === 0)
  const atBlock = Math.ceil(((block1.distance - T.swingReach) * STEPS_PER_SECOND) / T.runSpeed) + 1
  const c = lost([...swings.filter((e) => e.step < atBlock), { step: atBlock, action: 'swing' }])
  assert.deepEqual([c.blows[0].cause, c.blows[0].byId], ['block', block1.id])
  assert.equal(c.events.findLast((e) => e.swingId && e.step < c.blows[0].step).name, 'swing-missed')
  within(c.blows[0], (block1.distance - T.blockDepth / 2 - T.runnerHalfWidth) / T.runSpeed)

  // (d) The right steer key held from the start input: the road edge, with an empty byId, each time.
  const d = lost([{ step: 1, action: 'steer', value: 1 }])
  assert.deepEqual(d.blows.map((e) => [e.cause, e.byId]), Array(HEARTS).fill(['edge', '']))
  within(d.blows[0], T.roadWidth / 2 / T.steerSpeed)
})

test('the keeper waits at its post, is thrown back by every hit but the last and never reaches the gate line', () => {
  const { events, keeper } = played
  const hits = events.filter((e) => e.targetId === 'keeper')
  assert.ok(keeper.slice(1, hits[0].step).every((at) => at.distance === route.length - route.keeperPost))
  for (const { step } of hits.slice(0, -1)) assert.ok(Math.abs(keeper[step + T.knockbackTime].distance - keeper[step].distance - T.knockbackDistance) < 1e-6)
  assert.ok(Math.max(...keeper.slice(1).map((at) => at.distance)) < route.length)
  const approach = (hits[0].step - hitsOf(events).findLast((e) => e.targetId !== 'keeper').step) / STEPS_PER_SECOND
  assert.ok(approach > 5 && approach < 9, `the quiet approach lasts ${approach.toFixed(1)} s`)
})

test('the digest names one event list by step and changes with it', () => {
  const a = played.events
  const b = playDemo().events
  assert.match(digest(a), /^[0-9a-f]{8}$/)
  assert.equal(digest(a), digest(b))
  assert.notEqual(digest(a), digest(a.slice(0, -1)))
  assert.notEqual(digest(a), digest(a.map((e, i) => (i === 5 ? { ...e, step: e.step + 1 } : e))))
})

test('the self-test plays the demo, counts the events against the expected ones and checks the restart', () => {
  const run = createRun(route)
  playList(run, list)
  const report = runSelftest({ run, expected: demoExpected(list, route), fresh })
  assert.equal(report.ok, true, JSON.stringify(report.checks))
  assert.deepEqual(report.counts, report.expected)
  assert.equal(report.digest, digest(played.events))
  assert.equal(report.steps, WON_AT)
  assert.equal(report.ticks, report.steps, 'with no stage that freezes, a tick is a step')
  assert.deepEqual(report.checks.map((c) => c.ok), [true, true, true, true])
  assert.match(report.synthetic, /not a playtest/)

  // A subscriber that freezes, as stage 7 does: more ticks, the same steps, the same digest.
  const frozen = createRun(route)
  playList(frozen, list)
  frozen.subscribe((e) => { if (e.name === 'hit') frozen.freeze(0.05) })
  const second = runSelftest({ run: frozen, expected: demoExpected(list, route), fresh })
  assert.equal(second.ok, true)
  assert.equal(second.digest, report.digest)
  assert.ok(second.ticks > second.steps)

  // A run that loses is reported as failed.
  const silent = runSelftest({ run: createRun(route), expected: demoExpected(list, route), fresh })
  assert.equal(silent.ok, false)
  assert.equal(silent.counts['run-failed'], 1)
})

test('stageDigests plays the list once at each stage and says whether the event lists by step are the same', () => {
  const run = createRun(route)
  const switched = []
  const expected = demoExpected(list, route)
  const result = stageDigests({ run, list, expected, stages: [1, 2, 3], setStage: (n) => switched.push(n), fresh })
  assert.deepEqual(switched, [1, 2, 3])
  assert.equal(result.same, true)
  assert.match(result.synthetic, /not a playtest/)
  assert.deepEqual(result.stages.map((s) => [s.stage, s.ok, s.digest, s.steps]), [1, 2, 3].map((n) => [n, true, digest(played.events), WON_AT]))
  assert.equal(run.beforeStep, null, 'afterwards the run plays what it played before')
  assert.deepEqual(run.record, fresh(), 'and a fresh run is left started')

  // A stage that changes what happens: with stage 2 on, something swings by itself at the start of the run.
  const broken = createRun(route)
  let on = false
  broken.subscribe((e) => { if (on && e.name === 'run-started') broken.press('stage') })
  const bad = stageDigests({ run: broken, list, expected, stages: [1, 2], setStage: (n) => { on = n === 2 }, fresh })
  assert.equal(bad.same, false)
  assert.equal(bad.stages[0].digest, result.stages[0].digest)
  assert.notEqual(bad.stages[1].digest, bad.stages[0].digest)
})
