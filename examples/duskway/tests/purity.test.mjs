// The pure modules import no three.js and touch no DOM, no clock and no Math.random. This reads
// their source, so it also catches a use that no test happens to run.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { EVENT_NAMES } from '../src/demo.js'

const PURE = ['options.js', 'route.js', 'state.js', 'run.js', 'demo.js', 'shot.js', 'cutscene.js', 'cast/poses.js', 'visual/palette.js', 'visual/moods.js', 'world/ground.js', 'world/layout.js']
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
    const src = new URL('../src/', import.meta.url)
    for (const specifier of imports) assert.ok(PURE.some((p) => new URL(p, src).href === new URL(specifier, new URL(file, src)).href), `${file} imports ${specifier}`)
  })
}

test('the check itself finds what it looks for', () => {
  const dirty = 'import * as THREE from "three"\nconst a = Math.random() + performance.now()\ndocument.title = String(a)'
  assert.deepEqual(FORBIDDEN.map(([, pattern]) => pattern.test(dirty)), [true, true, true, true])
  assert.deepEqual(FORBIDDEN.map(([, pattern]) => pattern.test('const bufferWindow = 9 // steps')), [false, false, false, false])
})

test('only state.js makes the rule events, and only run.js makes run-started', () => {
  const found = (file, pattern) => [...new Set([...code(file).matchAll(pattern)].map((m) => m[1]))].sort()
  const raised = ['blocked', 'bolt-loosed', 'bolt-struck', 'checkpoint', 'enemy-dodged', 'enemy-woke', 'hit', 'hurt', 'run-failed', 'run-won', 'swing-missed', 'swing-started']
  assert.deepEqual(found('state.js', /\braise\('([\w-]+)'/g), raised)
  assert.deepEqual(found('run.js', /\bname: '([\w-]+)'/g), ['run-started'], 'run.js compares the names of the others and makes none of them')
  assert.equal(code('state.js').includes('run-started'), false)
  assert.deepEqual([...EVENT_NAMES].sort(), [...raised, 'run-started'].sort(), 'the demo counts every one of them')
})
