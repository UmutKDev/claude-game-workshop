// What the player sets: one list, kept between visits, never able to stop the start: node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SETTINGS, createSettings } from '../src/settings.js'

function visit({ text = null, fixed, broken } = {}) {
  const kept = { text }
  const applied = []
  const storage = () => { if (broken) throw new Error('refused'); return { getItem: () => kept.text, setItem(key, value) { kept.text = value } } }
  return { settings: createSettings({ fixed, storage, apply: (values) => applied.push(values) }), applied, kept }
}
const first = Object.fromEntries(Object.entries(SETTINGS).map(([name, one]) => [name, one.first]))

test('a first visit has the first values, and every one of them is valid', () => {
  assert.deepEqual(visit().applied, [first])
  for (const [name, one] of Object.entries(SETTINGS)) assert.ok(one.valid(one.first), name)
})

test('a change is applied at once and found again; reset brings the first values back for good', () => {
  const now = visit()
  now.settings.set('size', 150)
  assert.equal(now.applied.at(-1).size, 150)
  assert.equal(visit({ text: now.kept.text }).settings.get('size'), 150)
  now.settings.reset()
  assert.deepEqual([now.applied.at(-1), visit({ text: now.kept.text }).applied], [first, [first]])
})

test('damaged, foreign and refused storage cost the settings and not the start', () => {
  for (const text of ['', '{', 'null', '7', '{"size":"big","shadows":1,"other":true}']) assert.deepEqual(visit({ text }).applied, [first], text)
  const refused = visit({ broken: true })
  refused.settings.set('size', 200)
  assert.equal(refused.settings.get('size'), 200, 'it holds for the visit')
})

test('what the address fixes wins and is not kept', () => {
  const now = visit({ fixed: { shadows: false } })
  now.settings.set('size', 125)
  assert.deepEqual(now.applied.at(-1), { size: 125, shadows: false })
  assert.equal(visit({ text: now.kept.text }).settings.get('shadows'), true)
})
