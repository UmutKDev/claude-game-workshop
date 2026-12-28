// The rules of the slice, run in node against the same game.js the browser loads: node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STEP, CHANNELS, HALF_WIDTH, PLAYER_HALF, SPEED, START_Z, mulberry32, reset, update, snapshot } from '../src/game.js'
import { runSelftest } from '../src/selftest.js'

// A game plus the input object it reads. hold() replaces what is held; tap() presses for one tick.
function game(seed = 1) {
  const g = {
    state: reset(seed),
    input: Object.fromEntries(CHANNELS.map((c) => [c, false])),
    tick(ticks = 1) { for (let i = 0; i < ticks; i++) g.state = update(g.state, g.input, STEP); return g },
    hold(...channels) { for (const c of CHANNELS) g.input[c] = channels.includes(c); return g },
    tap(channel) { g.input[channel] = true; g.tick(); g.input[channel] = false; return g.tick() },
    // Puts the box a little short of a target, so the next ticks of "up" reach it through the real rules.
    placeBefore(target) { Object.assign(g.state.player, { x: target.x, z: target.z - 2, vx: 0, vz: 0 }); return g },
  }
  return g
}

test('the generator is pinned: seed 1 starts with the same numbers on every machine', () => {
  const rand = mulberry32(1)
  assert.deepEqual([rand(), rand(), rand()], [0.6270739405881613, 0.002735721180215478, 0.5274470399599522])
})

test('the same seed and the same input give the same run; another seed gives another level', () => {
  const run = (seed) => snapshot(game(seed).tap('start').hold('up', 'right').tick(40).hold('left').tick(25).state)
  assert.deepEqual(run(7), run(7))
  assert.notDeepEqual(reset(7).obstacles, reset(8).obstacles)
  assert.deepEqual(reset(7), reset(7))
})

test('nothing moves and no time passes before start', () => {
  const g = game().hold('up', 'left').tick(60)
  assert.equal(g.state.phase, 'ready')
  assert.deepEqual(g.state.player, { x: 0, z: START_Z, vx: 0, vz: 0 })
  assert.equal(g.state.time, 0)
})

test('movement: a diagonal is not faster, and the strip edge stops the box', () => {
  const g = game().tap('start').hold('up', 'right').tick(20)
  assert.ok(Math.hypot(g.state.player.vx, g.state.player.vz) <= SPEED + 1e-9)
  g.hold('left').tick(300)
  assert.equal(g.state.player.x, -(HALF_WIDTH - PLAYER_HALF))
  assert.equal(g.state.player.vx, 0)
})

test('fail: touching an obstacle ends the run and freezes time and position', () => {
  const g = game().tap('start')
  g.placeBefore(g.state.obstacles[0]).hold('up').tick(60)
  assert.equal(g.state.phase, 'failed')
  const { time, player } = snapshot(g.state)
  g.hold('up', 'left').tick(60)
  assert.equal(g.state.time, time)
  assert.deepEqual(snapshot(g.state).player, player)
  assert.equal(g.tap('start').state.phase, 'failed', 'start does not resume a failed run')
})

test('win: every marker collected once ends the run and stops the timer', () => {
  const g = game().tap('start')
  for (const marker of g.state.markers) {
    assert.equal(g.state.phase, 'playing')
    g.placeBefore(marker).hold('up').tick(25)
    assert.equal(marker.taken, true)
  }
  assert.equal(g.state.phase, 'won')
  assert.equal(g.state.score, g.state.markers.length, 'staying on a marker for many ticks counts it once')
  const { time } = g.state
  assert.equal(g.tick(30).state.time, time)
})

test('restart leaves nothing behind: score, timer, velocity, held input and collected markers', () => {
  const g = game(3).tap('start')
  g.placeBefore(g.state.markers[0]).hold('up').tick(20)
  const old = g.state
  assert.ok(old.score === 1 && old.time > 0 && old.player.vz > 0 && old.held === 'up')
  g.hold().tap('restart')
  assert.notEqual(g.state, old, 'restart returns a new object, the old one is discarded')
  assert.deepEqual(g.state, reset(3))
})

test('restart works from every phase', () => {
  const failed = game().tap('start')
  failed.placeBefore(failed.state.obstacles[0]).hold('up').tick(60)
  assert.equal(failed.state.phase, 'failed')
  for (const g of [game(), game().tap('start').hold('up').tick(10), failed]) {
    assert.deepEqual(g.hold().tap('restart').state, reset(1))
  }
})

test('input held across a restart is ignored until it is released and pressed again', () => {
  const g = game().tap('start').hold('up', 'start').tick(10)
  g.input.restart = true
  g.tick()
  g.input.restart = false
  g.tick(30)
  assert.equal(g.state.phase, 'ready', 'a held start key does not start the new run')
  g.hold('up').tick().tap('start').tick(30)
  assert.equal(g.state.phase, 'playing')
  assert.equal(g.state.held, '')
  assert.equal(g.state.player.z, START_Z, 'the direction held since before the restart does not move the box')
  g.hold().tick().hold('up').tick(30)
  assert.equal(g.state.held, 'up')
  assert.ok(g.state.player.z > START_Z)
})

test('a key pressed right after a restart counts at once', () => {
  const g = game().tap('start').tap('restart').tap('start').hold('up').tick(5)
  assert.ok(g.state.player.z > START_Z)
})

test('a snapshot is a detached copy', () => {
  const g = game()
  const s = snapshot(g.state)
  s.score = 99
  s.markers[0].taken = true
  assert.equal(g.state.score, 0)
  assert.equal(g.state.markers[0].taken, false)
  assert.equal('live' in s, false)
})

test('the scripted self-test (start, fail, restart, win) passes on 200 seeds', () => {
  for (let seed = 0; seed < 200; seed++) {
    const g = game(seed)
    const result = runSelftest({ input: g.input, tick: () => g.tick(), read: () => snapshot(g.state) })
    assert.equal(result.ok, true, `seed ${seed}: ${JSON.stringify(result.steps.at(-1))}`)
    assert.equal(result.steps.length, 8)
    assert.deepEqual(g.state, reset(seed), 'the self-test leaves a fresh game behind')
    assert.ok(Object.values(g.input).every((v) => v === false), 'and no input held')
  }
})

test('the self-test reports a broken restart instead of passing', () => {
  const g = game()
  let leaked = 0
  const read = () => ({ ...snapshot(g.state), score: g.state.score + leaked })
  const tick = () => { if (g.input.restart) leaked = 1; g.tick() }
  const result = runSelftest({ input: g.input, tick, read })
  assert.equal(result.ok, false)
  assert.equal(result.steps.at(-1).name, 'restart gives back exactly the fresh state')
})
