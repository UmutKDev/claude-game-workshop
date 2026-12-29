// The route of design/levels.md, made in node by the same route.js the browser loads.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SEED, MIN_GAP, LANE_OFFSET, GROUPS, REGIONS, STOPS, mulberry32, createRoute, centreAt, regionAt } from '../src/route.js'
import { STEPS_PER_SECOND, tuning, createState, step, walkOf } from '../src/state.js'

const route = createRoute()
const foes = route.enemies.filter((e) => e.kind !== 'keeper')

test('the generator is pinned: seed 1 starts with the same numbers on every machine', () => {
  const rand = mulberry32(1)
  assert.deepEqual([rand(), rand(), rand()], [0.6270739405881613, 0.002735721180215478, 0.5274470399599522])
})

test('the route is plain frozen data in the shape the technical design names', () => {
  assert.equal(SEED, 7341)
  assert.equal(route.seed, SEED)
  assert.deepEqual(Object.keys(route).sort(), ['blocks', 'centre', 'checkpoints', 'enemies', 'keeperPost', 'laneOffset', 'length', 'regions', 'seed', 'stops'])
  assert.equal(route.laneOffset, LANE_OFFSET)
  assert.deepEqual(route, JSON.parse(JSON.stringify(route)), 'nothing but numbers, strings, arrays and plain objects')
  for (const e of route.enemies) assert.deepEqual(Object.keys(e), ['id', 'kind', 'meet', 'distance', 'offset'])
  for (const b of route.blocks) assert.deepEqual(Object.keys(b), ['id', 'distance', 'offset'])
  assert.ok(Object.isFrozen(route) && Object.isFrozen(route.enemies) && Object.isFrozen(route.enemies[0]) && Object.isFrozen(route.centre[0]) && Object.isFrozen(route.blocks) && Object.isFrozen(route.blocks[0]), 'the route is made once and never written to')
})

test('the same seed gives the same route, another seed another one', () => {
  assert.deepEqual(createRoute(), createRoute(SEED))
  assert.notDeepEqual(createRoute(SEED + 1).centre, route.centre)
  assert.deepEqual(createRoute(SEED + 1).enemies, route.enemies, 'where an enemy is met is level design: no seed moves it')
})

test('placement: the groups in road order, each enemy asleep as far beyond its meeting place as it walks, and the keeper at its post', () => {
  const counts = { husk: 0, stalker: 0, archer: 0 }
  assert.deepEqual(foes.map((e) => [e.id, e.kind, e.meet, e.offset]), GROUPS.flat().map(([meet, line, kind]) => [`${kind}-${++counts[kind]}`, kind, meet, line * LANE_OFFSET]))
  for (const e of foes) assert.ok(Math.abs(e.distance - e.meet - walkOf(e.kind)) <= 0.05 + 1e-9, `${e.id}: ${e.distance}`)
  const post = route.length - route.keeperPost
  assert.deepEqual(route.enemies.at(-1), { id: 'keeper', kind: 'keeper', meet: post, distance: post, offset: 0 })
  assert.equal(route.enemies.filter((e) => e.kind === 'keeper').length, 1, 'one keeper, so one hit of a run is the final blow (isFinalBlow in src/state.js)')
  assert.ok(foes.every((e) => e.distance < post), 'nobody sleeps beyond the keeper\'s post')
})

test('the meeting places come in road order and no two are nearer than MIN_GAP', () => {
  const meets = route.enemies.map((e) => e.meet)
  const gaps = meets.slice(1).map((meet, i) => meet - meets[i])
  assert.ok(Math.min(...gaps) >= MIN_GAP, `the smallest is ${Math.min(...gaps)} m`)
  // One swing has to be over before the next enemy is in reach, or a group on one line could not be struck.
  const swing = tuning.swingWindup + tuning.swingActive + tuning.swingRecovery
  assert.ok((MIN_GAP * STEPS_PER_SECOND) / tuning.runSpeed >= swing, 'MIN_GAP leaves time for a whole swing')
})

test('regions: three of 180 m one after the other, each starting at a checkpoint, and regionAt names the one a point lies in', () => {
  assert.deepEqual(route.regions, REGIONS)
  assert.deepEqual(REGIONS.map((r) => [r.id, r.from, r.to]), [['forest', 0, 180], ['graveyard', 180, 360], ['court', 360, route.length]])
  assert.ok(REGIONS.every((r) => route.checkpoints.includes(r.from)))
  assert.ok(REGIONS.every((r) => r.title.length > 0))
  assert.deepEqual([-10, 0, 179.9, 180, 359.9, 360, route.length + 30].map((d) => regionAt(d).id), ['forest', 'forest', 'forest', 'graveyard', 'graveyard', 'court', 'court'])
  for (const region of REGIONS) {
    const { from, to, turn } = route.centre.find((range) => region.from < range.to)
    assert.ok(turn === 0 && from <= region.from && to > region.from, `${region.id} starts on a straight: its arch stands there`)
  }
})

test('stops: a retry starts at the first metre of a region or before the keeper, and each has a title for the screen', () => {
  assert.deepEqual(route.stops, STOPS)
  assert.deepEqual(route.checkpoints, STOPS.map((stop) => stop.at))
  assert.deepEqual(STOPS.slice(0, -1), REGIONS.map((r) => ({ at: r.from, title: r.title })))
  assert.ok(STOPS.every((stop, i) => stop.title.length > 0 && (i === 0 || stop.at > STOPS[i - 1].at)))
  assert.equal(new Set(STOPS.map((stop) => stop.title)).size, STOPS.length)
  assert.deepEqual(route.enemies.filter((e) => e.meet > STOPS.at(-1).at).map((e) => e.id), ['keeper'], 'the last one has the keeper alone before it')
})

