#!/usr/bin/env node
// Reads a level as data and reports what a player would run into: a goal that cannot be reached, a pit without a
// way out, a floor with a hole, a jump that leaves no time, things that hang in the air, a landmark nobody sees, a
// long stretch with nothing. `plan` draws the same walk from above as an SVG.
// The walk is made by a plain body with the numbers of the file. A game in JavaScript hands in its own movement:
// checkLevel(level, { move }). The format is described in skills/level-building/references/level-file.md.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const USAGE = `usage: node level-check.mjs <level.json> [--spacing <metres, 0.5>]
       node level-check.mjs plan <level.json> <plan.svg> [--spacing <metres>]`
const STRIDE = 0.1 // metres between two looks at the floor
const MOST = 400000 // places a walk may hold before it starts again with twice the spacing
const NEAR = 1 // metres: close enough to have reached a thing
// Starting values, tried on few levels. Each one makes a note or decides when a gap counts as a fault.
const LIMITS = { air: 0.1, edge: 0.3, inside: 0.1, spare: 0.2, blind: 20, quiet: 20, twins: 0.15, shared: 0.6, tight: 1.25, seen: 0.25 }
const FIELDS = {
  level: ['id', 'body', 'start', 'goal', 'ground', 'things', 'marks', 'events', 'jumps', 'rooms', 'limits', 'note'],
  body: ['width', 'height', 'step', 'slope', 'speed', 'jump', 'reach', 'eye', 'note'],
  things: ['id', 'kind', 'at', 'size', 'foot', 'turn', 'solid', 'ramp', 'hangs', 'sunk', 'row', 'place', 'take', 'opens', 'group', 'locked', 'note'],
  limits: Object.keys(LIMITS),
}
const around = (n) => Array.from({ length: n }, (_, i) => [Math.cos((i * 2 * Math.PI) / n), Math.sin((i * 2 * Math.PI) / n)])
const DIRECTIONS = around(8)
const isPoint = (v, n = 3) => Array.isArray(v) && v.length === n && v.every(Number.isFinite)
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])
const round = (v, d = 1) => Number(v.toFixed(d))
const at = (p) => `x ${round(p[0])}, z ${round(p[2])}${Math.abs(p[1]) > 0.05 ? `, y ${round(p[1])}` : ''}`

function readFaults(level) {
  const errors = []
  const unknown = (o, name) => Object.keys(o ?? {}).filter((k) => !FIELDS[name].includes(k))
  for (const k of unknown(level, 'level')) errors.push(`"${k}" is not a field of a level`)
  for (const k of ['width', 'height', 'step', 'slope', 'speed']) if (!(level.body?.[k] >= 0)) errors.push(`body: "${k}" has to be a number measured in the game`)
  for (const k of unknown(level.body, 'body')) errors.push(`body: "${k}" is not a field`)
  if ((level.body?.jump > 0) !== (level.body?.reach > 0)) errors.push('body: "jump" and "reach" belong together')
  for (const k of unknown(level.limits, 'limits')) errors.push(`limits: "${k}" is not one of ${FIELDS.limits.join(', ')}`)
  for (const k of ['start', 'goal']) if (!isPoint(level[k])) errors.push(`"${k}" has to be [x, y, z]`)
  if (!Array.isArray(level.things)) errors.push('"things" has to be a list')
  for (const j of level.jumps ?? []) if (!isPoint(j.from) || !isPoint(j.to)) errors.push('jumps: each needs "from" and "to", [x, y, z] on firm floor')
  const ids = new Set()
  for (const [i, t] of (Array.isArray(level.things) ? level.things : []).entries()) {
    const name = t.id ?? `things[${i}]`
    if (t.id !== undefined && ids.has(t.id)) errors.push(`${name}: the id is there twice`)
    ids.add(t.id)
    if (!isPoint(t.at)) errors.push(`${name}: "at" has to be [x, y, z], the middle of its foot`)
    if (!isPoint(t.size) || t.size.some((v) => v <= 0)) errors.push(`${name}: "size" has to be [width, height, depth]`)
    if (t.foot && !isPoint(t.foot, 2)) errors.push(`${name}: "foot" has to be [width, depth]`)
    for (const k of unknown(t, 'things')) errors.push(`${name}: "${k}" is not a field`)
  }
  for (const t of level.things ?? []) if (t.opens && !ids.has(t.opens)) errors.push(`${t.id}: nothing has the id "${t.opens}" that opens it`)
  const g = level.ground
  if (g && !(isPoint(g.from, 2) && g.cell > 0 && Array.isArray(g.heights) && g.heights.length > 1 && g.heights.every((row) => row.length === g.heights[0].length && row.every(Number.isFinite)))) errors.push('ground: needs "from" [x, z], "cell" and "heights", rows along z of equal length')
  return errors
}

// The level as something that can be asked: how high is the floor here, does a body fit here, can one see from a to b.
export function createWorld(level) {
  const things = level.things.map((t, i) => {
    const turn = ((t.turn ?? 0) * Math.PI) / 180
    const [w, d] = t.foot ?? [t.size[0], t.size[2]]
    return { ...t, name: t.id ?? `${t.kind ?? 'thing'} ${i}`, kind: t.kind ?? 'thing', c: Math.cos(turn), s: Math.sin(turn), w, d, top: t.at[1] + t.size[1] }
  })
  const CELL = 2
  const cells = new Map()
  const solids = things.filter((t) => t.solid !== false)
  for (const t of solids) {
    const r = Math.hypot(Math.max(t.w, t.size[0]), Math.max(t.d, t.size[2])) / 2
    for (let i = Math.floor((t.at[0] - r) / CELL); i <= Math.floor((t.at[0] + r) / CELL); i++) for (let j = Math.floor((t.at[2] - r) / CELL); j <= Math.floor((t.at[2] + r) / CELL); j++) {
      const key = i * 100003 + j
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(t)
    }
  }
  const opened = new Set()
  const local = (t, x, z) => { const dx = x - t.at[0]; const dz = z - t.at[2]; return [dx * t.c - dz * t.s, dx * t.s + dz * t.c] }
  const away = (t, x, z) => { const dx = x - t.at[0]; const dz = z - t.at[2]; const a = Math.max(Math.abs(dx * t.c - dz * t.s) - t.w / 2, 0); const b = Math.max(Math.abs(dx * t.s + dz * t.c) - t.d / 2, 0); return Math.sqrt(a * a + b * b) }
  const topAt = (t, x, z) => (t.ramp ? t.at[1] + t.size[1] * Math.min(1, Math.max(0, local(t, x, z)[1] / t.d + 0.5)) : t.top)
  // This and the two below it run some hundred thousand times for each walk: no sets, no generators.
  let stamp = 0
  function nearby(x, z, r) {
    const out = []
    stamp++
    for (let i = Math.floor((x - r) / CELL), n = Math.floor((x + r) / CELL); i <= n; i++) for (let j = Math.floor((z - r) / CELL), m = Math.floor((z + r) / CELL); j <= m; j++) {
      const list = cells.get(i * 100003 + j)
      if (list) for (const t of list) if (t.stamp !== stamp) { t.stamp = stamp; if (away(t, x, z) < r && !opened.has(t)) out.push(t) }
    }
    return out
  }
  const g = level.ground
  function groundAt(x, z) {
    if (!g) return null
    const u = (x - g.from[0]) / g.cell
    const v = (z - g.from[1]) / g.cell
    const [i, j] = [Math.floor(u), Math.floor(v)]
    if (i < 0 || j < 0 || i >= g.heights[0].length - 1 || j >= g.heights.length - 1) return null
    const mix = (a, b, t) => a + (b - a) * t
    return mix(mix(g.heights[j][i], g.heights[j][i + 1], u - i), mix(g.heights[j + 1][i], g.heights[j + 1][i + 1], u - i), v - j)
  }
  // How steep the ground is there, whichever way one walks: height for each metre along the steepest line.
  const steepAt = (x, z) => {
    const h = [[x - 0.05, z], [x + 0.05, z], [x, z - 0.05], [x, z + 0.05]].map(([a, b]) => groundAt(a, b) ?? groundAt(x, z))
    return Math.hypot(h[1] - h[0], h[3] - h[2]) / 0.1
  }
  // The highest floor under a circle that is not above `limit`, or null where there is nothing at all.
  function floorAt(x, z, limit, r, skip) {
    const ground = groundAt(x, z)
    let best = ground !== null && ground <= limit ? { y: ground, ground: true } : null
    for (const t of nearby(x, z, r)) { const y = topAt(t, x, z); if (t !== skip && y <= limit && (!best || y > best.y)) best = { y, steep: t.ramp ? t.size[1] / t.d : 0 } }
    return best
  }
  const fits = (x, z, low, high, r) => { for (const t of nearby(x, z, r)) if (t.at[1] < high - 1e-6 && topAt(t, x, z) > low + 1e-6) return false; return true }
  // Sight is stopped by the whole box of a thing, the crown of a tree too, where walking only meets its foot.
  function sees(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.25)
    for (let i = 1; i < n; i++) {
      const [x, y, z] = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * i) / n)
      if ((groundAt(x, z) ?? -Infinity) > y) return false
      for (const t of cells.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)) ?? []) {
        const [u, v] = local(t, x, z)
        const [w, d] = t.foot && y < t.at[1] + t.size[1] / 3 ? t.foot : [t.size[0], t.size[2]] // under the crown only the trunk
        if (!opened.has(t) && Math.abs(u) < w / 2 && Math.abs(v) < d / 2 && y > t.at[1] && y < topAt(t, x, z)) return false
      }
    }
    return true
  }
  const lowest = [...things.map((t) => t.at[1]), ...(g ? g.heights.flat() : [])].reduce((a, b) => Math.min(a, b), Infinity)
  return { lowest, things, solids, opened, away, local, topAt, groundAt, steepAt, floorAt, fits, sees, near: nearby }
}

// What the plain body can do from a place in one direction: walk, step, drop, and jump where walking ends.
export function bodyMoves(world, body) {
  const r = body.width / 2
  const lowest = world.lowest - 1
  const steepest = Math.tan(((body.slope + 1) * Math.PI) / 180)
  const slope = steepest * STRIDE
  const T = body.reach > 0 ? body.reach / body.speed : 0 // seconds in the air on level ground
  const rise = T ? (4 * body.jump) / T : 0
  const fall = T ? (8 * body.jump) / T ** 2 : 0

  function walk(from, [dx, dz], length) {
    let [x, y, z] = from
    let firm = from // the last place where the middle of the body still has floor under it
    let dropped = false
    for (let s = STRIDE; s <= length + 1e-9; s += STRIDE) {
      const [nx, nz] = [x + dx * STRIDE, z + dz * STRIDE]
      const floor = world.floorAt(nx, nz, y + body.step, r)
      if (world.groundAt(nx, nz) > y + body.step) return { at: [x, y, z], firm, why: 'blocked' } // a cliff, no hole
      if (!world.fits(nx, nz, y + body.step, Math.max(y, floor?.y ?? y) + body.height, r)) return { at: [x, y, z], firm, why: 'blocked' }
      if (!floor) return { at: [x, y, z], firm, why: 'fell', fell: [nx, y, nz] }
      if (floor.y > y + 1e-6 && (floor.ground ? world.steepAt(nx, nz) : floor.steep) > steepest) return { at: [x, y, z], firm, why: 'blocked' }
      if (floor.y < y - Math.max(body.step, slope)) { if (!dropped) dropped = [x, y, z]; [x, y, z] = [nx, floor.y, nz]; return { at: [x, y, z], firm, why: 'dropped' } }
      ;[x, y, z] = [nx, floor.y, nz]
      if (world.floorAt(x, z, y + 0.01, r / 2)?.y > y - 0.05) firm = [x, y, z]
    }
    return { at: [x, y, z], firm, why: 'walked' }
  }

  function jump(from, [dx, dz]) {
    let [x, y, z] = from
    let v = rise
    const dt = STRIDE / 2 / body.speed
    for (let t = 0; t < 10; t += dt) {
      const [nx, nz] = [x + dx * body.speed * dt, z + dz * body.speed * dt]
      const steep = (world.groundAt(nx, nz) ?? -Infinity) > y && world.steepAt(nx, nz) > steepest
      if (!steep && world.fits(nx, nz, y, y + body.height, r)) { x = nx; z = nz }
      v -= fall * dt
      const ny = y + v * dt
      const ground = world.groundAt(x, z) ?? -Infinity
      if (v > 0) { if (world.fits(x, z, ny, ny + body.height, r)) y = Math.max(ny, ground); else v = 0; continue }
      if (ground > y) return { at: [x, ground, z] }
      const floor = world.floorAt(x, z, y + 1e-6, r) // an edge under the outer part of the body carries it too
      if (floor && ny <= floor.y) return { at: [x, floor.y, z] }
      y = ny
      if (y < lowest) return { fell: [x, y, z] }
    }
    return { fell: [x, y, z] }
  }

  // Seconds between the first and the last moment at which the jump still lands. Over an obstacle on one floor there is no gap.
  function spare(from, to) {
    const length = flat(from, to)
    const d = [(to[0] - from[0]) / length, (to[2] - from[2]) / length]
    let needed = 0
    for (let left = false; ; needed += 0.02) {
      const on = world.floorAt(from[0] + d[0] * needed, from[2] + d[1] * needed, to[1] + 0.05, r / 2)?.y > to[1] - 0.05
      if (on && left) break
      if (!on) left = true
      if (needed > length) return left ? 0 : Infinity
    }
    const drop = rise ** 2 - 2 * fall * (to[1] - from[1])
    return drop < 0 ? 0 : (body.speed * ((rise + Math.sqrt(drop)) / fall) - needed) / body.speed
  }

  const move = (from, direction, length) => {
    const w = walk(from, direction, length)
    const out = [{ at: w.at, kind: w.why === 'dropped' ? 'drop' : 'walk', fell: w.fell }]
    if (T && w.why !== 'walked') out.push({ ...jump(w.firm, direction), kind: 'jump', from: w.firm })
    return out
  }
  return { move, spare }
}

// Every place that can be reached from the start, with the moves that lead there. Any movement will do: `move(at,
// [dx, dz], length)` gives a list of { at, kind } or { fell }. Places closer than half the spacing count as one.
export function explore({ start, move, spacing = 0.5, most = MOST, directions = DIRECTIONS }) {
  const merge = spacing / 2
  const key = (p) => `${Math.round(p[0] / merge)},${Math.round(p[2] / merge)},${Math.round(p[1] / 0.4)}`
  const places = [{ at: start, out: [] }]
  const index = new Map([[key(start), 0]])
  const falls = []
  for (let i = 0; i < places.length; i++) {
    if (places.length > most) return { places, falls, tooMany: true }
    for (const direction of directions) for (const m of move(places[i].at, direction, spacing)) {
      if (m.fell) falls.push({ at: m.fell, kind: m.kind })
      if (!m.at) continue
      const k = key(m.at)
      let to = index.get(k)
      if (to === undefined) { to = places.length; index.set(k, to); places.push({ at: m.at, out: [] }) }
      if (to !== i) places[i].out.push({ to, kind: m.kind, from: m.from, at: m.at })
    }
  }
  return { places, falls }
}

const clusters = (points, reach = 1.5) => {
  const groups = []
  for (const p of points) {
    const hit = groups.filter((g) => g.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < reach))
    const joined = [p, ...hit.flat()]
    for (const g of hit) groups.splice(groups.indexOf(g), 1)
    groups.push(joined)
  }
  return groups.map((g) => ({ count: g.length, points: g, at: [0, 1, 2].map((k) => g.reduce((sum, q) => sum + q[k], 0) / g.length) })).sort((a, b) => b.count - a.count)
}

