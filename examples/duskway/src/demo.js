// The scripted demo inputs: a list of { step, action }, derived from the route by playing it. No press
// and no hold is typed in, so the list follows the route, the tuning and the minds of the enemies.
// Pure: it plays the rules through run.js and reads no clock.
import { STEP, STEPS_PER_SECOND, tuning as startValues, guarded, strikeable } from './state.js'
import { createRun } from './run.js'

export const FIRST_PRESS = 60 // one swing at the empty start straight: it strikes nothing
const BLOCK_SEEN = 11 // metres: how far ahead the demo begins to steer round a block
const CLEAR = 0.25 // metres it leaves between itself and a block
const TOO_LATE = 1 // metres: nearer than this a target has gone by before the staff comes round
export const EVENT_NAMES = Object.freeze(['run-started', 'enemy-woke', 'enemy-dodged', 'bolt-loosed', 'bolt-struck', 'blocked', 'checkpoint', 'swing-started', 'swing-missed', 'hit', 'hurt', 'run-failed', 'run-won'])

// Gives one entry of a demo list to a run, as the input of the next step: a swing press, or the
// steer value held from that step on.
const give = (run, entry) => (entry.action === 'swing' ? run.press('demo') : run.steer(entry.value, 'demo'))

// Plays a demo list on a run: each entry is the input of the step it names.
export function playList(run, list) {
  const byStep = new Map()
  for (const entry of list) byStep.set(entry.step, [...(byStep.get(entry.step) ?? []), entry])
  run.beforeStep = (next) => { for (const entry of byStep.get(next) ?? []) give(run, entry) }
}

// Where the demo wants to stand: in the middle, or on the keeper's line once it moves, but beside a
// block that is near, on the side with fewer enemies.
function wanted(state, tuning) {
  const { runner, enemies, route } = state
  const ahead = (thing) => thing.distance - runner.distance
  const keeper = enemies.find((e) => e.kind === 'keeper' && e.hp > 0 && !['sleep', 'rise', 'hold'].includes(e.mode))
  const want = keeper ? keeper.line : 0
  const need = tuning.blockWidth / 2 + tuning.runnerHalfWidth + CLEAR
  const block = route.blocks.find((b) => ahead(b) > -1.2 && ahead(b) < BLOCK_SEEN)
  if (!block || Math.abs(want - block.offset) >= need) return want
  const crowd = (side) => enemies.filter((e) => e.hp > 0 && ahead(e) > 0 && ahead(e) < 24 && e.offset * side > 0.5).length
  const side = Math.abs(runner.offset) > 0.3 ? Math.sign(runner.offset) : crowd(1) < crowd(-1) ? 1 : -1
  return block.offset + side * need
}

// The list: { step, action: 'swing' } for a press and { step, action: 'steer', value } for a steer key
// held from that step on (-1 left, 1 right, 0 let go). Each entry is the input of its step.
//   Swing: one press at FIRST_PRESS, then one for each target that comes into reach, a bolt included,
//   and at the keeper only once its shield is down.
//   Steer: towards the place wanted() names, let go when it is there.
export function demoPresses(route, tuning = startValues) {
  const list = []
  const answered = new Set() // what a swing was meant for, by id and hit points: each once
  let aimed = false // is the last swing meant for something
  const run = createRun(route, tuning)
  const next = (entry) => { list.push(entry); give(run, entry) }
  run.restart('demo')
  run.tick(0)
  const last = (route.length / tuning.runSpeed) * STEPS_PER_SECOND + 1
  const pace = tuning.steerSpeed / STEPS_PER_SECOND // metres of one step of steering
  for (let state = run.record.state; state.phase === 'running' && state.step <= last; run.tick(STEP)) {
    const step = state.step + 1 // the step these inputs belong to
    const off = wanted(state, tuning) - state.runner.offset
    const steering = run.record.steer
    const steer = Math.abs(off) <= pace / 2 || (steering && Math.sign(off) !== steering) ? 0 : steering || Math.abs(off) > 0.2 ? Math.sign(off) : 0
    // A swing at something is carried through before the feet go another way.
    const striking = aimed && state.swing && !state.swing.struck && state.swing.age < tuning.swingWindup + tuning.swingActive
    if (steer !== steering && !striking) next({ step, action: 'steer', value: steer })
    const seen = strikeable(state)
    const target = seen && seen.distance - state.runner.distance > TOO_LATE ? seen : null
    const key = target && `${target.id} ${target.hp ?? 0}`
    if (step === FIRST_PRESS || (target && !state.swing && !guarded(state, target) && !answered.has(key))) {
      if (target) answered.add(key)
      aimed = Boolean(target)
      next({ step, action: 'swing' })
    }
  }
  return list
}

// What one run of a demo list raises, counted on a run of the rules alone: the page's own run, with
// every stage subscribed, has to raise the same.
export function demoExpected(list, route, tuning = startValues) {
  const run = createRun(route, tuning)
  playList(run, list)
  run.restart('demo')
  do run.tick(STEP); while (run.record.state.phase === 'running')
  return countEvents(run.log.events)
}

export function countEvents(events) {
  const counts = Object.fromEntries(EVENT_NAMES.map((name) => [name, 0]))
  for (const event of events) counts[event.name]++
  return counts
}

// Eight hex digits that name one event list by step (FNV-1a over its JSON, run numbers left out).
// Two stages that raise the same events at the same steps show the same digest.
export function digest(events) {
  let hash = 0x811c9dc5
  for (const char of JSON.stringify(events.map(({ run, ...event }) => event))) hash = Math.imul(hash ^ char.codePointAt(0), 0x01000193)
  return (hash >>> 0).toString(16).padStart(8, '0')
}
