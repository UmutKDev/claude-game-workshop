// Entry point: builds the modules from the options and owns the one requestAnimationFrame loop.
// It holds no rule and no game state. The only clock read in the game is the one below, in live
// play, to get the length of a tick; a recording never reads it.
import { readOptions, STAGES } from './options.js'
import { createRoute, mulberry32 } from './route.js'
import { tuning } from './state.js'
import { createRun, createRecord } from './run.js'
import { demoPresses, demoExpected } from './demo.js'
import { createInput } from './input.js'
import { createScene } from './scene.js'
import { createCutscene } from './cutscene.js'
import { FOLLOW_DISTANCE, FOLLOW_HEIGHT, LOOK_AHEAD, FIELD_OF_VIEW } from './shot.js'
import { loadAssets } from './assets.js'
import { STAGES as STAGE_LIST, createStages } from './stages.js'
import { createHud } from './hud.js'
import { createMenu } from './menu.js'
import { drawMask } from './mask.js'
import { record } from './record.js'
import { runSelftest, stageDigests } from './selftest.js'
import { createSettings } from './settings.js'
import { setLevels } from './audio.js'

const MAX_TICK = 0.1 // seconds: a hidden tab or a long hitch must not turn into a burst of catch-up steps
const EFFECT_SEED = 7342 // the seeded effect generator of the stages; run-started puts it back to its start

const byId = (id) => document.getElementById(id)
const options = readOptions(window.location.search, { reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches })
for (const problem of options.problems) console.warn(problem)

const route = createRoute()
const run = createRun(route, tuning)
const view = createScene({ canvas: byId('game'), options, route })

// The models arrive before the first frame, whatever the stage: the keys 1 to 8 switch at any time.
const loading = byId('loading')
const plan = fetch(new URL('../cutscenes/opening.json', import.meta.url)).then((answer) => { if (!answer.ok) throw new Error(`the server answered ${answer.status}`); return answer.json() })
  .then((file) => createCutscene(file, { route, tuning, leave: () => { setPaused(false); run.restart('menu', { fresh: true }) } }))
  .catch((error) => { console.error('The opening did not load: a run starts without it.', error); return null })
const assets = await loadAssets((part) => { loading.textContent = `Loading ${Math.round(part * 100)} %` })
  .catch((error) => { console.error('The models did not load: the game goes no further than stage 3.', error); return null })
const opening = await plan
loading.hidden = true

// Time outside a run: seconds of tick time in the title shot, and since a run ended. A recording and
// the demo start their run on load and never see the title shot.
let idle = 0
let endedAt = null // run.record.clock when the run ended
let fromTitle = null // how long the title had been on when the run in progress began, or null
let paused = false
const moment = () => {
  if (opening?.on) return { runner: ctx.view.runner, phase: 'scene', seconds: opening.seconds, scene: opening, calm: options.calm }
  const { state, clock } = run.record
  const phase = run.started ? state.phase : 'title'
  return { runner: run.view.runner, phase, seconds: phase === 'title' ? idle : endedAt === null ? clock : clock - endedAt, fromTitle, calm: options.calm }
}

