// Stage 5 in node: the real layers of src/stages/5-feel.js on a real run of run.js, with a ctx of
// plain objects in place of the page. Synthetic: presses are calls and ticks are numbers. The
// layers that draw (arc, flash, sparks) build nothing in stage5(), which has no three.js: they are
// checked on a stand-in for it and through their pure pools, and on the screen in a browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { STEP, tuning, strikeable, isFinalBlow as theOnePredicate } from '../src/state.js'
import { MIN_GAP, createRoute, mulberry32 } from '../src/route.js'
import { createRun, createRecord } from '../src/run.js'
import { demoPresses, digest, playList } from '../src/demo.js'
import { layers, isFinalBlow, feelStats } from '../src/stages/5-feel.js'
import { FEEL } from '../src/feel/values.js'
import { createArc } from '../src/feel/arc.js'
import { createSparks } from '../src/feel/sparks.js'

const route = createRoute()
// One keeper on a straight, empty road: the runner is within reach of it from step 270 on.
const keeperRoad = { seed: 5, length: 270, keeperPost: 24, laneOffset: 2, centre: [], enemies: [{ id: 'keeper', kind: 'keeper', distance: 30, offset: 0 }], blocks: [] }
const emptyRoad = { ...keeperRoad, enemies: [] }
// A swing of one step: it starts, can strike and is over in the step of its press.
const quick = { ...tuning, swingWindup: 0, swingActive: 1, swingRecovery: 0 }
const byStep = (events) => events.map(({ run, ...event }) => JSON.stringify(event))
const steps = (run, name) => run.log.events.filter((e) => e.name === name).map((e) => e.step)
const layer = (id) => layers.find((l) => l.id === id)
const vector = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); return this }, clone() { return vector() } })

// Enters every stage 5 layer on a run, as stages.js does: events reach the layers before the next
// step, and update runs once a tick after the run. `asks` lists what the layers asked of time.
function stage5(run, { shake = true } = {}) {
  const asks = []
  const ctx = {
    options: { shake }, tuning,
    get state() { return run.record.state },
    get clock() { return run.record.clock },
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
    steps(n) { let ticks = 0; for (const end = run.record.state.step + n; run.record.state.step < end && run.record.state.phase === 'running'; ticks++) game.tick(); return ticks },
    untilReach() { while (!strikeable(run.record.state)) game.tick(); return game },
    exit() { for (const one of [...layers].reverse()) one.exit(ctx) },
  }
  return game
}
function started(road, values = tuning, options) {
  const run = createRun(road, values)
  const game = stage5(run, options)
  run.restart('test')
  game.tick(0)
  return game
}
// A run with no stage 5, ticked the same way.
function plain(road, values = tuning) {
  const run = createRun(road, values)
  run.restart('test')
  run.tick(0)
  return { run, tick: (seconds = STEP) => run.tick(seconds), untilReach() { while (!strikeable(run.record.state)) run.tick(STEP); return this } }
}
function playDemo(game) {
  playList(game.run, demoPresses(route, tuning))
  game.run.restart('test')
  let ticks = 0
  do { game.tick(STEP); ticks++ } while (game.run.record.state.phase === 'running' && ticks < 20000)
  return ticks
}

