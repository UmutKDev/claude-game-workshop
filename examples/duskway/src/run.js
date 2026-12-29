// The one owner of the time scale, the freeze, the input buffer, restart and the step loop. Pure: it
// is handed the length of each tick and reads no clock. It raises run-started; state.js raises the
// other events, and each step's events reach the subscribers before the next step runs.
//
// It also remembers the last checkpoint passed: a retry starts there. That is the one thing a retry
// keeps, and it lives outside the run record. A won run, or restart(by, { fresh: true }), forgets it.
//
// A step is one simulation step of 1/60 s. A tick is one pass of the main loop: real time in live
// play, always 1/60 s in record mode. A freeze and a slow motion count down in tick time, never in
// simulation time, so they always end.
import { STEP, STEPS_PER_SECOND, tuning as startValues, createState, step } from './state.js'

const SLACK = 1e-9 // seconds: sums of tick lengths that should make a whole step land a hair under it
const rest = (left) => (left < SLACK ? 0 : left) // and a countdown that should have reached 0 a hair above it

// Everything that changes during a run, as plain data. A restart replaces it with a new one, so the
// record after a retry equals a fresh one by construction.
export const createRecord = (route, tuning = startValues, from = 0) => ({
  state: createState(route, tuning, from),
  timeScale: 1, // the scale outside a freeze: 1, or what slow() asked for
  freezeLeft: 0, // tick seconds of hit stop left
  slowLeft: 0, // tick seconds of slow motion left
  carry: 0, // simulation time not yet run as a step
  pendingPress: null, // the one held swing press: how many more steps it may wait
  steer: 0, // -1, 0 or 1: the steer key held, handed to every step. Never buffered.
  clock: 0, // tick seconds since run-started: what an effect that moves by itself reads
  before: null, // where everything was one step ago, for view()
})

const JUMP = 0.3 // metres across the road in one step: nothing walks, dodges or flies that fast
// Step 1 puts an enemy near a checkpoint where it would have walked to, so it has no place before that.
const places = (state) => ({ runner: { ...state.runner }, enemies: state.step ? state.enemies.map(({ distance, offset }) => ({ distance, offset })) : [], bolts: new Map(state.bolts.map((b) => [b.id, { distance: b.distance, offset: b.offset }])) })

// The state as it looks between two steps. The rules move in steps of 1/60 s and a display may draw
// 75, 120 or 144 times a second: without this some frames would show the same step twice, and the
// road would shudder. Everything is carried on from its last step by the part of a step that has
// passed. With whole steps, as in a recording, it is the state itself. A jump, such as the
// push back from the road edge, is no movement and is not carried on.
export function viewOf({ state, carry, before }) {
  const part = Math.min(1, carry * STEPS_PER_SECOND)
  if (!before || part < 1e-6) return state
  const on = (now, then) => {
    if (!then) return now
    const across = now.offset - then.offset
    return { ...now, distance: now.distance + (now.distance - then.distance) * part, offset: now.offset + (Math.abs(across) < JUMP ? across * part : 0) }
  }
  return {
    ...state, step: state.step + part,
    runner: on(state.runner, before.runner),
    swing: state.swing && { ...state.swing, age: state.swing.age + part },
    enemies: state.enemies.map((enemy, i) => on(enemy, before.enemies[i])),
    bolts: state.bolts.map((bolt) => on(bolt, before.bolts.get(bolt.id))),
  }
}

const seconds = (value, what) => {
  if (typeof value !== 'number' || !(value >= 0 && value < Infinity)) throw new RangeError(`${what} needs a time in seconds of 0 or more, got ${value}`)
  return value
}