function backwards(places, targets) {
  const into = places.map(() => [])
  places.forEach((p, i) => p.out.forEach((o) => into[o.to].push(i)))
  const can = new Set(targets)
  for (const i of can) for (const j of into[i]) can.add(j)
  return can
}

function shortest(places, from, targets) {
  const goal = new Set(targets)
  const cost = new Map([[from, 0]])
  const back = new Map()
  const open = [[0, from]] // a binary heap
  const less = (a, b) => open[a][0] < open[b][0]
  const swap = (a, b) => { [open[a], open[b]] = [open[b], open[a]] }
  while (open.length) {
    const [c, i] = open[0]
    const last = open.pop()
    if (open.length) { open[0] = last; for (let k = 0; ;) { let m = k; for (const n of [2 * k + 1, 2 * k + 2]) if (n < open.length && less(n, m)) m = n; if (m === k) break; swap(k, m); k = m } }
    if (c > cost.get(i)) continue
    if (goal.has(i)) { const path = []; for (let k = i; k !== from; k = back.get(k).i) path.unshift(back.get(k)); return path }
    for (const o of places[i].out) {
      const next = c + flat(places[i].at, places[o.to].at) + (o.kind === 'jump' ? 3 : 0.01) // walk where one can walk
      if (next >= (cost.get(o.to) ?? Infinity)) continue
      cost.set(o.to, next)
      back.set(o.to, { ...o, i })
      open.push([next, o.to])
      for (let k = open.length - 1; k > 0 && less(k, (k - 1) >> 1); k = (k - 1) >> 1) swap(k, (k - 1) >> 1)
    }
  }
  return null
}

