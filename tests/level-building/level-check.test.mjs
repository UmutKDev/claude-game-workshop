import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bodyMoves, checkLevel, createWorld, explore, planOf, roomFacts } from '../../plugins/level-building/scripts/level-check.mjs'

const script = fileURLToPath(new URL('../../plugins/level-building/scripts/level-check.mjs', import.meta.url))
const page = fileURLToPath(new URL('../../plugins/level-building/skills/level-building/references/level-file.md', import.meta.url))
// The example of the format page is the fixture: what the page shows is what the script accepts.
const text = /```json\n([\s\S]*?)```/.exec(readFileSync(page, 'utf8'))[1]
const example = () => JSON.parse(text)
const thing = (level, id) => level.things.find((t) => t.id === id)
// A stride of one metre is enough to find these, and quicker. The example itself is walked with the usual half metre.
const COARSE = { spacing: 1 }
const after = (change) => { const level = example(); change(level); return checkLevel(level, COARSE) }
const has = (list, pattern) => assert.ok(list.some((one) => pattern.test(one)), `${pattern} not in ${JSON.stringify(list, null, 1)}`)
const body = example().body
// A closed yard, floor at 0, for what the gatehouse does not have.
const yard = (things, more = {}) => ({
  body, start: [0, 0, -8], goal: [0, 0, 8], ...more,
  things: [{ id: 'floor', kind: 'floor', at: [0, -0.5, 0], size: [20, 0.5, 20] },
    ...[[-10.2, 0, 0.4, 20.8], [10.2, 0, 0.4, 20.8], [0, -10.2, 20.8, 0.4], [0, 10.2, 20.8, 0.4]].map(([x, z, w, d], i) => ({ id: `side-${i}`, kind: 'wall', group: 'yard', at: [x, -0.5, z], size: [w, 4, d] })), ...things],
})

test('the example of the format page has no error and no note', () => {
  const { errors, notes, numbers } = checkLevel(example())
  assert.deepEqual([errors, notes], [[], []])
  assert.ok(numbers.markInSight > 0.8 && numbers.loops === 1)
})

