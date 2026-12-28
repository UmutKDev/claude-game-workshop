// The one owner of the time scale, the freeze, the input buffer, restart and the step loop. Pure: it
// is handed the length of each tick and reads no clock. It raises run-started; state.js raises the
// other five events, and each step's events reach the subscribers before the next step runs.
//
// A step is one simulation step of 1/60 s. A tick is one pass of the main loop: real time in live
// play, always 1/60 s in record mode. A freeze and a slow motion count down in tick time, never in
// simulation time, so they always end.
import { STEP, tuning as startValues, createState, step } from './state.js'

const SLACK = 1e-9 // seconds: sums of tick lengths that should make a whole step land a hair under it
const rest = (left) => (left < SLACK ? 0 : left) // and a countdown that should have reached 0 a hair above it

// Everything that changes during a run, as plain data. A restart replaces it with a new one, so the
// record after a retry equals a fresh one by construction.
export const createRecord = (route, tuning = startValues) => ({
  state: createState(route, tuning),
  timeScale: 1, // the scale outside a freeze: 1, or what slow() asked for
  freezeLeft: 0, // tick seconds of hit stop left
  slowLeft: 0, // tick seconds of slow motion left
  carry: 0, // simulation time not yet run as a step
  pendingPress: null, // the one held swing press: how many more steps it may wait
  steer: 0, // -1, 0 or 1: the steer key held, handed to every step. Never buffered.
  clock: 0, // tick seconds since run-started: what an effect that moves by itself reads
})

const seconds = (value, what) => {
  if (typeof value !== 'number' || !(value >= 0 && value < Infinity)) throw new RangeError(`${what} needs a time in seconds of 0 or more, got ${value}`)
  return value
}

export function createRun(route, tuning = startValues) {
  const listeners = new Set()
  const log = { events: [], presses: [] } // both run on through a restart; each entry carries its run number
  let record = createRecord(route, tuning)
  let runNumber = 0 // 0 until the start input: no step runs and no event exists before it
  let restartAsked = false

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
    restart(by) {
      restartAsked = true
      log.presses.push({ run: runNumber + 1, step: 0, action: 'restart', by })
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
        record = createRecord(route, tuning)
        runNumber++
        emit(Object.freeze({ name: 'run-started', seed: route.seed, step: 0, time: 0 }))
      }
      if (!runNumber) return 0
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
        const events = step(record.state, { swing: held, steer: record.steer })
        if (held && (events.some((e) => e.name === 'swing-started') || record.pendingPress-- === 0)) record.pendingPress = null
        for (const event of events) emit(event)
        steps++
      }
      if (record.state.phase !== 'running') record.carry = 0 // an ended run piles up no time
      return steps
    },
  }
  return run
}
