// The route of design/levels.md, made in node by the same route.js the browser loads.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SEED, MIN_GAP, LANE_OFFSET, SLOTS, mulberry32, createRoute, centreAt } from '../src/route.js'
import { tuning } from '../src/state.js'

const route = createRoute()
const husks = route.enemies.filter((e) => e.kind === 'husk')

test('the generator is pinned: seed 1 starts with the same numbers on every machine', () => {
  const rand = mulberry32(1)
  assert.deepEqual([rand(), rand(), rand()], [0.6270739405881613, 0.002735721180215478, 0.5274470399599522])
})

test('the route is plain frozen data in the shape the technical design names', () => {
  assert.equal(SEED, 7341)
  assert.equal(route.seed, SEED)
  assert.deepEqual(Object.keys(route).sort(), ['blocks', 'centre', 'enemies', 'keeperPost', 'laneOffset', 'length', 'seed'])
  assert.equal(route.laneOffset, LANE_OFFSET)
  assert.deepEqual(route, JSON.parse(JSON.stringify(route)), 'nothing but numbers, strings, arrays and plain objects')
  for (const e of route.enemies) assert.deepEqual(Object.keys(e), ['id', 'kind', 'distance', 'offset'])
  for (const b of route.blocks) assert.deepEqual(Object.keys(b), ['id', 'distance', 'offset'])
  assert.ok(Object.isFrozen(route) && Object.isFrozen(route.enemies) && Object.isFrozen(route.enemies[0]) && Object.isFrozen(route.centre[0]) && Object.isFrozen(route.blocks) && Object.isFrozen(route.blocks[0]), 'the route is made once and never written to')
})

test('the same seed gives the same route, another seed another one', () => {
  assert.deepEqual(createRoute(), createRoute(SEED))
  assert.notDeepEqual(createRoute(SEED + 1).enemies, route.enemies)
  assert.notDeepEqual(createRoute(SEED + 1).centre, route.centre)
})

test('placement: 18 husks in the slots of the level plan, each slot shifted as a whole by at most 2 m, and the keeper at its post', () => {
  assert.deepEqual(husks.map((e) => e.id), Array.from({ length: 18 }, (_, i) => `husk-${i + 1}`))
  assert.deepEqual(route.enemies.at(-1), { id: 'keeper', kind: 'keeper', distance: route.length - route.keeperPost, offset: 0 })
  assert.equal(route.enemies.filter((e) => e.kind === 'keeper').length, 1, 'one keeper, so one hit of a run is the final blow (isFinalBlow in src/state.js)')
  let n = 0
  for (const slot of SLOTS) {
    const placed = slot.map(() => husks[n++].distance)
    const shift = placed[0] - slot[0]
    assert.ok(Math.abs(shift) <= 2, `slot at ${slot[0]}: shift ${shift}`)
    placed.forEach((d, i) => assert.ok(Math.abs(d - slot[i] - shift) < 1e-9, `the spacing inside the slot at ${slot[0]} stays as written`))
  }
})

test('every seed keeps the smallest gap, the order of the beats and the clear stretch before the keeper', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const r = createRoute(seed)
    const d = r.enemies.map((e) => e.distance)
    for (let i = 1; i < d.length; i++) assert.ok(d[i] - d[i - 1] >= MIN_GAP - 1e-9, `seed ${seed}: gap ${d[i] - d[i - 1]} before ${r.enemies[i].id}`)
    assert.ok(d.at(-2) < d.at(-1), `seed ${seed}: no husk stands beyond the keeper's post`)
  }
})

test('centre line: the ranges of the level plan, neighbouring bends turn opposite ways, start and finish are straight', () => {
  assert.deepEqual(route.centre.map((s) => [s.from, s.to]), [[0, 35], [35, 65], [65, 95], [95, 125], [125, 150], [150, 180], [180, 205], [205, 270]])
  const turns = route.centre.map((s) => s.turn)
  assert.deepEqual(turns.map((t) => Math.sign(t)).map(Math.abs), [0, 1, 0, 1, 0, 1, 1, 0])
  const bends = turns.filter(Boolean)
  for (let i = 1; i < bends.length; i++) assert.equal(Math.sign(bends[i]), -Math.sign(bends[i - 1]))
  assert.equal(route.centre.at(-1).to, route.length)
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) assert.equal(Math.sign(createRoute(seed).centre[1].turn) !== 0, true)
  assert.ok(new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => Math.sign(createRoute(seed).centre[1].turn))).size === 2, 'the seed decides the side of bend 1')
})