// How deep two feet stand in one another, seen from above.
function depth(a, b) {
  const corners = (t) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => { const [x, z] = [(i * t.w) / 2, (j * t.d) / 2]; return [t.at[0] + x * t.c + z * t.s, t.at[2] - x * t.s + z * t.c] })
  const [p, q] = [corners(a), corners(b)]
  return Math.min(...[a, b].flatMap((t) => [[t.c, -t.s], [t.s, t.c]]).map(([x, z]) => {
    const span = (list) => list.map((c) => c[0] * x + c[1] * z)
    const [u, v] = [span(p), span(q)]
    return Math.min(Math.max(...u), Math.max(...v)) - Math.max(Math.min(...u), Math.min(...v))
  }))
}

function standing(world, limits, errors, notes) {
  for (const t of world.things) {
    const flatOne = t.size[1] < Math.min(t.w, t.d) / 4 // a floor let into the ground is no fault while its top can be seen
    const beside = world.near(t.at[0], t.at[2], Math.hypot(t.w, t.d) / 2 + 0.05).filter((o) => o !== t && !(t.group && o.group === t.group && o.ramp))
    const middle = Math.max(world.groundAt(t.at[0], t.at[2]) ?? -Infinity, ...(t.group || t.ramp || t.solid === false ? [] : beside.filter((o) => !o.ramp && o.at[1] < t.at[1] - 0.01 && o.top < t.top + 1 && o.w * o.d > 4 * t.w * t.d && world.away(o, t.at[0], t.at[2]) === 0).map((o) => o.top)))
    if (middle > t.at[1] + t.size[1] * (flatOne ? 1 : 0.6)) { if (!t.sunk) notes.push(`${t.name} is more than half under the ground at ${at(t.at)}`); continue }
    if (t.hangs) continue
    const points = [-0.45, -0.225, 0, 0.225, 0.45].flatMap((i) => [-0.45, -0.225, 0, 0.225, 0.45].map((j) => [t.at[0] + i * t.w * t.c + j * t.d * t.s, t.at[2] - i * t.w * t.s + j * t.d * t.c]))
    const under = points.map(([x, z]) => Math.max(world.groundAt(x, z) ?? -Infinity, world.floorAt(x, z, t.at[1] + t.size[1] / 2, 0.02, t)?.y ?? -Infinity))
    const gap = t.at[1] - Math.max(...under)
    // A roof rests on the tops of the walls, a lintel between them, a bridge between two banks.
    const rests = beside.some((o) => Math.abs(o.top - t.at[1]) <= limits.air && depth(t, o) > 0)
    const between = (flatOne || t.group) && beside.some((o) => (flatOne || o.group === t.group) && o.at[1] < t.top && o.top > t.at[1] - 0.01 && depth(t, o) > -0.05)
    // A floor or an island over nothing is how levels are built. A key over nothing is lost.
    if (gap > limits.air && (rests || between)) continue
    if (gap === Infinity) { if (t.solid === false) errors.push(`${t.name} hangs in the air at ${at(t.at)}: nothing is under it`); continue }
    if (gap > limits.air) { errors.push(`${t.name} hangs ${round(gap, 2)} m in the air at ${at(t.at)}`); continue }
    const free = under.filter((y) => t.at[1] - y > limits.edge).length / under.length
    const ground = points.map(([x, z]) => world.groundAt(x, z) ?? Infinity)
    const edge = t.at[1] - Math.min(...ground)
    if (free > 0.5 && t.solid !== false && !t.group && !flatOne) notes.push(`${t.name} stands with ${Math.round(free * 100)} percent of its foot over an edge at ${at(t.at)}`) // it would tip over
    else if (edge > limits.edge && Math.max(...ground.filter(Number.isFinite)) >= t.at[1] - limits.air) notes.push(`${t.name} has an edge ${round(edge, 2)} m above the slope at ${at(t.at)}: sink it or tilt it`)
  }
}

