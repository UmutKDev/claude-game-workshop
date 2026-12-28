// The scripted demo inputs: a list of { step, action }, derived from the route by the rule of
// design/levels.md ("Repeatable test route", the steps of milestone 2). No press and no hold is
// typed in, so the list follows the route and the tuning. Pure: it plays the rules through run.js
// and reads no clock.
import { STEP, STEPS_PER_SECOND, tuning as startValues, strikeable } from './state.js'
import { createRun } from './run.js'

export const FIRST_PRESS = 60 // one swing at the empty start straight: it strikes nothing
export const STEER_FROM = 6 // metres: the left hold starts in the first step in which a block on the runner's line is this near
export const PAST_BLOCK = 1 // metres: the runner is this far past the block before it comes back
export const EVENT_NAMES = Object.freeze(['run-started', 'swing-started', 'swing-missed', 'hit', 'run-failed', 'run-won'])

// Gives one entry of a demo list to a run, as the input of the next step: a swing press, or the
// steer value held from that step on.
const give = (run, entry) => (entry.action === 'swing' ? run.press('demo') : run.steer(entry.value, 'demo'))

// Plays a demo list on a run: each entry is the input of the step it names.
export function playList(run, list) {
  const byStep = new Map()
  for (const entry of list) byStep.set(entry.step, [...(byStep.get(entry.step) ?? []), entry])
  run.beforeStep = (next) => { for (const entry of byStep.get(next) ?? []) give(run, entry) }
}

// The list: { step, action: 'swing' } for a press and { step, action: 'steer', value } for a steer
// key held from that step on (-1 left, 1 right, 0 let go). Each entry is the input of its step.
//   Swing: one press at FIRST_PRESS, then one for each hit point of each enemy on the runner's line,
//   in the step after the one in which the hit test would first find it. A husk on another line goes by.
//   Steer: a block on the runner's line is steered round to the left, with a hold of the steps one
//   line takes, from the step after its gap is first at or below STEER_FROM. The runner comes back
//   with a right hold as long, from the first step in which it is PAST_BLOCK beyond the block and the
//   next enemy to answer is not on the line it stands on: after block 1 it first strikes husk 4 there.
export function demoPresses(route, tuning = startValues) {
  const list = []
  const answered = new Set() // enemy id and hit points: the keeper is answered three times
  const run = createRun(route, tuning)
  const next = (entry) => { list.push(entry); give(run, entry) }
  const lineSteps = Math.round((route.laneOffset * STEPS_PER_SECOND) / tuning.steerSpeed) // a held key, one line to the next
  const inTheWay = (state, block) => Math.abs(block.offset - state.runner.offset) < tuning.blockWidth / 2 + tuning.runnerHalfWidth
  const onLine = (enemy, offset) => Math.abs(enemy.offset - offset) <= tuning.swingHalfWidth
  // Is the nearest enemy still to answer, on the runner's line or on the centre line, on the runner's?
  const staysOut = (state) => {
    const ahead = state.enemies.filter((e) => e.hp > 0 && e.distance > state.runner.distance && (onLine(e, state.runner.offset) || onLine(e, 0)))
    const nearest = ahead.reduce((a, b) => (b.distance < a.distance ? b : a), ahead[0])
    return Boolean(nearest) && onLine(nearest, state.runner.offset)
  }
  let holdEnds = 0 // the last step of the steer hold in progress
  let round = null // the block the runner has left the centre line for

  run.restart('demo')
  run.tick(0)
  const last = (route.length / tuning.runSpeed) * STEPS_PER_SECOND
  for (let state = run.record.state; state.phase === 'running' && state.step <= last; run.tick(STEP)) {
    const step = state.step + 1 // the step these inputs belong to
    if (step === holdEnds + 1 && run.record.steer) next({ step, action: 'steer', value: 0 })
    if (step > holdEnds) {
      const block = round ? null : route.blocks.find((b) => inTheWay(state, b) && b.distance > state.runner.distance && b.distance - state.runner.distance <= STEER_FROM)
      const back = round && state.runner.distance >= round.distance + PAST_BLOCK && !staysOut(state)
      if (block || back) {
        next({ step, action: 'steer', value: block ? -1 : 1 })
        holdEnds = state.step + lineSteps
        round = block ?? null
      }
    }
    const target = strikeable(state)
    if (step === FIRST_PRESS || (target && !answered.has(`${target.id} ${target.hp}`))) {
      if (target) answered.add(`${target.id} ${target.hp}`)
      next({ step, action: 'swing' })
    }
  }
  return list
}

// What one run of a demo list raises, worked out from the list: every press starts a swing, and
// every swing but the first strikes.
export function demoExpected(list) {
  const swings = list.filter((entry) => entry.action === 'swing').length
  return { 'run-started': 1, 'swing-started': swings, 'swing-missed': 1, hit: swings - 1, 'run-failed': 0, 'run-won': 1 }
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
