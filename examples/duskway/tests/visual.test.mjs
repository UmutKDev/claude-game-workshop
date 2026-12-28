// The pure helpers of stages 2, 3, 4 and 6: the palette and its value ladder, the texture pixels
// and the 10-point rule, the placement of patches, posts, ridges and dust, and the list that puts a
// layer's changes back. node runs these without a browser and without three.js. They say nothing
// about the picture: a layer is judged on a captured frame.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { STEP, tuning } from '../src/state.js'
import { centreAt, createRoute, mulberry32 } from '../src/route.js'
import { createRun } from '../src/run.js'
import { demoPresses, playList } from '../src/demo.js'
import { READ_ZONE_SECONDS, capturePoints } from '../tools/capture-points.mjs'
import { BASE, GRAY, LADDER, MATERIAL_ROLE, SKY, channels, lightness, lightnessUnder, skyAt } from '../src/visual/palette.js'
import { FLOOR, grainPixels, patchPixels, roadPixels, skyPixels, stonePixels, streakPixels } from '../src/visual/textures.js'
import { DUST, PATCH_SPREAD, POST, dustAt, dustField, patchFor, postPlacements, ridgeProfile } from '../src/visual/placement.js'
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

test('the lantern posts stand off the road, alternate sides, and leave the gate clear', () => {
  const route = createRoute()
  const posts = postPlacements(route, tuning.roadWidth)
  assert.deepEqual(posts, postPlacements(route, tuning.roadWidth), 'the same every time')
  assert.ok(posts.length > 20)
  for (const post of posts) {
    assert.equal(Math.abs(post.offset), tuning.roadWidth / 2 + POST.clear, 'beyond the kerb')
    assert.ok(Math.abs(post.offset) - POST.head / 2 > tuning.roadWidth / 2, 'no part of a post is over the road')
    assert.ok(Math.abs(post.distance - route.length) >= POST.gateClear, 'none beside the gate')
  }
  const sides = posts.slice(0, 8).map((post) => Math.sign(post.offset))
  assert.deepEqual(sides, [-1, 1, -1, 1, -1, 1, -1, 1])
  assert.equal(posts[1].distance - posts[0].distance, POST.spacing)
  assert.ok(posts[0].distance < 0 && posts.at(-1).distance > route.length, 'from behind the start to beyond the gate')
})

// The follow camera of src/scene.js as plain arithmetic on the measuring frame of 1280 by 720, in
// route coordinates (x right, y up, z forward). scene.js imports three.js, which node does not
// have, so its constants are read from its source.
const sceneSource = readFileSync(new URL('../src/scene.js', import.meta.url), 'utf8')
const CAMERA = Object.fromEntries(['FOLLOW_DISTANCE', 'FOLLOW_HEIGHT', 'LOOK_AHEAD', 'FIELD_OF_VIEW', 'ROAD_HEIGHT'].map((name) => [name, Number(new RegExp(`${name} = ([\\d.]+)`).exec(sceneSource)[1])]))
const FRAME = { width: 1280, height: 720 }
const TOUCH = 1 // pixels: nearer than this, two dark shapes read as one
const pointAt = (route, distance, offset, y) => { const c = centreAt(route, distance); return [c.x + Math.cos(c.heading) * offset, y, c.z - Math.sin(c.heading) * offset] }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

// Returns the frame position of a point for the camera that follows a runner at `distance`.
function followCamera(route, distance) {
  const eye = pointAt(route, distance - CAMERA.FOLLOW_DISTANCE, 0, CAMERA.ROAD_HEIGHT + CAMERA.FOLLOW_HEIGHT)
  const aim = pointAt(route, distance + CAMERA.LOOK_AHEAD, 0, CAMERA.ROAD_HEIGHT).map((value, i) => value - eye[i])
  const forward = aim.map((value) => value / Math.hypot(...aim))
  const right = [forward[2], 0, -forward[0]].map((value) => value / Math.hypot(forward[0], forward[2]))
  const up = [forward[1] * right[2] - forward[2] * right[1], forward[2] * right[0] - forward[0] * right[2], forward[0] * right[1] - forward[1] * right[0]]
  const half = Math.tan((CAMERA.FIELD_OF_VIEW * Math.PI) / 360)
  return (point) => {
    const from = point.map((value, i) => value - eye[i])
    const depth = dot(from, forward)
    return { x: (dot(from, right) / (depth * half * (FRAME.width / FRAME.height)) + 1) * FRAME.width / 2, y: (1 - dot(from, up) / (depth * half)) * FRAME.height / 2, depth }
  }
}
// The frame rectangle of a box that stands at a point of the route, or null when it is behind the camera.
function frameBox(project, route, distance, offset, base, { width, height, depth }) {
  const corners = [-1, 1].flatMap((across) => [0, 1].flatMap((level) => [-1, 1].map((along) => project(pointAt(route, distance + along * depth / 2, offset + across * width / 2, base + level * height)))))
  if (corners.some((corner) => corner.depth < 0.5)) return null
  return { x0: Math.min(...corners.map((c) => c.x)), x1: Math.max(...corners.map((c) => c.x)), y0: Math.min(...corners.map((c) => c.y)), y1: Math.max(...corners.map((c) => c.y)) }
}
// Pixels between two rectangles: 0 or less when they overlap.
const apart = (a, b) => Math.max(Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1))