// A heap of earth in the middle of a room. A hill of more than 2 m on a large slab is meant.
function throughFloors(world, notes) {
  for (const t of world.solids) if (!t.ramp && t.size[1] < Math.min(t.w, t.d) / 4 && t.w * t.d > 4) {
    const [n, m] = [t.w, t.d].map((v) => Math.min(40, Math.ceil(v / 0.5)))
    const spots = Array.from({ length: n * m }, (_, k) => [((k % n) + 0.5) / n - 0.5, (Math.floor(k / n) + 0.5) / m - 0.5]).map(([i, j]) => [t.at[0] + i * t.w * t.c + j * t.d * t.s, t.at[2] - i * t.w * t.s + j * t.d * t.c])
    const over = spots.map(([x, z]) => ({ x, z, up: (world.groundAt(x, z) ?? -Infinity) - t.top })).filter((p) => p.up > 0.05).sort((a, b) => b.up - a.up)
    if (over.length && over[0].up < 2 && over.length < spots.length * 0.6) notes.push(`the ground comes ${round(over[0].up, 2)} m through ${t.name} at ${at([over[0].x, 0, over[0].z])}`)
  }
}

// Stairs that end below or above what they lead to: one is stopped by the last step, or falls behind it.
function stairs(world, body, notes) {
  const steepest = (t) => round((Math.atan(t.size[1] / t.d) * 180) / Math.PI)
  for (const t of world.solids) if (t.ramp && !t.hangs && steepest(t) > body.slope + 1) notes.push(`${t.name} is ${steepest(t)} degrees steep and the body climbs ${body.slope}, at ${at(t.at)}`)
  for (const t of world.solids) if (t.ramp && !t.hangs) for (const end of [1, -1]) {
    const reach = t.d / 2 + body.width / 2
    const own = end > 0 ? t.top : t.at[1]
    const floor = world.floorAt(t.at[0] + end * reach * t.s, t.at[2] + end * reach * t.c, own + body.height, 0.05, t)
    const off = floor ? floor.y - own : -Infinity
    if (Math.abs(off) > body.step + 0.01) notes.push(`${t.name} ${end > 0 ? 'ends' : 'begins'} ${off === -Infinity ? 'over nothing' : `${round(Math.abs(off), 2)} m ${off > 0 ? 'below' : 'above'} the floor there`}, at ${at(t.at)}`)
  }
}