// Each enemy as a runner meets it who never strikes, keeps to its line and cannot be stopped: a
// touch distance and a bolt width of -1 leave no touch, every enemy stands on the runner's line and
// the blocks are taken away. The place is the first one at which the enemy is no longer ahead.
function metAt(from) {
  const onOneLine = { ...route, blocks: [], enemies: route.enemies.map((e) => ({ ...e, offset: 0 })) }
  const state = createState(onOneLine, { ...tuning, touchDistance: -1, boltHalfWidth: -1 }, from)
  const met = new Map()
  const woke = [] // the id of each enemy-woke
  while (state.phase === 'running' && state.runner.distance < route.length) {
    for (const event of step(state, {})) if (event.name === 'enemy-woke') woke.push(event.enemyId)
    for (const e of state.enemies) if (!met.has(e.id) && e.distance <= state.runner.distance) met.set(e.id, state.runner.distance)
  }
  return { met, woke, ahead: route.enemies.filter((e) => e.meet > from) }
}

for (const from of route.checkpoints) {
  test(`a run from ${from} m meets every enemy ahead at its meeting place, within 0.2 m`, () => {
    const { met, ahead } = metAt(from)
    const off = ahead.filter((e) => !(Math.abs(met.get(e.id) - e.meet) <= 0.2)).map((e) => `${e.id} is met at ${met.get(e.id)?.toFixed(1)} m, not at ${e.meet} m`)
    assert.deepEqual(off, [])
  })
}

for (const from of route.checkpoints) {
  test(`in a run from ${from} m each enemy still to be met wakes once, and one met before it not at all`, () => {
    const { woke, ahead } = metAt(from)
    assert.deepEqual([...woke].sort(), ahead.map((e) => e.id).sort())
  })
}

test('centre line: ranges without a hole, straights and bends in turn, neighbouring bends turn opposite ways, start and finish are straight', () => {
  for (const seed of [SEED, 1, 2, 3, 4, 5, 6, 7, 8]) {
    const { centre } = createRoute(seed)
    assert.equal(centre[0].from, 0)
    assert.equal(centre.at(-1).to, route.length)
    for (let i = 1; i < centre.length; i++) assert.equal(centre[i].from, centre[i - 1].to)
    assert.deepEqual(centre.map((range) => range.turn !== 0), centre.map((_, i) => i % 2 === 1), 'a straight, a bend, and so on to the last straight')
    const bends = centre.map((range) => range.turn).filter(Boolean)
    assert.equal(bends.length, 8)
    for (const turn of bends) assert.ok(Math.abs(turn) >= 0.4 && Math.abs(turn) <= 0.7, `seed ${seed}: a bend of ${turn}`)
    for (let i = 1; i < bends.length; i++) assert.equal(Math.sign(bends[i]), -Math.sign(bends[i - 1]))
  }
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

test('blocks: every seed has them at the same distances, and its last draws pick the side of the ones with no line of their own', () => {
  const drawn = new Map() // block id -> the offsets seen
  for (let seed = 1; seed <= 40; seed++) {
    const r = createRoute(seed)
    assert.deepEqual(r.blocks.map((b) => [b.id, b.distance]), route.blocks.map((b, i) => [`block-${i + 1}`, b.distance]), `seed ${seed}`)
    for (const b of r.blocks) drawn.set(b.id, new Set([...(drawn.get(b.id) ?? []), b.offset]))
  }
  const sided = route.blocks.filter((b) => drawn.get(b.id).size > 1).map((b) => b.id)
  assert.deepEqual(sided, ['block-2', 'block-6', 'block-8'], 'one in each region')
  for (const id of sided) assert.deepEqual([...drawn.get(id)].sort((a, b) => a - b), [L, R], `${id} never stands on the centre line`)
  // The draw order: the side of bend 1, one size for each bend, then these.
  const bends = route.centre.filter((range) => range.turn).length
  for (let seed = 1; seed <= 40; seed++) {
    const rand = mulberry32(seed)
    for (let i = 0; i < 1 + bends; i++) rand()
    for (const id of sided) assert.equal(createRoute(seed).blocks.find((b) => b.id === id).offset, rand() < 0.5 ? L : R, `seed ${seed}: ${id}`)
  }
})

test('every seed keeps what the route must keep: three lines, a free line beside every block, none beyond the keeper\'s post', () => {
  const T = tuning
  for (let seed = 1; seed <= 200; seed++) {
    const r = createRoute(seed)
    for (const thing of [...r.enemies, ...r.blocks]) assert.ok([L, C, R].includes(thing.offset), `seed ${seed}: ${thing.id} stands on none of the three lines`)
    for (const b of r.blocks) {
      const abreast = r.blocks.filter((other) => Math.abs(other.distance - b.distance) < T.blockDepth)
      assert.ok(new Set(abreast.map((other) => other.offset)).size < 3, `seed ${seed}: no line is free at ${b.distance}`)
      assert.ok(b.distance < r.length - r.keeperPost, `seed ${seed}: ${b.id} stands beyond the keeper's post`)
    }
  }
})

test('on every seed no block stands between an enemy\'s post and its meeting place on its own line: it would walk through the stone', () => {
  const inTheWalk = new Set()
  for (let seed = 1; seed <= 200; seed++) {
    const { blocks, enemies } = createRoute(seed)
    for (const b of blocks) {
      for (const e of enemies) if ((e.kind === 'stalker' || e.offset === b.offset) && b.distance + tuning.blockDepth / 2 >= e.meet && b.distance - tuning.blockDepth / 2 <= e.distance) inTheWalk.add(`${b.id} at ${b.distance} m stands in the walk of ${e.id}, ${e.distance} to ${e.meet} m`)
    }
  }
  assert.deepEqual([...inTheWalk], [])
})
