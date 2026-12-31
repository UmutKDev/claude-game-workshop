// The colours of design/art-bible-first-build.md, "Palette", and the lightness the value ladder is read by.
// Pure: no three.js and no DOM, so node can test the ladder and the 10-point texture rule.

// The grays of stages 1 and 2, as 1-blockout.js sets them.
export const GRAY = Object.freeze({ enemy: 0x1c1c1c, iron: 0x1c1c1c, verge: 0x3a3a3a, road: 0x777777, stone: 0xc4c4c4, runner: 0xe4e4e4, staff: 0xffffff, mark: 0xffffff })
// The base colours from stage 3 on, before light, fog and grade. `iron` is the keeper's bar: the
// art bible gives it no colour of its own, only "dull dark iron", so it sits just above the body.
export const BASE = Object.freeze({ enemy: 0x1d1820, iron: 0x29252f, verge: 0x2f2b47, road: 0x6f6878, fog: 0x84708a, stone: 0xcdbfa6, runner: 0xb4e3da, staff: 0xf3ead6, mark: 0xff7a2e, accent: 0xfff3d0 })
export const SKY = Object.freeze({ top: 0x1b1a3a, middle: 0x6b3f6f, horizon: 0xf0a55c })
// Darkest first, the same order at every stage.
export const LADDER = Object.freeze(['enemy', 'verge', 'road', 'fog', 'stone', 'runner', 'staff', 'accent'])
// The palette role of each material role of ctx.materials. The mark is apart: it emits light.
export const MATERIAL_ROLE = Object.freeze({ verge: 'verge', road: 'road', kerb: 'stone', block: 'stone', gate: 'stone', runner: 'runner', staff: 'staff', enemy: 'enemy', iron: 'iron' })

// 0xrrggbb to three channels from 0 to 1, as written (sRGB).
export const channels = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((byte) => byte / 255)
export const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
// CIE lightness L*, 0 to 100, of a colour given as linear channels.
export function lightnessOfLinear([r, g, b]) {
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return y <= 216 / 24389 ? (24389 / 27) * y : 116 * Math.cbrt(y) - 16
}
export const lightness = (hex) => lightnessOfLinear(channels(hex).map(toLinear))
// The lightness of a colour under a texture pixel. A texture here is a gray multiplier: `byte` is
// the pixel's value from 0 to 255, and the material multiplies its colour by it.
export const lightnessUnder = (hex, byte) => lightnessOfLinear(channels(hex).map((c) => toLinear(c) * toLinear(byte / 255)))

// The sky by elevation in degrees above the horizon, as [r, g, b] bytes: the horizon band, then the
// middle colour, then the top. The follow camera shows about 5 degrees of sky, so the stops are low.
const SKY_STOPS = [[0, SKY.horizon], [1.6, SKY.horizon], [6, SKY.middle], [22, SKY.top]]
export function skyAt(elevation) {
  const next = SKY_STOPS.findIndex(([at]) => at > elevation)
  if (next === 0) return channels(SKY.horizon).map((c) => Math.round(c * 255)) // below the horizon the band runs on
  if (next < 0) return channels(SKY.top).map((c) => Math.round(c * 255))
  const [[from, a], [to, b]] = [SKY_STOPS[next - 1], SKY_STOPS[next]]
  const t = (elevation - from) / (to - from)
  const [ca, cb] = [channels(a), channels(b)]
  return ca.map((c, i) => Math.round((c + (cb[i] - c) * t) * 255))
}
