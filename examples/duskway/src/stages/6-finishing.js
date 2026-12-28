// Stage 6: finishing. Rows 14 to 16 of the layer table in design/art-bible.md.
// The contract every layer keeps is the comment at the top of src/stages.js.
// Written against three.js r188. The three layers share the one composer of src/visual/finish.js:
// each takes it in enter and hands it back in exit, and each owns one switch on it. Whichever of
// them is entered last draws the final image; all three draw it the same way.
import { changes, drawn } from '../visual/kit.js'
import { SKY } from '../visual/palette.js'
import { give, render, resize, take } from '../visual/finish.js'

export const name = 'finishing'

// Row 14. Bloom takes what is brighter than its threshold, and no lit surface is. So the layer
// makes the things that emit light brighter than white: the ember marks by `mark` times, and the
// horizon by a band of the horizon colour, `band` times as bright at the horizon and fading out
// `rise` degrees above it. The hit accent of stage 5 is above the threshold as it is drawn.
// The finishing pass brings each of them back to its own hue.
const GLOW = { mark: 2.6, band: 1.2, rise: 3.2, radius: 1500, sink: 10 }

let glow = null
let grade = null
let vignette = null

// A ring round the camera, added to the sky: bright at eye level, nothing at its top edge.
function horizonBand(ctx) {
  const { THREE } = ctx
  const top = Math.tan((GLOW.rise * Math.PI) / 180) * GLOW.radius
  const geometry = new THREE.CylinderGeometry(GLOW.radius, GLOW.radius, top + GLOW.sink, 48, 1, true).translate(0, (top - GLOW.sink) / 2, 0)
  const colour = new THREE.Color(SKY.horizon).multiplyScalar(GLOW.band)
  const colours = []
  for (let i = 0; i < geometry.attributes.position.count; i++) {
    const lit = geometry.attributes.position.getY(i) < 0 ? 1 : 0
    colours.push(colour.r * lit, colour.g * lit, colour.b * lit)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3))
  const band = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, fog: false }))
  band.frustumCulled = false
  // It belongs to the sky, so it goes where the camera is in the frame being drawn. The renderer
  // calls this just before it draws the mesh, after scene.js has placed the camera.
  band.onBeforeRender = (renderer, scene, camera) => band.matrixWorld.copyPosition(camera.matrixWorld)
  return band
}

export const layers = [
  drawn('14', { // bloom on marks, hit accent and horizon band
    enter(ctx) {
      const { bloom } = take(ctx)
      glow = { undo: changes(), band: horizonBand(ctx) }
      glow.undo.set(bloom, 'enabled', true)
      glow.undo.set(ctx.materials.mark, 'emissiveIntensity', GLOW.mark)
      ctx.scene.add(glow.band)
    },
    resize, render,
    exit(ctx) {
      ctx.scene.remove(glow.band)
      glow.band.geometry.dispose()
      glow.band.material.dispose()
      glow.undo.undo()
      glow = null
      give()
    },
  }),
  drawn('15', { // colour grade, the same on every frame
    enter(ctx) {
      grade = changes()
      grade.set(take(ctx).finish.grade, 'value', 1)
    },
    resize, render,
    exit() {
      grade.undo()
      grade = null
      give()
    },
  }),
  drawn('16', { // vignette, the same on every frame
    enter(ctx) {
      vignette = changes()
      vignette.set(take(ctx).finish.vignette, 'value', 1)
    },
    resize, render,
    exit() {
      vignette.undo()
      vignette = null
      give()
    },
  }),
]