test('stage 5 reads no clock and no Math.random, imports no three.js and never sets a time scale itself', () => {
  for (const file of ['stages/5-feel.js', 'feel/values.js', 'feel/arc.js', 'feel/sparks.js', 'audio.js']) {
    const source = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    assert.ok(source.length > 100, `${file} was read`)
    for (const [what, pattern] of [['Math.random', /Math\s*\.\s*random/], ['the wall clock', /\bDate\b|\bperformance\b|requestAnimationFrame|setTimeout|setInterval/], ['three.js as an import', /from\s+['"]three/], ['a time scale of its own', /timeScale/]]) {
      assert.equal(pattern.exec(source)?.[0], undefined, `${file} uses ${what}`)
    }
  }
})

test('the stage 5 values end by themselves and keep the limits of design/art-bible.md', () => {
  for (const seconds of [...Object.values(FEEL.hitStop), FEEL.slow.seconds, FEEL.flash, FEEL.arc.seconds, FEEL.shake.seconds, ...FEEL.sparks.life]) assert.ok(seconds > 0 && seconds < 1, `${seconds} s`)
  assert.ok(FEEL.slow.scale > 0 && FEEL.slow.scale < 1, 'slow motion moves: a scale of 0 would be a second freeze')
  assert.ok(FEEL.flash < tuning.knockbackTime * STEP, 'row 11: the flash is shorter than the knockback')
  assert.ok(FEEL.arc.seconds < tuning.swingRecovery * STEP, 'row 10: the arc is gone before the recovery ends')
  assert.ok(FEEL.sparks.speed[0] > tuning.runSpeed, 'row 12: the slowest spark still flies away from the runner')
  assert.ok(FEEL.sparks.count <= FEEL.sparks.pool)
})

test('hit stop and slow motion: the real layers leave the demo\'s events by step unchanged and only add ticks', () => {
  const bare = { run: createRun(route), tick(seconds) { return this.run.tick(seconds) } }
  const bareTicks = playDemo(bare)
  const game = stage5(createRun(route))
  const ticks = playDemo(game)
  assert.equal(digest(game.run.log.events), digest(bare.run.log.events), 'the same digest with stage 5 on and off')
  assert.deepEqual(byStep(game.run.log.events), byStep(bare.run.log.events))
  assert.equal(game.run.log.events.at(-1).name, 'run-won')

  // Every hit asked for one freeze, by what was struck, and only the final blow for the slow motion.
  const hits = game.run.log.events.filter((e) => e.name === 'hit')
  assert.equal(hits.length, 12)
  assert.deepEqual(game.asks.filter((a) => a[0] === 'freeze').map((a) => a[1]), hits.map((e) => FEEL.hitStop[e.targetKind === 'keeper' && e.felled ? 'final' : e.targetKind]))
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
  const before = started(keeperRoad, quick).untilReach()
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
  const during = started(keeperRoad, quick).untilReach()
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
  const after = started(keeperRoad, quick).untilReach()
  after.run.press('test')
  after.steps(2)
  after.run.press('test')
  after.steps(30)
  assert.deepEqual(steps(after.run, 'swing-started'), [hitStep, hitStep + 2])
  after.exit()
})

test('with the start values the buffer decides, not the freeze: a press in a hit stop plays as the same press with no freeze', () => {
  const frozen = started(keeperRoad).untilReach()
  frozen.run.press('test')
  while (!steps(frozen.run, 'hit').length) frozen.tick()
  const hitStep = frozen.run.record.state.step
  assert.equal(frozen.tick(), 0)
  frozen.run.press('test')
  frozen.steps(60)

  const bare = plain(keeperRoad).untilReach()
  bare.run.press('test')
  while (bare.run.record.state.step < hitStep) bare.tick()
  bare.run.press('test')
  while (bare.run.record.state.step < hitStep + 60) bare.tick()

  assert.deepEqual(byStep(frozen.run.log.events), byStep(bare.run.log.events))
  // The striking swing still has its recovery to run, longer than the buffer window: the press lapses in both.
  assert.ok(tuning.swingRecovery > tuning.bufferWindow)
  assert.equal(steps(frozen.run, 'swing-started').length, 1)
  frozen.exit()
})

test('the slow motion has one end condition: the hit that takes the keeper\'s last hit point', () => {
  const hit = (targetKind, hpLeft) => ({ name: 'hit', targetKind, hpLeft, felled: hpLeft === 0 })
  assert.equal(isFinalBlow, theOnePredicate, 'stage 5 hands on the predicate of src/state.js and keeps no copy')
  assert.equal(isFinalBlow(hit('keeper', 0)), true)
  assert.equal(isFinalBlow(hit('keeper', 1)), false)
  assert.equal(isFinalBlow(hit('keeper', 2)), false)
  assert.equal(isFinalBlow(hit('husk', 0)), false, 'a husk falls to every hit: that is no final blow')
  assert.equal(isFinalBlow({ name: 'swing-missed' }), false)
  assert.equal(isFinalBlow({ name: 'run-won', targetKind: 'keeper', felled: true }), false, 'only a hit is a blow')

  // Three exchanges with the keeper: no slow motion on the first two, then stop, slow motion, full speed.
  const game = started(keeperRoad)
  for (let blow = 1; blow <= 3; blow++) {
    game.untilReach()
    game.run.press('test')
    while (steps(game.run, 'hit').length < blow) game.tick()
    if (blow < 3) assert.equal(game.asks.some((a) => a[0] === 'slow'), false, `blow ${blow} is a normal hit`)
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
  for (let blow = 1; blow <= 3; blow++) {
    game.untilReach()
    game.run.press('test')
    while (steps(game.run, 'hit').length < blow) game.tick()
  }
  while (game.run.timeScale !== FEEL.slow.scale) game.tick() // the final blow's hit stop is over
  const step = game.run.record.state.step
  game.run.press('test')
  assert.ok(game.steps(1) > 1, 'steps come slower than ticks in the slow motion')
  game.steps(30)
  assert.deepEqual(steps(game.run, 'swing-started').slice(3), [step + 1])
  assert.equal(game.run.timeScale, 1)
  game.exit()
})

test('a restart during the hit stop or the slow motion gives a fresh run at full speed, and leaving the layer clears both', () => {
  const fresh = JSON.stringify(createRecord(keeperRoad, tuning))
  const finalBlow = () => {
    const game = started(keeperRoad)
    for (let blow = 1; blow <= 3; blow++) {
      game.untilReach()
      game.run.press('test')
      while (steps(game.run, 'hit').length < blow) game.tick()
    }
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
    assert.deepEqual(feelStats(), { arc: 0, sparks: 0, flash: false, shake: false, asked: false }, 'run-started drops what the layers held')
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
  assert.deepEqual(game.asks, [])
  assert.deepEqual([game.ctx.cameraOffset.x, game.ctx.cameraOffset.y, game.ctx.cameraOffset.z], [0, 0, 0])
  assert.deepEqual([feelStats().shake, feelStats().asked], [false, false]) // the flash and the sparks: their own tests below
  game.exit()
})

test('camera shake: it starts on the hit, stays small, ends at zero, and with shake off the offset stays zero and nothing else changes', () => {
  const offsets = (shake) => {
    const game = started(keeperRoad, tuning, { shake }).untilReach()
    game.run.press('test')
    while (!steps(game.run, 'hit').length) game.tick()
    const seen = []
    for (let i = 0; i < 30; i++) { seen.push([game.ctx.cameraOffset.x, game.ctx.cameraOffset.y, game.ctx.cameraOffset.z]); game.tick() }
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
  const game = started(keeperRoad).untilReach()
  game.run.press('test')
  while (!steps(game.run, 'hit').length) game.tick()
  assert.notEqual(game.ctx.cameraOffset.y, 0)
  game.exit()
  assert.deepEqual([game.ctx.cameraOffset.x, game.ctx.cameraOffset.y, game.ctx.cameraOffset.z], [0, 0, 0])
})

test('flash: the struck body alone takes the accent material for FEEL.flash seconds, then gets its own back', () => {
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
  assert.equal(keeper.torso.material.color, FEEL.accent)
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
  assert.equal(husk.head.material.color, FEEL.accent)
  flash.on({ name: 'run-started' }, ctx)
  assert.deepEqual(materials(husk), ['enemy', 'enemy'])
  flash.on({ name: 'hit', targetId: 'husk' }, ctx)
  flash.exit(ctx)
  assert.deepEqual(materials(husk), ['enemy', 'enemy'])
  assert.equal(feelStats().flash, false)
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
  const { ctx, thrown } = sparkStage()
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
  const { ctx, thrown, swingTo } = arcStage()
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

// As much of three.js as the arc and the spark layers use. `thrown` holds what they add to the scene.
function standIn() {
  class Geometry { attributes = {}; setAttribute(name, value) { this.attributes[name] = value } setIndex() {} setDrawRange() {} dispose() { this.disposed = true } }
  class Material { dispose() { this.disposed = true } }
  class Drawn { constructor(geometry, material) { Object.assign(this, { geometry, material }) } removeFromParent() { this.removed = true } }
  class Vector3 {
    set(x, y, z) { return Object.assign(this, { x, y, z }) }
    sub(v) { return this.set(this.x - v.x, this.y - v.y, this.z - v.z) }
    normalize() { const l = Math.hypot(this.x, this.y, this.z); return this.set(this.x / l, this.y / l, this.z / l) }
  }
  return { BufferGeometry: Geometry, BufferAttribute: class {}, MeshBasicMaterial: Material, PointsMaterial: Material, Mesh: Drawn, Points: Drawn, Vector3 }
}
function sparkStage() {
  const thrown = []
  return { thrown, ctx: { THREE: standIn(), clock: 0, random: mulberry32(1), scene: { add: (object) => thrown.push(object) }, objects: { enemies: { keeper: { contactHeight: 1.85 } } }, worldPosition: (distance, offset, target) => target.set(offset, 0, -distance) } }
}
function arcStage() {
  const thrown = []
  const staff = { position: { x: 0.28, y: 1.05, z: 0 }, matrix: { elements: Array(16).fill(0) }, updateMatrix() {}, children: [{ position: { y: 0.7 }, geometry: { parameters: { height: 2.4 } } }] }
  const ctx = { THREE: standIn(), clock: 0, state: { step: 0, swing: null }, objects: { runner: { add: (object) => thrown.push(object) }, staff } }
  // Puts the run at a step of swing 1 with the staff turned by half a radian a step.
  const swingTo = (step) => { Object.assign(ctx.state, { step, swing: { id: 1 } }); staff.matrix.elements[5] = Math.cos(step / 2); staff.matrix.elements[6] = -Math.sin(step / 2) }
  return { thrown, ctx, swingTo }
}