test('centreAt: one metre of distance is one metre of road, with no jump where a range ends', () => {
  assert.deepEqual(centreAt(route, 0), { x: 0, z: 0, heading: 0 })
  assert.deepEqual(centreAt(route, 20), { x: 0, z: 20, heading: 0 })
  const STEP = 0.25
  let before = centreAt(route, -10)
  assert.deepEqual(before, { x: 0, z: -10, heading: 0 }, 'the first straight runs on behind the start')
  for (let d = -10 + STEP; d <= route.length + 30; d += STEP) {
    const at = centreAt(route, d)
    const moved = Math.hypot(at.x - before.x, at.z - before.z)
    assert.ok(moved <= STEP + 1e-9 && moved > STEP * 0.999, `at ${d} the road moved ${moved}`)
    assert.ok(Math.abs(at.heading - before.heading) < 0.01, `at ${d} the heading jumped`)
    // The road runs where it points.
    assert.ok(Math.abs(Math.atan2(at.x - before.x, at.z - before.z) - (at.heading + before.heading) / 2) < 1e-6, `at ${d} the heading is not the direction of travel`)
    before = at
  }
  const end = centreAt(route, route.length)
  const beyond = centreAt(route, route.length + 10)
  assert.equal(beyond.heading, end.heading, 'the last straight runs on beyond the gate')
})

// ---- Milestone 2: the three lines and the stone blocks

const L = -LANE_OFFSET
const C = 0
const R = LANE_OFFSET

test('lines: every enemy stands on the line the game design gives its slot, the keeper on the centre line', () => {
  assert.deepEqual(husks.map((e) => e.offset), [C, C, R, L, C, R, C, L, L, R, C, L, R, C, R, C, L, C])
  assert.equal(route.enemies.at(-1).offset, C)
})

test('blocks: four stone blocks at the distances of the level plan, with no shift, and the seed\'s last draw picks the side of block 2', () => {
  assert.deepEqual(route.blocks.map((b) => [b.id, b.distance]), [['block-1', 70], ['block-2', 97], ['block-3', 126], ['block-4', 142]])
  const sides = new Set()
  for (let seed = 1; seed <= 40; seed++) {
    const r = createRoute(seed)
    assert.deepEqual(r.blocks.map((b) => [b.distance, b.offset]).filter((_, i) => i !== 1), [[70, C], [126, R], [142, C]], `seed ${seed}`)
    // The draw order: the side of bend 1, four bend sizes, nine slot shifts, then this one.
    const rand = mulberry32(seed)
    for (let i = 0; i < 14; i++) rand()
    assert.equal(r.blocks[1].offset, rand() < 0.5 ? L : R, `seed ${seed}: the 15th number drawn`)
    sides.add(r.blocks[1].offset)
  }
  assert.equal(sides.size, 2, 'the seed decides the side of block 2')
})

test('every seed keeps what the route must keep: three lines, a free line beside every block, no block in an enemy\'s walk, none beyond the keeper\'s post', () => {
  const T = tuning
  for (let seed = 1; seed <= 200; seed++) {
    const r = createRoute(seed)
    for (const thing of [...r.enemies, ...r.blocks]) assert.ok([L, C, R].includes(thing.offset), `seed ${seed}: ${thing.id} stands on none of the three lines`)
    for (const b of r.blocks) {
      const abreast = r.blocks.filter((other) => Math.abs(other.distance - b.distance) < T.blockDepth)
      assert.ok(new Set(abreast.map((other) => other.offset)).size < 3, `seed ${seed}: no line is free at ${b.distance}`)
      assert.ok(b.distance < r.length - r.keeperPost, `seed ${seed}: ${b.id} stands beyond the keeper's post`)
      for (const e of r.enemies.filter((enemy) => enemy.offset === b.offset)) {
        // Where the enemy would touch a runner who never swings: a husk walks to meet it, the keeper waits at its post.
        const met = e.kind === 'husk' ? ((e.distance - T.touchDistance) * T.runSpeed) / (T.runSpeed + T.huskSpeed) + T.touchDistance : e.distance
        assert.ok(b.distance + T.blockDepth / 2 < met || b.distance - T.blockDepth / 2 > e.distance, `seed ${seed}: ${b.id} stands in the walk of ${e.id}`)
      }
    }
  }
})
