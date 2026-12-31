// The kit of engine-web:web-layer-switches. surface.js runs in node; the files that need three.js are held
// against each other as text, because the repository has no dependencies.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bake, layers, marble, noise, random, stoneBlocks } from '../../plugins/engine-web/skills/web-layer-switches/kit/surface.js'

const kit = new URL('../../plugins/engine-web/skills/web-layer-switches/kit/', import.meta.url)
const read = (name) => readFileSync(new URL(name, kit), 'utf8')

test('the same seed gives the same surface, another seed another one', () => {
  const same = (a, b) => a.color.every((n, i) => n === b.color[i])
  assert.ok(same(stoneBlocks({ seed: 3, size: 64 }), stoneBlocks({ seed: 3, size: 64 })))
  assert.ok(!same(stoneBlocks({ seed: 3, size: 64 }), stoneBlocks({ seed: 4, size: 64 })))
  const next = random(1)
  for (let i = 0; i < 1000; i++) { const n = next(); assert.ok(n >= 0 && n < 1) }
})

test('noise has no seam: the step across the edge is no larger than the steps inside', () => {
  const field = noise(5), size = 256
  const row = (y) => Array.from({ length: size }, (_, x) => layers(field, x / size, y / size, 4, 5))
  for (const y of [0, 31, 200]) {
    const line = row(y)
    const steps = line.slice(1).map((n, x) => Math.abs(n - line[x]))
    assert.ok(Math.abs(line[0] - line[size - 1]) <= Math.max(...steps) * 1.5)
    assert.ok(Math.max(...line) - Math.min(...line) > 0.1, 'it is noise and no flat field')
  }
})

test('the normal leans away from the rise, has length 1, and is straight up on a flat surface', () => {
  const at = (data, size, x, y) => [0, 1, 2].map((c) => data[(y * size + x) * 4 + c] / 255 * 2 - 1)
  const flat = bake({ size: 16, height: () => 0.5, shade: () => [1, 1, 1, 1] })
  assert.deepEqual([...flat.normal.slice(0, 4)], [128, 128, 255, 255])
  const hill = bake({ size: 64, relief: 0.1, height: (u) => Math.sin(u * Math.PI * 2) / 2 + 0.5, shade: () => [1, 1, 1, 1] })
  const rising = at(hill.normal, 64, 0, 5), falling = at(hill.normal, 64, 32, 5)
  assert.ok(rising[0] < -0.1, 'red falls where the surface rises to the right')
  assert.ok(falling[0] > 0.1)
  for (const n of [rising, falling]) assert.ok(Math.abs(Math.hypot(...n) - 1) < 0.02)
})

test('marble has rough dark joints and polished slabs, and black marble is darker than pale', () => {
  const size = 128, pale = marble({ size, slabs: 2, tone: 0.6 }), black = marble({ size, slabs: 2, tone: 0.1 })
  const mean = (data) => data.reduce((sum, n, i) => i % 4 ? sum : sum + n, 0) / (size * size)
  const green = (x, y) => pale.rough[(y * size + x) * 4 + 1]
  assert.ok(green(0, 20) > 200, 'a joint runs along the edge')
  assert.ok(green(32, 32) < 90, 'the middle of a slab is polished')
  assert.ok(mean(black.color) < mean(pale.color) / 2)
})

test('roughness goes into green and metalness stays 0, as three.js reads it', () => {
  const { rough } = bake({ size: 8, height: () => 0, shade: () => [0, 0, 0, 0.5] })
  assert.deepEqual([...rough.slice(0, 4)], [255, 128, 0, 255])
})

test('every technique of the lab has a switch that does something, and the page names one version of three.js', () => {
  const lab = read('lab.js'), page = read('lab.html')
  const names = [...lab.match(/const NAMES = \{([\s\S]*?)\n\}/)[1].matchAll(/(\w+): '/g)].map((m) => m[1])
  assert.equal(names.length, 12)
  for (const name of names) assert.match(lab, new RegExp(`on\\('${name}'\\)`), name)
  assert.equal(new Set(page.match(/three@[\d.]+/g)).size, 1)
})

test('the shader patches still find their places: each marker is named once in its file', () => {
  for (const [file, markers] of Object.entries({
    'fur.js': ['#include <common>', '#include <skinning_vertex>', '#include <color_fragment>'],
    'mirror-floor.js': ['#include <begin_vertex>', '#include <opaque_fragment>'],
  })) for (const marker of markers) assert.ok(read(file).includes(`.replace('${marker}'`), `${file}: ${marker}`)
})
