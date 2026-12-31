// src/hud.js without a browser: the sums behind the two end screens, the hints, the hearts, and what a
// run writes into the elements of index.html. How a screen looks is judged on a screenshot, not here.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { HEARTS, HIT_POINTS, STEP, tuning } from '../src/state.js'
import { createRoute } from '../src/route.js'
import { createRun } from '../src/run.js'
import { demoPresses, playList } from '../src/demo.js'
import { createHud, createTally, formatTime, hintFor } from '../src/hud.js'

const route = createRoute()
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const html = read('index.html')
const MOST_STEPS = Math.ceil(route.length / tuning.runSpeed / STEP) + 1 // to the gate: no run of these tests may last longer

// As much of the DOM as hud.js uses. querySelector gives one element for each name index.html has.
const names = new Set([...html.matchAll(/data-hud="([\w-]+)"/g)].map((m) => m[1]))
function element(dataset = {}) {
  const classes = new Set()
  return {
    dataset, style: {}, attributes: {}, children: [], text: '', classes,
    classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) },
    set className(value) { for (const name of value.split(' ').filter(Boolean)) classes.add(name) },
    setAttribute(name, value) { this.attributes[name] = value },
    append(...more) { this.children.push(...more) },
    replaceChildren(...more) { this.children = more; this.text = '' },
    get textContent() { return this.text + this.children.map((child) => (typeof child === 'string' ? child : child.textContent)).join(' ') },
    set textContent(value) { this.text = value; this.children = [] },
  }
}
const hintNames = [...html.matchAll(/data-hint="(\w+)"/g)].map((m) => m[1])
function hudOnPage() {
  const found = {}
  const root = element()
  root.querySelector = (selector) => {
    const name = /^\[data-hud="([\w-]+)"\]$/.exec(selector)?.[1]
    assert.ok(names.has(name), `index.html has no element for ${selector}`)
    return (found[name] ??= element())
  }
  const [plate, label] = [element(), element()]
  plate.parentElement = root
  globalThis.document = { createElement: () => element() }
  const screens = []
  const hud = createHud({ plate, label, screen: (name) => screens.push(name) })
  found.hint.children = hintNames.map((hint) => element({ hint }))
  const run = createRun(route)
  run.subscribe((event) => hud.on(event))
  const tick = () => { run.tick(STEP); hud.update({ state: run.record.state, route }) }
  return {
    hud, run, tick, plate, label, screens, found, ...found,
    until(done, each = () => {}) {
      for (let i = 0; i < MOST_STEPS && !done(); i++) { tick(); each() }
      assert.ok(done(), 'the run got there')
    },
    ended: () => run.log.events.length > 0 && run.record.state.phase !== 'running',
    shownHint: () => found.hint.children.find((one) => one.classes.has('on'))?.dataset.hint ?? null,
  }
}

test('a time is written in minutes, seconds and tenths, and never as 60 seconds', () => {
  assert.deepEqual([0, 5.04, 59.96, 60, 90.5, 725.31].map(formatTime), ['0:00.0', '0:05.0', '0:59.9', '1:00.0', '1:30.5', '12:05.3'])
})

test('the tally adds up one walk of the road over its retries, and begins again after the gate or from the first region', () => {
  const tally = createTally()
  const start = (from, fresh = false) => tally.on({ name: 'run-started', from, fresh, time: 0 })
  const fell = (targetId, targetKind, distance, time) => tally.on({ name: 'hit', felled: true, targetId, targetKind, point: { distance }, time })
  const lose = (time) => tally.on({ name: 'run-failed', time })
  start(0, true)
  fell('husk-1', 'husk', 30, 5)
  lose(8)
  start(0) // a loss in the first region: the same walk goes on, and what was felled stands again
  assert.deepEqual([tally.tries, tally.seconds, tally.felled('husk')], [2, 8, 0])
  fell('husk-1', 'husk', 30, 5)
  tally.on({ name: 'checkpoint', index: 1, distance: 180, time: 30 })
  fell('stalker-2', 'stalker', 230, 38)
  lose(40)
  assert.equal(tally.from, 180)
  start(180)
  assert.deepEqual([tally.tries, tally.seconds, tally.felled('husk'), tally.felled('stalker')], [3, 48, 1, 0])
  fell('stalker-2', 'stalker', 230, 9)
  tally.on({ name: 'run-won', time: 60 })
  assert.deepEqual([tally.tries, tally.seconds, tally.felled('stalker')], [3, 108, 1])
  start(0, true)
  assert.deepEqual([tally.tries, tally.seconds, tally.felled('husk'), tally.from], [1, 0, 0, 0], 'after the gate a new walk')
  tally.on({ name: 'checkpoint', index: 1, distance: 180, time: 30 })
  start(0, true) // N
  assert.deepEqual([tally.tries, tally.seconds], [1, 0], 'from the first region again: a new walk too')
})

