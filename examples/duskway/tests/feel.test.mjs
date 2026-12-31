// Stage 7 in node: the real layers of src/stages/7-feel.js on a real run of run.js, with a ctx of
// plain objects in place of the page. Synthetic: presses are calls and ticks are numbers. The
// layers that draw (trail, flash, sparks, dust, bones) build nothing in stage7(), which has no three.js:
// they are checked on a stand-in for it and through their pure pools, and on the screen in a browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { HEARTS, HIT_POINTS, STEP, tuning, guarded, strikeable, isFinalBlow as theOnePredicate } from '../src/state.js'
import { MIN_GAP, createRoute, mulberry32 } from '../src/route.js'
import { createRun, createRecord } from '../src/run.js'
import { EVENT_NAMES, demoExpected, demoPresses, digest, playList } from '../src/demo.js'
import { STRIDE } from '../src/cast/poses.js'
import { layers, isFinalBlow, feelStats } from '../src/stages/7-feel.js'
import { FEEL } from '../src/feel/values.js'
import { createArc } from '../src/feel/arc.js'
import { createSlash } from '../src/feel/slash.js'
import { createSparks } from '../src/feel/sparks.js'

const route = createRoute()
// One keeper on a straight, empty road: the runner is within reach of it from step 270 on.
const keeperRoad = { seed: 5, length: 270, keeperPost: 24, laneOffset: 2, centre: [], enemies: [{ id: 'keeper', kind: 'keeper', distance: 30, offset: 0 }], blocks: [], checkpoints: [0] }
const emptyRoad = { ...keeperRoad, enemies: [] }
const archerRoad = { ...keeperRoad, enemies: [{ id: 'archer-1', kind: 'archer', distance: 40, offset: 0 }] }
const ROAD = 0.25 // ROAD_HEIGHT of src/scene.js, which node cannot load
const LIMIT = 4000 // ticks: a wait that takes longer than this fails and does not hang
// A swing of one step: it starts, can strike and is over in the step of its press.
const quick = { ...tuning, swingWindup: 0, swingActive: 1, swingRecovery: 0 }
const byStep = (events) => events.map(({ run, ...event }) => JSON.stringify(event))
const steps = (run, name) => run.log.events.filter((e) => e.name === name).map((e) => e.step)
const layer = (id) => layers.find((l) => l.id === id)
// The key in FEEL.hitStop and FEEL.shake of an event that is a contact, or undefined for one that is not.
const CONTACTS = { 'bolt-struck': 'bolt', blocked: 'blocked', hurt: 'hurt' }
const weightOf = (e) => (e.name === 'hit' ? (e.targetKind === 'keeper' && e.felled ? 'final' : e.targetKind) : CONTACTS[e.name])
const NOTHING = { arc: 0, sparks: 0, dust: 0, bones: 0, flash: false, shake: false, asked: false }
const offsetOf = (ctx) => [ctx.cameraOffset.x, ctx.cameraOffset.y, ctx.cameraOffset.z]
const vector = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); return this }, clone() { return vector() } })

// Ticks a run on until `test` holds of its state.
function until(game, test, what) {
  for (let ticks = 0; !test(game.run.record.state); ticks++) {
    assert.ok(ticks < LIMIT, `waited in vain for ${what}`)
    game.tick()
  }
  return game
}
// Ticks until `test` holds of what a swing would strike, and steers onto the line of a keeper that has moved aside.
function meet(game, test, what) {
  const { run } = game
  until(game, (state) => {
    const off = state.enemies[0].line - state.runner.offset
    run.steer(Math.abs(off) > tuning.steerSpeed * STEP ? off : 0, 'test')
    const target = strikeable(state)
    return target && test(state, target)
  }, what)
  run.steer(0, 'test')
  return game
}
// A keeper behind its shield is in reach, but no swing would hurt it.
const untilReach = (game) => meet(game, (state, target) => !guarded(state, target), 'a target in reach')
function strike(game) {
  const before = steps(game.run, 'hit').length
  untilReach(game).run.press('test')
  return until(game, () => steps(game.run, 'hit').length > before, 'the hit')
}

// Enters every stage 7 layer on a run, as stages.js does: events reach the layers before the next
// step, and update runs once a tick after the run. `asks` lists what the layers asked of time.
function stage7(run, { shake = true } = {}) {
  const asks = []
  const ctx = {
    options: { shake }, tuning,
    get state() { return run.record.state },
    get view() { return run.view },
    get clock() { return run.record.clock },
    get moment() { return { runner: run.record.state.runner, phase: run.record.state.phase, seconds: run.record.clock, fromTitle: null } },
    cameraOffset: vector(),
    worldPosition: (distance, offset, target) => target.set(offset, 0, -distance), // a straight road
    random: mulberry32(1),
    objects: { enemies: {} },
    freeze(seconds) { asks.push(['freeze', seconds]); run.freeze(seconds) },
    slow(scale, seconds) { asks.push(['slow', scale, seconds]); run.slow(scale, seconds) },
  }
  for (const one of layers) one.enter(ctx)
  run.subscribe((event) => { for (const one of layers) one.on?.(event, ctx) })
  const game = {
    run, ctx, asks,
    tick(seconds = STEP) { const ran = run.tick(seconds); for (const one of layers) one.update?.(ctx, seconds); return ran },
    // Ticks until the run has taken `n` more steps, and returns the ticks that took.
    steps(n) {
      let ticks = 0
      for (const end = run.record.state.step + n; run.record.state.step < end && run.record.state.phase === 'running'; ticks++) { assert.ok(ticks < LIMIT); game.tick() }
      return ticks
    },
    exit() { for (const one of [...layers].reverse()) one.exit(ctx) },
  }
  return game
}
function started(road, values = tuning, options) {
  const run = createRun(road, values)
  const game = stage7(run, options)
  run.restart('test')
  game.tick(0)
  return game
}
// A run with no stage 7, ticked the same way.
function plain(road, values = tuning) {
  const run = createRun(road, values)
  run.restart('test')
  run.tick(0)
  return { run, tick: (seconds = STEP) => run.tick(seconds) }
}
function playDemo(game) {
  playList(game.run, demoPresses(route, tuning))
  game.run.restart('test')
  let ticks = 0
  do { game.tick(STEP); ticks++ } while (game.run.record.state.phase === 'running' && ticks < 20000)
  return ticks
}

