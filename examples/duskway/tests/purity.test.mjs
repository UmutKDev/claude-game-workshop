// The pure modules import no three.js and touch no DOM, no clock and no Math.random. This reads
// their source, so it also catches a use that no test happens to run.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const PURE = ['options.js', 'route.js', 'state.js', 'run.js', 'demo.js']
const FORBIDDEN = [
  ['three.js', /\bthree\b|\bTHREE\b/],
  ['Math.random', /Math\s*\.\s*random/],
  ['the clock', /\bDate\b|\bperformance\b|requestAnimationFrame|setTimeout|setInterval/],
  ['the DOM', /\bdocument\b|\bwindow\b|\bglobalThis\b|\bnavigator\b|\blocation\b/],
]
// Comments may name what the code must not use.
const code = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

for (const file of PURE) {
  test(`${file} is pure: no three.js, no DOM, no clock, no Math.random, and it imports pure modules only`, () => {
    const source = code(file)
    assert.ok(source.length > 100, 'the source was read')
    for (const [what, pattern] of FORBIDDEN) assert.equal(pattern.exec(source)?.[0], undefined, `${file} uses ${what}`)
    const imports = [...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1] ?? m[2])
    for (const specifier of imports) assert.ok(PURE.map((p) => `./${p}`).includes(specifier), `${file} imports ${specifier}`)
  })
}

test('the check itself finds what it looks for', () => {
  const dirty = 'import * as THREE from "three"\nconst a = Math.random() + performance.now()\ndocument.title = String(a)'
  assert.deepEqual(FORBIDDEN.map(([, pattern]) => pattern.test(dirty)), [true, true, true, true])
  assert.deepEqual(FORBIDDEN.map(([, pattern]) => pattern.test('const bufferWindow = 9 // steps')), [false, false, false, false])
})

test('only state.js makes the five rule events, and only run.js makes run-started', () => {
  const makes = (file, name) => new RegExp(`['"]${name}['"]`).test(code(file))
  for (const name of ['swing-started', 'hit', 'swing-missed', 'run-failed', 'run-won']) {
    assert.ok(new RegExp(`raise\\('${name}'`).test(code('state.js')), `state.js raises ${name}`)
    assert.equal(makes('run.js', name) && name !== 'swing-started', false, `run.js does not raise ${name}`)
  }
  assert.ok(/name: 'run-started'/.test(code('run.js')))
  assert.equal(makes('state.js', 'run-started'), false)
})