// Ten faults, planted one at a time.
test('a thing in the air', () => has(after((l) => { thing(l, 'crate').at[1] = 0.4 }).errors, /crate hangs 0\.4 m in the air/))
// A pit between the two floors, closed on all sides.
const pit = (level, metres, deep) => {
  const north = thing(level, 'floor-north')
  Object.assign(thing(level, 'ditch'), { at: [0, -deep - 0.5, 12 + metres / 2], size: [10, 0.5, metres] })
  north.size[2] = 17.5 - metres
  north.at[2] = 12 + metres + north.size[2] / 2
  for (const id of ['wall-west', 'wall-east']) { thing(level, id).at[1] = -deep - 0.5; thing(level, id).size[1] = deep + 4 }
  for (const [id, z] of [['pit-south', 11.8], ['pit-north', 12.2 + metres]]) level.things.push({ id, kind: 'wall', group: 'shell', at: [0, -deep - 0.5, z], size: [10, deep, 0.4] })
}
test('a pit without a way out, and the jump over it is then on the way', () => {
  const { errors, numbers } = after((l) => pit(l, 2.5, 2))
  assert.equal(errors.length, 1, errors.join())
  has(errors, /no way on and no way back from x .*, z 13/)
  assert.ok(numbers.leastSpare > 0.2, String(numbers.leastSpare))
})
test('a hole in the floor', () => has(yard2(({ things }) => { things[0].at[0] = -5.5; things[0].size[0] = 9; things.push({ id: 'other', kind: 'floor', at: [4.95, -0.5, 0], size: [10.1, 0.5, 20] }, { id: 'bridge', kind: 'floor', at: [-0.55, -0.5, -5.45], size: [0.9, 0.5, 9.1] }, { id: 'bridge-2', kind: 'floor', at: [-0.55, -0.5, 5.45], size: [0.9, 0.5, 9.1] }) }).errors, /walks out of the world near x -0\.[56]/))
test('a wall that ends before the corner', () => has(after((l) => { thing(l, 'wall-east').size[2] = 26; thing(l, 'wall-east').at[2] = 13 }).errors, /out of the world near x 5\.\d, z 2[789]/))
test('a gap that no jump crosses', () => has(after((l) => pit(l, 5.5, 3)).errors, /the goal at x 0, z 27 cannot be reached/))
test('a jump that leaves no time', () => {
  has(after((l) => pit(l, 4, 3)).notes, /the jump at .* leaves 0(\.1\d?)? s to press the key/)
  assert.ok(!after((l) => pit(l, 2.8, 3)).notes.some((n) => /press the key/.test(n)))
})
test('a key behind its own door', () => {
  const { errors } = after((l) => { thing(l, 'key').at = [3.6, 0, 24]; l.events[1].at = [3.6, 0, 24] })
  has(errors, /goal .* cannot be reached/)
  has(errors, /key at .* cannot be reached/)
})
test('a doorway too low for the body', () => has(after((l) => l.things.push({ id: 'beam', kind: 'beam', group: 'shell', at: [0, 1.5, 21], size: [2, 1.5, 0.4] })).errors, /goal .* cannot be reached/))
test('a landmark hidden behind a wall, and a long way without an event', () => {
  const { notes } = after((l) => { l.events = []; l.body.speed = 0.9; l.body.reach = 0.81; l.body.jump = 1.2; l.marks[0].height = 2; thing(l, 'tower').size[1] = 2; thing(l, 'ditch').at[1] = -0.6; thing(l, 'wall-north').size[1] = 6; l.goal = [-3.8, 1.2, 27.5]; l.things.push({ id: 'screen', kind: 'wall', group: 'shell', at: [-2, 0, 25.5], size: [0.3, 3, 6] }) })
  has(notes, /without an event/)
  has(notes, /shows neither it nor another landmark/)
})
test('a landmark further on counts while the next one is hidden', () => {
  const { numbers } = after((l) => { l.marks.unshift({ id: 'well', at: [4.5, 0, 25], height: 0.5 }); l.things.push({ id: 'screen', kind: 'wall', at: [4.4, 0, 22.5], size: [1.2, 3, 0.3] }) })
  assert.ok(numbers.markInSight > 0.8, `${numbers.markInSight}`)
})
test('one tree copied ten times without a turn, and a crate in a wall', () => {
  const trees = (turn) => Array.from({ length: 10 }, (_, i) => ({ id: `tree-${i}`, kind: 'tree', at: [-7 + (i % 5) * 3.2, 0, i < 5 ? -3 : 3], size: [2, 5, 2], foot: [0.4, 0.4], turn: turn * i }))
  has(checkLevel(yard(trees(0)), COARSE).notes, /tree: 10 of 10 look exactly like the nearest one/)
  assert.deepEqual(checkLevel(yard(trees(77)), COARSE).notes, [])
  has(checkLevel(yard([{ id: 'box', kind: 'crate', at: [9.8, 0, 0], size: [1, 1, 1] }]), COARSE).notes, /1 times two things stand in one another \(crate and wall 1\), deepest box in side-1/)
})

function yard2(change) { const level = yard([]); change(level); return checkLevel(level) }