export function createRun(route, tuning = startValues) {
  const listeners = new Set()
  const log = { events: [], presses: [] } // both run on through a restart; each entry carries its run number
  let record = createRecord(route, tuning)
  let runNumber = 0 // counts the runs of this page
  let started = false // no step runs before the start input, nor after leave()
  let restartAsked = false
  let asked = 0 // how often the run in progress has been given up
  let walkBegins = true // the next run is a new walk of the road, not a retry
  let checkpoint = 0 // index into route.checkpoints: where the next run starts

  const emit = (event) => {
    log.events.push(Object.freeze({ run: runNumber, ...event }))
    for (const listener of listeners) listener(event)
  }

  const run = {
    log,
    // Called with the number of the step about to run. The demo list presses from here.
    beforeStep: null,
    get record() { return record },
    get runNumber() { return runNumber },
    get checkpoint() { return checkpoint },
    get started() { return started },
    get asked() { return asked }, // input.js tells by it which held keys belong to an earlier run
    get view() { return viewOf(record) },
    // What the simulation runs at right now: 0 in a freeze.
    get timeScale() { return record.freezeLeft > 0 ? 0 : record.timeScale },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },

    // A swing press. One press is held; a later one replaces it. `by` names the key for the log.
    press(by) {
      record.pendingPress = tuning.bufferWindow
      log.presses.push({ run: runNumber, step: record.state.step + 1, action: 'swing', by })
    },
    steer(value, by) {
      const steer = Math.sign(value) || 0
      if (steer === record.steer) return
      record.steer = steer
      log.presses.push({ run: runNumber, step: record.state.step + 1, action: 'steer', value: steer, by })
    },
    // The start input and every retry. Never buffered: taken at the start of the next tick, at any time scale.
    restart(by, { fresh = false } = {}) {
      restartAsked = true
      asked++
      if (fresh) checkpoint = 0
      walkBegins ||= fresh
      // From here on a press belongs to the next run, though the tick that starts it has not come yet.
      Object.assign(record, { steer: 0, pendingPress: null })
      log.presses.push({ run: runNumber + 1, step: 0, action: 'restart', by })
    },

    // Back to the title: the run in progress is dropped and the road is as it was before the first one.
    leave() {
      restartAsked = started = false
      asked++
      checkpoint = 0
      walkBegins = true
      record = createRecord(route, tuning)
    },

    // Hit stop: no step runs for this much tick time. 0 ends it.
    freeze(time) { record.freezeLeft = seconds(time, 'freeze') },
    // Slow motion: steps run at `scale` for this much tick time. slow(1, 0) ends it.
    slow(scale, time) {
      if (!(scale >= 0 && scale <= 1)) throw new RangeError(`slow needs a scale from 0 to 1, got ${scale}`)
      record.slowLeft = seconds(time, 'slow')
      record.timeScale = time > 0 ? scale : 1
    },

    // Advances the run by one tick of the given length and returns how many steps ran.
    tick(length) {
      let left = seconds(length, 'tick')
      if (restartAsked) {
        restartAsked = false
        const { steer, pendingPress } = record
        record = { ...createRecord(route, tuning, route.checkpoints[checkpoint]), steer, pendingPress }
        runNumber++
        started = true
        emit(Object.freeze({ name: 'run-started', seed: route.seed, from: record.state.from, fresh: walkBegins, step: 0, time: 0 }))
        walkBegins = false
        // The first tick with any length runs step 1, in which the enemies near a checkpoint get up: no frame shows them asleep.
        if (left) record.carry = Math.max(0, STEP - left)
      }
      if (!started) return 0
      record.clock += left
      const frozen = Math.min(record.freezeLeft, left)
      record.freezeLeft = rest(record.freezeLeft - frozen)
      left -= frozen
      const slowed = Math.min(record.slowLeft, left)
      record.slowLeft = rest(record.slowLeft - slowed)
      record.carry += slowed * record.timeScale + (left - slowed)
      if (record.slowLeft === 0) record.timeScale = 1

      let steps = 0
      // A subscriber may ask for a freeze from inside a step's events: the steps left wait for its end.
      while (record.carry >= STEP - SLACK && record.freezeLeft === 0 && record.state.phase === 'running') {
        record.carry = Math.max(0, record.carry - STEP)
        run.beforeStep?.(record.state.step + 1)
        // Input buffer: the held press is offered to every step until one starts a swing or its window is over.
        const held = record.pendingPress !== null
        record.before = places(record.state)
        const events = step(record.state, { swing: held, steer: record.steer })
        if (held && (events.some((e) => e.name === 'swing-started') || record.pendingPress-- === 0)) record.pendingPress = null
        for (const event of events) {
          if (event.name === 'checkpoint') checkpoint = event.index
          if (event.name === 'run-won') { checkpoint = 0; walkBegins = true }
          emit(event)
        }
        steps++
      }
      if (record.state.phase !== 'running') record.carry = 0 // an ended run piles up no time
      return steps
    },
  }
  return run
}
