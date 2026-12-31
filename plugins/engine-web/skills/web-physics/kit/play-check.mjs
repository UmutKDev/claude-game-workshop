#!/usr/bin/env node
// Plays a game's own physics without a picture and looks for faults that a still frame never shows.
//   node play-check.mjs <adapter.mjs>              in Node, when the game's rules do not need a page
//   (await import('./play-check.mjs')).playCheck(create)   in the page, when they do
// The adapter exports a function that makes a game and returns:
//   frame(seconds, keys)  one drawn frame of that length: the function the game's own loop calls, not a shortcut into the physics
//   restart()             what the retry button calls; it may be async
//   bodies()              { name: {x, y, z}, ... } of everything that moves, enemies and lifts too, as the rules see it, not as it is
//                         drawn. y points up: a game that counts downwards gives -y
//   floor                 a height that nothing may fall below
//   inside(p)             optional: is this place in the level? Without it only a fall below the floor counts as leaving
//   over()                optional: true when the run is won or lost, so that a figure that no longer moves is not called stuck
//   player, moves, jump   the figure's name, a list of key states that each walk another way, the key state that jumps
//   size                  height of the figure in the game's units, 1.8 when left out
//   moving                names that never rest, for example a lift
// Math.random is replaced by a row of numbers that starts again with every new game and every restart.
// Without player and moves only the rest and the restart are checked. Tried in Node 24 with Rapier and with a game of plain lines.
const RATES = [60, 30, 144]
const BEAT = 1 / 6 // 5 frames at 30, 10 at 60, 24 at 144: keys change on the same instant at each rate

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0))
const copy = (bodies) => Object.fromEntries(Object.entries(bodies).map(([name, p]) => [name, { x: p.x, y: p.y, z: p.z ?? 0 }]))
const cm = (n, size) => `${Math.round((n / size) * 1800) / 10} cm for a figure of 1.8 m`
// The name of a body that has left the world, or nothing.
const lost = (game) => Object.entries(game.bodies()).find(([, p]) => ![p.x, p.y, p.z ?? 0].every(Number.isFinite) || p.y < game.floor || game.inside?.(p) === false)?.[0]

function play(game, script, rate, each) {
  for (const [beats, keys] of script) for (let i = 0; i < Math.round(beats * BEAT * rate); i++) { game.frame(1 / rate, keys); each?.() }
}
// The largest distance between two states, and whose it is.
function apart(a, b) {
  let most = 0, who = ''
  for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = a[name] && b[name] ? far(a[name], b[name]) : Infinity
    if (!(d <= most)) [most, who] = [d, name]
  }
  return { most, who }
}