test('no false alarm: stones on stones, a tree with a wide crown on a slope, a lamp that hangs', () => {
  const stones = [0, 1, 2].flatMap((row) => Array.from({ length: 6 }, (_, i) => ({ id: `stone-${row}-${i}`, kind: 'stone', row: true, at: [-3 + i + (row % 2) / 2, row * 0.5, 2], size: [0.98, 0.5, 0.5] })))
  assert.deepEqual(checkLevel(yard([...stones, { id: 'lamp', kind: 'lamp', hangs: true, at: [2, 2.2, 0], size: [0.3, 0.4, 0.3], solid: false }]), COARSE).errors, [])
  const heights = Array.from({ length: 21 }, (_, j) => Array.from({ length: 21 }, (_, i) => (i > 0 && j > 0 && i < 20 && j < 20 ? i * 0.3 : 0) + 1))
  const hill = { body, start: [0, 3, 0], goal: [6, 5, 0], ground: { from: [-10, -10], cell: 1, heights }, things: [{ id: 'pine', kind: 'tree', at: [3, 4.8, 3], size: [4, 7, 4], foot: [0.4, 0.4] }, { id: 'hut', kind: 'hut', at: [-4, 2.8, -4], size: [4, 2.5, 4] }] }
  const { errors, notes } = checkLevel(hill, COARSE)
  assert.ok(!errors.some((e) => /hangs/.test(e)), errors.join())
  has(notes, /hut has an edge 0\.\d+ m above the slope/)
  assert.ok(!notes.some((n) => /pine/.test(n)))
})

test('ground with an open edge lets one walk off it', () => {
  const heights = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]
  has(checkLevel({ body, start: [2, 0, 2], goal: [3, 0, 3], ground: { from: [0, 0], cell: 1, heights }, things: [] }).errors, /walks out of the world/)
})

test('a slope the body cannot climb, a ramp it can, and a step above its limit', () => {
  const up = (size, more) => yard([{ id: 'way', kind: 'way', at: [0, 0, 0], size, ramp: true, ...more }, { id: 'top', kind: 'way', at: [0, 0, size[2] / 2 + 1.5], size: [4, size[1], 3] }], { body: { ...body, jump: undefined, reach: undefined }, goal: [0, size[1], size[2] / 2 + 2] })
  assert.deepEqual(checkLevel(up([4, 2, 4]), COARSE).errors, [])
  has(checkLevel(up([4, 5, 4]), COARSE).errors, /cannot be reached/)
  const step = (h) => checkLevel(yard([{ id: 'stage', kind: 'stage', at: [0, 0, 5], size: [20, h, 10] }], { body: { ...body, jump: undefined, reach: undefined }, goal: [0, h, 8] }), COARSE).errors
  assert.deepEqual(step(0.3), [])
  has(step(0.35), /cannot be reached/)
})

test('the plain body jumps as high and as far as the file says', () => {
  const ledge = (h) => checkLevel(yard([{ id: 'stage', kind: 'stage', at: [0, 0, 5], size: [20, h, 10] }], { goal: [0, h, 8] }), COARSE).errors
  assert.deepEqual(ledge(1.1), [])
  has(ledge(1.3), /cannot be reached/)
  const world = createWorld(yard([]))
  const landed = bodyMoves(world, { ...body, step: 0 }).move([0, 0, 9.6], [0, 1], 0.5)
  assert.ok(landed.every((m) => m.at[2] < 10), 'a wall stops it')
})

test('a game hands in its own movement', () => {
  const calls = []
  const move = (from, [dx, dz], length) => { calls.push(from); const to = [from[0] + dx * length, 0, from[2] + dz * length]; return Math.hypot(to[0], to[2]) < 5 ? [{ at: to, kind: 'walk' }] : [{ fell: to }] }
  const level = { body, start: [0, 0, 0], goal: [3, 0, 0], things: [{ id: 'floor', at: [0, -0.5, 0], size: [40, 0.5, 40] }] }
  has(checkLevel(level, { move }).errors, /walks out of the world/)
  assert.ok(calls.length > 100)
  assert.equal(explore({ start: [0, 0, 0], move: () => [] }).places.length, 1)
})

