// The pure helpers of stages 2, 3, 6 and 8: the palette and its value ladder, the texture pixels
// and the 10-point rule, the contact patches, the ridges, the mood of each region and what drifts in
// it, and the list that puts a layer's changes back. node runs these without a browser and without
// three.js. They say nothing about the picture: a layer is judged on a captured frame.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { STEP, tuning } from '../src/state.js'
import { REGIONS, ROUTE_LENGTH, centreAt, createRoute, mulberry32, regionAt } from '../src/route.js'
import { createRun } from '../src/run.js'
import { demoPresses, playList } from '../src/demo.js'
import { followShot } from '../src/shot.js'
import { createField } from '../src/world/ground.js'
import { createLayout } from '../src/world/layout.js'
import { READ_ZONE_SECONDS } from '../tools/capture-points.mjs'
import { readAccessor, readModel } from '../tools/pack-assets.mjs'
import { BASE, GRAY, LADDER, MATERIAL_ROLE, SKY, channels, lightness, lightnessUnder, skyAt } from '../src/visual/palette.js'
import { FLOOR, grainPixels, patchPixels, roadPixels, skyPixels, stonePixels, streakPixels } from '../src/visual/textures.js'
import { PATCH_SPREAD, patchFor, ridgeProfile } from '../src/visual/placement.js'
import { DRIFT, MOODS, driftAt, driftField, flicker, moodAt } from '../src/visual/moods.js'
import { changes, drawn, repeated } from '../src/visual/kit.js'
import { SURFACE, PICTURES } from '../src/stages/3-surface.js'

const bytes = (hex) => channels(hex).map((c) => Math.round(c * 255))
const pixel = (picture, x, y) => [...picture.data.subarray((y * picture.width + x) * 4, (y * picture.width + x) * 4 + 4)]

// ---- palette

test('the base colours stand on the value ladder, darkest first, and so do the grays', () => {
  const rising = (values) => values.every((value, i) => i === 0 || value > values[i - 1])
  assert.ok(rising(LADDER.map((role) => lightness(BASE[role]))), LADDER.map((role) => `${role} ${lightness(BASE[role]).toFixed(1)}`).join(', '))
  assert.ok(rising(LADDER.filter((role) => role in GRAY).map((role) => lightness(GRAY[role]))))
  // A mark is always lighter than the body it sits on, and the iron bar is no lighter than the verge.
  for (const palette of [GRAY, BASE]) assert.ok(lightness(palette.mark) > lightness(palette.enemy) + 40)
  assert.ok(lightness(BASE.iron) > lightness(BASE.enemy) && lightness(BASE.iron) < lightness(BASE.verge))
})

test('every material role has a palette colour in both palettes', () => {
  for (const of of Object.values(MATERIAL_ROLE)) assert.ok(Number.isInteger(GRAY[of]) && Number.isInteger(BASE[of]), of)
  assert.deepEqual(Object.keys(MATERIAL_ROLE).sort(), ['block', 'enemy', 'gate', 'iron', 'kerb', 'road', 'runner', 'staff', 'verge'])
})

test('the sky runs from the horizon band through the middle colour to the top', () => {
  assert.deepEqual(skyAt(0), bytes(SKY.horizon))
  assert.deepEqual(skyAt(-30), bytes(SKY.horizon), 'below the horizon the band runs on')
  assert.deepEqual(skyAt(6), bytes(SKY.middle))
  assert.deepEqual(skyAt(22), bytes(SKY.top))
  assert.deepEqual(skyAt(90), bytes(SKY.top))
  const light = (elevation) => 0.2126 * skyAt(elevation)[0] + 0.7152 * skyAt(elevation)[1] + 0.0722 * skyAt(elevation)[2]
  for (let e = 0; e < 30; e += 0.5) assert.ok(light(e + 0.5) <= light(e), `the sky gets no lighter upwards at ${e}`)
})

// ---- textures

test('a picture is the same for the same seed and another for another seed', () => {
  for (const draw of [roadPixels, stonePixels, streakPixels, grainPixels]) {
    assert.deepEqual(draw(mulberry32(5)).data, draw(mulberry32(5)).data, draw.name)
    assert.notDeepEqual(draw(mulberry32(5)).data, draw(mulberry32(6)).data, draw.name)
  }
})

