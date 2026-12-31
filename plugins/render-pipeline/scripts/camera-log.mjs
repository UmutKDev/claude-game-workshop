#!/usr/bin/env node
// Judges a camera from a log of drawn frames: is the hero in sight, does the view jump or tremble, how early is an obstacle seen,
// is the camera inside something, and is the path the same at another frame rate. It opens no picture and starts no game. It says
// where to look and decides nothing: comfort, speed and beauty are for a person. The format of the log is in
// skills/follow-camera-readability/references/camera-log.md. No dependency, no network, writes no file.
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Where a remark begins. No source gives a limit for any of these: they are this plugin's own judgement, for a small game on a
// flat screen. Hold them against a run that a person found good.
export const LIMITS = Object.freeze({
  hidden: 0.5, // seconds in one piece in which less than a third of the hero can be seen
  cover: 0.35, // share of the picture under one thing that is nearer than the hero, for `hidden` seconds; a corridor wall takes 0.27
  turn: 10, // degrees the view leaps within LEAP
  slide: 0.1, // the same for the place of the camera, as a share of its distance to the hero
  pushed: 3, // leaps towards the hero in 10 s; one at a wall is wanted, a row of them is a row of posts
  tremble: 10, // turns of direction of the hero's place in the picture, in the worst second
  idle: 1, // degrees the view turns in a second while the hero stands and no hand is on the camera
  lead: 1, // seconds an obstacle is in sight before the hero is there
  apart: 0.05, // difference between two frame rates, as a share of the distance to the hero
  swing: 3, // degrees of the same; a turn of 90 degrees a second moves on by 3 in one frame at 30
})
const LEAP = 0.1 // seconds: a jump is a move that is over within this time ...
const ALONE = 0.8 // ... and holds this share of all movement from one LEAP before it to one after. A soft way out (rate 6) reaches 0.64
const HALF_SEEN = 0.5 // an obstacle counts as seen from here on
const TALL = 0.02 // and from this share of the picture's height
const RECENT = 5 // seconds before the hero is at an obstacle in which it counts as seen
const MET = 3 // metres between hero and obstacle that count as having met it
const SMALL = 0.05 // of the picture; what covers less is not worth the closer look
const FLIP = 0.0009 // of half the picture; smaller steps to and fro are rounding, not trembling

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a) => Math.hypot(...a)
const unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l) }
const degrees = (radians) => (radians * 180) / Math.PI
const angle = (a, b) => degrees(Math.acos(Math.min(1, Math.max(-1, dot(unit(a), unit(b))))))
const sorted = (list) => [...list].sort((a, b) => a - b)
const at = (list, share) => sorted(list)[Math.min(list.length - 1, Math.floor(share * list.length))]

// --- The log ---

const isPoint = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)
const isBody = (b) => b && isPoint(b.at) && isPoint(b.size) && b.size.every((v) => v > 0)

// Reads one JSON object a line. A first line without `eye` is the head: { "up": "z", "metres": 0.01 } for Unreal's axes and unit.
export function read(text) {
  const rows = text.split('\n').map((line, i) => ({ line: line.trim(), n: i + 1 })).filter(({ line }) => line)
  const values = rows.map(({ line, n }) => { try { return { ...JSON.parse(line), n } } catch { throw new Error(`line ${n} is not JSON`) } })
  const { up = 'y', metres = 1 } = values.length && !values[0].eye ? values.shift() : {}
  if (up !== 'y' && up !== 'z') throw new Error(`"up" is ${JSON.stringify(up)}; it is "y" or "z"`)
  if (!(metres > 0)) throw new Error('"metres" has to be the length of one unit in metres')
  const point = ([x, y, z]) => (up === 'z' ? [x, z, y] : [x, y, z]).map((v) => v * metres)
  const body = (b) => ({ ...b, at: point(b.at), size: point(b.size), yaw: (up === 'z' ? -1 : 1) * (b.yaw ?? 0) }) // the swapped axes mirror a turn
  let before = -Infinity
  return values.map(({ n, ...f }) => {
    const wrong = !Number.isFinite(f.t) ? 't' : ['eye', 'aim'].find((k) => !isPoint(f[k])) ?? (!(f.fov > 0 && f.fov < 180) ? 'fov' : !(f.aspect > 0) ? 'aspect' : !(f.near === undefined || f.near > 0) ? 'near' : !isBody(f.hero) ? 'hero' : (f.things ?? []).some((b) => !isBody(b) || !b.id) ? 'things' : null)
    if (wrong) throw new Error(`line ${n}: "${wrong}" is missing or not of the form the log needs`)
    if (f.t <= before) throw new Error(`line ${n}: the time does not go on; a log holds one run`)
    before = f.t
    return { ...f, near: f.near === undefined ? 0.1 : f.near * metres, eye: point(f.eye), aim: point(f.aim), hero: body(f.hero), things: (f.things ?? []).map(body) }
  })
}

