#!/usr/bin/env node
// Measures light and dark around a figure in game screenshots: how far its outline steps away from the ground beside it, and how
// much that ground varies by itself. It says where to look. It never says that a figure can or cannot be seen: motion, colour
// and sound are not in a still. Values are L* from 0 (black) to 100 (white). No dependency, no network; it writes only --sheet and --diff.
// With --compare it holds two frames of the same moment against each other, a layer off and on: where they differ and in which direction.
import { existsSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { deflateSync, inflateSync } from 'node:zlib'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const MAX_PIXELS = 40_000_000 // about two 5K frames; keeps a broken header from claiming gigabytes
const MIN_FIGURE = 12 // pixels; smaller spots of a mask are counted, not measured
const EVEN = 0.5 // L*; below it two values are the same for this script, which also swallows rounding noise
const CHANGED = 1 // L*; two pixels that differ by more count as changed. About the smallest step seen side by side; no source gives a limit
const REACH = 3 // pixels to either side of the outline that are averaged; steps over the smoothed edge itself

const LINEAR = Float64Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
export const lightness = (y) => (y <= 216 / 24389 ? (y * 24389) / 27 : 116 * Math.cbrt(y) - 16)
const toByte = (y) => Math.round(255 * (y <= 0.0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - 0.055))

// Reads 8-bit RGB and RGBA, the forms engines and browsers write. Everything else is refused with the reason.
export function decodePng(file) {
  if (file.length < 33 || !file.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG file')
  const parts = []
  const notes = []
  let head
  for (let at = 8; at + 12 <= file.length;) {
    const size = file.readUInt32BE(at)
    const type = file.toString('latin1', at + 4, at + 8)
    const data = file.subarray(at + 8, at + 8 + size)
    if (data.length < size) throw new Error('the file is cut off')
    if (type === 'IHDR') head = { width: data.readUInt32BE(0), height: data.readUInt32BE(4), depth: data[8], colour: data[9], interlace: data[12] }
    else if (type === 'IDAT') parts.push(data)
    else if (type === 'iCCP') notes.push('the file carries a colour profile that was ignored: the values were read as sRGB')
    else if (type === 'cICP' && (data[1] === 16 || data[1] === 18)) throw new Error('an HDR image; save an SDR screenshot')
    else if (type === 'IEND') break
    at += size + 12
  }
  if (!head) throw new Error('no image header')
  const { width, height, depth, colour, interlace } = head
  if (depth !== 8 || (colour !== 2 && colour !== 6)) throw new Error(`bit depth ${depth}, colour type ${colour}; only 8-bit RGB and RGBA are read`)
  if (interlace) throw new Error('an interlaced image; save it without interlacing')
  if (!width || !height || width * height > MAX_PIXELS) throw new Error(`${width} x ${height} pixels; at most ${MAX_PIXELS} are read`)
  const bpp = colour === 6 ? 4 : 3
  const stride = width * bpp
  const raw = inflateSync(Buffer.concat(parts), { maxOutputLength: (stride + 1) * height })
  if (raw.length !== (stride + 1) * height) throw new Error('the image data is incomplete')
  const out = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    if (filter > 4) throw new Error(`unknown row filter ${filter}`)
    for (let x = 0; x < stride; x++) {
      const at = y * stride + x
      const a = x >= bpp ? out[at - bpp] : 0
      const b = y ? out[at - stride] : 0
      const c = x >= bpp && y ? out[at - stride - bpp] : 0
      let add = 0
      if (filter === 1) add = a
      else if (filter === 2) add = b
      else if (filter === 3) add = (a + b) >> 1
      else if (filter === 4) {
        const pa = Math.abs(b - c)
        const pb = Math.abs(a - c)
        const pc = Math.abs(a + b - 2 * c)
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      out[at] = raw[y * (stride + 1) + 1 + x] + add
    }
  }
  if (bpp === 4) for (let i = 3; i < out.length; i += 4) if (out[i] < 255) { notes.push('see-through pixels were read by their colour; how see-through they are was ignored'); break }
  const light = new Float64Array(width * height)
  for (let i = 0; i < light.length; i++) light[i] = 0.2126 * LINEAR[out[i * bpp]] + 0.7152 * LINEAR[out[i * bpp + 1]] + 0.0722 * LINEAR[out[i * bpp + 2]]
  return { width, height, light, notes, bytes: out, bpp }
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
const crc = (data) => { let c = 0xffffffff; for (const byte of data) c = CRC[(c ^ byte) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length)
  body.copy(out, 4)
  out.writeUInt32BE(crc(body), body.length + 4)
  return out
}
// channels: 1 for grey, 3 for RGB
export function encodePng(width, height, channels, bytes) {
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width)
  head.writeUInt32BE(height, 4)
  head[8] = 8
  head[9] = channels === 1 ? 0 : 2
  const stride = width * channels
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) Buffer.from(bytes.buffer, bytes.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1)
  return Buffer.concat([SIGNATURE, chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

// Every connected white area of the mask is one figure; two that touch in the picture count as one. Black is ground. What lies
// between, a figure painted grey or a smoothed edge, is neither.
const WHITE = LINEAR[170]
const BLACK = LINEAR[64]
export function figuresOf(mask) {
  const { width, height } = mask
  const label = Int32Array.from(mask.light, (y) => (y > BLACK && y < WHITE ? -1 : 0))
  const figures = []
  let small = 0
  for (let start = 0; start < label.length; start++) {
    if (label[start] || mask.light[start] < WHITE) continue
    const id = figures.length + small + 1
    const pixels = [start]
    label[start] = id
    for (let n = 0; n < pixels.length; n++) {
      const px = pixels[n] % width
      const py = (pixels[n] - px) / width
      for (let y = Math.max(0, py - 1); y <= Math.min(height - 1, py + 1); y++) {
        for (let x = Math.max(0, px - 1); x <= Math.min(width - 1, px + 1); x++) {
          const at = y * width + x
          if (!label[at] && mask.light[at] >= WHITE) { label[at] = id; pixels.push(at) }
        }
      }
    }
    if (pixels.length < MIN_FIGURE) small++
    else figures.push({ id, pixels })
  }
  return { label, figures, small }
}

const at = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))]
const spread = (values) => { const s = Float64Array.from(values).sort(); return { low: at(s, 0.1), quarter: at(s, 0.25), middle: at(s, 0.5), threeQuarters: at(s, 0.75), high: at(s, 0.9) } }

export function measure(frame, { label, figures }, { step, expect } = {}) {
  const { width, height, light } = frame
  return [...figures].sort((a, b) => b.pixels.length - a.pixels.length).map(({ id, pixels }) => {
    let x0 = width, x1 = 0, y0 = height, y1 = 0
    for (const p of pixels) { const x = p % width; const y = (p - x) / width; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    const tall = y1 - y0 + 1
    const around = Math.min(24, Math.max(REACH, Math.round(tall * 0.15)))
    const steps = []
    const ground = new Set()
    for (const p of pixels) {
      const px = p % width
      const py = (p - px) / width
      const edge = (px > 0 && label[p - 1] !== id) || (px < width - 1 && label[p + 1] !== id) || (py > 0 && label[p - width] !== id) || (py < height - 1 && label[p + width] !== id)
      if (!edge) continue
      let inside = 0, insideN = 0, outside = 0, outsideN = 0
      for (let y = Math.max(0, py - around); y <= Math.min(height - 1, py + around); y++) {
        for (let x = Math.max(0, px - around); x <= Math.min(width - 1, px + around); x++) {
          const q = y * width + x
          const near = Math.abs(x - px) <= REACH && Math.abs(y - py) <= REACH
          if (label[q] === 0) { ground.add(q); if (near) { outside += light[q]; outsideN++ } } else if (label[q] === id && near) { inside += light[q]; insideN++ }
        }
      }
      if (outsideN) steps.push(lightness(inside / insideN) - lightness(outside / outsideN))
    }
    if (!steps.length) return null // no ground beside it: seen inside a grey figure, or the mask covers the frame
    const own = spread(pixels.map((p) => lightness(light[p])))
    const beside = spread([...ground].map((p) => lightness(light[p])))
    const size = spread(steps.map(Math.abs))
    const share = (test) => steps.filter(test).length / steps.length
    const [lighter, darker] = [share((s) => s > EVEN), share((s) => s < -EVEN)]
    const varies = beside.threeQuarters - beside.quarter
    const look = []
    const outline = `the outline steps by ${size.middle.toFixed(1)}`
    if (size.middle < EVEN) look.push(`${outline}: figure and ground are the same in light and dark`)
    else if (size.middle < varies) look.push(`${outline}, less than the ground beside it varies by itself (${varies.toFixed(1)})`)
    if (step !== undefined && size.middle < step) look.push(`${outline}, the art bible asks for ${step}`)
    if (expect && (expect === 'lighter' ? lighter : darker) < 0.5) look.push(`${expect} than its ground on less than half of the outline`)
    return { box: [x0, y0, x1 - x0 + 1, tall], pixels: pixels.length, share: tall / height, figure: own, ground: beside, step: size, lighter, varies, look }
  }).filter(Boolean)
}

// Grey on the left, the same picture blurred on the right: what is left when detail and colour are gone.
export function sheet({ width, height, light }) {
  const radius = Math.max(1, Math.round(height / 90))
  const pass = (from, across) => {
    const to = new Float64Array(from.length)
    const [lines, length, next, line] = across ? [height, width, 1, width] : [width, height, width, 1]
    for (let l = 0; l < lines; l++) {
      for (let i = 0; i < length; i++) {
        let sum = 0, n = 0
        for (let k = Math.max(0, i - radius); k <= Math.min(length - 1, i + radius); k++) { sum += from[l * line + k * next]; n++ }
        to[l * line + i * next] = sum / n
      }
    }
    return to
  }
  let soft = light
  for (let i = 0; i < 2; i++) soft = pass(pass(soft, true), false)
  const bytes = Buffer.alloc(width * 2 * height)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { bytes[y * width * 2 + x] = toByte(light[y * width + x]); bytes[y * width * 2 + width + x] = toByte(soft[y * width + x]) }
  return encodePng(width * 2, height, 1, bytes)
}

const sameSize = (a, b) => { if (a.width !== b.width || a.height !== b.height) throw new Error(`the frames differ in size: ${a.width} x ${a.height} and ${b.width} x ${b.height}`) }
const full = ({ bytes, bpp, light }, channel) => { let count = 0; for (let i = channel; i < bytes.length; i += bpp) if (bytes[i] === 255) count++; return count / light.length }

// What changed from frame a to frame b. Shares are parts of the whole frame, `box` holds every pixel whose light changed.
export function compare(a, b) {
  sameSize(a, b)
  const { width, height, light } = a
  let touched = 0, lighter = 0, darker = 0, sum = 0, most = 0, x0 = width, x1 = -1, y0 = height, y1 = -1
  for (let i = 0; i < light.length; i++) {
    if ([0, 1, 2].every((c) => a.bytes[i * a.bpp + c] === b.bytes[i * b.bpp + c])) continue
    touched++
    const step = lightness(b.light[i]) - lightness(light[i])
    if (Math.abs(step) <= CHANGED) continue
    if (step > 0) lighter++
    else darker++
    sum += step
    if (Math.abs(step) > Math.abs(most)) most = step
    const x = i % width
    const y = (i - x) / width
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  const changed = lighter + darker
  return {
    width, height, touched: touched / light.length, lighter: lighter / light.length, darker: darker / light.length,
    mean: changed ? sum / changed : 0, most, box: changed ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : null,
    full: ['red', 'green', 'blue'].map((channel, c) => ({ channel, before: full(a, c), after: full(b, c) })),
  }
}

// The second frame, dark and grey, with every change of light on top: orange where it got lighter, blue where it got darker, full strength
// from 20 L* on. The two colours differ in more than red and green.
export function diffPicture(a, b) {
  sameSize(a, b)
  const bytes = Buffer.alloc(a.light.length * 3)
  for (let i = 0; i < a.light.length; i++) {
    const step = lightness(b.light[i]) - lightness(a.light[i])
    const ground = toByte(b.light[i]) * 0.35
    const strength = Math.abs(step) <= CHANGED ? 0 : Math.min(1, 0.35 + Math.abs(step) / 30)
    const colour = step > 0 ? [255, 150, 0] : [60, 160, 255]
    for (let c = 0; c < 3; c++) bytes[i * 3 + c] = Math.round(ground * (1 - strength) + colour[c] * strength)
  }
  return encodePng(a.width, a.height, 3, bytes)
}

export function boxMask(width, height, boxes) {
  const light = new Float64Array(width * height)
  for (const [x, y, w, h] of boxes) {
    if (w < 1 || h < 1 || x < 0 || y < 0 || x + w > width || y + h > height) throw new Error(`the box ${x},${y},${w},${h} does not lie inside ${width} x ${height}`)
    for (let v = y; v < y + h; v++) light.fill(1, v * width + x, v * width + x + w)
  }
  return { width, height, light }
}

const n = (value) => value.toFixed(0)
const describe = (r) => [
  `  ${r.box[2]} x ${r.box[3]} px at ${r.box[0]},${r.box[1]} (${(r.share * 100).toFixed(1)}% of the height)`,
  `    L* low, middle, high: figure ${n(r.figure.low)} ${n(r.figure.middle)} ${n(r.figure.high)}, ground beside it ${n(r.ground.low)} ${n(r.ground.middle)} ${n(r.ground.high)}`,
  `    outline step ${r.step.middle.toFixed(1)} (a quarter of it below ${r.step.quarter.toFixed(1)}), the ground varies by ${r.varies.toFixed(1)}, lighter than the ground on ${n(r.lighter * 100)}% of the outline`,
  ...r.look.map((why) => `    LOOK HERE: ${why}`),
]

const USAGE = `Usage: frame-values.mjs <frame.png>... [options]
Each frame needs its mask beside it: shot.png and shot.mask.png, same size, from the same frozen moment. White is measured, black is
ground, grey (another figure, for example the player in front) is neither.
  --mask <file>            another mask file (one frame only)
  --box <x,y,w,h>          a rough box instead of a mask; may be repeated (one frame only)
  --step <n>               the L* step the art bible asks for between figure and ground
  --expect darker|lighter  what the art bible says about the figure against its ground
  --sheet <out.png>        write a grey copy beside a blurred grey copy (one frame only; works without a mask)
  --json                   the figures as JSON
Or: frame-values.mjs --compare <before.png> <after.png> [--diff <out.png>] [--json]
What changed between two frames of the same frozen moment, a layer off and on. No mask. --diff writes the second frame in dark grey
with the changes on top: orange got lighter, blue got darker. A change of colour alone is counted and not drawn.`

export function parse(argv) {
  const out = { frames: [], boxes: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) { out.frames.push(a); continue }
    if (a === '--json') { out.json = true; continue }
    if (a === '--compare') { out.compare = true; continue }
    if (!['--mask', '--box', '--step', '--expect', '--sheet', '--diff'].includes(a)) throw new Error(`unknown option ${a}`)
    const value = argv[++i]
    if (value === undefined || value.startsWith('--')) throw new Error(`${a} needs a value`)
    if (a === '--box') {
      const box = value.split(',').map(Number)
      if (box.length !== 4 || !box.every(Number.isInteger)) throw new Error('--box needs four whole numbers: x,y,w,h')
      out.boxes.push(box)
    } else if (a === '--step') {
      out.step = Number(value)
      if (!(out.step > 0 && out.step <= 100)) throw new Error('--step needs a number above 0 and up to 100')
    } else if (a === '--expect') {
      if (value !== 'darker' && value !== 'lighter') throw new Error('--expect takes darker or lighter')
      out.expect = value
    } else out[a.slice(2)] = value
  }
  if (out.compare) {
    if (out.frames.length !== 2) throw new Error('--compare takes two frames, the one without the layer first')
    if (out.mask || out.boxes.length || out.step || out.expect || out.sheet) throw new Error('--compare goes with --diff and --json only')
    return out
  }
  if (out.diff) throw new Error('--diff belongs to --compare')
  if (!out.frames.length) throw new Error('name at least one frame')
  if (out.frames.length > 1 && (out.mask || out.boxes.length || out.sheet)) throw new Error('--mask, --box and --sheet take one frame')
  if (out.mask && out.boxes.length) throw new Error('give a mask or boxes, not both')
  return out
}

// By file and not by name: a link, another letter case or /tmp for /private/tmp would reach an input under a second name.
const sameFile = (a, b) => {
  if (resolve(a) === resolve(b)) return true
  if (!existsSync(a) || !existsSync(b)) return false
  const [x, y] = [statSync(a, { bigint: true }), statSync(b, { bigint: true })]
  return x.dev === y.dev && x.ino === y.ino
}
const read = (file) => { try { return decodePng(readFileSync(file)) } catch (e) { throw new Error(`${file}: ${e.message}`) } }

export function runCompare({ frames, diff }) {
  const [a, b] = frames.map(read)
  const result = { before: frames[0], after: frames[1], notes: [a, b].flatMap(({ notes }, i) => notes.map((note) => `${frames[i]}: ${note}`)), ...compare(a, b) }
  if (diff) {
    if (frames.some((file) => sameFile(file, diff))) throw new Error('--diff would overwrite an input file')
    writeFileSync(diff, diffPicture(a, b))
  }
  return result
}

const percent = (share) => { const p = share * 100; return p > 0 && p < 0.01 ? 'under 0.01%' : `${p.toFixed(2)}%` }
export function reportCompare(r) {
  const changed = r.lighter + r.darker
  const signed = (value) => { const v = value.toFixed(1); return v === '-0.0' ? '0.0' : value > 0 ? `+${v}` : v }
  const lines = [`${r.before} to ${r.after}, ${r.width} x ${r.height}`, ...r.notes.map((note) => `  note: ${note}`)]
  if (!r.touched) lines.push('  the two frames are the same, pixel for pixel: the switch changed nothing here, or one file was compared with itself')
  else {
    lines.push(`  ${percent(r.touched)} of the pixels differ at all, ${percent(changed)} by more than ${CHANGED} L*: ${percent(r.lighter)} got lighter, ${percent(r.darker)} got darker`)
    if (changed) lines.push(`  those changed by ${signed(r.mean)} L* on average, ${signed(r.most)} at most, all inside ${r.box[2]} x ${r.box[3]} px at ${r.box[0]},${r.box[1]}`)
    else lines.push('  the change is in colour or too small to see in light and dark')
    for (const { channel, before, after } of r.full) if (Math.abs(after - before) >= 0.001) lines.push(`  ${channel} at its limit of 255: ${percent(before)} before, ${percent(after)} after`)
  }
  lines.push('', 'It says where and how much, not whether it is better. Two untouched captures of the same moment show how much changes by itself.')
  return lines.join('\n')
}

export function run(options) {
  return options.frames.map((path) => {
    const frame = read(path)
    const maskPath = options.mask ?? path.replace(/\.png$/i, '.mask.png')
    const rough = options.boxes.length > 0
    if (options.sheet) {
      if ([path, maskPath].some((file) => sameFile(file, options.sheet))) throw new Error('--sheet would overwrite an input file')
      writeFileSync(options.sheet, sheet(frame))
      if (!rough && !options.mask && !existsSync(maskPath)) return { path, width: frame.width, height: frame.height, sheetOnly: true, rough, small: 0, bare: 0, notes: frame.notes, figures: [] }
    }
    if (!rough && (maskPath === path || !existsSync(maskPath))) throw new Error(`${path}: no mask ${maskPath}. Capture one, or give --box x,y,w,h for a rough answer`)
    const mask = rough ? boxMask(frame.width, frame.height, options.boxes) : read(maskPath)
    if (mask.width !== frame.width || mask.height !== frame.height) throw new Error(`${maskPath} is ${mask.width} x ${mask.height}, the frame is ${frame.width} x ${frame.height}`)
    const found = figuresOf(mask)
    const figures = measure(frame, found, options)
    const notes = [...frame.notes, ...(mask.notes ?? []).map((note) => `mask: ${note}`)]
    return { path, width: frame.width, height: frame.height, rough, small: found.small, bare: found.figures.length - figures.length, notes, figures }
  })
}

export function report(results) {
  const lines = []
  for (const r of results) {
    lines.push(`${r.path}, ${r.width} x ${r.height}${r.rough ? ', ROUGH: a box also holds ground' : ''}`)
    for (const note of r.notes) lines.push(`  note: ${note}`)
    if (r.small) lines.push(`  ${r.small} spots of the mask are smaller than ${MIN_FIGURE} pixels and were not measured`)
    if (r.bare) lines.push(`  ${r.bare} with no ground beside it, not measured`)
    if (r.sheetOnly) lines.push('  no mask: only the grey sheet was written')
    else if (!r.figures.length && !r.bare && !r.small) lines.push('  no figure in the mask')
    for (const f of r.figures) lines.push(...describe(f))
  }
  const all = results.flatMap((r) => r.figures.map((f) => ({ ...f, path: r.path })))
  if (all.length > 1) {
    const weakest = all.reduce((a, b) => (b.step.middle - b.varies < a.step.middle - a.varies ? b : a))
    lines.push('', `${all.filter((f) => f.look.length).length} of ${all.length} figures ask for a look. Weakest: ${weakest.path} at ${weakest.box[0]},${weakest.box[1]}.`)
  }
  lines.push('', 'Light and dark in stills only. Colour, motion and sound can still carry a figure, and a figure without a remark can still be missed.', 'A person decides by playing.')
  return lines.join('\n')
}

// Node resolves symlinks for import.meta.url but not for argv[1]; comparing real paths keeps a linked folder working.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try {
    const options = parse(process.argv.slice(2))
    const results = options.compare ? runCompare(options) : run(options)
    console.log(options.json ? JSON.stringify(results, null, 2) : options.compare ? reportCompare(results) : report(results))
  } catch (e) {
    console.error(`${e.message}\n\n${USAGE}`)
    process.exitCode = 2
  }
}