// What every stage layer is handed. The contract is the comment at the top of stages.js.
let effects = mulberry32(EFFECT_SEED)
const ctx = {
  THREE: view.THREE, scene: view.scene, camera: view.camera, renderer: view.renderer,
  options, route, tuning,
  get state() { return run.record.state },
  get view() { return opening?.on ? opening.view(opening.seconds, run.view) : run.view }, // the same between two steps, or as a scene shows it: what is drawn reads this
  get clock() { return run.record.clock },
  get moment() { return moment() },
  get airTime() { return idle + run.record.clock }, // runs on from the title through the opening into the first run, for what drifts and flickers
  assets,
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

const lastStage = assets ? STAGES : 3
const stages = createStages(ctx, { stage: Math.min(options.stage, lastStage), off: options.off })
if (stages.unknown.length) console.warn(`?off= names no layer with a switch: ${stages.unknown.join(', ')}`)

// What a player sets in the menu. ?shake=, ?sound=0 and ?shadows=0 in the address win over it, for this visit.
const shadowsAllowed = options.shadows
const settings = createSettings({
  start: { shake: options.shake, calm: options.calm },
  fixed: { ...(options.shakeAsked && { shake: options.shake }), ...((!options.sound || options.off.includes('sound')) && { sound: false }) },
  storage: () => (options.capture ? null : window.localStorage), // a recording has a capture size too
  apply({ sound, music, effects, shake, calm, quality }) {
    if (sound !== stages.isOn('sound')) stages.setLayer('sound', sound)
    setLevels({ music, effects })
    options.shake = shake && !calm
    options.calm = calm
    const shadows = shadowsAllowed && quality === 'high'
    view.setQuality(quality)
    if (shadows !== options.shadows) {
      options.shadows = shadows
      if (stages.isOn('3')) { stages.setLayer('3', false); stages.setLayer('3', true) }
    }
    stages.resize()
  },
})

// The opening is shown where its whole cast is: at an early stage a run starts at once.
const canPlay = () => Boolean(opening) && stages.layers().filter(({ id }) => ['warden', 'foes', 'scenery'].includes(id)).every((layer) => layer.entered)

// Everything the screens may ask of the game. They change nothing in any other way.
const game = {
  start: () => {
    setPaused(false)
    if (run.started || opening?.on || !canPlay()) { run.restart('menu', { fresh: true }); return }
    opening.start()
    titleShown = false
    menu.phase('scene')
  },
  skip: () => { setPaused(false); opening?.leave() },
  retry: () => { setPaused(false); run.restart('menu', { fresh: options.demo }) },
  pause: () => { if (opening?.on || (run.started && run.record.state.phase === 'running')) setPaused(true) },
  resume: () => setPaused(false),
  quit: () => { run.leave(); opening?.stop(); idle = 0; fromTitle = endedAt = null; setPaused(false); stages.restart(); menu.phase('title') },
  get paused() { return paused },
  settings,
  stages: { names: STAGE_LIST.map((stage) => stage.name), get now() { return stages.stage }, last: lastStage, set: (n) => setStage(n) },
}
function setPaused(on) {
  if (paused === on) return
  paused = on
  stages.pause(on)
  menu.paused()
}

const menu = createMenu({ root: byId('hud'), game })
menu.phase(options.demo ? 'run' : 'title')
const hud = createHud({ plate: byId('plate'), label: byId('stage-label'), screen: menu.phase })
const showStatus = () => {
  hud.setStatus({ stage: stages.label, whole: stages.stage === lastStage && Boolean(assets), note: assets ? '' : 'The models did not load. Reload to try again.' })
  menu.sync()
}
showStatus()
const setStage = (n) => { const done = n <= lastStage && stages.setStage(n); showStatus(); return done }
const setLayer = (id, on) => { const done = stages.setLayer(id, on); showStatus(); return done }

const copy = (value) => JSON.parse(JSON.stringify(value))
let titleShown = false // the title is on, or was until this moment
let recordAtStart = null // the run record as the last run-started found it, for the retry check in the browser
run.subscribe((event) => {
  if (event.name === 'run-failed' || event.name === 'run-won') endedAt = run.record.clock
  if (event.name === 'run-started') {
    opening?.stop()
    fromTitle = titleShown ? idle : null
    titleShown = false
    endedAt = null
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
  onStage: (n) => { if (setStage(n)) hud.say(`Stage ${stages.label}`) },
  onSound: () => { settings.set('sound', !settings.get('sound')); menu.sync(); hud.say(settings.get('sound') ? 'Sound on' : 'Sound off') },
  onPause: () => (paused ? game.resume() : game.pause()), // under ?capture= no screen is there to go on from
  menu: options.capture ? null : menu, // a screen with a choice takes the keys first
  onGesture: () => stages.gesture(),
})

// One tick: the run first, so every event of its steps has reached the stages, then the stages.
const advance = (seconds) => {
  if (!run.started && !options.demo) { idle += seconds; titleShown = !opening?.on }
  if (opening?.on) {
    for (const sound of opening.tick(seconds)) stages.emit(Object.freeze({ name: 'scene-sound', sound }))
    if (!canPlay()) opening.leave() // a stage without its cast has been switched on
  }
  run.tick(seconds)
  stages.update(seconds)
  hud.update(ctx)
}
const draw = () => view.draw(moment(), () => stages.render())

window.addEventListener('resize', () => { view.resize(); stages.resize() })
// A player who looks away does not lose a heart for it. A window beside the one in use is not hidden, so the lost focus counts too.
const lookedAway = () => { if (!options.demo && !options.capture) game.pause() }
document.addEventListener('visibilitychange', () => { if (document.hidden) lookedAway() })
window.addEventListener('blur', lookedAway)
// Nothing but the scene belongs in a captured frame. Keys still work.
if (options.capture) for (const id of ['hud', 'touch']) byId(id).hidden = true

// For checks in the browser and for writing a demo list from a played run. Every read is a detached
// copy, and nothing here changes a rule: setStage and setLayer are the switches the keys also use,
// and advance and eventsDigest move the run on in ticks, as the animation loop does.
window.__duskway = {
  options, route, tuning, demo,
  get record() { return copy(run.record) }, // the run record now
  get fresh() { return copy(createRecord(route, tuning, route.checkpoints[run.checkpoint])) }, // what a restart must give back
  get recordAtStart() { return recordAtStart }, // what the last restart did give back, before its first step
  get runNumber() { return run.runNumber },
  get timeScale() { return run.timeScale },
  get sceneSeconds() { return opening?.seconds ?? null }, // null when no scene is on
  get log() { return copy(run.log) }, // { events, presses }, each entry with its run number and step
  get stage() { return stages.stage },
  get layers() { return stages.layers() },
  get cameraOffset() { return view.cameraOffset.toArray() },
  camera: { distance: FOLLOW_DISTANCE, height: FOLLOW_HEIGHT, lookAhead: LOOK_AHEAD, fieldOfView: FIELD_OF_VIEW }, // the follow camera's constants, for the baseline
  get drawCalls() { return view.renderer.info.render.calls }, // of the last render call: the whole frame at stages 1 to 7, the output pass alone at stage 8
  setStage, setLayer,
  draw, // draws the current state now, for a frame asked for while the browser holds animation frames back
  advance, // one tick of the given length in seconds, as the animation loop gives it: for a check in a page whose animation frames are held back
  // The stage parity check, for whoever builds a stage. Synthetic: it plays the demo list on this
  // page's run, with the stages subscribed, once at each stage from 1 to 8 in fixed ticks, and
  // returns { same, stages: [{ stage, ok, digest, steps, ticks }] }. `same` must be true: a stage
  // changes no rule. It ends the run in progress, puts the stage back and leaves a fresh run
  // started. Not for a page in record mode. A fresh load shows the same digest under ?selftest=1.
  eventsDigest() {
    const stage = stages.stage
    const result = stageDigests({ run, list: demoList, expected: demoExpected(demoList, route), stages: Array.from({ length: lastStage }, (_, i) => i + 1), setStage, advance, fresh: () => createRecord(route, tuning) })
    setStage(stage)
    return result
  },
}

if (options.selftest) {
  // Synthetic input only. It plays the demo on this page's own run, with the stages subscribed,
  // before the first frame, and leaves a second run started behind.
  window.__selftest = { stage: stages.stage, ...runSelftest({ run, advance, expected: demoExpected(demoList, route), fresh: () => createRecord(route, tuning) }) }
  const report = byId('selftest')
  report.textContent = JSON.stringify(window.__selftest, null, 2)
  report.hidden = false
} else if (options.demo) run.restart('demo') // the demo and a recording start on load

if (options.record) {
  advance(0) // run-started reaches the stages before the first frame
  record(options, { canvas: view.renderer.domElement, advance, draw, drawMask: () => drawMask(view, ctx.objects, run.view), step: () => run.record.state.step, ended: () => run.record.state.phase !== 'running' })
    .catch((error) => { document.title = `record failed ${options.record.set}`; console.error(error) })
} else {
  let last = performance.now()
  view.renderer.setAnimationLoop(() => {
    const now = performance.now()
    if (!paused) advance(Math.min((now - last) / 1000, MAX_TICK))
    last = now
    draw()
  })
}