// --- What the camera sees ---

const axes = (f) => {
  const ahead = unit(sub(f.aim, f.eye))
  const right = unit(cross(ahead, Math.abs(ahead[1]) > 0.9999 ? [0, 0, 1] : [0, 1, 0]))
  return { ahead, right, up: cross(right, ahead), half: Math.tan((f.fov * Math.PI) / 360) }
}
// x and y run from -1 to 1 inside the picture. What is behind the camera is pushed to just before it, so a thing that reaches past
// the camera covers the picture instead of vanishing.
export function project(f, p, view = axes(f)) {
  const d = sub(p, f.eye)
  const depth = dot(d, view.ahead)
  const z = Math.max(depth, 0.01) * view.half
  return { x: dot(d, view.right) / z / f.aspect, y: dot(d, view.up) / z, depth }
}
const corners = ({ at: [x, y, z], size: [w, h, d], yaw }) => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)]
  return [-w / 2, w / 2].flatMap((a) => [-d / 2, d / 2].flatMap((b) => [0, h].map((up) => [x + a * c + b * s, y + up, z - a * s + b * c])))
}
function frameOf(f, b, view) {
  const ps = corners(b).map((p) => project(f, p, view))
  if (ps.every((p) => p.depth <= 0)) return null
  const [xs, ys] = [ps.map((p) => p.x), ps.map((p) => p.y)]
  return { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys) }
}
const local = (b, p) => { const d = sub(p, b.at); const [c, s] = [Math.cos(b.yaw), Math.sin(b.yaw)]; return [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c] }
const bounds = ({ size: [w, h, d] }) => [[-w / 2, w / 2], [0, h], [-d / 2, d / 2]]
// Does the line from the eye to the point p go through the box b before it reaches p?
function blocks(b, eye, p) {
  const [from, to] = [local(b, eye), local(b, p)]
  let [enter, leave] = [0, 0.98]
  for (const [i, [low, high]] of bounds(b).entries()) {
    const d = to[i] - from[i]
    if (Math.abs(d) < 1e-9) { if (from[i] < low || from[i] > high) return false; continue }
    const [a, z] = [(low - from[i]) / d, (high - from[i]) / d]
    enter = Math.max(enter, Math.min(a, z))
    leave = Math.min(leave, Math.max(a, z))
  }
  return enter < leave
}
const HEIGHTS = [0.95, 0.75, 0.5, 0.25, 0.05]
const SIDES = [-0.7, 0, 0.7]
// Share of a body in sight: 15 points on the side that faces the camera, inside the picture and with nothing in between.
export function seen(f, b, others, view = axes(f)) {
  const wide = Math.min(b.size[0], b.size[2]) / 2
  let count = 0
  for (const h of HEIGHTS) for (const s of SIDES) {
    const p = [b.at[0] + view.right[0] * wide * s, b.at[1] + b.size[1] * h, b.at[2] + view.right[2] * wide * s]
    const { x, y, depth } = project(f, p, view)
    if (depth > 0 && Math.abs(x) <= 1 && Math.abs(y) <= 1 && !others.some((o) => o !== b && blocks(o, f.eye, p))) count++
  }
  return count / (HEIGHTS.length * SIDES.length)
}
// The corners of the near plane reach further than its middle: this is how far.
export const cornerOf = ({ near = 0.1, fov, aspect }) => near * Math.sqrt(1 + Math.tan((fov * Math.PI) / 360) ** 2 * (1 + aspect ** 2))
const inside = (f, b) => { const [p, r] = [local(b, f.eye), cornerOf(f)]; return bounds(b).every(([low, high], i) => p[i] > low - r && p[i] < high + r) }
// Share of the picture under a thing that is nearer than `depth`, on a grid of 16 x 9 lines of sight.
function under(f, b, { ahead, right, up, half }, depth) {
  let count = 0
  for (let i = 0; i < 16; i++) for (let k = 0; k < 9; k++) {
    const [x, y] = [((2 * i + 1) / 16 - 1) * half * f.aspect, ((2 * k + 1) / 9 - 1) * half]
    if (blocks(b, f.eye, f.eye.map((v, a) => v + (ahead[a] + right[a] * x + up[a] * y) * depth))) count++
  }
  return count / 144
}
// Of the rectangle round a body, the part inside the picture: an upper bound for `under`, and much cheaper.
const shown = (r) => Math.max(0, Math.min(1, r.right) - Math.max(-1, r.left)) * Math.max(0, Math.min(1, r.top) - Math.max(-1, r.bottom)) / 4

