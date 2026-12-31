// The view. Rules live in game.js; this file steps them at a fixed rate and copies the result onto
// meshes every frame. It holds no game state. The one thing it remembers between frames is the
// previous position used for blending, and step() resets that when a restart happens.
// Written against three.js r188 (0.188.0). If the project uses another revision, keep that revision
// and check the few classes used below against it.
import * as THREE from 'three'
import { STEP, HALF_WIDTH, LENGTH, PLAYER_HALF, OBSTACLE_HALF, MARKER_RADIUS, reset, update, snapshot } from './game.js'
import { createInput } from './input.js'
import { createMenu } from './menu.js'
import { createSettings } from './settings.js'
import { readParams } from './params.js'
import { runSelftest } from './selftest.js'

// Camera tuning. Change one value, replay the same seed, and compare the same moment of the run.
const FOLLOW_DISTANCE = 9 // how far behind the box the camera sits
const FOLLOW_HEIGHT = 5 // how far above the ground
const LOOK_AHEAD = 6 // the camera aims this far in front of the box, so what comes next is in view

const MESSAGES = {
  ready: 'Enter or Space to start',
  playing: '',
  failed: 'Failed. R to restart',
  won: 'All markers collected. R to restart',
}

const { seed, selftest, shadows, capture } = readParams(window.location.search)

let state = reset(seed)

// Capture mode (?capture=<width>x<height>) is for before and after frames. The canvas keeps the drawn
// frame, so saving it gives the picture and not a blank, and one canvas pixel is one image pixel on
// every display.
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game'), antialias: true, preserveDrawingBuffer: Boolean(capture) })
renderer.setPixelRatio(capture ? 1 : Math.min(window.devicePixelRatio, 2))
// ?shadows=0 switches the whole shadow layer off, so the same frame can be compared without it and with it.

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x8fa3b5)
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200)

// The game's z grows forward; three.js looks down -z. Every game z is negated on its way into the scene.
const stripCentreZ = -LENGTH / 2

scene.add(new THREE.HemisphereLight(0xffffff, 0x4a5560, 1))
const sun = new THREE.DirectionalLight(0xffffff, 2.5)
sun.position.set(12, 24, stripCentreZ + 12)
sun.target.position.set(0, 0, stripCentreZ)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
// One fixed shadow area over the whole strip: nothing to update per frame and no shimmer from a moving light.
const shadowReach = LENGTH / 2 + 2
Object.assign(sun.shadow.camera, { left: -shadowReach, right: shadowReach, top: shadowReach, bottom: -shadowReach, near: 1, far: 70 })
sun.shadow.camera.updateProjectionMatrix()
scene.add(sun, sun.target)

function box(width, height, depth, color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), new THREE.MeshStandardMaterial({ color }))
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF_WIDTH * 2, LENGTH), new THREE.MeshStandardMaterial({ color: 0xd9d4c7 }))
ground.rotation.x = -Math.PI / 2
ground.position.z = stripCentreZ
ground.receiveShadow = true
scene.add(ground)

const player = box(PLAYER_HALF * 2, PLAYER_HALF * 2, PLAYER_HALF * 2, 0x2f6fde)
scene.add(player)

// The level depends only on the seed, and the seed is fixed for the page, so these are built once.
// Restart adds and removes nothing; draw() shows or hides markers from the state.
for (const o of state.obstacles) {
  const mesh = box(OBSTACLE_HALF * 2, 1.5, OBSTACLE_HALF * 2, 0x8a3b2e)
  mesh.position.set(o.x, 0.75, -o.z)
  scene.add(mesh)
}
const markerGeometry = new THREE.SphereGeometry(MARKER_RADIUS, 16, 12)
const markerMaterial = new THREE.MeshStandardMaterial({ color: 0xf2b705 })
const markers = state.markers.map((m) => {
  const mesh = new THREE.Mesh(markerGeometry, markerMaterial)
  mesh.position.set(m.x, 0.8, -m.z)
  mesh.castShadow = true
  scene.add(mesh)
  return mesh
})

// ---- What the player can set, the menus and the input