test('a surface picture is an opaque gray multiplier that never goes under its floor', () => {
  const cases = [[roadPixels(mulberry32(1)), FLOOR.road], [stonePixels(mulberry32(2)), FLOOR.stone], [streakPixels(mulberry32(3)), FLOOR.streak], [grainPixels(mulberry32(4)), FLOOR.grain], [grainPixels(mulberry32(4), FLOOR.verge, 8), FLOOR.verge]]
  for (const [picture, floor] of cases) {
    assert.equal(picture.data.length, picture.width * picture.height * 4)
    let [low, high] = [255, 0]
    for (let i = 0; i < picture.data.length; i += 4) {
      const [r, g, b, a] = picture.data.subarray(i, i + 4)
      assert.ok(r === g && g === b && a === 255)
      low = Math.min(low, r)
      high = Math.max(high, r)
    }
    assert.ok(low >= Math.round(floor * 255), `darkest ${low}, floor ${floor}`)
    assert.ok(high > low, 'it has a pattern')
  }
})

test('the 10-point rule: no texture pixel is more than 10 points of lightness from its role colour, in either palette', () => {
  const seeded = mulberry32
  for (const [role, { picture }] of Object.entries(SURFACE)) {
    if (!picture) continue
    const { data } = PICTURES[picture](seeded)
    let [low, high] = [255, 0]
    for (let i = 0; i < data.length; i += 4) { low = Math.min(low, data[i]); high = Math.max(high, data[i]) }
    for (const palette of [GRAY, BASE]) {
      const colour = palette[MATERIAL_ROLE[role]]
      for (const byte of [low, high]) {
        const off = Math.abs(lightnessUnder(colour, byte) - lightness(colour))
        assert.ok(off <= 10, `${role}: a pixel of ${byte} moves the lightness by ${off.toFixed(1)}`)
      }
    }
  }
  assert.equal(lightnessUnder(BASE.road, 255).toFixed(3), lightness(BASE.road).toFixed(3), 'white leaves the colour as it is')
  assert.equal(SURFACE.runner.picture, undefined, 'the cloak has no pattern')
  for (const surface of Object.values(SURFACE)) assert.ok(surface.roughness >= 0.5 && surface.roughness <= 1, 'surfaces differ by roughness, never by gloss')
})

test('the road has a joint across it at the start of each slab', () => {
  const road = roadPixels(mulberry32(9), { width: 16, height: 64, slabs: 2 })
  const row = (y) => Array.from({ length: road.width }, (_, x) => pixel(road, x, y)[0]).reduce((a, b) => a + b) / road.width
  for (const start of [0, 32]) assert.ok(row(start) < row(start + 8) - 8 && row(start + 1) < row(start + 8) - 8, `a joint at row ${start}`)
})

test('the contact patch is black, opaque in the middle and gone before its edge', () => {
  const patch = patchPixels(32)
  assert.deepEqual(pixel(patch, 16, 16), [0, 0, 0, 255])
  for (const [x, y] of [[0, 0], [31, 31], [0, 16], [16, 0], [31, 16]]) assert.equal(pixel(patch, x, y)[3], 0, `nothing at ${x},${y}`)
  for (let i = 0; i < patch.data.length; i += 4) assert.deepEqual([...patch.data.subarray(i, i + 3)], [0, 0, 0])
})

test('the sky picture is a panorama: the top colour straight up, the horizon band at and below eye level', () => {
  const sky = skyPixels(180, 2)
  assert.deepEqual(pixel(sky, 0, 0), [...bytes(SKY.top), 255])
  assert.deepEqual(pixel(sky, 1, 89), [...bytes(SKY.horizon), 255], 'half a degree above the horizon')
  assert.deepEqual(pixel(sky, 0, 179), [...bytes(SKY.horizon), 255])
})

// ---- placement