// --- The measures ---

// The longest stretch in which `test` holds: { seconds, from }.
function longest(frames, test) {
  let best = { seconds: 0, from: null }
  let from = null
  frames.forEach((f, i) => {
    if (!test(i)) { from = null; return }
    from ??= f.t
    const seconds = (frames[i + 1]?.t ?? f.t) - from
    if (seconds > best.seconds) best = { seconds, from }
  })
  return best
}

export function judge(frames) {
  if (frames.length < 3) throw new Error('a log needs at least three frames')
  const views = frames.map(axes)
  const length = frames.at(-1).t - frames[0].t
  const looked = frames.some((f) => f.things.length || Number.isFinite(f.seen)) // lists that are always empty show nothing
  const share = frames.map((f, i) => f.seen ?? seen(f, f.hero, f.things, views[i]))
  const box = frames.map((f, i) => frameOf(f, f.hero, views[i]))
  const cover = frames.map((f, i) => {
    let most = { part: 0, id: null }
    const depth = project(f, f.hero.at, views[i]).depth
    for (const b of depth > 0 ? f.things : []) {
      const r = frameOf(f, b, views[i])
      if (!r || shown(r) <= Math.max(SMALL, most.part)) continue
      const part = under(f, b, views[i], depth)
      if (part > most.part) most = { part, id: b.id }
    }
    return most
  })

  const steps = frames.slice(1).map((f, i) => {
    const p = frames[i]
    const [a, b] = [sub(p.eye, p.hero.at), sub(f.eye, f.hero.at)]
    // In and out are along the middle of the two looks, so that a camera on a circle round the hero moves sideways only.
    const [was, is, move] = [unit(sub(p.aim, p.eye)), unit(sub(f.aim, f.eye)), sub(b, a)]
    const out = -dot(move, unit(was.map((v, k) => v + is[k])))
    return {
      t: f.t, dt: f.t - p.t, cut: Boolean(f.cut), hand: Boolean(f.look || p.look), still: len(sub(f.hero.at, p.hero.at)) / (f.t - p.t) < 0.05,
      turn: angle(sub(f.aim, f.eye), sub(p.aim, p.eye)), out, aside: Math.sqrt(Math.max(0, len(move) ** 2 - out ** 2)), distance: len(a),
    }
  })
  // Each direction is judged by itself, or a soft way out would hide the leap in before it. While a hand turns
  // the camera only a change of the distance can be a jump. A cut is none.
  const ways = {
    turn: steps.map((s) => (s.cut || s.hand ? 0 : s.turn)),
    in: steps.map((s) => (s.cut ? 0 : Math.max(0, -s.out))),
    out: steps.map((s) => (s.cut ? 0 : Math.max(0, s.out))),
    sideways: steps.map((s) => (s.cut || s.hand ? 0 : s.aside)),
  }
  const rate = 1 / at(steps.map((s) => s.dt), 0.5)
  const n = Math.max(1, Math.round(LEAP * rate))
  const sum = (list, from, to) => { let v = 0; for (let i = Math.max(0, from); i < Math.min(list.length, to); i++) v += list[i]; return v }
  const leaps = (list, i, limit) => { const part = sum(list, i, i + n); return part > limit && part > ALONE * sum(list, i - n, i + 2 * n) }
  const jumps = []
  for (let i = 0; i < steps.length; i++) {
    const kind = ['in', 'out', 'sideways', 'turn'].find((k) => ways[k][i] && leaps(ways[k], i, k === 'turn' ? LIMITS.turn : LIMITS.slide * steps[i].distance))
    if (!kind) continue
    jumps.push({ t: steps[i].t, kind, metres: kind === 'turn' ? 0 : sum(ways[kind], i, i + n), degrees: sum(ways.turn, i, i + n) })
    i += n
  }
  const pushed = Math.max(0, ...jumps.filter((j) => j.kind === 'in').map((j, _, all) => all.filter((o) => o.t >= j.t && o.t < j.t + 10).length))

  const places = box.map((b) => b && [(b.left + b.right) / 2, (b.top + b.bottom) / 2])
  const flips = []
  for (let i = 2; i < places.length; i++) for (const k of [0, 1]) {
    if (!places[i - 2] || !places[i - 1] || !places[i] || steps[i - 1].cut || steps[i - 1].hand) continue
    const [a, b] = [places[i - 1][k] - places[i - 2][k], places[i][k] - places[i - 1][k]]
    if (a * b < 0 && Math.min(Math.abs(a), Math.abs(b)) > FLIP) flips.push(frames[i].t)
  }
  let worst = { turns: 0, from: null }
  for (let i = 0, last = 0; i < flips.length; i++) {
    while (last < flips.length && flips[last] < flips[i] + 1) last++
    if (last - i > worst.turns) worst = { turns: last - i, from: flips[i] }
  }
  // A follow that settles after the hero has stopped is no turning by itself: the first second does not count.
  let stands = 0
  const idle = steps.filter((s) => { stands = s.still ? stands + s.dt : 0; return stands > 1 && !s.hand && !s.cut })
  const idleTime = idle.reduce((sum, s) => sum + s.dt, 0)

  const met = new Map()
  frames.forEach((f, i) => {
    for (const b of f.things) {
      if (!b.must) continue
      const one = met.get(b.id) ?? { sight: [], near: Infinity, when: null }
      met.set(b.id, one)
      const r = frameOf(f, b, views[i])
      if (r && (r.top - r.bottom) / 2 >= TALL && seen(f, b, [...f.things, f.hero], views[i]) >= HALF_SEEN) one.sight.push(i)
      const gap = Math.hypot(b.at[0] - f.hero.at[0], b.at[2] - f.hero.at[2]) - Math.max(b.size[0], b.size[2]) / 2
      if (gap < one.near) Object.assign(one, { near: gap, when: f.t })
    }
  })
  const leads = [...met].filter(([, m]) => m.near <= MET).map(([id, { sight, when }]) => ({
    id, fromStart: sight[0] === 0 && when - frames[0].t < RECENT,
    seconds: sight.filter((i) => frames[i].t <= when && frames[i].t > when - RECENT).reduce((time, i) => time + (steps[i]?.dt ?? 0), 0),
  })).sort((a, b) => a.seconds - b.seconds)

  const horizon = views.map(({ ahead, half }) => 0.5 - Math.tan(Math.asin(Math.max(-1, Math.min(1, ahead[1])))) / half / 2) // from the bottom edge
  const heights = box.map((b) => (b ? (b.top - b.bottom) / 2 : 0))
  return {
    frames: frames.length,
    seconds: length,
    rate,
    looked,
    seen: { share: share.filter((v) => v >= 1 / 3).length / share.length, hidden: longest(frames, (i) => share[i] < 1 / 3) },
    hero: { height: [0, 0.5, 1].map((q) => at(heights, q)), margin: box.reduce((least, b) => Math.min(least, b ? Math.min(b.left + 1, 1 - b.right, b.bottom + 1, 1 - b.top) / 2 : -1), 1) },
    cover: { most: cover.reduce((a, b) => (b.part > a.part ? b : a)), long: longest(frames, (i) => cover[i].part > LIMITS.cover) },
    jumps,
    pushed,
    tremble: worst,
    idle: idleTime > 0.5 ? idle.reduce((sum, s) => sum + s.turn, 0) / idleTime : null,
    inside: frames.map((f) => ({ t: f.t, id: f.inside ? 'reported by the game' : f.things.find((b) => !b.soft && inside(f, b))?.id })).filter(({ id }) => id),
    leads,
    horizon: { middle: at(horizon, 0.5), inPicture: horizon.filter((v) => v > 0 && v < 1).length / horizon.length },
    first: { seen: share[0], cover: cover[0].part },
  }
}