export const CHECKS = {
  async 'comes to rest'(create) {
    const game = await create(), size = game.size ?? 1.8
    play(game, [[24, {}]], 60)
    const before = copy(game.bodies()), most = {} // the farthest in the whole second: something that trembles is back in its place now and then
    play(game, [[6, {}]], 60, () => { for (const [name, p] of Object.entries(game.bodies())) most[name] = Math.max(most[name] ?? 0, far(before[name] ?? p, p)) })
    if (lost(game)) return [false, `${lost(game)} left the world with no key pressed`]
    const restless = Object.keys(most).filter((name) => !game.moving?.includes(name) && most[name] > 0.01 * size)
    return [!restless.length, restless.length ? `still moving after 4 s with no key pressed: ${restless.slice(0, 5).join(', ')}` : 'nothing moves after 4 s with no key pressed']
  },

  async 'same way at 30, 60 and 144 frames'(create) {
    const runs = [], top = {}
    for (const rate of RATES) {
      const game = await create(), run = []
      game.frame(1 / 170, {}) // so that no frame ends exactly where a fixed step of 50, 60 or 120 begins
      play(game, [[6, {}], ...(game.moves ?? []).map((keys) => [4, keys]), [3, {}]], rate, () => { run.push(copy(game.bodies())) })
      if (rate === 60) for (const [i, now] of run.entries()) for (const name in now) top[name] = Math.max(top[name] ?? 0, i && run[i - 1][name] ? far(now[name], run[i - 1][name]) * 60 : 0)
      if (game.player && top[game.player] < 1e-6) return [false, 'the figure does not move: the keys of the adapter do not reach the game']
      runs.push(run)
    }
    // The rules may lag a step behind the picture, so a point counts as met when the other run was there within three steps.
    let worst = { over: 0, off: 0, name: 'nothing' }
    for (const [r, run] of runs.slice(1).entries()) for (const [i, now] of run.entries()) for (const name in now) {
      const at = Math.round(((i + 1) / RATES[r + 1]) * 60) - 1
      const off = Math.min(...runs[0].slice(Math.max(0, at - 3), at + 4).map((then) => then[name] ? far(now[name], then[name]) : Infinity))
      const over = off / Math.max(0.02 * (top[name] ?? 0), 0.01) // allowed: two hundredths of its speed, and a centimetre for what hardly moves
      if (over > worst.over) worst = { over, off, name, rate: RATES[r + 1] }
    }
    return [worst.over < 1, worst.rate ? `farthest from the run at 60 frames: ${worst.name}, ${worst.off.toFixed(2)} at ${worst.rate} frames` : 'every body takes the same way']
  },

  async 'same jump at 30, 60 and 144 frames'(create) {
    const heights = []; let size
    for (const rate of RATES) {
      const game = await create(); size = game.size ?? 1.8
      if (!game.jump) return null
      play(game, [[12, {}]], rate); const from = game.bodies()[game.player].y; let top = from
      play(game, [[1, game.jump], [11, {}]], rate, () => { top = Math.max(top, game.bodies()[game.player].y) }); heights.push(top - from)
    }
    if (heights[0] < 0.05 * size) return [false, 'the figure does not leave the ground']
    return [Math.max(...heights) - Math.min(...heights) < 0.02 * size, `height ${heights[1].toFixed(3)}, ${heights[0].toFixed(3)} and ${heights[2].toFixed(3)}`]
  },

  // A tap of 40 ms at 144 frames: most frames have no fixed step, and a press that is only true for one frame gets lost there.
  async 'every short press jumps'(create) {
    const game = await create(), size = game.size ?? 1.8
    if (!game.jump) return null
    const hold = (keys, frames, each) => { for (let i = 0; i < frames; i++) { game.frame(1 / 144, keys); each?.() } }
    let jumps = 0
    hold({}, 288)
    for (let i = 0; i < 6; i++) {
      const from = game.bodies()[game.player].y; let top = from
      hold(game.jump, 6); hold({}, 280 + i, () => { top = Math.max(top, game.bodies()[game.player].y) })
      if (top - from > 0.05 * size) jumps++
    }
    return [jumps === 6, `${jumps} of 6 presses of 40 ms made a jump`]
  },

  async 'restart is a first start'(create) {
    const game = await create(), size = game.size ?? 1.8
    // Ways of different length, or the figure ends where it began and a restart that forgets it goes unseen.
    const script = [[6, {}], ...(game.moves ?? []).map((keys, i) => [2 + i, { ...keys, ...game.jump }]), [6, {}]]
    const first = copy(game.bodies()); play(game, script, 60); const played = copy(game.bodies())
    await game.restart(); const again = copy(game.bodies()); play(game, script, 60); const replayed = copy(game.bodies())
    const start = apart(first, again), end = apart(played, replayed)
    if (start.most > 0.001 * size) return [false, `after a restart ${start.who} is ${cm(start.most, size)} from its place`]
    return [end.most < 0.05 * size, end.most ? `the same keys after a restart put ${end.who} ${cm(end.most, size)} elsewhere: something kept its speed, its sleep, its clock or its order` : 'the same keys after a restart end in the same state, to the last digit']
  },

  // Random walks with jumps and one frame of half a second each. The seed is fixed, so a finding comes back.
  async 'walks stay in the world and never get stuck'(create) {
    const game = await create(), size = game.size ?? 1.8
    if (!game.moves) return null
    let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const any = () => game.moves[Math.floor(random() * game.moves.length)]
    const stuck = []
    let pace = 0 // of a slow figure less is asked
    play(game, [[12, {}]], 60)
    for (const keys of game.moves) { const from = { ...game.bodies()[game.player] }; play(game, [[3, keys]], 60); pace = Math.max(pace, far(game.bodies()[game.player], from) * 2) }
    let ended = 0
    walks: for (let walk = 1; walk <= 20; walk++) {
      await game.restart()
      for (let i = 0; i < 12; i++) {
        play(game, [[1 + Math.floor(random() * 6), random() < 0.3 ? { ...any(), ...game.jump } : any()]], 60)
        if (i === 6) game.frame(0.5, any())
        const gone = lost(game)
        if (gone) { const p = game.bodies()[gone]; return [false, `walk ${walk}: ${gone} left the world near x ${p.x.toFixed(1)}, z ${(p.z ?? 0).toFixed(1)}`] }
        if (game.over?.()) { ended++; continue walks }
      }
      const at = { ...game.bodies()[game.player] }
      const free = [...game.moves, ...game.moves.map((keys) => ({ ...keys, ...game.jump }))].some((keys) => { play(game, [[12, keys]], 60); return far(game.bodies()[game.player], at) > Math.min(size, pace) || game.over?.() })
      if (!free) stuck.push(`x ${at.x.toFixed(1)}, y ${at.y.toFixed(1)}, z ${(at.z ?? 0).toFixed(1)}`)
    }
    return [!stuck.length, stuck.length ? `stuck in ${stuck.length} of 20 walks, first at ${stuck[0]}; if the run was over there, give the adapter over()` : `20 walks of about 7 s, each with one frame of half a second${ended ? `; ${ended} ended early because the run was over` : ''}`]
  },
}