test('a contact patch is never wider than the body above it, and a fallen body gets a patch along the road', () => {
  const husk = { width: 0.8, depth: 0.4, height: 1.7 }
  assert.deepEqual(patchFor(husk), { width: 0.8, depth: 0.4 + PATCH_SPREAD, along: 0 })
  assert.deepEqual(patchFor(husk, true), { width: 0.8, depth: 1.7 + PATCH_SPREAD, along: 0.85 })
  for (const body of [husk, { width: 2.4, depth: 0.7, height: 2.6 }, { width: 1, depth: 1, height: 1.5 }]) {
    for (const fallen of [false, true]) assert.ok(patchFor(body, fallen).width <= body.width)
  }
})

test('a ridge is the same for the same seed, stays between its bounds and sinks at the gate', () => {
  const options = { points: 90, low: 10, high: 25, dipAt: 1, dip: 0.35 }
  const ridge = ridgeProfile(mulberry32(7348), options)
  assert.deepEqual(ridge, ridgeProfile(mulberry32(7348), options))
  assert.notDeepEqual(ridge, ridgeProfile(mulberry32(7349), options))
  assert.equal(ridge.length, 90)
  for (const height of ridge) assert.ok(height >= 10 * 0.35 - 1e-9 && height <= 25 + 1e-9, String(height))
  const at = (bearing) => ridge[Math.round((bearing / (Math.PI * 2)) * 90) % 90]
  assert.ok(at(1) <= 25 * 0.35 + 1e-9, 'at the dip the ridge is at most the dip share of its height')
  assert.ok(Math.max(...ridge) > 15, 'away from the dip it stands')
})

// ---- the mood of each region

test('each region has a mood of its own with the same entries, and every colour is a colour', () => {
  assert.deepEqual(Object.keys(MOODS), REGIONS.map((region) => region.id))
  const entries = Object.keys(MOODS.forest).sort()
  for (const [id, mood] of Object.entries(MOODS)) {
    assert.deepEqual(Object.keys(mood).sort(), entries, id)
    for (const [key, value] of Object.entries(mood)) assert.ok(Array.isArray(value) ? value.length === 3 && value.every((c) => c >= 0 && c <= 1) : value > 0, `${id}.${key}`)
    assert.ok(mood.near < mood.far, `${id}: the fog has a beginning and an end`)
  }
  assert.notDeepEqual(MOODS.forest.fog, MOODS.graveyard.fog)
})

test('the mood changes only near a border, half way at the arch and without a jump', () => {
  for (const { id, from, to } of REGIONS) assert.equal(moodAt(REGIONS, (from + to) / 2), MOODS[id], `the middle of ${id} is wholly its own`)
  assert.equal(moodAt(REGIONS, -10), MOODS.forest)
  assert.equal(moodAt(REGIONS, ROUTE_LENGTH + 50), MOODS.court)
  for (const [i, { id, from }] of REGIONS.entries()) if (i > 0) assert.ok(Math.abs(moodAt(REGIONS, from).far - (MOODS[id].far + MOODS[REGIONS[i - 1].id].far) / 2) < 1e-9, `${id}: half way at ${from} m`)
  let before = moodAt(REGIONS, 0)
  const pace = tuning.runSpeed * STEP // the metres of one step
  for (let d = pace; d <= ROUTE_LENGTH; d += pace) {
    const mood = moodAt(REGIONS, d)
    for (const key of ['fog', 'key', 'skyLow']) mood[key].forEach((c, i) => assert.ok(Math.abs(c - before[key][i]) < 0.01, `${key} jumps at ${d.toFixed(1)} m`))
    before = mood
  }
})

test('a flame flickers round its full light and never goes out', () => {
  const values = Array.from({ length: 6000 }, (_, i) => flicker(i / 60, 3))
  assert.ok(Math.min(...values) > 0.7 && Math.max(...values) < 1.3)
  assert.ok(Math.abs(values.reduce((a, b) => a + b) / values.length - 1) < 0.01)
  assert.notEqual(flicker(1, 0), flicker(1, 1), 'two flames do not flicker together')
})