// One of a set that is not like the others: a chair for a giant, a tree one bumps into two metres before its trunk.
function oddOnes(world, notes) {
  const kinds = new Map()
  for (const t of world.things) if (!t.group) kinds.set(t.kind, [...(kinds.get(t.kind) ?? []), t])
  for (const [kind, list] of kinds) {
    if (list.length < 4) continue
    const middle = [0, 1, 2].map((k) => list.map((t) => t.size[k]).sort((a, b) => a - b)[Math.floor(list.length / 2)])
    const off = (t) => Math.max(...middle.map((m, k) => Math.max(t.size[k] / m, m / t.size[k])))
    // More than three are a second sort of the kind, not a slip.
    const odd = list.filter((t) => off(t) > 1.3)
    if (odd.length <= 3 && list.filter((t) => off(t) < 1.1).length >= list.length * 0.7) for (const t of odd) notes.push(`${t.name} is ${round(off(t))} times ${t.size.some((v, k) => v / middle[k] > 1.3) ? 'larger' : 'smaller'} than the usual ${kind} at ${at(t.at)}`)
    const bare = list.filter((t) => !t.foot && t.solid !== false)
    if (bare.length <= Math.min(3, list.length * 0.3)) for (const t of bare) notes.push(`${t.name} has no "foot" and the other things of the kind ${kind} have one: one bumps into its whole width at ${at(t.at)}`)
  }
}

function inside(world, limits, notes) {
  for (const t of world.things) if (t.take) for (const o of world.near(t.at[0], t.at[2], 0.01)) if (o !== t && o.at[1] < t.at[1] + t.size[1] / 2 && o.top > t.at[1] + t.size[1]) notes.push(`${t.name} is hidden inside ${o.name} at ${at(t.at)}`)

  const kinds = new Map()
  let worst = null
  for (const a of world.solids) for (const b of world.near(a.at[0], a.at[2], Math.hypot(a.w, a.d) / 2)) {
    if (a.name >= b.name || (a.group && a.group === b.group) || a.ramp || b.ramp) continue
    if (Math.min(a.top, b.top) - Math.max(a.at[1], b.at[1]) <= limits.inside) continue
    const deep = depth(a, b)
    if (deep <= limits.inside) continue
    const pair = [a.kind, b.kind].sort().join(' and ')
    kinds.set(pair, (kinds.get(pair) ?? 0) + 1)
    if (!worst || deep > worst.deep) worst = { deep, a, b }
  }
  const list = [...kinds].sort((p, q) => q[1] - p[1])
  if (worst) notes.push(`${list.reduce((n, k) => n + k[1], 0)} times two things stand in one another (${list.slice(0, 4).map(([k, n]) => `${k} ${n}`).join(', ')}${list.length > 4 ? ' and others' : ''}), deepest ${worst.a.name} in ${worst.b.name} at ${at(worst.a.at)}`)
}

function sameness(world, limits, notes, numbers) {
  const kinds = new Map()
  for (const t of world.things) if (!t.row && !t.group) kinds.set(t.kind, [...(kinds.get(t.kind) ?? []), t])
  for (const [kind, list] of kinds) {
    if (list.length < 8) continue // four equal lamps are a set, not a copy
    const twins = list.filter((t) => {
      const near = list.reduce((best, o) => (o !== t && (!best || flat(o.at, t.at) < flat(best.at, t.at)) ? o : best), null)
      const turn = Math.abs((((t.turn ?? 0) - (near.turn ?? 0) + 540) % 360) - 180)
      return turn < 10 && Math.abs(near.size[1] / t.size[1] - 1) < 0.05
    }).length
    if (twins / list.length > limits.twins) notes.push(`${kind}: ${twins} of ${list.length} look exactly like the nearest one, same turn and same height`)
  }
  const places = new Map()
  for (const t of world.things) if (t.place) places.set(t.place, (places.get(t.place) ?? new Set()).add(t.kind))
  const names = [...places.keys()]
  names.forEach((a, i) => names.slice(i + 1).forEach((b) => {
    const [p, q] = [places.get(a), places.get(b)]
    const both = [...p].filter((k) => q.has(k)).length / new Set([...p, ...q]).size
    if (both > limits.shared) notes.push(`${a} and ${b} share ${Math.round(both * 100)} percent of their kinds of things`)
  }))
}

// Rooms and ways as a graph: how many loops, which rooms have one door, which rooms every way has to pass.
export function roomFacts({ start, goal, ways }) {
  const names = [...new Set(ways.flat())]
  const reach = (without) => { const seen = new Set([start]); for (const r of seen) for (const [a, b] of ways) for (const [p, q] of [[a, b], [b, a]]) if (p === r && q !== without) seen.add(q); return seen }
  const all = reach()
  return {
    rooms: names.length,
    loops: ways.length - names.length + 1,
    oneDoor: names.filter((n) => n !== start && n !== goal && ways.filter((w) => w.includes(n)).length === 1),
    everyWay: names.filter((n) => n !== start && n !== goal && !reach(n).has(goal)),
    unreached: names.filter((n) => !all.has(n)),
  }
}

