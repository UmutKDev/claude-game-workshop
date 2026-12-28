// These tests are the melee hit table from the source notes, written as assertions
// (all rows except knockback beside a wall, which needs an engine's physics).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HitLedger, TimeScale, InputBuffer, framesFor } from './hit-kit.mjs'

const FRAME = 1000 / 60

test('one swing that overlaps the target for several frames deals damage once', () => {
  const ledger = new HitLedger()
  let hp = 100
  const sounds = []
  ledger.onHit((e) => { hp -= e.damage })
  ledger.onHit((e) => sounds.push(e.point))
  const swing = ledger.beginAttack()
  for (let frame = 0; frame < 6; frame++) ledger.contact(swing, 'knight', { damage: 10, point: [1, 2, 0] })
  ledger.endAttack(swing)
  assert.equal(hp, 90)
  assert.equal(sounds.length, 1, 'the contact sound plays once, from the same event as the damage')
})

test('two separate swings deal damage twice', () => {
  const ledger = new HitLedger()
  let hits = 0
  ledger.onHit(() => hits++)
  for (let i = 0; i < 2; i++) {
    const swing = ledger.beginAttack()
    ledger.contact(swing, 'knight')
    ledger.contact(swing, 'knight')
    ledger.endAttack(swing)
  }
  assert.equal(hits, 2)
})

test('a miss produces no hit event, so no contact sound and no damage', () => {
  const ledger = new HitLedger()
  let hits = 0
  ledger.onHit(() => hits++)
  ledger.endAttack(ledger.beginAttack())
  assert.equal(hits, 0)
})

test('one swing can hit two different targets once each', () => {
  const ledger = new HitLedger()
  const hit = []
  ledger.onHit((e) => hit.push(e.targetId))
  const swing = ledger.beginAttack()
  for (let frame = 0; frame < 3; frame++) { ledger.contact(swing, 'a'); ledger.contact(swing, 'b') }
  assert.deepEqual(hit, ['a', 'b'])
})

test('contact after the swing ended, or for an unknown swing, is ignored', () => {
  const ledger = new HitLedger()
  const swing = ledger.beginAttack()
  ledger.endAttack(swing)
  assert.equal(ledger.contact(swing, 'knight'), null)
  assert.equal(ledger.contact(999, 'knight'), null)
})

test('every subscriber receives the same frozen event', () => {
  const ledger = new HitLedger()
  const seen = []
  ledger.onHit((e) => seen.push(e))
  ledger.onHit((e) => seen.push(e))
  const event = ledger.contact(ledger.beginAttack(), 'knight', { direction: [1, 0, 0] })
  assert.equal(seen[0], seen[1])
  assert.equal(seen[0], event)
  assert.throws(() => { event.damage = 5 }, TypeError)
})

test('hit stop of 0, 30 and 60 ms ends on real time and returns to full speed', () => {
  for (const ms of [0, 30, 60]) {
    const time = new TimeScale()
    time.request('hit-stop', 0, 1000, ms)
    if (ms > 0) assert.equal(time.value(1000 + ms - 1), 0)
    assert.equal(time.value(1000 + ms), 1, `${ms} ms freeze must be over at +${ms} ms`)
  }
})

test('slow motion and hit stop combine to the slowest, then unwind independently', () => {
  const time = new TimeScale()
  time.request('finisher', 0.25, 0, 800)
  time.request('hit-stop', 0, 0, 60)
  assert.equal(time.value(30), 0)
  assert.equal(time.value(60), 0.25)
  assert.equal(time.value(800), 1)
})

test('restart clears a finisher that is still running', () => {
  const time = new TimeScale()
  time.request('finisher', 0.25, 0)
  assert.equal(time.value(5000), 0.25, 'an open-ended request holds until released')
  time.reset()
  assert.equal(time.value(5001), 1)
})

test('the same freeze and slow motion run on a whole count of ticks, with no clock read', () => {
  const run = (from) => {
    const time = new TimeScale()
    const scales = []
    for (let tick = 0; tick < 12; tick++) {
      scales.push(time.value(tick))
      if (tick === 1) { time.request('finisher', 0.25, from, 8); time.request('hit-stop', 0, from, 3) }
    }
    return scales
  }
  // The hit lands in tick 1, whose scale is already read: counted from tick 2, all 3 ticks of the stop are frozen.
  assert.deepEqual(run(2), [1, 1, 0, 0, 0, 0.25, 0.25, 0.25, 0.25, 0.25, 1, 1])
  assert.deepEqual(run(1), [1, 1, 0, 0, 0.25, 0.25, 0.25, 0.25, 0.25, 1, 1, 1], 'counted from tick 1 it is one tick shorter')
})

test('a live request shows in the JSON of the scale, also one held until it is released', () => {
  const fresh = JSON.stringify(new TimeScale())
  const time = new TimeScale()
  time.request('hit-stop', 0, 1000, 60)
  time.request('menu', 0.5, 1000)
  assert.notEqual(JSON.stringify(time), fresh)
  assert.deepEqual(JSON.parse(JSON.stringify(time)), { requests: [{ owner: 'hit-stop', scale: 0, until: 1060 }, { owner: 'menu', scale: 0.5, until: 'Infinity' }] })
  const copy = time.toJSON()
  copy.requests[0].scale = 1
  copy.requests.length = 0
  assert.equal(time.value(1030), 0, 'changing the copy changes nothing')
  time.reset()
  assert.equal(JSON.stringify(time), fresh, 'after a restart it equals a fresh one')
})

