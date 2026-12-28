// The URL parameters of the page, parsed in node by the same params.js the browser loads: node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readParams } from '../src/params.js'

test('no parameters: seed 1, no self-test, shadows on, window-sized canvas', () => {
  const defaults = { seed: 1, selftest: false, shadows: true, capture: null }
  assert.deepEqual(readParams(''), defaults)
  assert.deepEqual(readParams(), defaults)
  assert.deepEqual(readParams('?seed=abc&selftest=yes&shadows=off&capture=big'), defaults, 'values it does not know change nothing')
})

test('seed, selftest and shadows', () => {
  assert.equal(readParams('?seed=7').seed, 7)
  assert.equal(readParams('?seed=0').seed, 0)
  assert.equal(readParams('?selftest=1').selftest, true)
  assert.equal(readParams('?shadows=0').shadows, false)
  assert.equal(readParams('?shadows=1').shadows, true)
})

test('capture takes <width>x<height> with both above zero, and nothing else', () => {
  assert.deepEqual(readParams('?seed=3&shadows=0&capture=1280x720'), { seed: 3, selftest: false, shadows: false, capture: { width: 1280, height: 720 } })
  for (const bad of ['1280', '1280x', 'x720', '0x720', '1280x0', '1280X720', '1280x720x2', '12.5x7', '-1280x720', ' 1280x720']) {
    assert.equal(readParams(`?capture=${encodeURIComponent(bad)}`).capture, null, bad)
  }
})