const settings = createSettings({
  fixed: shadows ? {} : { shadows: false },
  storage: () => (capture ? null : window.localStorage), // a captured frame is the same for every player
  apply({ size, shadows: on }) {
    // ?shadows=0 switches the whole shadow layer off, so the same frame can be compared without it and with it.
    renderer.shadowMap.enabled = on
    sun.castShadow = on
    document.documentElement.style.setProperty('--size', size / 100)
  },
})
const menu = createMenu({
  root: document.getElementById('menu'), settings,
  actions: { resume: () => menu.close(), restart: () => { menu.close(); tap('restart') }, reset: () => settings.reset() },
})
const pause = () => { if (!menu.isOpen && !capture) { menu.open('pause'); drop() } }
const { input, afterTick, poll, drop, tap } = createInput({ menu, onPause: pause })
// A player who looks away loses nothing. A window beside the one in use is not hidden, so both count.
const lookedAway = () => { if (state.phase === 'playing') pause() }
window.addEventListener('blur', lookedAway)
document.addEventListener('visibilitychange', () => { if (document.hidden) lookedAway() })
document.getElementById('pause').addEventListener('click', pause)

// ---- Steps and frames

// Where the box was one step ago, so drawing can blend between steps on any display rate.
let previousX = state.player.x
let previousZ = state.player.z

// One fixed step. The frame loop and the self-test both go through here.
function step() {
  previousX = state.player.x
  previousZ = state.player.z
  const next = update(state, input, STEP)
  if (next !== state) {
    // Restart handed back a new state. Without this the box would be drawn sliding from where the last run ended.
    previousX = next.player.x
    previousZ = next.player.z
  }
  state = next
  afterTick()
}

// Read-only view for automated checks: every read is a new detached copy.
const view = () => ({ ...snapshot(state), paused: menu.isOpen, settings: { size: settings.get('size'), shadows: renderer.shadowMap.enabled } })
Object.defineProperty(window, '__game', { get: view, configurable: true })
// Same data under the hook name the gamedev plugin's web-game-playtest runner reads for expectState.
window.render_game_to_text = () => JSON.stringify(view())

if (selftest) {
  // Synthetic input only. Runs before the first frame and leaves a fresh game behind.
  window.__selftest = runSelftest({ input, tick: step, read: () => snapshot(state) })
  const report = document.getElementById('selftest')
  report.textContent = JSON.stringify(window.__selftest, null, 2)
  report.hidden = false
}

// In capture mode the size comes from the URL, so the frame is the same in a window of any size.
function resize() {
  const { width, height } = capture ?? { width: window.innerWidth, height: window.innerHeight }
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}
window.addEventListener('resize', resize)
resize()
// Nothing but the scene belongs in a captured frame. Keys still work.
if (capture) for (const id of ['message', 'debug', 'touch', 'pause']) document.getElementById(id).hidden = true

const message = document.getElementById('message')
let shownPhase

function draw(blend) {
  const x = previousX + (state.player.x - previousX) * blend
  const z = -(previousZ + (state.player.z - previousZ) * blend)
  player.position.set(x, PLAYER_HALF, z)
  state.markers.forEach((m, i) => { markers[i].visible = !m.taken })
  camera.position.set(x, FOLLOW_HEIGHT, z + FOLLOW_DISTANCE)
  camera.lookAt(x, 0, z - LOOK_AHEAD)
  if (shownPhase !== state.phase) {
    shownPhase = state.phase
    message.textContent = MESSAGES[shownPhase]
  }
}

const debug = document.getElementById('debug')
let frames = 0
let frameMsSum = 0
let frameMsWorst = 0
let overlayAt = 0

// Refreshed four times a second so the numbers can be read. "frame" is the time between two frames,
// so it cannot go below the display's refresh interval however cheap the scene is. A browser slows
// or stops frames in a tab that is hidden or in the background: the figure is wrong there, and it
// is a hint, never a measurement.
function overlay(now, frameMs) {
  frames++
  frameMsSum += frameMs
  frameMsWorst = Math.max(frameMsWorst, frameMs)
  if (now - overlayAt < 250) return
  debug.textContent = [
    `frame ${(frameMsSum / frames).toFixed(1)} ms (worst ${frameMsWorst.toFixed(1)})`,
    `draw calls ${renderer.info.render.calls}`,
    `seed ${state.seed}  state ${state.phase}`,
    `score ${state.score}/${state.markers.length}  time ${state.time.toFixed(2)} s`,
  ].join('\n')
  frames = 0
  frameMsSum = 0
  frameMsWorst = 0
  overlayAt = now
}

let last = performance.now()
let pending = 0 // seconds of real time not yet simulated

renderer.setAnimationLoop(() => {
  const now = performance.now()
  const frameMs = now - last
  last = now
  poll(now)
  if (menu.isOpen) pending = 0 // the picture stays, the rules wait
  // A hidden tab or a long hitch must not turn into a burst of catch-up steps.
  else pending += Math.min(frameMs, 100) / 1000
  while (pending >= STEP) {
    step()
    pending -= STEP
  }
  draw(pending / STEP)
  renderer.render(scene, camera)
  overlay(now, frameMs)
})