// Two runs of the same input at two frame rates, held against each other at the same game time.
export function compare(a, b) {
  const [fine, coarse] = a.length >= b.length ? [a, b] : [b, a]
  const mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k)
  const [heroes, eyes, turns] = [[], [], []]
  let i = 0
  for (const f of coarse) {
    while (i < fine.length - 2 && fine[i + 1].t < f.t) i++
    const [p, q] = [fine[i], fine[i + 1]]
    if (f.t < p.t - 1e-6 || f.t > q.t + 1e-6 || f.t - coarse[0].t < 0.5) continue
    const k = (f.t - p.t) / (q.t - p.t)
    const hero = mix(p.hero.at, q.hero.at, k)
    heroes.push(len(sub(hero, f.hero.at)))
    eyes.push(len(sub(sub(mix(p.eye, q.eye, k), hero), sub(f.eye, f.hero.at))))
    turns.push(angle(mix(unit(sub(p.aim, p.eye)), unit(sub(q.aim, q.eye)), k), sub(f.aim, f.eye)))
  }
  if (!eyes.length) return null // they share no stretch of time
  const distance = at(coarse.map((f) => len(sub(f.eye, f.hero.at))), 0.5)
  // The 95th percentile: a cut or a jump that falls into two different frames is no difference between the runs.
  return { hero: at(heroes, 0.95), eye: at(eyes, 0.95), turn: at(turns, 0.95), distance }
}

