// The tests for game.js and params.js ship inside the template, so a project that copies the slice
// gets them too. Importing those files runs them in this repository's suite as well. They cover:
// determinism for a seed, win, fail, restart leaving nothing behind, input held across a restart
// being ignored until pressed again, the scripted self-test on 200 seeds, and the URL parameters.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import '../../plugins/browser-game/skills/new-slice/template/tests/game.test.js'
import '../../plugins/browser-game/skills/new-slice/template/tests/params.test.js'

const source = (file) => readFileSync(new URL(`../../plugins/browser-game/skills/new-slice/template/src/${file}`, import.meta.url), 'utf8')

test('game.js and params.js stay pure: no imports, no DOM, no clock, no unseeded randomness', () => {
  for (const file of ['game.js', 'params.js']) {
    const code = source(file).replace(/\/\/.*$/gm, '')
    assert.doesNotMatch(code, /\bimport\b/, file)
    assert.doesNotMatch(code, /\b(window|document|performance|Date|requestAnimationFrame|setTimeout|Math\.random)\b/, file)
  }
})

test('the self-test drives the game only through the input object', () => {
  const code = source('selftest.js').replace(/\/\/.*$/gm, '')
  assert.doesNotMatch(code, /\b(update|reset|window|document)\b/, 'it must not call the rules or the page directly')
})