export function checkLevel(level, { move, spacing = 0.5 } = {}) {
  const errors = readFaults(level)
  const notes = []
  const numbers = {}
  if (errors.length) return { errors, notes, numbers }
  const limits = { ...LIMITS, ...level.limits }
  const world = createWorld(level)
  const own = bodyMoves(world, level.body)
  const { body } = level
  standing(world, limits, errors, notes)
  inside(world, limits, notes)
  throughFloors(world, notes)
  stairs(world, body, notes)
  oddOnes(world, notes)
  sameness(world, limits, notes, numbers)

  // The walk, once for each set of doors that is open.
  const floor = world.floorAt(level.start[0], level.start[2], level.start[1] + body.step, body.width / 2)
  if (!floor) return { errors: [...errors, `the start has no floor under it at ${at(level.start)}`], notes, numbers }
  const asked = spacing
  let here = [level.start[0], floor.y, level.start[2]]
  const taken = new Set()
  const passed = new Set() // locked doors one gets round
  const route = []
  const trapped = []
  let walked
  let arrived = false
  const close = (p, q) => flat(p, q) < NEAR + body.width / 2 && Math.abs(p[1] - q[1]) < body.height
  for (;;) {
    for (const t of world.solids) if (t.opens && taken.has(t.opens)) world.opened.add(t)
    for (;;) {
      walked = explore({ start: here, move: move ?? own.move, spacing })
      if (!walked.tooMany) break
      spacing *= 2
      if (spacing > 8) return { errors: [...errors, 'the walk does not end: the level has no edge that stops the body'], notes, numbers }
    }
    const { places } = walked
    const placesAt = (p) => places.flatMap((q, i) => (close(q.at, p) ? [i] : []))
    for (const t of world.solids) if (t.opens && !taken.has(t.opens) && !passed.has(t)) {
      const [x, z] = t.w < t.d ? [t.c, -t.s] : [t.s, t.c] // through the leaf
      const far = Math.min(t.w, t.d) / 2 + body.width / 2 + 0.3
      if ([1, -1].every((side) => places.some((p) => Math.hypot(p.at[0] - t.at[0] - side * far * x, p.at[2] - t.at[2] - side * far * z) < spacing && Math.abs(p.at[1] - t.at[1]) < 1))) { passed.add(t); notes.push(`${t.name} at ${at(t.at)} can be walked round: both its sides are reached without ${t.opens}`) }
    }
    const goal = placesAt(level.goal)
    const keys = world.things.filter((t) => t.id && !taken.has(t.id) && world.solids.some((d) => d.opens === t.id)).map((t) => ({ id: t.id, from: placesAt(t.at) })).filter((k) => k.from.length)
    const targets = goal.length ? goal : keys.flatMap((k) => k.from)
    const can = backwards(places, targets.length ? targets : [0])
    const lost = places.filter((_, i) => !can.has(i)).map((p) => p.at)
    // One or two lonely spots can be an accident of the grid: walk away from each with half the stride and in 24 directions before calling it a trap.
    const free = [...can].map((i) => places[i].at)
    const leaves = (p) => explore({ start: p, move: move ?? own.move, spacing: spacing / 2, most: 200, directions: around(24) }).places.some((q) => free.some((f) => Math.hypot(f[0] - q.at[0], f[1] - q.at[1], f[2] - q.at[2]) < spacing / 4))
    for (const c of clusters(lost)) if (c.count > 2 || !leaves(c.points[0])) trapped.push(...c.points)
    if (!arrived) {
      const path = targets.length ? shortest(places, 0, targets) : null
      if (path) { route.push(...path.map((o) => ({ ...o, start: places[o.i].at, at: places[o.to].at }))); if (goal.length) arrived = true; else here = path.length ? places[path.at(-1).to].at : here }
    }
    if (!keys.length) break
    if (goal.length) for (const k of keys) taken.add(k.id)
    else taken.add((keys.find((k) => k.from.some((i) => flat(places[i].at, here) < 1e-6)) ?? keys[0]).id)
  }
  const { places, falls } = walked
  numbers.spots = places.length
  numbers.spacing = spacing
  if (spacing > asked) notes.push(`the level is large, the walk took steps of ${spacing} m, so holes and gaps narrower than that can be missed: check the level in parts`)
  if (!arrived) errors.push(`the goal at ${at(level.goal)} cannot be reached from the start`)
  for (const c of clusters(trapped)) errors.push(`no way on and no way back from ${at(c.at)} (${c.count} ${c.count === 1 ? 'spot' : 'spots'})`)

  // Holes narrower than a stride: look between the spots too.
  const r = body.width / 2
  if (!move) for (const { at: [x, y, z] } of places) for (const i of [-0.1, 0, 0.1]) for (const j of [-0.1, 0, 0.1]) if (!world.floorAt(x + i, z + j, y + body.step, r) && world.groundAt(x + i, z + j) === null && world.fits(x + i, z + j, y + body.step, y + body.height, r)) falls.push({ at: [x + i, y, z + j], kind: 'walk' })
  for (const kind of ['walk', 'jump']) for (const c of clusters(falls.filter((f) => (f.kind === 'jump') === (kind === 'jump')).map((f) => [f.at[0], 0, f.at[2]]), 3)) errors.push(`one ${kind === 'jump' ? 'jumps' : 'walks'} out of the world near ${at(c.at)}`)

  for (const t of world.things) if ((t.take || world.solids.some((d) => d.opens === t.id && t.id)) && !places.some((p) => close(p.at, t.at))) errors.push(`${t.name} at ${at(t.at)} cannot be reached`)

  // A beam or a lintel that is only just too low: it reads as a way and is none.
  for (const t of world.solids) if (!t.ramp && !t.foot) {
    const floor = world.floorAt(t.at[0], t.at[2], t.at[1] + 0.05, 0.02, t)
    const room = floor ? t.at[1] - floor.y : Infinity
    if (room > body.height * 0.75 && room < body.height && places.some((p) => Math.abs(p.at[1] - floor.y) < body.step + 0.01 && flat(p.at, t.at) < Math.min(t.w, t.d) / 2 + body.width + 0.3)) notes.push(`under ${t.name} at ${at(t.at)} are ${round(room, 2)} m, and the body is ${body.height} m high`)
  }

  for (const j of level.jumps ?? []) {
    const length = flat(j.from, j.to)
    const direction = [(j.to[0] - j.from[0]) / length, (j.to[2] - j.from[2]) / length]
    const tried = (move ?? own.move)(j.from, direction, length)
    if (!tried.some((m) => m.kind === 'jump')) { notes.push(`from ${at(j.from)} to ${at(j.to)} there is nothing to jump, one walks`); continue }
    const landed = tried.find((m) => m.kind === 'jump' && m.at && Math.abs(m.at[1] - j.to[1]) <= body.step + 0.01)
    const spare = landed && own.spare(landed.from ?? j.from, j.to) // from the edge, not from where the run began
    if (!landed) errors.push(`the jump from ${at(j.from)} to ${at(j.to)} cannot be made`)
    else if (!move && spare < limits.spare) notes.push(`the jump at ${at(j.from)} leaves ${round(Math.max(0, spare), 2)} s to press the key`)
  }

  for (const e of level.events ?? []) if (!places.some((p) => flat(p.at, e.at) < 3)) notes.push(`nobody comes within 3 m of the event "${e.what}" at ${at(e.at)}`)

  if (arrived) alongRoute(level, world, own, route, limits, { errors, notes, numbers, jumps: !move })
  if (level.rooms) {
    const f = roomFacts(level.rooms)
    Object.assign(numbers, { rooms: f.rooms, loops: f.loops, oneDoor: f.oneDoor, everyWay: f.everyWay })
    if (f.unreached.length) errors.push(`rooms without a way from the start: ${f.unreached.join(', ')}`)
  }
  return { errors, notes, numbers, map: { places, route, falls, trapped, world } }
}

