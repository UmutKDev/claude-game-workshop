// src/settings.js: what is kept between two visits, and what of it is believed.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readOptions } from '../src/options.js'
import { DEFAULTS, createSettings } from '../src/settings.js'

// A storage as the browser has it, and every value `apply` was called with.
function visit({ stored = null, start, fixed, storage } = {}) {
  const kept = { text: typeof stored === 'string' || stored === null ? stored : JSON.stringify(stored), writes: 0 }
  const applied = []
  const settings = createSettings({
    start, fixed,
    storage: () => (storage === undefined ? { getItem: () => kept.text, setItem(key, text) { kept.text = text; kept.writes++ } } : storage),
    apply: (values) => applied.push(values),
  })
  return { settings, applied, kept, values: () => Object.fromEntries(Object.keys(DEFAULTS).map((name) => [name, settings.get(name)])) }
}

test('a first visit has the defaults, with what the page starts with on top, and applies them once', () => {
  const first = visit()
  assert.deepEqual(first.values(), DEFAULTS)
  assert.deepEqual(first.applied, [{ ...DEFAULTS }])
  assert.equal(first.kept.writes, 0, 'nothing is kept before the player has set something')
  const calm = visit({ start: { calm: true } })
  assert.deepEqual(calm.applied, [{ ...DEFAULTS, calm: true }])
})

test('each change is applied and kept, and the next visit finds it', () => {
  const now = visit()
  const wanted = { sound: false, music: 0.3, effects: 0, shake: false, calm: true, quality: 'low' }
  const soFar = { ...DEFAULTS }
  for (const [name, value] of Object.entries(wanted)) {
    assert.equal(now.settings.set(name, value), true, name)
    soFar[name] = value
    assert.deepEqual(now.applied.at(-1), soFar)
  }
  assert.equal(now.applied.length, 1 + Object.keys(wanted).length)
  now.applied.at(-1).music = 1
  assert.equal(now.settings.get('music'), wanted.music, 'what apply is handed is a copy')
  assert.deepEqual(visit({ stored: now.kept.text }).applied, [wanted])
})

test('a stored value that is broken or foreign is ignored, and the others beside it are kept', () => {
  for (const [name, value] of [['music', 1.1], ['music', -0.1], ['effects', '0.5'], ['effects', null], ['shake', 0], ['calm', 'true'], ['quality', 'ultra'], ['quality', true]]) {
    const { settings } = visit({ stored: { [name]: value, ...(name === 'music' ? { effects: 0.5 } : { music: 0.5 }) } })
    assert.equal(settings.get(name), DEFAULTS[name], `${name} ${JSON.stringify(value)}`)
    assert.equal(settings.get(name === 'music' ? 'effects' : 'music'), 0.5)
  }
  assert.deepEqual(visit({ stored: { language: 'en', music: 0.5 } }).applied, [{ ...DEFAULTS, music: 0.5 }], 'a name of another version')
  for (const text of ['', '{', 'null', '7', '"high"', '[1, 2]']) assert.deepEqual(visit({ stored: text }).applied, [{ ...DEFAULTS }], text)
})

test('a value a setting does not take is refused: nothing is applied and nothing is kept', () => {
  const { settings, applied, kept, values } = visit()
  for (const [name, value] of [['music', 2], ['music', NaN], ['effects', '1'], ['shake', 1], ['quality', 'medium'], ['language', 'en']]) assert.equal(settings.set(name, value), false, `${name} ${value}`)
  assert.deepEqual(values(), DEFAULTS)
  assert.deepEqual([applied.length, kept.writes], [1, 0])
})

test('a storage that throws, or none, costs only the memory: the defaults stand and a change holds for the visit', () => {
  const refuse = () => { throw new Error('denied') }
  for (const storage of [{ getItem: refuse, setItem: refuse }, null]) {
    const { settings, applied } = visit({ storage })
    assert.deepEqual(applied, [{ ...DEFAULTS }])
    assert.equal(settings.set('music', 0.2), true)
    assert.equal(settings.get('music'), 0.2)
    assert.deepEqual(applied.at(-1), { ...DEFAULTS, music: 0.2 })
  }
})

test('a page that may not even name the storage starts with the defaults', (t) => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError') } })
  t.after(() => { if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete globalThis.localStorage })
  assert.equal(createSettings().get('music'), DEFAULTS.music)
})

// What main.js does with the address: src/options.js reads it, shake and calm start the settings, and a
// shake the address names wins over what is stored.
const opened = (search, stored, browser) => {
  const { shake, shakeAsked, calm } = readOptions(search, browser)
  return visit({ start: { shake, calm }, fixed: shakeAsked ? { shake } : {}, stored })
}

test('without a word in the address what the player has set stands, against the browser\'s own setting too', () => {
  assert.equal(opened('', { shake: false }).settings.get('shake'), false)
  assert.equal(opened('', { calm: false }, { reducedMotion: true }).settings.get('calm'), false)
  assert.equal(opened('', null, { reducedMotion: true }).settings.get('calm'), true, 'nothing set yet')
})

test('?shake= in the address wins over what is stored', () => {
  assert.equal(opened('?shake=0', { ...DEFAULTS, music: 0.5 }).settings.get('shake'), false)
  assert.equal(opened('?shake=1', { ...DEFAULTS, shake: false }).settings.get('shake'), true)
})

test('only what the player has chosen is kept: neither the address nor the system is frozen into the storage', () => {
  const once = opened('?shake=0', null, { reducedMotion: true })
  once.settings.set('music', 0.5)
  assert.deepEqual(JSON.parse(once.kept.text), { music: 0.5 })
  const next = opened('', once.kept.text).settings
  assert.deepEqual([next.get('shake'), next.get('calm'), next.get('music')], [true, false, 0.5])
})