test('rooms: loops, single doors and the staircase everybody has to use', () => {
  const house = [['hall', 'landing'], ['landing', 'attic'], ['hall', 'kitchen'], ['kitchen', 'pantry']]
  assert.deepEqual(roomFacts({ start: 'hall', goal: 'attic', ways: house }), { rooms: 5, loops: 0, oneDoor: ['pantry'], everyWay: ['landing'], unreached: [] })
  assert.deepEqual(roomFacts({ start: 'hall', goal: 'attic', ways: [...house, ['kitchen', 'attic']] }).everyWay, [])
})

test('a misspelt threshold is refused, a locked thing is not', () => {
  has(after((l) => { l.limits = { quite: 40 } }).errors, /quite.* is not one of air/)
  assert.deepEqual(after((l) => { thing(l, 'crate').locked = true }).errors, [])
})
test('a lintel between two walls and a floor let into the ground are no faults', () => {
  const { errors, notes } = after((l) => { l.things.push({ id: 'lintel', kind: 'wall', group: 'shell', at: [0, 2.6, 21], size: [2, 0.4, 0.4] }) })
  assert.deepEqual([errors, notes], [[], []])
  const slab = checkLevel({ body, start: [2, 0, 2], goal: [3, 0, 3], ground: { from: [0, 0], cell: 1, heights: Array(5).fill([0, 0, 0, 0, 0]) }, things: [{ id: 'slab', kind: 'floor', at: [2, -0.2, 2], size: [3, 0.3, 3] }] })
  assert.deepEqual(slab.notes.filter((n) => /slab/.test(n)), [])
})
test('a jump up a slope lands on it and does not sink into it', () => {
  const heights = Array.from({ length: 11 }, () => Array.from({ length: 11 }, (_, i) => Math.max(0, i - 5) * 0.5))
  // From many places: the body only slips under the ground when a step ends just above it.
  for (let x = 0.5; x < 1.5; x += 0.02) {
    const world = createWorld({ body, ground: { from: [-5, -5], cell: 1, heights }, things: [{ id: 'stone', kind: 'stone', at: [x + 0.7, 0.5, 0], size: [0.4, 0.9, 0.4] }] })
    const jump = bodyMoves(world, body).move([x, x / 2, 0], [1, 0], 0.5).find((m) => m.kind === 'jump')
    assert.ok(jump.at && jump.at[1] > world.groundAt(jump.at[0], 0) - 0.01, `${x} ${JSON.stringify(jump)}`)
  }
})
test('stairs that end below the ledge', () => has(after((l) => { thing(l, 'stairs').size[1] = 0.7 }).notes, /stairs ends 0\.5 m below the floor there/))
test('a locked door one can walk round', () => has(after((l) => { thing(l, 'door').size[0] = 0.9; thing(l, 'door').at[0] = -0.55 }).notes, /door .* can be walked round/))
test('a second locked door one can walk round, behind the first', () => {
  const { notes } = after((l) => { l.things.push({ id: 'chest', kind: 'chest', at: [-3, 0, 24], size: [0.5, 0.5, 0.5] }, { id: 'grate', kind: 'door', at: [0, 0, 24], size: [2, 2.4, 0.2], opens: 'seal' }, { id: 'seal', kind: 'key', at: [4, 0, 28], size: [0.2, 0.2, 0.2], solid: false }) })
  has(notes, /grate .* can be walked round: both its sides are reached without seal/)
  assert.ok(!notes.some((n) => /door .* can be walked round/.test(n)))
})
test('one chair for a giant, one tree without a trunk, a coin inside a crate, an event nobody meets', () => {
  const { notes } = after((l) => {
    for (const i of [0, 1, 2, 3]) l.things.push({ id: `chair-${i}`, kind: 'chair', at: [-4, 0, 8 - i], size: i ? [0.5, 1, 0.5] : [1, 1.9, 1] }, { id: `bush-${i}`, kind: 'bush', at: [4, 0, 8 - i * 1.5], size: [1 + i / 9, 1 + i / 5, 1], ...(i && { foot: [0.2, 0.2] }) })
    l.things.push({ id: 'coin', kind: 'coin', at: [3.6, 0.3, 17.5], size: [0.2, 0.2, 0.2], solid: false, take: true })
    l.events.push({ what: 'the owl', at: [30, 0, 10] })
  })
  for (const line of [/chair-0 is 2 times larger than the usual chair/, /bush-0 has no "foot"/, /coin is hidden inside crate/, /the event "the owl"/]) has(notes, line)
  assert.ok(!notes.some((n) => /chair-1|bush-2/.test(n)))
})
test('a wall of ground is not climbed at a slant, and a cliff is no hole', () => {
  // 45 degrees along x, the body climbs 40: at 45 degrees to the slope the way itself rises by only 35.
  const ground = (rise) => ({ from: [-10, -10], cell: 1, heights: Array.from({ length: 21 }, () => Array.from({ length: 21 }, (_, i) => Math.max(0, i - 10) * rise)) })
  const walker = { ...body, slope: 40, jump: undefined, reach: undefined }
  const level = (rise) => ({ body: walker, start: [-5, 0, 0], goal: [6, 6 * rise, 0], ground: ground(rise), things: yard([]).things.slice(1).map((t) => ({ ...t, size: [t.size[0], 30, t.size[2]], at: t.at.map((v) => v * 0.94) })) })
  has(checkLevel(level(1), COARSE).errors, /goal .* cannot be reached/)
  assert.deepEqual(checkLevel(level(0.7), COARSE).errors, [])
  assert.ok(!checkLevel(level(8), COARSE).errors.some((e) => /out of the world/.test(e)))
})
test('a step up onto a ramp is a step', () => {
  const things = [{ id: 'ramp', kind: 'ramp', at: [0, 0.2, 0], size: [4, 1, 3], ramp: true, hangs: true }]
  const move = bodyMoves(createWorld({ body, things: [{ id: 'floor', kind: 'floor', at: [0, -0.5, 0], size: [20, 0.5, 20] }, ...things] }), body).move
  assert.ok(move([0, 0, -2], [0, 1], 1)[0].at[1] > 0.2)
})
test('a landmark seen from the last steps only', () => {
  has(after((l) => { l.marks[0].height = 2; thing(l, 'tower').size[1] = 2; l.goal = [0, 0, 28.5]; thing(l, 'wall-north').size[1] = 6 }).notes, /the landmark tower is seen from \d+ percent/)
})
test('stairs too steep, a beam a little too low, a crate over an edge, a well sunk in a terrace', () => {
  const { notes, errors } = checkLevel(yard([
    { id: 'stage', kind: 'stage', at: [6, 0, 0], size: [6, 1, 6] }, { id: 'crate', kind: 'crate', at: [2.9, 1, 0], size: [1, 1, 1] }, { id: 'well', kind: 'well', at: [7, 0.2, 0], size: [1, 1, 1] },
    { id: 'steep', kind: 'stairs', at: [6, 0, -4], size: [2, 1, 0.8], ramp: true },
    { id: 'beam', kind: 'beam', group: 'arch', at: [-5, 1.6, 0], size: [2, 0.3, 0.3] }, ...[-6.2, -3.8].map((x, i) => ({ id: `post-${i}`, kind: 'post', group: 'arch', at: [x, 0, 0], size: [0.4, 2, 0.3] })),
  ]), COARSE)
  for (const line of [/steep is 51\.3 degrees steep/, /under beam .* are 1\.6 m/, /crate stands with 60 percent of its foot over an edge/, /well is more than half under the ground/]) has(notes, line)
  assert.deepEqual(errors, [])
})
test('no false alarm: a roof on two walls, a bridge between two banks', () => {
  const walls = [-3, 3].map((x, i) => ({ id: `w-${i}`, kind: 'wall', group: 'hut', at: [x, 0, 0], size: [0.2, 2.5, 4] }))
  const banks = [-3, 3].map((x, i) => ({ id: `bank-${i}`, kind: 'bank', at: [x, 0, 6], size: [2, 1, 4] }))
  const { errors, notes } = checkLevel(yard([...walls, { id: 'roof', kind: 'roof', group: 'hut', at: [0, 2.5, 0], size: [6.6, 0.2, 4.4] }, ...banks, { id: 'plank', kind: 'deck', at: [0, 0.8, 6], size: [4, 0.2, 1.5] }], { goal: [0, 0, 3] }), COARSE)
  assert.ok(![...errors, ...notes].some((n) => /roof|plank/.test(n)), JSON.stringify([errors, notes]))
})
test('earth that comes through a floor', () => {
  const heights = Array.from({ length: 9 }, (_, j) => Array.from({ length: 9 }, (_, i) => (i === 3 && j === 3 ? 0.6 : 0)))
  const { notes } = checkLevel({ body, start: [2, 0, 2], goal: [6, 0, 6], ground: { from: [0, 0], cell: 1, heights }, things: [{ id: 'planks', kind: 'floor', at: [4, -0.2, 4], size: [6, 0.3, 6] }] })
  has(notes, /the ground comes 0\.\d+ m through planks at x [23]/)
})
test('the gaps that are meant to be jumped', () => {
  const jumps = (north) => after((l) => { thing(l, 'floor-north').at[2] += north / 2; thing(l, 'floor-north').size[2] -= north; thing(l, 'ditch').size[2] += north; l.jumps = [{ from: [0, 0, 11], to: [0, 0, 18] }] })
  assert.deepEqual(jumps(0).errors, [])
  has(jumps(1.4).notes, /the jump at x 0, z 11 leaves 0\.1\d s/)
  has(jumps(3).errors, /the jump from x 0, z 11 to x 0, z 18 cannot be made/)
  has(after((l) => { l.jumps = [{ from: [0, 0, 15.5], to: [0, 0, 18] }] }).notes, /there is nothing to jump, one walks/)
  has(after((l) => { l.jumps = [{ from: [0, 0, 11] }] }).errors, /each needs "from" and "to"/)
})
test('what cannot be read is said in one line each, and nothing is walked', () => {
  const { errors, map } = after((l) => { l.goal = [1, 2]; delete l.body.speed; thing(l, 'crate').size = [1, 0, 1]; thing(l, 'key').id = 'crate'; thing(l, 'stairs').rmap = true; l.body.reach = 0 })
  for (const p of [/"goal" has to be/, /"speed" has to be/, /crate: "size"/, /the id is there twice/, /"rmap" is not a field/, /"jump" and "reach" belong together/, /door: nothing has the id "key"/]) has(errors, p)
  assert.equal(map, undefined)
})

test('command line: exit codes, the plan, wrong use', () => {
  const dir = mkdtempSync(join(tmpdir(), 'level-check-'))
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' })
  try {
    writeFileSync(join(dir, 'good.json'), text)
    const bad = example(); thing(bad, 'crate').at[1] = 1
    writeFileSync(join(dir, 'bad.json'), JSON.stringify(bad))
    assert.match(run('good.json', '--spacing', '1').stdout, /gatehouse: 0 errors, 0 notes/)
    assert.equal(run('good.json', '--spacing', '1').status, 0)
    assert.equal(run('bad.json', '--spacing', '1').status, 1)
    assert.equal(run('plan', 'good.json', 'plan.svg', '--spacing', '1').status, 0)
    assert.match(readFileSync(join(dir, 'plan.svg'), 'utf8'), /^<svg[\s\S]*<polyline[\s\S]*<\/svg>$/)
    for (const args of [[], ['good.json', '--spacing', 'x'], ['plan', 'good.json'], ['a', 'b']]) assert.equal(run(...args).status, 2, args.join(' '))
    assert.equal(run('missing.json').status, 1)
  } finally { rmSync(dir, { recursive: true, force: true }) }
  assert.match(planOf(example(), checkLevel(example(), COARSE)), /<rect/)
})