// create() makes a new game each time. Returns [{ name, ok, seen }], ok null for a check the adapter gives no keys for.
export async function playCheck(create) {
  const rows = [], chance = Math.random
  const again = () => { let n = 1; Math.random = () => (n = (n * 48271) % 2147483647) / 2147483647 }
  const make = async () => {
    again()
    const game = await create(), restart = game.restart
    if (!Number.isFinite(game.floor)) throw new Error('the adapter gives no number as floor')
    game.restart = () => { again(); return restart.call(game) }
    return game
  }
  for (const [name, check] of Object.entries(CHECKS)) {
    let result
    try { result = (await check(make)) ?? [null, 'not run: the adapter names no keys for it'] } catch (e) { result = [false, `the game threw: ${e.message}`] }
    rows.push({ name, ok: result[0], seen: result[1] })
  }
  Math.random = chance
  return rows
}

if (globalThis.process?.versions?.node) {
  const { realpathSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  const { fileURLToPath, pathToFileURL } = await import('node:url')
  const startedDirectly = () => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)) } catch { return false } }
  if (startedDirectly()) {
    const file = process.argv[2]
    let adapter
    try { adapter = file && (await import(pathToFileURL(resolve(file)).href)).default } catch (e) { console.error(`${file} could not be loaded: ${e.message}`); process.exit(2) }
    if (typeof adapter !== 'function') { console.error('usage: node play-check.mjs <adapter.mjs whose default export makes a game>'); process.exit(2) }
    const rows = await playCheck(adapter)
    for (const { name, ok, seen } of rows) console.log(`${ok === null ? '--  ' : ok ? 'ok  ' : 'FAIL'} ${name}: ${seen}`)
    if (rows.some((row) => row.ok === false)) process.exitCode = 1
  }
}