test('run.js says which start is a new walk: the first, N, one after the gate and one after the title, and no retry', () => {
  const run = createRun(route)
  const starts = []
  run.subscribe((event) => { if (event.name === 'run-started') starts.push(event.fresh) })
  const go = (options) => { run.restart('test', options); run.tick(STEP) }
  go()
  go() // R before the first checkpoint: the same walk
  go({ fresh: true })
  run.leave()
  go()
  playList(run, demoPresses(route, tuning))
  go({ fresh: true })
  for (let i = 0; i < 6000 && run.record.state.phase === 'running'; i++) run.tick(STEP)
  assert.equal(run.record.state.phase, 'won')
  go()
  assert.deepEqual(starts, [true, false, true, true, true, true])
})

// A state as far as the hints and the bars read it.
const stateAt = (step, { runner, ...more } = {}) => ({ phase: 'running', from: 0, step, swings: 0, enemies: [], runner: { distance: step / 10, hearts: HEARTS, steered: 0, ...runner }, ...more })
const unused = () => ({ swing: false, steer: false, bolt: false, guard: false })

test('the hints for the two keys come in the first region alone, the swing first, and each is gone once used', () => {
  const used = unused()
  assert.equal(hintFor(stateAt(10), route, used), null, 'not while the title fades')
  assert.equal(hintFor(stateAt(200), route, used), 'swing')
  used.swing = true
  assert.equal(hintFor(stateAt(200), route, used), null, 'no block is near yet')
  assert.equal(hintFor(stateAt(500), route, used), 'steer')
  const second = route.checkpoints[1]
  assert.equal(hintFor(stateAt(500, { runner: { distance: second + 5 } }), route, unused()), null, 'the second region')
  assert.equal(hintFor(stateAt(500, { from: second, runner: { distance: second + 5 } }), route, unused()), null, 'a retry from a checkpoint')
  used.steer = true
  assert.equal(hintFor(stateAt(500), route, used), null)
})

test('an aiming archer and a raised shield have a hint of their own, anywhere on the road, and the shield goes first', () => {
  const distance = route.checkpoints[2] + 10 // past the first region, where the two keys have no hint
  const at = (enemies, more) => stateAt(500, { from: route.checkpoints[2], enemies, runner: { distance }, ...more })
  const archer = (ahead, mode = 'aim') => ({ kind: 'archer', mode, distance: distance + ahead, hp: 1 })
  const keeper = (mode) => ({ kind: 'keeper', mode, distance: distance + 8, hp: 2, wokeAt: 1 })
  assert.equal(hintFor(at([archer(30)]), route, unused()), 'bolt')
  assert.equal(hintFor(at([archer(30, 'reload')]), route, unused()), null, 'it has loosed')
  assert.equal(hintFor(at([archer(tuning.wakeGap)]), route, unused()), null, 'too far to be seen')
  assert.equal(hintFor(at([keeper('guard')]), route, unused()), 'guard')
  assert.equal(hintFor(at([keeper('open')]), route, unused()), null, 'the shield is down')
  assert.equal(hintFor(at([archer(30), keeper('guard')]), route, unused()), 'guard')
  assert.equal(hintFor(at([archer(30), keeper('guard')]), route, { ...unused(), guard: true }), 'bolt')
  assert.equal(hintFor(at([archer(30), keeper('guard')], { phase: 'failed' }), route, unused()), null, 'not over the plate')

  // On the page: gone with the first bolt struck, or with the third one loosed; and with the hit that takes the keeper to its last hit point.
  const shown = (enemies, ...events) => {
    const page = hudOnPage()
    page.hud.update({ state: at(enemies), route })
    return [page.shownHint(), ...events.map((event) => { page.hud.on(event); page.hud.update({ state: at(enemies), route }); return page.shownHint() })]
  }
  const loosed = { name: 'bolt-loosed', time: 1 }
  assert.deepEqual(shown([archer(30)], loosed, loosed, loosed), ['bolt', 'bolt', 'bolt', null])
  assert.deepEqual(shown([archer(30)], { name: 'bolt-struck', time: 1 }), ['bolt', null])
  const hit = (hpLeft) => ({ name: 'hit', targetKind: 'keeper', hpLeft, felled: false, time: 1 })
  assert.deepEqual(shown([keeper('guard')], hit(3), hit(2), hit(1)), ['guard', 'guard', 'guard', null])
  assert.deepEqual([...hintNames].sort(), Object.keys(unused()).sort(), 'index.html has a line for each hint, and for no other')
})