function alongRoute(level, world, own, route, limits, { notes, numbers, jumps }) {
  const { body } = level
  const steps = [{ at: route[0]?.start ?? level.start, way: 0 }]
  for (const o of route) steps.push({ at: o.at, way: steps.at(-1).way + flat(steps.at(-1).at, o.at), kind: o.kind, from: o.from })
  const length = steps.at(-1).way
  numbers.route = round(length)
  numbers.seconds = round(length / body.speed)
  const seconds = (metres) => round(metres / body.speed)
  if (jumps) for (const s of steps) if (s.kind === 'jump') {
    // The walk may cross a gap at an angle. A player turns straight to it, so the easiest of the neighbouring directions counts.
    const [dx, dz] = [s.at[0] - s.from[0], s.at[2] - s.from[2]]
    const spares = [0, -45, 45].map((turn) => { const [c, n] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]; return own.spare(s.from, [s.from[0] + dx * c - dz * n, s.at[1], s.from[2] + dx * n + dz * c]) })
    if (spares[0] === Infinity) continue
    const spare = Math.max(...spares.filter(Number.isFinite))
    numbers.leastSpare = Math.min(numbers.leastSpare ?? Infinity, round(spare, 2))
    if (spare < limits.spare) notes.push(`the jump at ${at(s.from)} leaves ${round(Math.max(0, spare), 2)} s to press the key`)
  }
  const wide = (s, dx, dz) => world.fits(s.at[0] + dx, s.at[2] + dz, s.at[1] + body.step, s.at[1] + body.height, (body.width / 2) * limits.tight)
  const tight = steps.filter((s) => s.kind !== 'jump' && !wide(s, 0, 0) && !DIRECTIONS.some(([dx, dz]) => wide(s, dx * body.width, dz * body.width) || wide(s, (dx * body.width) / 4, (dz * body.width) / 4)))
  for (const c of clusters(tight.map((s) => s.at))) notes.push(`the way is less than ${limits.tight} times as wide as the body at ${at(c.at)}`)

  const wayOf = (p) => steps.reduce((best, s) => (Math.hypot(...[0, 1, 2].map((k) => s.at[k] - p[k])) < Math.hypot(...[0, 1, 2].map((k) => best.at[k] - p[k])) ? s : best)).way
  if (level.marks?.length) {
    const [back, up] = Array.isArray(body.eye) ? body.eye : [0, body.eye ?? body.height * 0.9]
    const marks = [...level.marks, { id: 'goal', at: level.goal }].map((m) => ({ ...m, way: m.id === 'goal' ? length : wayOf(m.at) })).sort((a, b) => a.way - b.way)
    let [seen, looked, blind, worst] = [0, 0, null, null]
    steps.forEach((s, i) => {
      const coming = marks.filter((m) => m.way > s.way + 2)
      if (!coming.length) return
      const ahead = steps[Math.min(steps.length - 1, i + 2)].at
      const d = Math.max(0.01, flat(ahead, s.at))
      const eye = [s.at[0] - ((ahead[0] - s.at[0]) / d) * back, s.at[1] + up, s.at[2] - ((ahead[2] - s.at[2]) / d) * back]
      const sees = (m) => {
        const top = [m.at[0], m.at[1] + (m.height ?? body.height) * 0.9, m.at[2]]
        const near = world.near(top[0], top[2], 0.05).filter((t) => !world.opened.has(t)) // a landmark does not hide itself
        near.forEach((t) => world.opened.add(t))
        const visible = world.sees(eye, top)
        near.forEach((t) => world.opened.delete(t))
        return visible
      }
      looked++
      const visible = coming.filter(sees)
      for (const m of coming) { m.asked = (m.asked ?? 0) + 1; if (visible.includes(m)) m.shown = (m.shown ?? 0) + 1 }
      if (visible.length) { seen++; blind = null; return }
      blind = blind ?? s.way
      if (!worst || s.way - blind > worst.to - worst.from) worst = { from: blind, to: s.way, at: s.at, id: coming[0].id }
    })
    if (looked) numbers.markInSight = round(seen / looked, 2)
    for (const m of marks) if (m.id !== 'goal' && m.asked >= 10 && (m.shown ?? 0) / m.asked < limits.seen) notes.push(`the landmark ${m.id} is seen from ${Math.round(((m.shown ?? 0) / m.asked) * 100)} percent of the way to it`)
    if (worst) { numbers.longestBlind = seconds(worst.to - worst.from); if (numbers.longestBlind > limits.blind) notes.push(`for ${numbers.longestBlind} s the way to ${worst.id} shows neither it nor another landmark, up to ${at(worst.at)}`) }
  }
  if (level.events) {
    const ways = [0, ...level.events.map((e) => wayOf(e.at)).sort((a, b) => a - b), length]
    const gaps = ways.slice(1).map((w, i) => [w - ways[i], ways[i]]).sort((a, b) => b[0] - a[0])
    numbers.longestQuiet = seconds(gaps[0][0])
    if (numbers.longestQuiet > limits.quiet) notes.push(`${numbers.longestQuiet} s of walking without an event, from ${at(steps.findLast((s) => s.way <= gaps[0][1] + 1e-6).at)}`)
  }
}