test('what drifts stays on its stretch round the runner, is of the region it is in, and is dark where it comes to an end', () => {
  const pieces = driftField(mulberry32(7350))
  assert.equal(pieces.length, DRIFT.count)
  assert.deepEqual(pieces, driftField(mulberry32(7350)))
  const seen = new Set()
  for (const seconds of [0, 0.4, 7.25, 31, 89.9]) {
    for (const runner of [0, 12.3, 170, 187, 268.7, 355, 420, ROUTE_LENGTH]) {
      for (const piece of pieces) {
        const at = driftAt(piece, seconds, runner, REGIONS, {})
        const ahead = at.distance - runner
        assert.ok(ahead >= -DRIFT.behind - 1e-9 && ahead <= DRIFT.length - DRIFT.behind + 1e-9, `ahead ${ahead}`)
        assert.equal(at.kind, { forest: 'leaf', graveyard: 'wisp', court: 'ember' }[regionAt(at.distance).id])
        assert.ok(Math.abs(at.offset) < DRIFT.side + 1.5 && at.height >= 0 && at.height <= 5, `${at.kind} at ${at.offset}, ${at.height}`)
        assert.ok(at.light >= 0 && at.light <= 1)
        if (at.kind === 'leaf' && at.height < 0.05) assert.ok(at.light < 0.1, 'a leaf is gone when it reaches the ground')
        if (at.kind === 'ember' && (at.height > 4.95 || at.height < 0.05)) assert.ok(at.light < 0.11, 'an ember starts and dies dark')
        seen.add(at.kind)
      }
    }
  }
  assert.equal(seen.size, 3)
  // Stateless: the same clock and distance give the same place, so run-started needs no reset.
  assert.deepEqual(driftAt(pieces[3], 0, 0, REGIONS, {}), driftAt(pieces[3], 0, 0, REGIONS, {}))
  assert.notDeepEqual(driftAt(pieces[3], 0, 0, REGIONS, {}), driftAt(pieces[3], 1, 0, REGIONS, {}), 'it moves')
})

// ---- the road reads first (design/finished-game.md)

// Undoes the turn of a piece: 5-world.js turns it by yaw, pitch and roll, in the order 'YXZ'.
const spin = (a, b, angle) => [a * Math.cos(angle) - b * Math.sin(angle), a * Math.sin(angle) + b * Math.cos(angle)]
function back([x, y, z], { yaw, pitch, roll }) {
  ;[x, z] = spin(x, z, yaw)
  ;[y, z] = spin(y, z, -pitch)
  ;[x, y] = spin(x, y, -roll)
  return [x, y, z]
}
const minus = (a, b) => a.map((v, i) => v - b[i])
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
// Does the way from `eye` along `way` (its whole length) go through the triangle?
function cuts(eye, way, [a, b, c]) {
  const [e1, e2, s] = [minus(b, a), minus(c, a), minus(eye, a)]
  const [p, q] = [cross(way, e2), cross(s, e1)]
  const size = dot(e1, p)
  const [u, v, t] = [dot(s, p) / size, dot(way, q) / size, dot(e2, q) / size]
  return u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 1 // false too when size is 0
}

// The triangles of each model of world.glb. The parts of a model are only moved, never turned.
function worldModels() {
  const world = readModel(fileURLToPath(new URL('../assets/world.glb', import.meta.url)))
  const { nodes, meshes, scenes } = world.json
  const trianglesOf = (n, from = [0, 0, 0]) => {
    const { translation = [0, 0, 0], rotation, scale, mesh, children = [] } = nodes[n]
    assert.ok(!rotation && !scale, `${nodes[n].name} is only moved`)
    const at = from.map((v, i) => v + translation[i])
    const own = (mesh === undefined ? [] : meshes[mesh].primitives).flatMap(({ attributes, indices }) => {
      const [points, index] = [readAccessor(world, attributes.POSITION), readAccessor(world, indices)]
      const corner = (i) => [0, 1, 2].map((axis) => points[index[i] * 3 + axis] + at[axis])
      return Array.from({ length: index.length / 3 }, (_, i) => [corner(i * 3), corner(i * 3 + 1), corner(i * 3 + 2)])
    })
    return [...own, ...children.flatMap((child) => trianglesOf(child, at))]
  }
  return Object.fromEntries(scenes[0].nodes.map((n) => [nodes[n].name, trianglesOf(n)]))
}

