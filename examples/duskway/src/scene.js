// The view's frame: the renderer, the scene and the follow camera; the world position of a
// distance and an offset along the bends; one drawn frame. It holds no rule and no game state.
// Written against three.js r188 (0.188.0), the revision the import map in index.html pins.
import * as THREE from 'three'
import { centreAt } from './route.js'

// The follow camera. Change one value at a time and compare the same frame: capture point P2 of
// design/levels.md, whose step tools/capture-points.mjs prints (render-pipeline:follow-camera-readability).
// Set on that frame at 1280 by 720: nearer than 8 m the runner's base leaves the frame and farther
// it covers the husk in reach; 6.5 m up, each husk in the read zone stands against the road; aiming
// 10 m ahead keeps the runner clear of the bottom edge with the horizon still in the upper third.
export const FOLLOW_DISTANCE = 8 // metres behind the runner, along the road
export const FOLLOW_HEIGHT = 6.5 // metres above the road surface
export const LOOK_AHEAD = 10 // the camera aims at the road this far ahead of the runner
export const FIELD_OF_VIEW = 50 // vertical, in degrees
const NEAR = 0.5
const FAR = 2000
export const ROAD_HEIGHT = 0.25 // the road surface stands this far above the verge, which is y = 0

export function createScene({ canvas, options, route }) {
  // Under ?capture= the canvas keeps the drawn frame, so saving it gives the picture and not a
  // blank, and one canvas pixel is one image pixel on every display.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: Boolean(options.capture) })
  renderer.setPixelRatio(options.capture ? 1 : Math.min(window.devicePixelRatio, 2))
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, NEAR, FAR)
  const size = { width: 1, height: 1 }
  const cameraOffset = new THREE.Vector3() // stage 5 writes it; it is added only while options.shake is true

  // route.js counts x to the right and z forward; three.js looks down -z, so z is negated here and nowhere else.
  function worldPosition(distance, offset = 0, target = new THREE.Vector3()) {
    const { x, z, heading } = centreAt(route, distance)
    return target.set(x + Math.cos(heading) * offset, ROAD_HEIGHT, -(z - Math.sin(heading) * offset))
  }
  // Local -Z along the road, local +X to its right, `height` above the road surface.
  function place(object, distance, offset = 0, height = 0) {
    worldPosition(distance, offset, object.position).y += height
    object.rotation.y = -centreAt(route, distance).heading
    return object
  }

  // Under ?capture= the size comes from the address, so the frame is the same in a window of any size.
  function resize() {
    Object.assign(size, options.capture ?? { width: window.innerWidth, height: window.innerHeight })
    camera.aspect = size.width / size.height
    camera.updateProjectionMatrix()
    renderer.setSize(size.width, size.height)
  }
  resize()

  const aim = new THREE.Vector3()
  // Places the camera behind and above the runner, on the centre line, and draws. renderLayer
  // returns true when a stage layer drew the final image itself.
  // The camera stays over the centre line and does not follow the runner's offset: both kerbs keep
  // their place in the frame, and how near the runner is to one reads as its place between them.
  function draw(state, renderLayer) {
    const { distance } = state.runner
    worldPosition(distance - FOLLOW_DISTANCE, 0, camera.position).y += FOLLOW_HEIGHT
    camera.lookAt(worldPosition(distance + LOOK_AHEAD, 0, aim))
    if (options.shake) camera.position.add(cameraOffset)
    if (!renderLayer()) renderer.render(scene, camera)
  }

  return { THREE, renderer, scene, camera, size, cameraOffset, roadHeight: ROAD_HEIGHT, worldPosition, place, resize, draw }
}