test('each blow takes a heart off the screen and reddens it anew, and a new run clears both', () => {
  const page = hudOnPage()
  page.run.restart('test')
  const [left, said, blows] = [[], [], new Set()]
  page.until(page.ended, () => {
    if (left.at(-1) !== page.hearts.dataset.left) { left.push(page.hearts.dataset.left); said.push(page['hearts-left'].textContent) }
    for (const one of page.blow.children) blows.add(one)
  })
  const counts = Array.from({ length: HEARTS + 1 }, (_, i) => String(HEARTS - i))
  assert.deepEqual(left, counts)
  assert.deepEqual(said, counts.map((n) => `${n} of ${HEARTS} hearts left`))
  assert.equal(blows.size, HEARTS, 'a new element for each blow, the last one too, or its fade would not start again')
  page.run.restart('test')
  page.tick()
  assert.deepEqual([page.hearts.dataset.left, page.blow.children.length], [String(HEARTS), 0])
  assert.equal(/id="hearts"[\s\S]*?<\/div>/.exec(html)[0].match(/<svg /g).length, HEARTS, 'index.html draws as many')
})

test('a lost run says how far it came and offers the way on', () => {
  const page = hudOnPage()
  page.tick()
  assert.deepEqual(page.screens, [], 'no run, no screen')
  page.run.restart('test')
  page.tick()
  assert.deepEqual(page.screens, ['run'])
  assert.equal(page.banner.textContent, route.stops[0].title)
  page.until(page.ended)
  assert.deepEqual(page.screens, ['run', 'lost'])
  const lost = page.run.log.events.at(-1)
  assert.equal(lost.name, 'run-failed')
  assert.deepEqual(page.stats.children.map((one) => one.textContent), ['Reached', `${Math.floor(lost.distance)} m of ${route.length} m, The Ember Wood`])
  assert.deepEqual([page.again.textContent, page.plate.dataset.checkpoint], ['Try again', 'false'])
  assert.equal(page.shownHint(), null)
})

test('a run lost beyond a checkpoint goes on from it by its name, and the start of the road is offered too', () => {
  const page = hudOnPage()
  playList(page.run, demoPresses(route, tuning))
  page.run.restart('test')
  page.until(() => page.run.checkpoint === 1)
  page.run.beforeStep = null // nobody plays from here on
  page.until(page.ended)
  assert.equal(page.run.log.events.at(-1).name, 'run-failed')
  assert.deepEqual([page.again.textContent, page.plate.dataset.checkpoint], [`Go on from ${route.stops[1].title}`, 'true'])
  page.run.restart('test')
  page.tick()
  assert.equal(page.banner.textContent, route.stops[1].title, 'a retry names the place, and reaches no checkpoint')
})

test('every cause a run can be lost by has words of its own: what happened and what to do about it', () => {
  // An enemy that touches is named by its kind; the other causes are written out in the one line of state.js that picks the cause.
  const others = [.../const cause = (.*)/.exec(read('src/state.js'))[1].matchAll(/'(\w+)'/g)].map((m) => m[1])
  assert.ok(others.length >= 3, 'the line was found')
  const words = [...Object.keys(HIT_POINTS), ...others].map((cause) => {
    const page = hudOnPage()
    page.hud.on({ name: 'run-failed', cause, distance: 100, time: 10 })
    page.hud.update({ state: stateAt(600, { phase: 'failed' }), route })
    assert.ok(page.head.textContent.length > 5 && page.line.textContent.length > 5, cause)
    return [page.head.textContent, page.line.textContent]
  })
  assert.equal(new Set(words.flat()).size, words.length * 2, 'no two causes share a line')
})

