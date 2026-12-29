// Stage 3: surface. Rows 5 and 6 of the layer table in design/art-bible.md.
// The contract every layer keeps is the comment at the top of src/stages.js.
// Written against three.js r188. Shapes stay as stage 1 made them: this stage changes materials only.
import { changes, drawn } from '../visual/kit.js'
import { BASE, MATERIAL_ROLE } from '../visual/palette.js'
import { FLOOR, canvasTexture, grainPixels, roadPixels, stonePixels, streakPixels } from '../visual/textures.js'

export const name = 'surface'

// Row 6. Surfaces differ by roughness and pattern, never by gloss; metalness stays 0 everywhere.
// For each material role: its roughness, the picture it takes and how often that repeats over the
// mesh's own uv. The road's uv counts metres along the road, so its two slabs of 4 m repeat every
// 8 m; the verge is 6000 m across. The cloak and the staff are smoother and have no pattern.
export const SURFACE = {
  road: { roughness: 0.9, picture: 'road', repeat: [1, 1 / 8] },
  kerb: { roughness: 0.95, picture: 'stone', repeat: [1, 1] },
  block: { roughness: 0.95, picture: 'stone', repeat: [1, 1] },
  gate: { roughness: 0.95, picture: 'stone', repeat: [1, 2] },
  verge: { roughness: 1, picture: 'verge', repeat: [500, 500] },
  enemy: { roughness: 1, picture: 'streak', repeat: [1, 1] },
  iron: { roughness: 0.8, picture: 'grain', repeat: [2, 1] },
  runner: { roughness: 0.55 },
  staff: { roughness: 0.75 },
}
// One seed for each picture, so a texture is the same on every load.
export const PICTURES = {
  road: (seeded) => roadPixels(seeded(7343)),
  stone: (seeded) => stonePixels(seeded(7344)),
  verge: (seeded) => grainPixels(seeded(7345), FLOOR.verge, 8),
  streak: (seeded) => streakPixels(seeded(7346)),
  grain: (seeded) => grainPixels(seeded(7347)),
}
const SHARPNESS = 8 // anisotropy, so the joints of the road hold at a flat angle; capped by what the GPU offers

let colour = null
let surface = null
// Kept for the life of the page: three.js holds on to the last map its shadow pass saw, so one that
// is disposed of here would be uploaded once more and never freed.
const textures = {}

export const layers = [
  drawn('5', { // base colours of the palette, ember marks included
    enter(ctx) {
      const { THREE, materials } = ctx
      colour = changes()
      for (const [role, of] of Object.entries(MATERIAL_ROLE)) colour.set(materials[role], 'color', new THREE.Color(BASE[of]))
      // The mark emits its colour: it shows the ember whatever light falls on it.
      colour.set(materials.mark, 'color', new THREE.Color(0x000000))
      colour.set(materials.mark, 'emissive', new THREE.Color(BASE.mark))
    },
    exit() {
      colour.undo()
      colour = null
    },
  }),
  drawn('6', { // canvas textures and roughness
    enter(ctx) {
      const { THREE, materials } = ctx
      surface = changes()
      const pictures = {}
      const sharpness = Math.min(SHARPNESS, ctx.renderer.capabilities.getMaxAnisotropy())
      for (const [role, { roughness, picture, repeat }] of Object.entries(SURFACE)) {
        surface.set(materials[role], 'roughness', roughness)
        if (!picture) continue
        if (!textures[role]) {
          pictures[picture] ??= PICTURES[picture](ctx.seeded)
          textures[role] = canvasTexture(THREE, pictures[picture], repeat)
          textures[role].anisotropy = sharpness
        }
        surface.set(materials[role], 'map', textures[role])
      }
    },
    exit() {
      surface.undo()
      surface = null
    },
  }),
]
