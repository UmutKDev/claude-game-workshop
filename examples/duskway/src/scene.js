// The view's frame: the renderer, the scene and the camera; the world position of a distance and an
// offset along the bends; one drawn frame. It holds no rule and no game state. Where the camera
// stands is worked out in shot.js.
// Written against three.js r188 (0.188.0), the revision the import map in index.html pins.
import * as THREE from 'three'
import { centreAt } from './route.js'
import { FIELD_OF_VIEW, shotFor } from './shot.js'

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
  const cameraOffset = new THREE.Vector3() // stage 7 writes it; it is added only while options.shake is true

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
  let sharp = true
  function setQuality(quality) {
    sharp = quality === 'high'
    if (!options.capture) renderer.setPixelRatio(sharp ? Math.min(window.devicePixelRatio, 2) : 1)
    resize()
  }
  function resize() {
    Object.assign(size, options.capture ?? { width: window.innerWidth, height: window.innerHeight })
    camera.aspect = size.width / size.height
    camera.updateProjectionMatrix()
    renderer.setSize(size.width, size.height)
  }
  resize()

  const aim = new THREE.Vector3()
  const put = (point, target) => { worldPosition(point.distance, point.offset, target).y += point.height; return target }
  // Places the camera for the moment shot.js is handed, and draws. renderLayer returns true when a
  // stage layer drew the final image itself.
  function draw(moment, renderLayer) {
    const shot = shotFor({ ...moment, aspect: camera.aspect })
    put(shot.eye, camera.position)
    const { fov = FIELD_OF_VIEW } = shot
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
    camera.lookAt(put(shot.aim, aim))
    if (options.shake) camera.position.add(cameraOffset)
    if (!renderLayer()) renderer.render(scene, camera)
  }

  return { THREE, renderer, scene, camera, size, cameraOffset, roadHeight: ROAD_HEIGHT, worldPosition, place, resize, setQuality, draw }
}
