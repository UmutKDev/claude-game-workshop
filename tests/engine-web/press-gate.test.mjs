import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pressGate } from '../../plugins/engine-web/skills/web-talk/kit/press-gate.mjs'

// One person, three lines, then a question; the same key also swings a sword when nobody is near.
function play(times, { near = true, gate = pressGate(), dear = false } = {}) {
  let line = -1, selected = null
  const did = { opened: 0, answered: 0, swung: 0 }
  for (const now of times) {
    gate.press(now)
    if (line === 3) { if (selected !== null && gate.mayChoose()) { did.answered++; line = -1; gate.closed(now) } }
    else if (line >= 0) { if (++line === 3) { gate.asked(now); selected = dear ? null : 0 } }
    else if (near) { if (gate.mayTalk()) { did.opened++; line = 0 } }
    else if (gate.mayAct(now)) did.swung++
  }
  return did
}
const every = (ms, n) => Array.from({ length: n }, (_, i) => 1000 + i * ms)

test('hammering the key answers nothing', () => {
  for (const perSecond of [3, 4, 6, 8, 12]) assert.equal(play(every(1000 / perSecond, 60)).answered, 0, `${perSecond} a second`)
})

test('someone who reads is not held up', () => {
  const did = play(every(1200, 5))
  assert.deepEqual([did.opened, did.answered], [1, 1])
})

test('one late press after hammering through known lines answers', () => {
  assert.equal(play([1000, 1150, 1300, 1450, 1900]).answered, 1)
})

test('the row of presses that closed a talk does not open it again, a fresh one does', () => {
  const gate = pressGate()
  gate.press(1000); gate.closed(1000)
  for (const now of [1170, 1340, 1510, 1680]) { gate.press(now); assert.equal(gate.mayTalk(), false) }
  gate.press(2400); assert.equal(gate.mayTalk(), true)
})

test('only the one who was just spoken to has to wait', () => {
  const gate = pressGate()
  gate.press(1000); gate.closed(1000, 'smith')
  gate.press(1170)
  assert.deepEqual([gate.mayTalk('smith'), gate.mayTalk('baker')], [false, true])
})

test('hammering in the world, without a talk before, opens one at once', () => {
  const gate = pressGate()
  for (const now of every(150, 8)) gate.press(now)
  assert.equal(gate.mayTalk(), true)
})

test('the closing press does not swing, and a fight right after a talk is not blocked for long', () => {
  const gate = pressGate()
  gate.press(1000); gate.closed(1000)
  assert.deepEqual([1000, 1150, 1320].map((now) => gate.mayAct(now)), [false, false, true]) // another key or a click may ask as well
})

test('an answer that costs something has nothing selected, so the key alone never chooses it', () => {
  for (const perSecond of [0.5, 1, 2, 6]) assert.equal(play(every(1000 / perSecond, 30), { dear: true }).answered, 0)
})