test('stage 7 reads no clock and no Math.random, imports no three.js and never sets a time scale itself', () => {
  const src = new URL('../src/', import.meta.url)
  const parts = ['feel', 'sound'].flatMap((folder) => readdirSync(new URL(`${folder}/`, src)).map((file) => `${folder}/${file}`))
  for (const file of ['stages/7-feel.js', 'audio.js', ...parts]) {
    const source = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    assert.ok(source.length > 100, `${file} was read`)
    for (const [what, pattern] of [['Math.random', /Math\s*\.\s*random/], ['the wall clock', /\bDate\b|\bperformance\b|requestAnimationFrame|setTimeout|setInterval/], ['three.js as an import', /from\s+['"]three/], ['a time scale of its own', /timeScale/]]) {
      assert.equal(pattern.exec(source)?.[0], undefined, `${file} uses ${what}`)
    }
  }
})

test('the stage 7 values end by themselves and keep the limits of design/art-bible-first-build.md', () => {
  for (const seconds of [...Object.values(FEEL.hitStop), FEEL.slow.seconds, FEEL.flash, FEEL.arc.seconds, FEEL.shake.seconds, ...FEEL.sparks.life]) assert.ok(seconds > 0 && seconds < 1, `${seconds} s`)
  assert.ok(FEEL.slow.scale > 0 && FEEL.slow.scale < 1, 'slow motion moves: a scale of 0 would be a second freeze')
  assert.ok(FEEL.flash < tuning.knockbackTime * STEP, 'row 11: the flash is shorter than the knockback')
  for (const trail of [FEEL.arc, FEEL.slash]) assert.ok(trail.seconds < tuning.swingRecovery * STEP, 'row 10: the trail is gone before the recovery ends')
  for (const contact of [...Object.keys(HIT_POINTS), 'final', ...Object.values(CONTACTS)]) assert.ok(FEEL.hitStop[contact] > 0 && FEEL.shake[contact] > 0, `${contact} has a hit stop and a shake`)
  assert.ok(FEEL.sparks.speed[0] > tuning.runSpeed, 'row 12: the slowest spark still flies away from the runner')
  for (const [pool, ...bursts] of [[FEEL.sparks.pool, FEEL.sparks.count], [FEEL.dust.pool, FEEL.dust.foot * 3, FEEL.dust.rise, FEEL.dust.fall], [FEEL.bones.pool, FEEL.bones.count, FEEL.bones.last]]) assert.ok(Math.max(...bursts) <= pool, 'one burst fits its pool')
})

test('row 10: what the light of the slash reaches is what the swing reaches', () => {
  assert.ok(FEEL.slash.outer <= tuning.swingReach && FEEL.slash.outer > tuning.swingReach - 0.5, `the light ends at ${FEEL.slash.outer} m, the swing at ${tuning.swingReach} m`)
})

test('hit stop and slow motion: the real layers leave the demo\'s events by step unchanged and only add ticks', () => {
  const bare = { run: createRun(route), tick(seconds) { return this.run.tick(seconds) } }
  const bareTicks = playDemo(bare)
  const game = stage7(createRun(route))
  const ticks = playDemo(game)
  assert.equal(digest(game.run.log.events), digest(bare.run.log.events), 'the same digest with stage 7 on and off')
  assert.deepEqual(byStep(game.run.log.events), byStep(bare.run.log.events))
  assert.equal(game.run.log.events.at(-1).name, 'run-won')

  // Every contact asked for one freeze, by what was struck, and only the final blow for the slow motion.
  const contacts = game.run.log.events.filter(weightOf)
  const expected = demoExpected(demoPresses(route, tuning), route)
  assert.equal(contacts.length, expected.hit + expected['bolt-struck'] + expected.blocked + expected.hurt)
  assert.deepEqual(game.asks.filter((a) => a[0] === 'freeze').map((a) => a[1]), contacts.map((e) => FEEL.hitStop[weightOf(e)]))
  assert.deepEqual(game.asks.filter((a) => a[0] === 'slow'), [['slow', FEEL.slow.scale, FEEL.slow.seconds]])
  assert.deepEqual(game.asks.at(-2), ['freeze', FEEL.hitStop.final], 'the slow motion is asked for with the last hit, after its freeze')
  // The added ticks are the frozen ones and the ones the slow motion stretched: tick time, so they ended.
  const frozen = game.asks.filter((a) => a[0] === 'freeze').reduce((sum, a) => sum + a[1], 0)
  const more = (frozen + FEEL.slow.seconds * (1 - FEEL.slow.scale)) / STEP
  assert.ok(Math.abs(ticks - bareTicks - more) <= 1.5, `${ticks - bareTicks} more ticks, ${more.toFixed(1)} expected`)
  assert.deepEqual([game.run.timeScale, game.run.record.freezeLeft, game.run.record.slowLeft], [1, 0, 0])
  game.exit()
})

test('a press made during a hit stop starts a swing in the first step after it, exactly once', () => {
  // Before: two presses in the tick before the hit step are one held press, so one swing.
  const before = untilReach(started(keeperRoad, quick))
  before.run.press('test')
  before.run.press('test')
  before.steps(1)
  const hitStep = before.run.record.state.step
  assert.deepEqual([steps(before.run, 'swing-started'), steps(before.run, 'hit')], [[hitStep], [hitStep]])
  assert.equal(before.run.timeScale, 0, 'the hit froze the run')
  before.steps(30)
  assert.deepEqual(steps(before.run, 'swing-started'), [hitStep])
  before.exit()

  // During: the press waits for the freeze to end, then starts one swing in the very next step.
  const during = untilReach(started(keeperRoad, quick))
  during.run.press('test')
  during.steps(1)
  assert.equal(during.tick(), 0, 'no step runs in the freeze')
  during.run.press('test')
  assert.equal(during.steps(1), Math.round(FEEL.hitStop.keeper / STEP), 'the next step ran after the rest of the freeze')
  assert.deepEqual(steps(during.run, 'swing-started'), [hitStep, hitStep + 1])
  during.steps(30)
  assert.deepEqual(steps(during.run, 'swing-started'), [hitStep, hitStep + 1], 'and never a second time')
  assert.equal(steps(during.run, 'hit').length, 1)
  during.exit()

  // After: a press in the first tick after the freeze is the input of the step after that one.
  const after = untilReach(started(keeperRoad, quick))
  after.run.press('test')
  after.steps(2)
  after.run.press('test')
  after.steps(30)
  assert.deepEqual(steps(after.run, 'swing-started'), [hitStep, hitStep + 2])
  after.exit()
})

test('with the start values the buffer decides, not the freeze: a press in a hit stop plays as the same press with no freeze', () => {
  const frozen = strike(started(keeperRoad))
  const hitStep = frozen.run.record.state.step
  assert.equal(frozen.tick(), 0)
  frozen.run.press('test')
  frozen.steps(60)

  const bare = strike(plain(keeperRoad))
  assert.equal(bare.run.record.state.step, hitStep)
  bare.run.press('test')
  until(bare, (state) => state.step === hitStep + 60, 'sixty more steps')

  assert.deepEqual(byStep(frozen.run.log.events), byStep(bare.run.log.events))
  // The striking swing still has its recovery to run, longer than the buffer window: the press lapses in both.
  assert.ok(tuning.swingRecovery > tuning.bufferWindow)
  assert.equal(steps(frozen.run, 'swing-started').length, 1)
  frozen.exit()
})

test('the slow motion has one end condition: the hit that takes the keeper\'s last hit point', () => {
  const hit = (targetKind, hpLeft) => ({ name: 'hit', targetKind, hpLeft, felled: hpLeft === 0 })
  assert.equal(isFinalBlow, theOnePredicate, 'stage 7 hands on the predicate of src/state.js and keeps no copy')
  assert.equal(isFinalBlow(hit('keeper', 0)), true)
  assert.equal(isFinalBlow(hit('keeper', 1)), false)
  assert.equal(isFinalBlow(hit('keeper', 2)), false)
  assert.equal(isFinalBlow(hit('husk', 0)), false, 'a husk falls to every hit: that is no final blow')
  assert.equal(isFinalBlow({ name: 'swing-missed' }), false)
  assert.equal(isFinalBlow({ name: 'run-won', targetKind: 'keeper', felled: true }), false, 'only a hit is a blow')

  // The exchanges with the keeper: no slow motion on any but the last, then stop, slow motion, full speed.
  const game = started(keeperRoad)
  for (let blow = 1; blow <= HIT_POINTS.keeper; blow++) {
    strike(game)
    if (blow < HIT_POINTS.keeper) assert.equal(game.asks.some((a) => a[0] === 'slow'), false, `blow ${blow} is a normal hit`)
  }
  const scales = []
  for (let i = 0; i < 60; i++) { scales.push(game.run.timeScale); game.tick() }
  const stop = Math.round(FEEL.hitStop.final / STEP)
  const slow = Math.round(FEEL.slow.seconds / STEP)
  assert.deepEqual(scales, [...Array(stop).fill(0), ...Array(slow).fill(FEEL.slow.scale), ...Array(60 - stop - slow).fill(1)])
  assert.equal(game.asks.filter((a) => a[0] === 'slow').length, 1)
  game.exit()
})

test('a press made during the slow motion starts one swing, in the next step that runs', () => {
  const game = started(keeperRoad, quick)
  for (let blow = 1; blow <= HIT_POINTS.keeper; blow++) strike(game)
  until(game, () => game.run.timeScale === FEEL.slow.scale, 'the end of the final blow\'s hit stop')
  const step = game.run.record.state.step
  game.run.press('test')
  assert.ok(game.steps(1) > 1, 'steps come slower than ticks in the slow motion')
  game.steps(30)
  assert.deepEqual(steps(game.run, 'swing-started').slice(HIT_POINTS.keeper), [step + 1])
  assert.equal(game.run.timeScale, 1)
  game.exit()
})

test('a restart during the hit stop or the slow motion gives a fresh run at full speed, and leaving the layer clears both', () => {
  const fresh = JSON.stringify(createRecord(keeperRoad, tuning))
  const finalBlow = () => {
    const game = started(keeperRoad)
    for (let blow = 1; blow <= HIT_POINTS.keeper; blow++) strike(game)
    return game
  }
  for (const ticksIn of [1, 20]) { // in the freeze, and in the slow motion after it
    const game = finalBlow()
    for (let i = 0; i < ticksIn; i++) game.tick()
    assert.ok(game.run.timeScale < 1)
    game.run.restart('KeyR')
    game.tick(0)
    assert.equal(game.run.timeScale, 1)
    assert.equal(JSON.stringify(game.run.record), fresh)
    assert.deepEqual(feelStats(), NOTHING, 'run-started drops what the layers held')
    assert.equal(game.tick(), 1, 'the first step of the new run runs in its first tick')
    game.exit()
  }
  const game = finalBlow()
  game.tick()
  layer('hit-stop').exit(game.ctx)
  assert.deepEqual([game.run.timeScale, game.run.record.freezeLeft, game.run.record.slowLeft], [1, 0, 0])
  game.exit()
})

test('a miss gets no hit response: no freeze, no slow motion, no shake, no flash and no sparks', () => {
  const game = started(emptyRoad)
  game.steps(20)
  game.run.press('test')
  game.steps(60)
  assert.deepEqual(game.run.log.events.map((e) => e.name), ['run-started', 'swing-started', 'swing-missed'])
  // Nor does anything else that is no contact: a dodge, a bolt let go, an enemy that wakes, an end of the run.
  for (const name of EVENT_NAMES) if (!weightOf({ name, targetKind: 'husk' })) for (const id of ['13', 'hit-stop']) layer(id).on({ name }, game.ctx)
  game.tick()
  assert.deepEqual(game.asks, [])
  assert.deepEqual(offsetOf(game.ctx), [0, 0, 0])
  assert.deepEqual([feelStats().shake, feelStats().asked], [false, false]) // the flash and the sparks: their own tests below
  game.exit()
})

test('a bolt struck, a shield and a blow taken are contacts: each asks once for its own hit stop, shakes by its own size and brings no slow motion', () => {
  const press = (game) => { game.run.press('test'); return game }
  const contacts = {
    'bolt-struck': () => press(untilReach(started(archerRoad, quick))),
    blocked: () => press(meet(strike(strike(started(keeperRoad, quick))), guarded, 'the shield in reach')),
    hurt: () => started(keeperRoad), // no press: it runs into the keeper
  }
  assert.deepEqual(Object.keys(contacts), Object.keys(CONTACTS))
  for (const [name, play] of Object.entries(contacts)) {
    const game = play()
    const before = game.asks.length
    until(game, () => steps(game.run, name).length, name)
    assert.deepEqual(game.asks.slice(before), [['freeze', FEEL.hitStop[CONTACTS[name]]]], name)
    assert.equal(game.run.timeScale, 0, `${name} froze the run`)
    assert.deepEqual(offsetOf(game.ctx), [0, FEEL.shake[CONTACTS[name]] * 0.6, 0], `${name}: the camera has moved in the frame of the contact`)
    game.exit()
  }

  // Every blow taken freezes but the last one: it ends the run, and the end has no freeze and no shake.
  const lost = until(started(keeperRoad), (state) => state.phase === 'failed', 'the last heart')
  assert.deepEqual(lost.asks, Array(HEARTS - 1).fill(['freeze', FEEL.hitStop.hurt]))
  assert.deepEqual([feelStats().shake, lost.run.timeScale], [false, 1])
  lost.exit()
})

test('camera shake: it starts on the hit, stays small, ends at zero, and with shake off the offset stays zero and nothing else changes', () => {
  const offsets = (shake) => {
    const game = strike(started(keeperRoad, tuning, { shake }))
    const seen = []
    for (let i = 0; i < 30; i++) { seen.push(offsetOf(game.ctx)); game.tick() }
    const result = { seen, asks: game.asks, events: byStep(game.run.log.events), shaking: feelStats().shake }
    game.exit()
    return result
  }
  const on = offsets(true)
  assert.deepEqual(on.seen[0], [0, FEEL.shake.keeper * 0.6, 0], 'the camera has moved in the frame of the contact')
  assert.ok(on.seen.every((o) => Math.hypot(...o) <= FEEL.shake.keeper), 'never further than its size')
  assert.equal(on.seen[0][2], 0, 'across the road and up, never along it on a straight')
  assert.ok(on.seen.some((o) => o[0] !== 0), 'it swings across the road')
  const ends = Math.ceil(FEEL.shake.seconds / STEP)
  assert.deepEqual(on.seen.slice(ends + 1), Array(30 - ends - 1).fill([0, 0, 0]), 'and it is over, at exactly zero')
  assert.equal(on.shaking, false)

  const off = offsets(false)
  assert.deepEqual(off.seen, Array(30).fill([0, 0, 0]))
  assert.deepEqual(off.asks, on.asks, 'the hit stop is the same with the shake off')
  assert.deepEqual(off.events, on.events)

  // Left in the middle of a shake, the layer puts the offset back.
  const game = strike(started(keeperRoad))
  assert.notEqual(game.ctx.cameraOffset.y, 0)
  game.exit()
  assert.deepEqual(offsetOf(game.ctx), [0, 0, 0])
})

test('flash: the struck body alone takes the flash material for FEEL.flash seconds, then gets its own back', () => {
  const body = () => ({ torso: { material: 'enemy' }, head: { material: 'enemy' }, bar: null })
  const keeper = { ...body(), bar: { material: 'iron' } }
  const husk = body()
  const ctx = { THREE: { MeshBasicMaterial: class { constructor(values) { Object.assign(this, values) } dispose() {} } }, clock: 5, objects: { enemies: { keeper, husk } } }
  const flash = layer('11')
  const materials = (figure) => [figure.torso, figure.head, figure.bar].filter(Boolean).map((mesh) => mesh.material)
  flash.enter(ctx)
  flash.on({ name: 'swing-started' }, ctx)
  flash.on({ name: 'swing-missed' }, ctx)
  assert.equal(feelStats().flash, false, 'a miss flashes nothing')

  flash.on({ name: 'hit', targetId: 'keeper' }, ctx)
  assert.equal(new Set(materials(keeper)).size, 1)
  assert.equal(keeper.torso.material.color, FEEL.flashColour)
  assert.deepEqual(materials(husk), ['enemy', 'enemy'], 'on the target only')
  ctx.clock += FEEL.flash - 0.001
  flash.update(ctx)
  assert.equal(feelStats().flash, true)
  ctx.clock += 0.001
  flash.update(ctx)
  assert.deepEqual(materials(keeper), ['enemy', 'enemy', 'iron'])

  // One flash at a time; run-started and the layer's exit both put the materials back at once.
  flash.on({ name: 'hit', targetId: 'keeper' }, ctx)
  flash.on({ name: 'hit', targetId: 'husk' }, ctx)
  assert.deepEqual(materials(keeper), ['enemy', 'enemy', 'iron'])
  assert.equal(husk.head.material.color, FEEL.flashColour)
  flash.on({ name: 'run-started' }, ctx)
  assert.deepEqual(materials(husk), ['enemy', 'enemy'])
  flash.on({ name: 'hit', targetId: 'husk' }, ctx)
  flash.exit(ctx)
  assert.deepEqual(materials(husk), ['enemy', 'enemy'])
  assert.equal(feelStats().flash, false)

  // With the models of stage 4 on, the parts of the model flash in place of the volumes under it.
  husk.parts = [{ material: 'bones' }]
  flash.enter(ctx)
  flash.on({ name: 'hit', targetId: 'husk' }, ctx)
  assert.deepEqual([husk.parts[0].material.color, ...materials(husk)], [FEEL.flashColour, 'enemy', 'enemy'])
  flash.exit(ctx)
  assert.equal(husk.parts[0].material, 'bones')
})

test('sparks: a fixed pool, the same sparks from the same seed, away from the runner, never as far as the next husk', () => {
  const from = { x: 1, y: 1.35, z: -40 }
  const along = { x: 0, y: 0, z: -1 } // three.js looks down -z: this is along the road
  const fly = (seed) => {
    const pool = createSparks()
    pool.burst(from, along, FEEL.sparks.count, mulberry32(seed), 2)
    const frames = []
    let furthest = 0
    for (let tick = 1, live = 1; live; tick++) {
      assert.ok(tick < LIMIT)
      live = pool.update(STEP, 2 + tick * STEP)
      frames.push([...pool.positions.slice(0, live * 3)])
      for (let i = 0; i < live; i++) furthest = Math.max(furthest, from.z - pool.positions[i * 3 + 2])
    }
    return { pool, frames, furthest }
  }
  const a = fly(7)
  assert.equal(a.frames[0].length, FEEL.sparks.count * 3)
  assert.deepEqual(a.frames, fly(7).frames, 'the same seed throws the same sparks')
  assert.notDeepEqual(a.frames, fly(8).frames)
  assert.ok(a.frames[0].every((value, i) => i % 3 !== 2 || value < from.z - FEEL.sparks.speed[0] * STEP + 1e-4), 'every spark moves on along the road, faster than the runner')
  assert.ok(a.furthest > 1 && a.furthest < MIN_GAP, `the furthest spark flew ${a.furthest.toFixed(2)} m; the next husk is ${MIN_GAP} m on`)
  assert.ok(FEEL.sparks.speed[1] * FEEL.sparks.life[1] < MIN_GAP, 'and no draw of the generator could carry one that far')
  assert.ok(a.frames.length <= Math.ceil(FEEL.sparks.life[1] / STEP) + 1, 'they end by themselves')
  assert.equal(a.pool.live, 0)

  // The pool never grows: a burst into a full pool takes over the oldest sparks.
  const pool = createSparks()
  const positions = pool.positions
  for (let burst = 0; burst < 10; burst++) pool.burst(from, along, FEEL.sparks.count, mulberry32(burst), 0)
  assert.equal(pool.live, FEEL.sparks.pool)
  assert.equal(pool.update(STEP, STEP), FEEL.sparks.pool)
  assert.ok(pool.positions === positions && positions.length === FEEL.sparks.pool * 3)
  pool.clear()
  assert.deepEqual([pool.live, pool.update(STEP, 2 * STEP)], [0, 0], 'run-started drops them')

  // The layer:
  const { ctx, thrown } = drawnStage()
  const spark = layer('12')
  spark.enter(ctx)
  spark.on({ name: 'swing-started' }, ctx)
  spark.on({ name: 'swing-missed' }, ctx)
  assert.equal(feelStats().sparks, 0, 'a miss throws none')
  const hit = { name: 'hit', targetId: 'keeper', point: { distance: 30, offset: 0 }, direction: { distance: 1, offset: 0 } }
  spark.on(hit, ctx)
  assert.equal(feelStats().sparks, FEEL.sparks.count)
  spark.on({ name: 'run-started' }, ctx)
  assert.equal(feelStats().sparks, 0, 'run-started drops them')
  // A bolt has no body of its own to ask for a height, a shield has the keeper's.
  for (const event of [{ name: 'bolt-struck', boltId: 'bolt-1', point: hit.point }, { name: 'blocked', targetId: 'keeper', point: hit.point }]) {
    spark.on({ name: 'run-started' }, ctx)
    spark.on(event, ctx)
    assert.equal(feelStats().sparks, FEEL.sparks.count, event.name)
  }
  spark.on(hit, ctx)
  spark.exit(ctx)
  assert.equal(feelStats().sparks, 0)
  assert.ok(thrown[0].removed && thrown[0].geometry.disposed && thrown[0].material.disposed, 'the exit takes down what enter built')
})

test('arc: a fixed pool of tip positions, a curve from one step of a fast swing, gone after FEEL.arc.seconds', () => {
  const unit = (x, y, z) => [x, y, z].map((v) => v / Math.hypot(x, y, z))
  const back = { hand: [0.28, 1.05, 0.1], dir: unit(-0.2, 0.86, 0.47) } // drawn back over the shoulder
  const ahead = { hand: [0.28, 1.05, -1.1], dir: unit(0, 0.1, -1) } // at full extension along the road
  const length = 1.9
  const arc = createArc()
  arc.sweep(back, ahead, length, 3)
  const angle = Math.acos(back.dir.reduce((sum, v, i) => sum + v * ahead.dir[i], 0))
  assert.equal(arc.live, Math.ceil(angle / FEEL.arc.angle) + 1)
  assert.equal(arc.write(3), (arc.live - 1) * 6, 'two triangles between each pair of samples')

  // Each sample is two vertices, FEEL.arc.width apart across the road at the newest and narrower towards the start.
  const sample = (n) => { const v = [...arc.positions.slice(n * 6, n * 6 + 6)]; return { x: (v[0] + v[3]) / 2, y: v[1], z: v[2], width: v[3] - v[0] } }
  const last = sample(arc.live - 1)
  const tip = (p) => p.hand.map((h, i) => h + p.dir[i] * length)
  for (const [i, value] of [last.x, last.y, last.z].entries()) assert.ok(Math.abs(value - tip(ahead)[i]) < 1e-5)
  for (const [i, value] of [sample(0).x, sample(0).y, sample(0).z].entries()) assert.ok(Math.abs(value - tip(back)[i]) < 1e-5)
  assert.ok(Math.abs(last.width - FEEL.arc.width) < 1e-6)
  for (let n = 1; n < arc.live; n++) assert.ok(sample(n).width > sample(n - 1).width, 'the strip tapers to its start')
  const highest = Math.max(...Array.from({ length: arc.live }, (_, n) => sample(n).y))
  assert.ok(highest > Math.max(sample(0).y, last.y) + 0.1, 'the tip goes over the top: a curve, not the straight line between two poses')

  assert.equal(arc.write(3 + FEEL.arc.seconds), 0)
  assert.equal(arc.live, 0, 'every sample has ended')

  // The pool never grows, and clear drops it.
  const positions = arc.positions
  for (let n = 0; n < 20; n++) arc.sweep(n % 2 ? back : ahead, n % 2 ? ahead : back, length, 4)
  assert.equal(arc.live, FEEL.arc.samples)
  assert.ok(arc.write(4) <= arc.index.length)
  assert.ok(arc.positions === positions && positions.length === FEEL.arc.samples * 6 && arc.index.length === (FEEL.arc.samples - 1) * 6)
  assert.ok([...positions].every(Number.isFinite))
  arc.clear()
  assert.deepEqual([arc.live, arc.write(4)], [0, 0])

  // The layer: it draws once the windup is over, and run-started and its exit both drop the arc.
  const { ctx, thrown, swingTo } = drawnStage()
  const one = layer('10')
  one.enter(ctx)
  const swing = () => {
    one.on({ name: 'run-started' }, ctx)
    assert.equal(feelStats().arc, 0)
    one.on({ name: 'swing-started', swingId: 1, step: 1, windupSteps: 2 }, ctx)
    for (const step of [1, 2]) { swingTo(step); one.update(ctx); assert.equal(feelStats().arc, 0, 'not in the windup') }
    swingTo(3)
    one.update(ctx)
    assert.ok(feelStats().arc > 1)
  }
  swing()
  swing()
  one.exit(ctx)
  assert.equal(feelStats().arc, 0)
  assert.ok(thrown[0].removed && thrown[0].geometry.disposed && thrown[0].material.disposed, 'the exit takes down what enter built')
})

test('slash: a nearly level fan of light as far as the swing reaches, gone after FEEL.slash.seconds, from the staff in the warden\'s hands', () => {
  const pose = (angle, up = 0.6) => ({ hand: [0.1, 0.5, -0.3], dir: [Math.sin(angle), up, -Math.cos(angle)] })
  const slash = createSlash()
  const { positions } = slash
  slash.sweep(pose(-1.2), pose(0.4), 3)
  assert.equal(slash.live, Math.ceil(1.6 / FEEL.slash.angle) + 1)
  assert.equal(slash.write(3), (slash.live - 1) * 6, 'two triangles between each pair of samples')
  // Each sample is an inner and an outer point.
  for (let n = 0; n < slash.live; n++) {
    const [inner, outer] = [0, 3].map((side) => [0, 1, 2].map((i) => positions[n * 6 + side + i] - pose(0).hand[i]))
    assert.ok(Math.abs(Math.hypot(outer[0], outer[2]) - FEEL.slash.outer) < 1e-5 && Math.hypot(inner[0], inner[2]) <= FEEL.slash.outer + 1e-5)
    assert.ok(Math.abs(outer[1]) <= 0.12 * FEEL.slash.outer + 1e-5, 'nearly level, however the staff is held')
  }
  const width = (n) => FEEL.slash.outer - Math.hypot(positions[n * 6] - 0.1, positions[n * 6 + 2] + 0.3)
  assert.ok(width(slash.live - 1) < 1e-5 && width(slash.live - 8) > 1, 'the leading end runs out to a point')
  // The way round is the short one, also across the direction behind the runner.
  slash.clear()
  slash.sweep(pose(Math.PI - 0.2), pose(-Math.PI + 0.2), 3)
  assert.ok(slash.live <= 0.4 / FEEL.slash.angle + 2, `${slash.live} samples for a turn of 0.4`)
  assert.deepEqual([slash.write(3 + FEEL.slash.seconds), slash.live], [0, 0], 'every sample has ended')

  // The pool never grows.
  for (let n = 0; n < 20; n++) slash.sweep(pose(n), pose(n + 1), 4)
  assert.equal(slash.live, FEEL.slash.samples)
  assert.ok(slash.write(4) <= slash.index.length && slash.positions === positions && positions.length === FEEL.slash.samples * 6)
  assert.ok([...positions, ...slash.colours].every(Number.isFinite))

  // The layer draws it in place of the arc when stage 4 says where the real staff is.
  const { ctx, thrown } = drawnStage()
  ctx.objects.readStaff = (into) => Object.assign(into, pose(ctx.state.step / 3))
  const one = layer('10')
  one.enter(ctx)
  assert.ok(thrown[0].geometry.attributes.color)
  one.on({ name: 'run-started' }, ctx)
  one.on({ name: 'swing-started', swingId: 1, step: 1, windupSteps: 2 }, ctx)
  const live = []
  for (let step = 1; step <= 12; step++) { Object.assign(ctx.state, { step, swing: { id: 1 } }); one.update(ctx); live.push(feelStats().arc) }
  assert.deepEqual(live.slice(0, 2), [0, 0], 'not in the windup')
  assert.ok(live[2] > 1 && live[4] > live[2], 'it grows as the staff goes round')
  assert.equal(live.at(-1), live.at(-2), 'and it is not drawn on to the end of the recovery')
  one.on({ name: 'run-started' }, ctx)
  assert.equal(feelStats().arc, 0)
  one.exit(ctx)
  assert.ok(thrown[0].removed && thrown[0].geometry.disposed)
})

test('pieces that land: each bounce is lower than the one before, none goes under the floor, and the colour carries what is left of the time', () => {
  const chest = { x: 1, y: 1.85, z: -40 }
  const along = { x: 0, y: 0, z: -1 }
  const life = 3 // longer than a bone has, so that it comes to rest
  const one = createSparks({ ...FEEL.bones, life: [life, life] })
  one.burst(chest, along, 1, mulberry32(3), 0)
  const [heights, places] = [[], []]
  for (let tick = 1; one.update(STEP, tick * STEP); tick++) {
    assert.ok(tick < LIMIT)
    heights.push(one.positions[1])
    places.push(one.positions[2])
    assert.deepEqual([...one.colours.slice(0, 3)], [1, 1, 1], 'the colour itself stays white')
    assert.ok(Math.abs(one.colours[3] - (1 - (tick * STEP) / life)) < 1e-6, 'the fourth number runs from 1 to 0 with its time')
  }
  const floor = Math.fround(FEEL.bones.floor)
  assert.equal(Math.min(...heights), floor)
  // The highest point between one landing and the next.
  const landings = heights.flatMap((y, i) => (y === floor ? [i] : []))
  const tops = landings.slice(1).map((end, i) => Math.max(...heights.slice(landings[i], end + 1))).filter((top) => top > floor + 0.02)
  assert.ok(tops.length >= 2 && tops[0] < Math.max(...heights), 'it jumps up again, more than once')
  assert.ok(tops.every((top, i) => !i || top < tops[i - 1]), `each time lower: ${tops.map((top) => top.toFixed(2))}`)
  assert.ok(heights.at(-1) < floor + 0.01 && Math.abs(places.at(-1) - places.at(-2)) < 1e-3, 'and it lies still')

  // The real bones, from every seed: none is ever under the floor.
  for (let seed = 0; seed < 20; seed++) {
    const bones = createSparks(FEEL.bones)
    bones.burst(chest, along, FEEL.bones.last, mulberry32(seed), 0)
    for (let tick = 1, live = 1; live; tick++) {
      assert.ok(tick <= FEEL.bones.life[1] / STEP + 2, 'they end by themselves')
      live = bones.update(STEP, tick * STEP)
      for (let i = 0; i < live; i++) assert.ok(bones.positions[i * 3 + 1] >= floor)
    }
  }

  // The live pieces are packed at the front: what a piece has left, and which one it is, move with it.
  const two = createSparks({ ...FEEL.bones, life: [1, 1] })
  two.burst(chest, along, 1, mulberry32(1), 0)
  two.burst(chest, along, 1, mulberry32(1), 0.5)
  assert.equal(two.update(STEP, 0.75), 2)
  assert.deepEqual([...two.slots.slice(0, 2), two.colours[3], two.colours[7]], [0, 1, 0.25, 0.75])
  assert.equal(two.update(STEP, 1), 1)
  assert.deepEqual([two.slots[0], two.colours[3]], [1, 0.5])
})

test('a bone comes to lie on the road and not in it', () => {
  assert.ok(FEEL.bones.floor >= ROAD, `the floor of the bones is at ${FEEL.bones.floor} m, the road at ${ROAD} m`)
})

test('dust: a puff at each footfall, where a buried husk comes up, at a dodge, a fall and a blow taken, and none for a swing', () => {
  assert.match(readFileSync(new URL('../src/scene.js', import.meta.url), 'utf8'), new RegExp(`ROAD_HEIGHT = ${ROAD}\\b`))
  const { ctx, thrown } = drawnStage()
  const dust = layer('dust')
  dust.enter(ctx)
  // What one event throws into an empty pool.
  const puffs = (event) => { dust.on({ name: 'run-started' }, ctx); dust.on(event, ctx); return feelStats().dust }
  const { foot, rise, fall } = FEEL.dust
  const woke = (enemyId) => puffs({ name: 'enemy-woke', enemyId })
  assert.deepEqual([woke('husk-1'), woke('husk-2'), woke('husk-4')], [0, rise, 0], 'husk 1 lies on the road, husk 2 digs its way out of it, husk 4 got up before the run began')
  assert.equal(puffs({ name: 'enemy-dodged', enemyId: 'stalker-1' }), foot * 3)
  const hit = { name: 'hit', targetId: 'husk-1' }
  assert.deepEqual([puffs({ ...hit, felled: true }), puffs({ ...hit, felled: false })], [fall, 0], 'only a body that falls')
  assert.deepEqual(['hurt', 'run-failed', 'swing-started', 'swing-missed', 'bolt-loosed', 'bolt-struck', 'checkpoint'].map((name) => puffs({ name })), [rise, rise, 0, 0, 0, 0, 0])

  // The feet: two puffs a stride, none for a runner who stands or whose run has ended.
  dust.on({ name: 'run-started' }, ctx)
  const at = (distance, phase = 'running') => { Object.assign(ctx.state, { phase }).runner.distance = distance; dust.update(ctx, STEP); return feelStats().dust }
  assert.deepEqual([at(7), at(7), at(7 + STRIDE / 2), at(7 + STRIDE / 2), at(7 + STRIDE), at(7 + 2 * STRIDE, 'failed')], [0, 0, foot, foot, 2 * foot, 2 * foot])
  const points = thrown[0]
  assert.equal(points.geometry.drawn, 2 * foot, 'what is live is what is drawn')
  // The highest a puff can be after two ticks.
  for (let i = 0; i < 2 * foot; i++) assert.ok(points.geometry.attributes.position.array[i * 3 + 1] < ROAD + 0.12 + 3 * FEEL.dust.lift * STEP, 'from the ground')

  for (let i = 0; i < 20; i++) dust.on({ name: 'hurt' }, ctx)
  assert.equal(feelStats().dust, FEEL.dust.pool, 'the pool never grows')
  dust.exit(ctx)
  assert.equal(feelStats().dust, 0)
  assert.ok(points.removed && points.geometry.disposed && points.material.disposed, 'the exit takes down what enter built')
})

test('bones: off a felled enemy alone, more of them off the keeper, one batch of the pack\'s own model', () => {
  const { ctx, thrown, bone } = drawnStage()
  const bones = layer('bones')
  bones.enter(ctx)
  const thrownBy = (event) => { bones.on({ name: 'run-started' }, ctx); bones.on({ targetId: 'keeper', point: { distance: 30, offset: 0 }, ...event }, ctx); return feelStats().bones }
  const hit = (targetKind, hpLeft) => ({ name: 'hit', targetKind, hpLeft, felled: hpLeft === 0 })
  assert.deepEqual([hit('husk', 0), hit('keeper', 1), hit('keeper', 0), { name: 'blocked' }, { name: 'bolt-struck' }, { name: 'swing-missed' }].map(thrownBy), [FEEL.bones.count, 0, FEEL.bones.last, 0, 0, 0])

  thrownBy(hit('keeper', 0))
  const [batch] = thrown
  ctx.clock += STEP
  bones.update(ctx, STEP)
  assert.equal(batch.count, FEEL.bones.last)
  assert.ok(batch.geometry === bone.geometry && batch.size === FEEL.bones.pool && batch.set.length === FEEL.bones.last)
  assert.ok(batch.set.every((size) => size === FEEL.bones.size), 'a bone is whole until the end of its time')
  let ticks = 0
  for (; batch.count; ticks++) { assert.ok(ticks < LIMIT); ctx.clock += STEP; bones.update(ctx, STEP) }
  assert.ok(Math.min(...batch.set) < FEEL.bones.size / 4, 'then it shrinks away')
  assert.ok(ticks <= FEEL.bones.life[1] / STEP + 2)

  thrownBy(hit('husk', 0))
  bones.exit(ctx)
  assert.equal(feelStats().bones, 0)
  assert.ok(batch.removed && batch.disposed && !bone.geometry.disposed && !bone.material.disposed, 'the batch goes, the model of the pack stays')

  // Without the pack there is no bone to throw, and a hit throws none.
  bones.enter({ ...ctx, assets: null })
  bones.on({ ...hit('husk', 0), targetId: 'keeper', point: { distance: 30, offset: 0 } }, ctx)
  assert.equal(feelStats().bones, 0)
  bones.exit(ctx)
})

test('the way back to the title drops what a new run drops: every effect, and the camera is where it was', () => {
  const visual = layers.slice(0, layers.indexOf(layer('hit-stop')) + 1)
  for (const name of ['run-started', 'run-left']) {
    const { ctx, swingTo } = drawnStage()
    const each = (method, ...args) => { for (const one of visual) one[method]?.(...args) }
    each('enter', ctx)
    each('on', { name: 'swing-started', swingId: 1, step: 1, windupSteps: 2 }, ctx)
    for (const step of [1, 2, 3]) { swingTo(step); each('update', ctx, STEP) }
    each('on', { name: 'hit', targetId: 'keeper', targetKind: 'keeper', hpLeft: 0, felled: true, point: { distance: 30, offset: 0 } }, ctx)
    each('update', ctx, STEP)
    assert.deepEqual(Object.entries(feelStats()).filter(([, held]) => !held), [], 'every effect is on')
    assert.notDeepEqual(offsetOf(ctx), [0, 0, 0])
    each('on', { name }, ctx)
    assert.deepEqual(feelStats(), NOTHING, name)
    assert.deepEqual(offsetOf(ctx), [0, 0, 0], name)
    each('exit', ctx)
  }
})

// As much of three.js as the layers that draw use.
function standIn() {
  class Geometry { attributes = {}; setAttribute(name, value) { this.attributes[name] = value } setIndex() {} setDrawRange(from, count) { this.drawn = count } dispose() { this.disposed = true } }
  class Material { constructor(values) { Object.assign(this, values) } dispose() { this.disposed = true } }
  class Drawn { constructor(geometry, material) { Object.assign(this, { geometry, material }) } removeFromParent() { this.removed = true } }
  // Of the place, the turn and the size a bone is drawn with, the size is kept.
  class InstancedMesh extends Drawn { constructor(geometry, material, size) { super(geometry, material); Object.assign(this, { size, instanceMatrix: {}, set: [] }) } setMatrixAt(i, matrix) { this.set[i] = matrix.scale } dispose() { this.disposed = true } }
  class Vector3 {
    set(x, y, z) { return Object.assign(this, { x, y, z }) }
    setScalar(v) { return this.set(v, v, v) }
    fromArray(list, i) { return this.set(list[i], list[i + 1], list[i + 2]) }
    sub(v) { return this.set(this.x - v.x, this.y - v.y, this.z - v.z) }
    normalize() { const l = Math.hypot(this.x, this.y, this.z); return this.set(this.x / l, this.y / l, this.z / l) }
  }
  // The one picture a layer draws here, the spot of a spark, goes through a canvas (src/visual/textures.js).
  globalThis.document ??= { createElement: () => ({ getContext: () => ({ putImageData() {} }) }) }
  globalThis.ImageData ??= class {}
  class CanvasTexture { repeat = { set() {} }; dispose() {} }
  return {
    BufferGeometry: Geometry, BufferAttribute: class { constructor(array) { this.array = array } }, MeshBasicMaterial: Material, PointsMaterial: Material, CanvasTexture, Mesh: Drawn, Points: Drawn, InstancedMesh, Vector3,
    Matrix4: class { compose(at, turn, size) { this.scale = size.x; return this } }, Quaternion: class { setFromEuler() { return this } }, Euler: class { set() { return this } },
  }
}
// A moment of a run for the layers that draw. `thrown` holds what they add to the scene and to the runner.
function drawnStage() {
  const thrown = []
  const add = (object) => thrown.push(object)
  const THREE = standIn()
  const bone = { isMesh: true, geometry: new THREE.BufferGeometry(), material: new THREE.MeshBasicMaterial() }
  const staff = { position: { x: 0.28, y: 1.05, z: 0 }, matrix: { elements: Array(16).fill(0) }, updateMatrix() {}, children: [{ position: { y: 0.7 }, geometry: { parameters: { height: 2.4 } } }] }
  const enemy = (id, wokeAt) => ({ id, kind: id.split('-')[0], distance: 30, offset: 0, wokeAt })
  const state = { step: 0, swing: null, phase: 'running', runner: { distance: 0, offset: 0 }, enemies: [enemy('husk-1', 9), enemy('husk-2', 9), enemy('husk-4', -9), enemy('stalker-1', 9), enemy('keeper', 9)] }
  const ctx = {
    THREE, state, view: state, clock: 0, random: mulberry32(1), roadHeight: ROAD, options: { shake: true }, cameraOffset: vector(),
    scene: { add }, assets: { props: { bone_A: { traverse(visit) { visit({}); visit(bone) } } } },
    objects: { runner: { add }, staff, enemies: { keeper: { contactHeight: 1.85, torso: {}, head: {}, bar: null } } },
    worldPosition: (distance, offset, target) => target.set(offset, 0, -distance),
    freeze() {}, slow() {},
  }
  // Puts the run at a step of swing 1 with the staff turned by half a radian a step.
  const swingTo = (step) => { Object.assign(ctx.state, { step, swing: { id: 1 } }); staff.matrix.elements[5] = Math.cos(step / 2); staff.matrix.elements[6] = -Math.sin(step / 2) }
  return { thrown, ctx, swingTo, bone }
}