// --- The words ---

const percent = (v) => `${(100 * v).toFixed(v && Math.abs(v) < 0.1 ? 1 : 0)}%`
const secs = (v) => `${v.toFixed(2)} s`

export function remarks(j) {
  const out = []
  if (!j.looked) out.push('NOT CHECKED whether anything hides the hero: the log has neither "things" nor "seen"')
  if (j.seen.hidden.seconds > LIMITS.hidden) out.push(`the hero is out of sight for ${secs(j.seen.hidden.seconds)} from ${secs(j.seen.hidden.from)}`)
  if (j.first.seen < 1 / 3) out.push('the first frame does not show the hero')
  if (j.first.cover > LIMITS.cover) out.push(`one near thing covers ${percent(j.first.cover)} of the first frame`)
  if (j.cover.long.seconds > LIMITS.hidden) out.push(`one near thing covers over ${percent(LIMITS.cover)} of the picture for ${secs(j.cover.long.seconds)} from ${secs(j.cover.long.from)}`)
  const bad = j.jumps.filter((s) => s.kind !== 'in')
  if (bad.length) out.push(`the view jumps ${bad.length} times, first at ${secs(bad[0].t)} (${bad[0].kind}, ${bad[0].metres.toFixed(2)} m, ${bad[0].degrees.toFixed(1)} degrees within ${LEAP} s)`)
  if (j.pushed > LIMITS.pushed) out.push(`the camera leaps towards the hero ${j.pushed} times in 10 s: does something thin push it?`)
  if (j.tremble.turns > LIMITS.tremble) out.push(`the hero trembles in the picture: ${j.tremble.turns} turns of direction in the second from ${secs(j.tremble.from)}`)
  if (j.idle > LIMITS.idle) out.push(`the view turns ${j.idle.toFixed(1)} degrees a second while the hero stands and no hand is on it`)
  if (j.inside.length) out.push(`the camera is inside ${j.inside[0].id} in ${j.inside.length} frames, first at ${secs(j.inside[0].t)}`)
  for (const l of j.leads.filter((l) => l.seconds < LIMITS.lead && !l.fromStart)) out.push(`${l.id} is in sight for only ${secs(l.seconds)} before the hero is there`)
  return out
}