test('no model of the world comes between the follow camera and a live enemy or a block in the read zone, on the whole demo run', () => {
  const route = createRoute()
  const models = worldModels()
  // three.js looks down -z, as scene.js places things.
  const place = (distance, offset, y) => { const c = centreAt(route, distance); return [c.x + Math.cos(c.heading) * offset, y, Math.sin(c.heading) * offset - c.z] }
  const stand = (piece) => ({ ...piece, at: place(piece.distance, piece.offset, piece.base), yaw: piece.yaw - centreAt(route, piece.distance).heading, reach: Math.max(...models[piece.prop].flat().map((v) => Math.hypot(...v.map((c, i) => c * piece.scale[i])))) })
  const pieces = createLayout(createField(route), mulberry32).pieces.filter((p) => p.prop in models && p.role !== 'block').map(stand)
  assert.ok(pieces.length > 200, 'the world was read')
  const hides = (piece, eye, to) => {
    const way = minus(to, eye)
    const near = Math.max(0, Math.min(1, dot(minus(piece.at, eye), way) / dot(way, way)))
    if (Math.hypot(...minus(piece.at, eye.map((v, i) => v + way[i] * near))) > piece.reach) return false
    const [from, end] = [eye, to].map((point) => back(minus(point, piece.at), piece).map((v, i) => v / piece.scale[i]))
    return models[piece.prop].some((triangle) => cuts(from, minus(end, from), triangle))
  }
  const HEIGHTS = { husk: [0.3, 0.9, 1.5], stalker: [0.3, 0.9, 1.4], archer: [0.3, 0.9, 1.5], keeper: [0.6, 1.4, 2.2], block: [0.2, 0.6] } // above the road, on the body
  const readZone = READ_ZONE_SECONDS * tuning.runSpeed
  const longest = Math.ceil(route.length / (tuning.runSpeed * STEP))
  const hidden = (list) => {
    const found = new Set()
    const run = createRun(route)
    playList(run, demoPresses(route))
    run.restart('demo')
    do {
      run.tick(STEP)
      const { step, runner, enemies } = run.record.state
      assert.ok(step <= longest, 'the demo run ends at the gate')
      if (step % 5) continue
      const shot = followShot(runner).eye
      const eye = place(shot.distance, shot.offset, shot.height + 0.25)
      const around = list.filter((p) => Math.abs(p.distance - runner.distance) < readZone + 10)
      for (const thing of [...enemies.filter((e) => e.hp > 0), ...route.blocks.map((b) => ({ ...b, kind: 'block' }))]) {
        const ahead = thing.distance - runner.distance
        if (ahead <= 0 || ahead > readZone) continue
        for (const height of HEIGHTS[thing.kind]) for (const p of around) if (hides(p, eye, place(thing.distance, thing.offset, height + 0.25))) found.add(`${p.prop} at ${p.distance.toFixed(0)} m, ${p.offset.toFixed(1)} m to the side, before ${thing.id}`)
      }
    } while (run.record.state.phase === 'running')
    return [...found]
  }
  assert.deepEqual(hidden(pieces), [])
  // The check finds a thing that stands in the way: a pillar on the road before the first archer, which holds its post.
  const archer = route.enemies.find((e) => e.kind === 'archer')
  const pillar = { prop: 'pillar', distance: archer.distance - 5, offset: archer.offset, yaw: 0.4, pitch: 0, roll: 0, scale: [1.2, 1.2, 1.2], base: 0 }
  assert.ok(hidden([stand(pillar)]).some((line) => line.startsWith('pillar') && line.endsWith(`before ${archer.id}`)))
})

// ---- kit