test('no lantern post meets a live enemy or a block inside the read zone, at any step of the demo run', () => {
  const route = createRoute()
  const posts = postPlacements(route, tuning.roadWidth)
  // Boxes round the shapes of src/stages/1-blockout.js. An enemy's is deep enough to hold its lean and its marks.
  const SIZE = { husk: { width: 0.8, height: 1.7, depth: 0.8 }, keeper: { width: 3.2, height: 2.6, depth: 1 }, block: { width: tuning.blockWidth, height: 0.9, depth: tuning.blockDepth } }
  const readZone = READ_ZONE_SECONDS * tuning.runSpeed
  const P2 = capturePoints(route, tuning).find((point) => point.point === 'P2').step
  const beyondAtP2 = []
  let nearest = Infinity
  const run = createRun(route, tuning)
  playList(run, demoPresses(route, tuning))
  run.restart('demo')
  do {
    run.tick(STEP)
    const { step, runner, enemies } = run.record.state
    const project = followCamera(route, runner.distance)
    const parts = posts.flatMap((post) => [[0, { width: POST.width, height: POST.height, depth: POST.width }], [POST.height, { width: POST.head, height: POST.headHeight, depth: POST.head }]]
      .map(([base, size]) => ({ post, box: frameBox(project, route, post.distance, post.offset, base, size) }))).filter((part) => part.box)
    const things = [...enemies.filter((enemy) => enemy.hp > 0).map((enemy) => ({ ...enemy, size: SIZE[enemy.kind] })), ...route.blocks.map((block) => ({ ...block, size: SIZE.block }))]
    for (const thing of things) {
      const ahead = thing.distance - runner.distance
      if (ahead <= 0) continue
      const body = frameBox(project, route, thing.distance, thing.offset, CAMERA.ROAD_HEIGHT, thing.size)
      for (const { post, box } of parts) {
        const pixels = apart(box, body)
        if (ahead > readZone) { if (step === P2 && pixels <= TOUCH) beyondAtP2.push(`${post.distance} ${thing.id}`) } else {
          nearest = Math.min(nearest, pixels)
          assert.ok(pixels > TOUCH, `step ${step}: the post at ${post.distance} m is ${pixels.toFixed(1)} px from ${thing.id}, ${ahead.toFixed(1)} m ahead`)
        }
      }
    }
  } while (run.record.state.phase === 'running')
  assert.equal(run.record.state.phase, 'won')
  assert.ok(nearest < 50, `the nearest a post came was ${nearest.toFixed(1)} px: the check looked at posts beside the read zone`)
  // The check finds a meeting where there is one. Beyond the read zone one is allowed: on the comparison
  // frame the post at 170 m stands against husk 15, 41 m ahead (game-records/iterations.md, entry 33).
  assert.ok(beyondAtP2.includes('170 husk-15'), beyondAtP2.join(', '))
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

test('dust stays in its box ahead of the runner and below the marks, and fades where it comes and goes', () => {
  const motes = dustField(mulberry32(7350))
  assert.equal(motes.length, DUST.count)
  assert.deepEqual(motes, dustField(mulberry32(7350)))
  let [faded, full] = [0, 0]
  for (const clock of [0, 0.4, 7.25, 31, 44.9]) {
    for (const runner of [0, 12.3, 148.7, 269.9]) {
      for (const mote of motes) {
        const at = dustAt(mote, clock, runner)
        const ahead = at.distance - runner
        assert.ok(ahead >= DUST.near - 1e-9 && ahead <= DUST.far + 1e-9, `ahead ${ahead}`) // behind the runner for the follow camera
        assert.ok(Math.abs(at.offset) <= DUST.half + 1e-9)
        assert.ok(at.height >= DUST.floor - 1e-9 && at.height <= DUST.ceiling + 1e-9, `height ${at.height}`)
        assert.ok(at.fade >= 0 && at.fade <= 1)
        if (ahead < 0.01 + DUST.near || ahead > DUST.far - 0.01) assert.ok(at.fade < 0.01)
        if (at.fade < 1) faded++
        else full++
      }
    }
  }
  assert.ok(faded > 0 && full > faded, 'most motes are at full strength')
  // The ceiling is below the lowest mark (1.1 m, on a husk), so no mote is between the camera and a mark.
  assert.ok(DUST.ceiling < 1.1)
  // Stateless: the same clock and distance give the same place, so run-started needs no reset.
  assert.deepEqual(dustAt(motes[3], 0, 0), dustAt(motes[3], 0, 0))
  assert.notDeepEqual(dustAt(motes[3], 0, 0), dustAt(motes[3], 1, 0), 'it drifts')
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

test('nothing in stages 2, 3, 4 and 6 reads the wall clock or Math.random, and no stage file imports three.js', () => {
  const src = new URL('../src/', import.meta.url)
  const files = [...readdirSync(new URL('visual/', src)).map((file) => `visual/${file}`), ...['2-light', '3-surface', '4-atmosphere', '6-finishing'].map((file) => `stages/${file}.js`)]
  assert.ok(files.length >= 9)
  for (const file of files) {
    const code = readFileSync(new URL(file, src), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    assert.equal(/Math\s*\.\s*random|\bDate\b|\bperformance\b|requestAnimationFrame|setTimeout|setInterval/.exec(code)?.[0], undefined, file)
    // node loads the stage list without three.js: the addons are the one import of it, and only in a page.
    const imports = [...code.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1])
    for (const specifier of imports) assert.ok(specifier.startsWith('../visual/') || specifier.startsWith('./'), `${file} imports ${specifier}`)
  }
})
