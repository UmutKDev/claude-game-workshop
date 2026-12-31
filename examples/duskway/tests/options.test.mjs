// The page's options, parsed in node by the same options.js the browser loads.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readOptions, STAGES, RECORD_SIZE } from '../src/options.js'

const DEFAULTS = {
  stage: STAGES, off: [], demo: false, selftest: false, shake: true, shakeAsked: false, calm: false, sound: true, shadows: true, instancing: true,
  capture: null, record: null, mask: false, caption: '', fromStep: 0, frames: null, every: 1, problems: [],
}

test('no options: the finished game in a window-sized canvas, with nothing recorded', () => {
  assert.deepEqual(readOptions(''), DEFAULTS)
  assert.deepEqual(readOptions(), DEFAULTS)
  assert.equal(STAGES, 8)
})

test('a value an option does not take changes nothing and is named as a problem', () => {
  const o = readOptions('?stage=9&capture=big&fromStep=-1&frames=0&every=1.5&record=Stage_1&post=http://localhost:8766')
  assert.deepEqual({ ...o, problems: [] }, DEFAULTS)
  assert.equal(o.problems.length, 6)
  assert.match(o.problems.join('\n'), /\?stage=9/)
  assert.match(o.problems.join('\n'), /\?record=Stage_1/)
})

test('stage, off, demo, selftest, sound and the plain flags', () => {
  for (let n = 1; n <= STAGES; n++) assert.equal(readOptions(`?stage=${n}`).stage, n)
  for (const bad of ['0', '9', '2.5', 'two', '']) assert.equal(readOptions(`?stage=${bad}`).stage, STAGES, bad)
  assert.deepEqual(readOptions('?off=3,hit-stop, tail ,,16').off, ['3', 'hit-stop', 'tail', '16'])
  assert.equal(readOptions('?demo=1').demo, true)
  assert.equal(readOptions('?demo=yes').demo, false)
  assert.equal(readOptions('?selftest=1').selftest, true)
  assert.equal(readOptions('?selftest=1').demo, true, 'the self-test plays the demo list')
  assert.equal(readOptions('?sound=0').sound, false)
  assert.equal(readOptions('?shadows=0').shadows, false)
  assert.equal(readOptions('?instancing=0').instancing, false)
  assert.equal(readOptions('?instancing=1').instancing, true)
})

test('shake: the address wins, then the reduced-motion setting, then on; a recording reads the address only', () => {
  assert.equal(readOptions('').shake, true)
  assert.equal(readOptions('', { reducedMotion: true }).shake, false)
  assert.equal(readOptions('?shake=1', { reducedMotion: true }).shake, true)
  assert.equal(readOptions('?shake=0').shake, false)
  const recording = '?record=a&post=http://localhost:8766'
  assert.equal(readOptions(recording, { reducedMotion: true }).shake, true, 'one set records the same on every machine')
  assert.equal(readOptions(`${recording}&shake=0`, { reducedMotion: true }).shake, false)
})

test('capture takes <width>x<height> with both above zero, and nothing else', () => {
  assert.deepEqual(readOptions('?capture=1280x720').capture, { width: 1280, height: 720 })
  for (const bad of ['1280', '1280x', 'x720', '0x720', '1280x0', '1280X720', '1280x720x2', '12.5x7', '-1280x720', ' 1280x720']) {
    assert.equal(readOptions(`?capture=${encodeURIComponent(bad)}`).capture, null, bad)
  }
})

test('record needs a set name the capture server takes and a post origin on this machine', () => {
  const o = readOptions('?record=stage-1&post=http://127.0.0.1:8766/&caption=1%20blockout&fromStep=1500&frames=40&every=3')
  assert.deepEqual(o.record, { set: 'stage-1', post: 'http://127.0.0.1:8766' })
  assert.deepEqual([o.caption, o.fromStep, o.frames, o.every], ['1 blockout', 1500, 40, 3])
  assert.equal(o.demo, true, 'a recording plays the demo list')
  assert.deepEqual(o.capture, RECORD_SIZE, 'a recording never takes its size from the window')
  assert.deepEqual(readOptions('?record=a&post=http://localhost:9000&capture=640x360').capture, { width: 640, height: 360 })
  assert.equal(readOptions('?record=a&post=http://[::1]:9000').record.post, 'http://[::1]:9000')
  for (const bad of ['?record=a', '?record=a&post=', '?record=a&post=http://example.com:8766', '?record=a&post=file:///tmp', '?record=a&post=localhost:8766',
    '?record=&post=http://localhost:8766', '?record=A&post=http://localhost:8766', `?record=${'a'.repeat(41)}&post=http://localhost:8766`, '?post=http://localhost:8766']) {
    const r = readOptions(bad)
    assert.equal(r.record, null, bad)
    assert.equal(r.demo, false, bad)
  }
})

test('caption is cut to a length that fits a frame, and the step options are whole numbers', () => {
  assert.equal(readOptions(`?caption=${'x'.repeat(200)}`).caption.length, 60)
  assert.equal(readOptions('?fromStep=0').fromStep, 0)
  assert.equal(readOptions('?frames=10000').frames, 10000)
  assert.equal(readOptions('?frames=10001').frames, null, 'the capture server numbers frames 0 to 9999')
  assert.equal(readOptions('?every=0').every, 1)
})