export function planOf(level, { map }) {
  const { places, route, falls, trapped, world } = map
  const xs = places.map((p) => p.at[0])
  const zs = places.map((p) => p.at[2])
  const [x0, x1, z0, z1] = [Math.min(...xs) - 3, Math.max(...xs) + 3, Math.min(...zs) - 3, Math.max(...zs) + 3]
  const k = Math.min(30, 1400 / Math.max(x1 - x0, z1 - z0))
  const X = (x) => round((x - x0) * k)
  const Y = (z) => round((z - z0) * k)
  const ys = places.map((p) => p.at[1])
  const [low, high] = [Math.min(...ys), Math.max(...ys)]
  const dot = (p, r, fill) => `<circle cx="${X(p[0])}" cy="${Y(p[2])}" r="${round(r * k)}" fill="${fill}"/>`
  const box = (t) => `<rect x="${round((-t.w / 2) * k)}" y="${round((-t.d / 2) * k)}" width="${round(t.w * k)}" height="${round(t.d * k)}" transform="translate(${X(t.at[0])} ${Y(t.at[2])}) rotate(${round(-(t.turn ?? 0))})"/>`
  const seen = world.things.filter((t) => t.at[0] > x0 && t.at[0] < x1 && t.at[2] > z0 && t.at[2] < z1)
  const tall = seen.filter((t) => t.solid !== false && t.top > low + level.body.step && t.w * t.d < (x1 - x0) * (z1 - z0) * 0.25)
  return [`<svg xmlns="http://www.w3.org/2000/svg" width="${X(x1)}" height="${Y(z1)}"><rect width="100%" height="100%" fill="#1f211d"/>`,
    ...places.map((p) => dot(p.at, 0.3, `hsl(${round(205 - 150 * ((p.at[1] - low) / Math.max(1, high - low)))} 30% 45%)`)),
    `<g fill="#c9bfa6" fill-opacity="0.55" stroke="#e8dfc8" stroke-width="1">${tall.map(box).join('')}</g>`,
    route.length ? `<polyline points="${[route[0].start, ...route.map((o) => o.at)].map((p) => `${X(p[0])},${Y(p[2])}`).join(' ')}" fill="none" stroke="#fff" stroke-width="3"/>` : '',
    ...route.filter((o) => o.kind === 'jump').map((o) => dot(o.from, 0.35, '#7fd4ff')),
    ...trapped.map((p) => dot(p, 0.3, '#ff4fd0')), ...falls.map((f) => dot(f.at, 0.25, '#ff3b30')),
    ...(level.events ?? []).map((e) => dot(e.at, 0.35, '#ffb000')), ...(level.marks ?? []).map((m) => dot(m.at, 0.6, '#9dff6a')),
    dot(level.start, 0.6, '#ffffff'), dot(level.goal, 0.6, '#ffe14d'), '</svg>'].join('\n')
}

function main(args) {
  const plan = args[0] === 'plan'
  if (plan) args = args.slice(1)
  const i = args.indexOf('--spacing')
  const spacing = i < 0 ? undefined : Number(args[i + 1])
  const files = i < 0 ? args : [...args.slice(0, i), ...args.slice(i + 2)]
  if (files.length !== (plan ? 2 : 1) || files.some((f) => f.startsWith('--')) || (spacing !== undefined && !(spacing > 0))) { console.error(USAGE); return 2 }
  let level
  try { level = JSON.parse(readFileSync(files[0], 'utf8')) } catch (error) { console.error(`${files[0]}: ${error.message}`); return 1 }
  const result = checkLevel(level, { spacing })
  if (plan) {
    if (!result.map) { console.error(result.errors.join('\n')); return 1 }
    writeFileSync(files[1], planOf(level, result))
    console.log(`${files[1]}: white the way, blue where it jumps, pink no way out, red out of the world, orange events, green landmarks`)
    return 0
  }
  // A large level repeats itself: five lines of a kind say as much as five hundred.
  for (const [word, list] of [['error', result.errors], ['note', result.notes]]) {
    const kinds = new Map()
    for (const line of list) { const kind = /hangs|an edge|the floor there|over nothing|degrees steep|the event|under the ground|out of the world|no way on|press the key|looks? exactly|share/.exec(line)?.[0] ?? line; kinds.set(kind, [...(kinds.get(kind) ?? []), line]) }
    for (const lines of kinds.values()) { for (const line of lines.slice(0, 5)) console.log(`${word}: ${line}`); if (lines.length > 5) console.log(`${word}: ... and ${lines.length - 5} more of this kind`) }
  }
  console.log(`${level.id ?? files[0]}: ${result.errors.length} errors, ${result.notes.length} notes`)
  for (const [k, v] of Object.entries(result.numbers)) if (v !== undefined && !(Array.isArray(v) && !v.length)) console.log(`  ${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
  return result.errors.length ? 1 : 0
}

const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { process.exitCode = main(process.argv.slice(2)) } catch (error) { console.error(error.message); process.exitCode = 1 }
}
