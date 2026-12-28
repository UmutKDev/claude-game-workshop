// Entry point: builds the modules from the options and owns the one requestAnimationFrame loop.
// It holds no rule and no game state. The only clock read in the game is the one below, in live
// play, to get the length of a tick; a recording never reads it.
import { readOptions, STAGES } from './options.js'
import { createRoute, mulberry32 } from './route.js'
import { tuning } from './state.js'
import { createRun, createRecord } from './run.js'
import { demoPresses, demoExpected } from './demo.js'
import { createInput } from './input.js'
import { createScene, FOLLOW_DISTANCE, FOLLOW_HEIGHT, LOOK_AHEAD, FIELD_OF_VIEW } from './scene.js'
import { createStages } from './stages.js'
import { createHud } from './hud.js'
import { record } from './record.js'
import { runSelftest, stageDigests } from './selftest.js'

const MAX_TICK = 0.1 // seconds: a hidden tab or a long hitch must not turn into a burst of catch-up steps
const EFFECT_SEED = 7342 // the seeded effect generator of the stages; run-started puts it back to its start

const byId = (id) => document.getElementById(id)
const options = readOptions(window.location.search, { reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches })
for (const problem of options.problems) console.warn(problem)

const route = createRoute()
const run = createRun(route, tuning)
const view = createScene({ canvas: byId('game'), options, route })

// What every stage layer is handed. The contract is the comment at the top of stages.js.
let effects = mulberry32(EFFECT_SEED)
const ctx = {
  THREE: view.THREE, scene: view.scene, camera: view.camera, renderer: view.renderer,
  options, route, tuning,
  get state() { return run.record.state },
  get clock() { return run.record.clock },
  size: view.size,
  roadHeight: view.roadHeight,
  worldPosition: view.worldPosition,
  place: view.place,
  random: () => effects(),
  seeded: mulberry32,
  objects: {}, materials: {}, lights: {},
  freeze: (seconds) => run.freeze(seconds),
  slow: (scale, seconds) => run.slow(scale, seconds),
  cameraOffset: view.cameraOffset,
}

// ?sound=0 is the layer "sound" switched off from the start; M switches the same layer.
const stages = createStages(ctx, { stage: options.stage, off: [...options.off, ...(options.sound ? [] : ['sound'])] })
if (stages.unknown.length) console.warn(`?off= names no layer with a switch: ${stages.unknown.join(', ')}`)

const hud = createHud({ plate: byId('plate'), label: byId('stage-label'), demo: options.demo })
const showStatus = () => hud.setStatus({ stage: stages.label, sound: stages.isOn('sound') })
showStatus()
const setStage = (n) => { const done = stages.setStage(n); showStatus(); return done }
const setLayer = (id, on) => { const done = stages.setLayer(id, on); showStatus(); return done }

const copy = (value) => JSON.parse(JSON.stringify(value))
let recordAtStart = null // the run record as the last run-started found it, for the retry check in the browser
run.subscribe((event) => {
  if (event.name === 'run-started') {
    effects = mulberry32(EFFECT_SEED)
    recordAtStart = copy(run.record)
  }
  stages.emit(event)
  hud.on(event)
})

const demoList = demoPresses(route, tuning)
const demo = options.demo ? demoList : null
createInput({
  run, demo,
  buttons: document.querySelectorAll('[data-input]'),
  onStage: setStage,
  onSound: () => setLayer('sound', !stages.isOn('sound')),
  onGesture: () => stages.gesture(),
})

// One tick: the run first, so every event of its steps has reached the stages, then the stages.
const advance = (seconds) => { run.tick(seconds); stages.update(seconds) }
const draw = () => view.draw(run.record.state, () => stages.render())

window.addEventListener('resize', () => { view.resize(); stages.resize() })
// Nothing but the scene belongs in a captured frame. Keys still work.
if (options.capture) for (const id of ['hud', 'touch']) byId(id).hidden = true

// For checks in the browser and for writing a demo list from a played run. Every read is a detached
// copy, and nothing here changes a rule: setStage and setLayer are the switches the keys also use,
// and advance and eventsDigest move the run on in ticks, as the animation loop does.
window.__duskway = {
  options, route, tuning, demo,
  get record() { return copy(run.record) }, // the run record now
  get fresh() { return copy(createRecord(route, tuning)) }, // what a restart must give back
  get recordAtStart() { return recordAtStart }, // what the last restart did give back, before its first step
  get runNumber() { return run.runNumber },
  get timeScale() { return run.timeScale },
  get log() { return copy(run.log) }, // { events, presses }, each entry with its run number and step
  get stage() { return stages.stage },
  get layers() { return stages.layers() },
  get cameraOffset() { return view.cameraOffset.toArray() },
  camera: { distance: FOLLOW_DISTANCE, height: FOLLOW_HEIGHT, lookAhead: LOOK_AHEAD, fieldOfView: FIELD_OF_VIEW }, // the follow camera's constants, for the baseline
  get drawCalls() { return view.renderer.info.render.calls }, // of the last render call: the whole frame at stages 1 to 5, the output pass alone at stage 6
  setStage, setLayer,
  draw, // draws the current state now, for a frame asked for while the browser holds animation frames back
  advance, // one tick of the given length in seconds, as the animation loop gives it: for a check in a page whose animation frames are held back
  // The stage parity check, for whoever builds a stage. Synthetic: it plays the demo list on this
  // page's run, with the stages subscribed, once at each stage from 1 to 6 in fixed ticks, and
  // returns { same, stages: [{ stage, ok, digest, steps, ticks }] }. `same` must be true: a stage
  // changes no rule. It ends the run in progress, puts the stage back and leaves a fresh run
  // started. Not for a page in record mode. A fresh load shows the same digest under ?selftest=1.
  eventsDigest() {
    const stage = stages.stage
    const result = stageDigests({ run, list: demoList, stages: Array.from({ length: STAGES }, (_, i) => i + 1), setStage, advance, fresh: () => createRecord(route, tuning) })
    setStage(stage)
    return result
  },
}

if (options.selftest) {
  // Synthetic input only. It plays the demo on this page's own run, with the stages subscribed,
  // before the first frame, and leaves a second run started behind.
  window.__selftest = { stage: stages.stage, ...runSelftest({ run, advance, expected: demoExpected(demoList), fresh: () => createRecord(route, tuning) }) }
  const report = byId('selftest')
  report.textContent = JSON.stringify(window.__selftest, null, 2)
  report.hidden = false
} else if (options.demo) run.restart('demo') // the demo and a recording start on load

if (options.record) {
  advance(0) // run-started reaches the stages before the first frame
  record(options, { canvas: view.renderer.domElement, advance, draw, step: () => run.record.state.step, ended: () => run.record.state.phase !== 'running' })
    .catch((error) => { document.title = `record failed ${options.record.set}`; console.error(error) })
} else {
  let last = performance.now()
  view.renderer.setAnimationLoop(() => {
    const now = performance.now()
    advance(Math.min((now - last) / 1000, MAX_TICK))
    last = now
    draw()
  })
}
