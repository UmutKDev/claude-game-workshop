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