test('a drawing layer does nothing without three.js, and claims the frame only while it is entered', () => {
  const calls = []
  const layer = drawn('x', { enter: () => calls.push('enter'), exit: () => calls.push('exit'), update: (ctx, tick) => calls.push(`update ${tick}`), render: () => calls.push('render') })
  assert.equal(layer.id, 'x')
  layer.enter({})
  layer.update({}, 1)
  layer.exit({})
  assert.deepEqual(calls, [], 'an empty ctx: nothing is built, updated or taken down')
  assert.equal('render' in layer, false)
  const ctx = { THREE: {} }
  layer.enter(ctx)
  layer.update(ctx, 2)
  layer.render(ctx)
  layer.exit(ctx)
  assert.deepEqual(calls, ['enter', 'update 2', 'render', 'exit'])
  assert.equal('render' in layer, false, 'after exit it no longer claims the frame')
  layer.update(ctx, 3)
  layer.exit(ctx)
  assert.equal(calls.length, 4, 'nothing runs on a layer that is not entered')
})

test('a layer\'s changes are put back, last change first, and a material is marked for a new program both ways', () => {
  const material = { isMaterial: true, map: null, roughness: 1, needsUpdate: false }
  const vector = { x: 1, clone() { return { ...this } }, copy(other) { this.x = other.x; return this } }
  const light = { intensity: 2 }
  const list = changes()
  list.set(material, 'map', 'texture')
  list.set(light, 'intensity', 5)
  list.set(light, 'intensity', 7)
  list.copy(vector, { x: 9 })
  assert.deepEqual([material.map, light.intensity, vector.x, material.needsUpdate], ['texture', 7, 9, true])
  material.needsUpdate = false
  vector.x = 30 // moved again after enter, as the key light is every tick
  list.undo()
  assert.deepEqual([material.map, light.intensity, vector.x, material.needsUpdate], [null, 2, 1, true])
  list.undo() // nothing is left to put back
  assert.equal(light.intensity, 2)
})

test('repeated pieces are one instanced mesh, or with ?instancing=0 one mesh each', () => {
  class Mesh { constructor(geometry, material) { Object.assign(this, { geometry, material, matrix: { copy: (m) => { this.placed = m } } }) } }
  class InstancedMesh extends Mesh { constructor(geometry, material, count) { super(geometry, material); this.count = count; this.instanceMatrix = {}; this.set = [] } setMatrixAt(i, m) { this.set[i] = m } }
  class Group { children = []; add(child) { this.children.push(child) } }
  const THREE = { Mesh, InstancedMesh, Group }
  const batch = repeated({ THREE, options: { instancing: true } }, 'g', 'm', 3)
  assert.ok(batch.object instanceof InstancedMesh && batch.object.count === 3)
  batch.put(2, 'matrix')
  assert.deepEqual([batch.object.set[2], batch.object.instanceMatrix.needsUpdate], ['matrix', true])
  const apart = repeated({ THREE, options: { instancing: false } }, 'g', 'm', 3)
  assert.ok(apart.object instanceof Group && apart.object.children.length === 3)
  apart.put(2, 'matrix')
  assert.deepEqual([apart.object.children[2].placed, apart.object.children[2].matrixWorldNeedsUpdate], ['matrix', true])
  for (const pieces of [batch, apart]) {
    let seen = 0
    pieces.each((mesh) => { seen++; assert.equal(mesh.geometry, 'g') })
    assert.equal(seen, pieces === batch ? 1 : 3)
  }
})

// ---- repeatable frames

test('nothing that draws reads the wall clock or Math.random, and no stage file imports three.js', () => {
  const src = new URL('../src/', import.meta.url)
  const files = ['visual', 'stages', 'world', 'cast'].flatMap((folder) => readdirSync(new URL(`${folder}/`, src)).map((file) => `${folder}/${file}`))
  assert.ok(files.length >= 16)
  for (const file of files) {
    const code = readFileSync(new URL(file, src), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    assert.equal(/Math\s*\.\s*random|\bDate\b|\bperformance\b|requestAnimationFrame|setTimeout|setInterval/.exec(code)?.[0], undefined, file)
    // node loads the stage list without three.js: the addons are the one import of it, and only in a page.
    const imports = [...code.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1])
    for (const specifier of imports) assert.ok(specifier.startsWith('../') || specifier.startsWith('./'), `${file} imports ${specifier}`)
  }
})
