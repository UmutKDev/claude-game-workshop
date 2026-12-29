// Stage 8: finishing. Rows 14 to 16 of the layer table in design/art-bible.md.
// The contract every layer keeps is the comment at the top of src/stages.js.
// Written against three.js r188. The three layers share the one composer of src/visual/finish.js:
// each takes it in enter and hands it back in exit, and each owns one switch on it. Whichever of
// them is entered last draws the final image; all three draw it the same way.
import { changes, drawn } from '../visual/kit.js'
import { give, render, resize, take } from '../visual/finish.js'

export const name = 'finishing'

// Row 14. Bloom takes what is brighter than its threshold, and no lit surface is. So the layer
// makes the things that emit light brighter than white: the eyes of the husks (the ember of the
// marks) and the flames the world has placed. The slash and the flash of stage 7, the moon and the
// embers of stage 6 are above the threshold as they are drawn. The finishing pass brings each of
// them back to its own hue.
const GLOW = { mark: 2.6, flame: 2.4 }

let glow = null
let grade = null
let vignette = null

export const layers = [
  drawn('14', { // bloom on eyes, flames, the hit accent and the moon
    enter(ctx) {
      const { bloom } = take(ctx)
      glow = changes()
      glow.set(bloom, 'enabled', true)
      glow.set(ctx.materials.mark, 'emissiveIntensity', GLOW.mark)
      if (ctx.materials.flame) glow.set(ctx.materials.flame, 'emissiveIntensity', GLOW.flame)
    },
    resize, render,
    exit() {
      glow.undo()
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