test('the demo run: stops are announced, the boss bar follows the keeper, and the end screen counts what was felled', () => {
  const page = hudOnPage()
  playList(page.run, demoPresses(route, tuning))
  page.run.restart('test')
  const [banners, bars, said] = [new Set(), [], new Set()]
  page.until(page.ended, () => {
    banners.add(page.banner.textContent)
    said.add(page['boss-left'].textContent)
    const bar = page.boss.classes.has('on') ? page.boss.dataset.left : '-'
    if (bars.at(-1) !== bar) bars.push(bar)
  })
  assert.deepEqual([...banners], route.stops.map(({ title }, i) => (i ? `${title} Checkpoint reached. Hearts restored.` : title)))
  const hits = Array.from({ length: HIT_POINTS.keeper }, (_, i) => String(HIT_POINTS.keeper - i))
  assert.deepEqual(bars, ['-', ...hits, '-'])
  assert.deepEqual([...said], ['', ...hits.map((n) => `${n} of ${HIT_POINTS.keeper} hits left`)])
  assert.equal(/<div class="bar">(.*?)<\/div>/.exec(html)[1].match(/<b>/g).length, HIT_POINTS.keeper, 'index.html draws as many')
  assert.equal(page.marks.children.length, route.checkpoints.length - 1)
  assert.deepEqual([page.road.attributes['aria-valuenow'], page.fill.style.transform], ['100', 'scaleX(1)'])
  assert.deepEqual(page.screens, ['run', 'won'])
  const felled = (kind) => page.run.log.events.filter((e) => e.name === 'hit' && e.felled && e.targetKind === kind).length
  const all = (kind) => route.enemies.filter((e) => e.kind === kind).length
  const row = (title, kind) => [title, `${felled(kind)} of ${all(kind)}`]
  assert.deepEqual(page.stats.children.map((one) => one.textContent), ['Time', formatTime(route.length / tuning.runSpeed), ...row('Husks felled', 'husk'), ...row('Stalkers felled', 'stalker'), ...row('Archers felled', 'archer'), 'Tries', '1'])
  assert.deepEqual([page.again.textContent, page.plate.dataset.checkpoint], ['Run again', 'false'])
})

test('the corner names the stage while the game does not show all of it, and says when something did not load', () => {
  const page = hudOnPage()
  page.hud.setStatus({ stage: '8 finishing', whole: true })
  assert.deepEqual([page.label.textContent, page.label.hidden], ['', true])
  page.hud.setStatus({ stage: '3 surface', whole: false })
  assert.deepEqual([page.label.textContent, page.label.hidden], ['Stage 3 surface', false])
  page.hud.setStatus({ stage: '3 surface', whole: false, note: 'The models did not load.' })
  assert.deepEqual([page.label.textContent, page.label.hidden], ['Stage 3 surface The models did not load.', false])
  page.hud.say('Sound off')
  assert.equal(page.toast.textContent, 'Sound off')
})

test('what is said in a scene comes up and goes out with its words in place, and nothing is said in a run', () => {
  const page = hudOnPage()
  const { state } = createRun(route).record
  const say = (line, phase = 'scene') => { page.hud.update({ state, route, moment: { phase, seconds: 0, scene: { line: () => line } } }); return [page.found.words.textContent, page.found.words.classes.has('on')] }
  assert.deepEqual(say(''), ['', false])
  assert.deepEqual(say('There is only the road.'), ['There is only the road.', true])
  assert.deepEqual(say(''), ['There is only the road.', false])
  say('Again')
  assert.deepEqual(say('Again', 'running'), ['', false], 'nothing stays for a screen reader')
})

test('index.html has no place for the HUD that hud.js does not know, and lists the options it takes', () => {
  assert.deepEqual(Object.keys(hudOnPage().found).sort(), [...names].sort())
  for (const word of ['?stage=<1 to 8>', '"warden"', '"scenery"', '"music"', '"steps"', 'N starts again from the first region']) assert.ok(html.includes(word), word)
})