test('time scale outside 0..1 is rejected', () => {
  assert.throws(() => new TimeScale().request('x', 1.5, 0), RangeError)
  assert.throws(() => new TimeScale().request('x', NaN, 0), RangeError)
})

test('a request without a real time, or with a duration that is not a number of 0 or more, is rejected', () => {
  const time = new TimeScale()
  for (const [now, ms] of [[1000, NaN], [undefined, 60], [NaN, 60], [1000, '60'], ['1000', 60], [1000, -1], [1000, null]]) {
    assert.throws(() => time.request('hit-stop', 0, now, ms), RangeError, `now ${now}, duration ${ms}`)
  }
  assert.equal(time.value(1e9), 1, 'a rejected request leaves no freeze behind')
})

test('reading the scale without a real time is rejected, and the freeze still ends afterwards', () => {
  const time = new TimeScale()
  time.request('hit-stop', 0, 1000, 60)
  for (const now of [undefined, NaN, '1060', null, Infinity]) assert.throws(() => time.value(now), RangeError, `now ${now}`)
  assert.equal(time.value(1060), 1)
})

test('the same command given just before, during and just after a 60 ms freeze is handled once each time', () => {
  for (const pressAt of [-FRAME, 20, 60 + FRAME]) {
    const input = new InputBuffer({ windowMs: 150, policy: 'latest' })
    const time = new TimeScale()
    time.request('hit-stop', 0, 0, 60)
    const handled = []
    let pressed = false
    for (let now = -2 * FRAME; now <= 200; now += FRAME) {
      const frozen = now >= 0 && time.value(now) === 0
      if (!pressed && now >= pressAt) { input.press('attack', now, frozen); pressed = true }
      handled.push(...input.consume(now, frozen))
    }
    assert.deepEqual(handled, ['attack'], `press at ${pressAt.toFixed(0)} ms`)
  }
})

test('buffer policies: latest keeps one, all keeps order, drop discards presses made while frozen', () => {
  const run = (policy) => {
    const input = new InputBuffer({ policy })
    input.press('light', 10, true)
    input.press('heavy', 20, true)
    assert.deepEqual(input.consume(30, true), [], 'nothing is released during the freeze')
    return input.consume(60, false)
  }
  assert.deepEqual(run('latest'), ['heavy'])
  assert.deepEqual(run('all'), ['light', 'heavy'])
  assert.deepEqual(run('drop'), [])
})

test('a press older than the buffer window is not replayed', () => {
  const input = new InputBuffer({ windowMs: 150 })
  input.press('attack', 0, true)
  assert.deepEqual(input.consume(400, false), [])
})

test('a press waits while consume is told the character cannot act, and is handled once in the first step that can', () => {
  // An attack is in progress until step 8. The press comes in step 2.
  const run = (windowMs, told) => {
    const input = new InputBuffer({ windowMs })
    const handled = []
    for (let step = 0; step < 12; step++) {
      const cannotAct = step < 8
      if (step === 2) input.press('attack', step)
      const ready = input.consume(step, told && cannotAct)
      if (!cannotAct) handled.push(...ready.map((command) => [command, step]))
    }
    return handled
  }
  assert.deepEqual(run(6, true), [['attack', 8]])
  assert.deepEqual(run(5, true), [], 'the attack in progress outlasts the window: the press lapses')
  assert.deepEqual(run(6, false), [], 'not told, consume hands the press out in step 2, where nothing can use it')
})

test('a window counted in game steps does not run during a freeze', () => {
  // A freeze of 20 ticks, a window of 9, a press in tick 5. The steps stop during the freeze, the ticks do not.
  const run = (unit) => {
    const time = new TimeScale()
    const input = new InputBuffer({ windowMs: 9 })
    const handled = []
    time.request('hit-stop', 0, 0, 20)
    let step = 0
    for (let tick = 0; tick < 30; tick++) {
      const frozen = time.value(tick) === 0
      const now = unit === 'steps' ? step : tick
      if (tick === 5) input.press('attack', now, frozen)
      handled.push(...input.consume(now, frozen))
      if (!frozen) step++
    }
    return handled
  }
  assert.deepEqual(run('steps'), ['attack'])
  assert.deepEqual(run('ticks'), [], 'on the clock that ends the freeze the press is 15 old, past the window of 9')
})

test('a held press shows in the JSON of the buffer', () => {
  const fresh = JSON.stringify(new InputBuffer())
  const input = new InputBuffer()
  input.press('attack', 20, true)
  assert.notEqual(JSON.stringify(input), fresh)
  assert.deepEqual(JSON.parse(JSON.stringify(input)), { pending: [{ command: 'attack', at: 20 }] })
  const copy = input.toJSON()
  copy.pending[0].command = 'jump'
  copy.pending.length = 0
  assert.deepEqual(input.consume(30), ['attack'], 'changing the copy changes nothing')
  assert.equal(JSON.stringify(input), fresh, 'handled, it equals a fresh one')
})

test('clearing the buffer on restart drops a press from the previous run', () => {
  const input = new InputBuffer()
  input.press('attack', 0, true)
  input.clear()
  assert.deepEqual(input.consume(10, false), [])
})

test('60 ms is 1.8 frames at 30 FPS and 3.6 at 60 FPS', () => {
  assert.ok(Math.abs(framesFor(60, 30) - 1.8) < 1e-9)
  assert.ok(Math.abs(framesFor(60, 60) - 3.6) < 1e-9)
})