// What two rates say about each other, or null.
export function apart(d) {
  if (!d) return 'the two runs share no stretch of time and were not compared'
  if (d.hero > LIMITS.apart * d.distance) return 'the hero takes another path at another frame rate; repair the game step before the camera'
  return d.eye > LIMITS.apart * d.distance || d.turn > LIMITS.swing ? 'the camera depends on the frame rate' : null
}

export function report(runs) {
  const lines = []
  for (const { name, frames, result: j } of runs) {
    lines.push(`${name}: ${frames.length} frames, ${secs(j.seconds)}, about ${j.rate.toFixed(0)} a second`)
    lines.push(`  hero in sight: ${j.looked ? `${percent(j.seen.share)} of the frames, longest gap ${secs(j.seen.hidden.seconds)}` : 'not checked'}`)
    lines.push(`  hero's height in the picture: ${j.hero.height.map(percent).join(' / ')} (least, middle, most); smallest margin to an edge ${percent(j.hero.margin)}`)
    lines.push(`  largest near thing: ${j.cover.most.id ? `${j.cover.most.id}, ${percent(j.cover.most.part)} of the picture` : `none over ${percent(SMALL)}`}`)
    lines.push(`  jumps: ${j.jumps.length}${j.jumps.some((s) => s.kind === 'in') ? `, ${j.jumps.filter((s) => s.kind === 'in').length} of them towards the hero, which is wanted at a wall` : ''}; trembling: ${j.tremble.turns} turns in the worst second`)
    if (j.leads.length) lines.push(`  shortest sight of an obstacle: ${j.leads.slice(0, 3).map((l) => `${l.id} ${secs(l.seconds)}${l.fromStart ? ' (from the start)' : ''}`).join(', ')}`)
    lines.push(`  horizon: ${j.horizon.inPicture ? `${percent(j.horizon.middle)} of the height, in ${percent(j.horizon.inPicture)} of the frames` : 'never in the picture'}`)
    const found = remarks(j)
    lines.push(...(found.length ? found.map((r) => `  LOOK: ${r}`) : ['  no remark']))
  }
  for (const { name, frames } of runs.slice(1)) {
    const d = compare(runs[0].frames, frames)
    if (d) lines.push(`${runs[0].name} against ${name}: hero ${d.hero.toFixed(3)} m, camera ${d.eye.toFixed(3)} m and ${d.turn.toFixed(2)} degrees apart`)
    const found = apart(d)
    if (found) lines.push(`  LOOK: ${found}`)
  }
  if (runs.length === 1) lines.push('Only one frame rate was given. A trembling hero may show at 75 or 144 frames a second and not at 30 or 60.')
  lines.push('This read numbers, not pictures. Whether the view is comfortable, fast or beautiful is for a person who plays.')
  return lines.join('\n')
}

const USAGE = 'Usage: node camera-log.mjs <run.jsonl> [<the same run at another frame rate.jsonl> ...] [--json]'

// Node resolves symlinks for import.meta.url but not for argv[1]; comparing real paths keeps a linked folder working.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  const files = process.argv.slice(2).filter((a) => a !== '--json')
  if (!files.length || files.some((f) => f.startsWith('-'))) { console.error(USAGE); process.exit(2) }
  try {
    const runs = files.map((name) => { try { const frames = read(readFileSync(name, 'utf8')); return { name, frames, result: judge(frames) } } catch (e) { throw new Error(`${name}: ${e.message}`) } })
    const numbers = () => runs.map(({ name, frames, result }, i) => { const d = i ? compare(runs[0].frames, frames) : undefined; return { name, ...result, against: d, remarks: [...remarks(result), ...(i ? [apart(d)].filter(Boolean) : [])] } })
    console.log(process.argv.includes('--json') ? JSON.stringify(numbers(), null, 2) : report(runs))
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
}
