#!/usr/bin/env node
// Turns the frames capture-server.mjs wrote into the files a README shows: an animation, a stage
// comparison, two runs side by side, a contact sheet and a resized still, plus a size report.
// "compare" holds two recordings of one set against each other, byte for byte, and needs no ffmpeg.
// It runs the ffmpeg found on PATH with an argument array, never through a shell. No filter here
// needs font support: a label is drawn by the game (?caption=...), not by ffmpeg.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, realpathSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
// The gap between the two halves of "side" and between the cells of "sheet", in pixels.
export const GAP = 4
const GAP_COLOR = 'white'
const BASE = ['-hide_banner', '-nostdin', '-v', 'error', '-y']

// format=rgb24 drops an alpha channel first: a canvas frame with alpha would leave holes in a GIF.
const scale = (width) => `format=rgb24,scale=${width}:-2:flags=lanczos`
// One palette made from the same frames. The ordered dither keeps still areas identical from frame to frame, which is what makes a GIF small.
// shortcut: ffmpeg holds every scaled frame in memory until the palette is made (about 0.7 MB a frame at 640x360); make the palette in a first pass of its own once a clip runs to many hundreds of frames.
const palette = (colors) => `split[a][b];[a]palettegen=max_colors=${colors}[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`
// For stills that differ as much as a gray blockout and a graded frame: a palette for each frame.
const palettePerFrame = 'split[a][b];[a]palettegen=stats_mode=single[p];[b][p]paletteuse=new=1'
const sequence = (frames, fps) => ['-framerate', String(fps), '-start_number', String(frames.start), '-i', frames.pattern]
const labels = (n) => Array.from({ length: n }, (_, i) => `[s${i}]`).join('')

// frames is what readFrames returns: { pattern, start }.
export const gifArgs = ({ frames, out, fps = 20, width = 640, colors = 128 }) => [
  ...BASE, ...sequence(frames, fps),
  '-filter_complex', `[0:v]${scale(width)},${palette(colors)}`,
  '-loop', '0', out,
]

// Each still is one frame that lasts the given time, so the file holds as many frames as stills.
// concat gives every one-frame input the time 0 (measured with ffmpeg 9.1: three stills came out as
// two frames), so setpts spaces them. The input frame rate is what sets how long the last one lasts.
export function holdArgs({ stills, out, seconds = 1.2, width = 800 }) {
  const ms = Math.round(seconds * 1000)
  return [
    ...BASE, ...stills.flatMap((file) => ['-framerate', `1000/${ms}`, '-i', file]),
    '-filter_complex', `${stills.map((_, i) => `[${i}:v]${scale(width)},setsar=1[s${i}]`).join(';')};${labels(stills.length)}concat=n=${stills.length}:v=1:a=0,setpts=N*${ms / 1000}/TB,${palettePerFrame}`,
    '-loop', '0', out,
  ]
}

// A picture that changes in every pixel of every frame, as a textured world under a moving camera
// does, is several times smaller as an animated WebP than as a GIF, and keeps its colours.
const webp = (quality) => ['-c:v', 'libwebp_anim', '-quality', String(quality), '-compression_level', '6', '-loop', '0']

// One clip out of one or more recorded sets, played one after the other.
export const clipArgs = ({ sets, out, fps = 20, width = 640, quality = 60 }) => [
  ...BASE, ...sets.flatMap((frames) => sequence(frames, fps)),
  '-filter_complex', `${sets.map((_, i) => `[${i}:v]${scale(width)},setsar=1[s${i}]`).join(';')};${labels(sets.length)}concat=n=${sets.length}:v=1:a=0`,
  ...webp(quality), out,
]

// The left half is padded on its right by the gap, so the two halves add up to the width exactly.
export function sideArgs({ left, right, out, fps = 20, width = 800, quality = 60 }) {
  const half = Math.floor((width - GAP) / 2)
  const moving = out.endsWith('.webp')
  return [
    ...BASE, ...sequence(left, fps), ...sequence(right, fps),
    '-filter_complex', `[0:v]${scale(half)},pad=${width - half}:ih:0:0:${GAP_COLOR}[l];[1:v]${scale(half)}[r];[l][r]hstack=shortest=1${moving ? '' : `,${palette(256)}`}`,
    ...(moving ? webp(quality) : ['-loop', '0']), out,
  ]
}

// Four columns: the eight stages fill two rows, and a cell is 397 pixels wide.
export function sheetArgs({ stills, out, columns = 4, width = 1600 }) {
  const across = Math.min(columns, stills.length)
  const cell = Math.floor((width - GAP * (across - 1)) / across)
  return [
    ...BASE, ...stills.flatMap((file) => ['-i', file]),
    '-filter_complex', `${stills.map((_, i) => `[${i}:v]${scale(cell)},setsar=1[s${i}]`).join(';')};${labels(stills.length)}concat=n=${stills.length}:v=1:a=0,tile=${across}x${Math.ceil(stills.length / across)}:padding=${GAP}:color=${GAP_COLOR}`,
    '-frames:v', '1', '-update', '1', '-q:v', '3', out,
  ]
}

export const stillArgs = ({ input, out, width = 960 }) => [...BASE, '-i', input, '-vf', scale(width), '-frames:v', '1', '-update', '1', out]

// Width and height from the first 24 bytes of a PNG file (the signature, then the IHDR chunk), or null when it is not one.
export function pngSize(head) {
  if (head.length < 24 || !head.subarray(0, 8).equals(PNG_SIGNATURE) || head.toString('latin1', 12, 16) !== 'IHDR') return null
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) }
}

// The frames among a folder's file names: 0000.png, 0001.png, ... as the capture server names them.
// A missing number is refused: it is a frame that was never received, and the animation would jump there.
export function sequenceOf(names, dir = 'the folder') {
  const indexes = names.filter((n) => /^\d{4}\.png$/.test(n)).map((n) => Number(n.slice(0, 4))).sort((a, b) => a - b)
  if (!indexes.length) throw new Error(`"${dir}" holds no frames (PNG files named 0000.png, 0001.png, ...)`)
  const hole = indexes.findIndex((v, i) => v !== indexes[0] + i)
  if (hole !== -1) throw new Error(`"${dir}" has no ${String(indexes[0] + hole).padStart(4, '0')}.png between its first and last frame: record the set again`)
  return { start: indexes[0], count: indexes.length }
}

// One megabyte is 1 000 000 bytes here, the smaller of the two meanings, so a file inside the limit is inside it under both.
export function sizeReport(files, { maxFileMb = 2.5, maxTotalMb = 8 } = {}) {
  const mb = (bytes) => (bytes / 1e6).toFixed(2)
  const total = files.reduce((sum, f) => sum + f.bytes, 0)
  return {
    lines: [...files.map((f) => `${mb(f.bytes).padStart(8)} MB  ${f.name}`), `${mb(total).padStart(8)} MB  total of ${files.length}`],
    over: [
      ...files.filter((f) => f.bytes / 1e6 > maxFileMb).map((f) => `${f.name} is ${mb(f.bytes)} MB, over the ${maxFileMb} MB limit for one file`),
      ...(total / 1e6 > maxTotalMb ? [`the total is ${mb(total)} MB, over the ${maxTotalMb} MB limit`] : []),
    ],
  }
}

// Two recordings of one set are repeatable when they are the same files. a and b are the frames
// of each recording as [{ name, bytes }]. A frame only one of them has is missing; a frame whose
// bytes are not equal is different. A set that differs in one pixel differs here.
export function compareSets(a, b) {
  const [inA, inB] = [a, b].map((frames) => new Map(frames.map((f) => [f.name, f.bytes])))
  const names = [...new Set([...inA.keys(), ...inB.keys()])].sort()
  return {
    frames: names.length,
    missing: names.filter((name) => !inA.has(name) || !inB.has(name)),
    different: names.filter((name) => inA.has(name) && inB.has(name) && !inA.get(name).equals(inB.get(name))),
  }
}

const FLAGS = { gif: ['fps', 'width', 'colors'], clip: ['fps', 'width', 'quality'], hold: ['seconds', 'width'], side: ['fps', 'width', 'quality'], sheet: ['columns', 'width'], still: ['width'], report: ['max-file-mb', 'max-total-mb'], compare: [] }
const USAGE = `Usage:
  make-media.mjs gif    <framesDir> <out.gif> [--fps 20] [--width 640] [--colors 128]
  make-media.mjs clip   <framesDir>... <out.webp> [--fps 20] [--width 640] [--quality 60]
  make-media.mjs hold   <out.gif> <png>... [--seconds 1.2] [--width 800]
  make-media.mjs side   <leftDir> <rightDir> <out.gif or .webp> [--fps 20] [--width 800] [--quality 60, WebP only]
  make-media.mjs sheet  <out.jpg> <png>... [--columns 4] [--width 1600]
  make-media.mjs still  <in.png> <out.png> [--width 960]
  make-media.mjs report <file>... [--max-file-mb 2.5] [--max-total-mb 8]
  make-media.mjs compare <framesDirA> <framesDirB>`
const usageError = (message) => Object.assign(new Error(message), { exitCode: 2 })

// A mistyped option ("--widht 320") or one without its value is refused: the default would otherwise answer in its place.
export function parseArgs(argv) {
  const [command, ...rest] = argv
  const known = Object.hasOwn(FLAGS, command ?? '') ? FLAGS[command] : null
  if (!known) throw usageError(command === undefined ? USAGE : `unknown command "${command}"\n${USAGE}`)
  const a = { command, _: [], options: {} }
  for (let i = 0; i < rest.length; i++) {
    const name = rest[i].startsWith('--') ? rest[i].slice(2) : undefined
    if (name === undefined) a._.push(rest[i])
    else if (!known.includes(name)) throw usageError(`unknown option --${name} for ${command}`)
    else if (rest[i + 1] === undefined || rest[i + 1].startsWith('--')) throw usageError(`--${name} needs a value`)
    else a.options[name] = rest[++i]
  }
  return a
}

function readPng(file) {
  if (!existsSync(file) || !statSync(file).isFile()) throw new Error(`"${file}" was not found`)
  const size = pngSize(readFileSync(file))
  if (!size) throw new Error(`"${file}" is not a PNG file`)
  return { name: file, ...size }
}

function readFrames(dir) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new Error(`"${dir}" is not a folder`)
  const found = sequenceOf(readdirSync(dir), dir)
  // done.json counts the frames of the last recording. More files than that are left over from a longer one before it.
  const done = join(dir, 'done.json')
  const sent = existsSync(done) ? JSON.parse(readFileSync(done, 'utf8')).frames : found.count
  if (found.count > sent) throw new Error(`"${dir}" holds ${found.count} frames, but its last recording sent ${sent}: the rest are from an earlier one. Delete the folder and record the set again`)
  // ffmpeg reads "%" in a sequence pattern as the start of a number field, so one in the folder name is doubled.
  return { ...readPng(join(dir, `${String(found.start).padStart(4, '0')}.png`)), ...found, name: dir, pattern: join(dir.replaceAll('%', '%%'), '%04d.png') }
}

// The filters that join pictures need them all at one size. ffmpeg's own message for this names a filter pad, not a file.
function sameSize(items) {
  const other = items.find((x) => x.width !== items[0].width || x.height !== items[0].height)
  if (other) throw new Error(`"${other.name}" is ${other.width}x${other.height} but "${items[0].name}" is ${items[0].width}x${items[0].height}: the pictures must have one size`)
}

function ffmpeg(args, out, extensions) {
  if (!extensions.includes(extname(out).toLowerCase())) throw new Error(`the output "${out}" must end in ${extensions.join(' or ')}`)
  mkdirSync(dirname(resolve(out)), { recursive: true })
  const r = spawnSync('ffmpeg', args, { maxBuffer: 1 << 26 })
  if (r.error?.code === 'ENOENT') throw new Error('ffmpeg was not found on PATH. Install FFmpeg and run the command again.')
  if (r.error) throw new Error(`ffmpeg did not run: ${r.error.message}`)
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr.toString().trim().split('\n').slice(-3).join(' | ')}`)
  console.log(`wrote ${out} (${(statSync(out).size / 1e6).toFixed(2)} MB)`)
}

function main(argv) {
  const { command, _: p, options } = parseArgs(argv)
  // Number('12,5') is NaN, and a NaN size or rate would reach ffmpeg as text.
  const number = (name, fallback, ok, expects) => {
    const v = options[name] === undefined ? fallback : options[name].trim() === '' ? NaN : Number(options[name])
    if (!ok(v)) throw new Error(`--${name} expects ${expects}, got "${options[name]}". Write decimals with a dot.`)
    return v
  }
  const whole = (name, fallback, min, max, what) => number(name, fallback, (v) => Number.isInteger(v) && v >= min && v <= max, `a whole number of ${what} from ${min} to ${max}`)
  const width = (fallback) => whole('width', fallback, 16, 4096, 'pixels')
  // A GIF frame lasts a whole number of hundredths of a second, and players slow down a frame shorter than two of them.
  const fps = () => number('fps', 20, (v) => v > 0 && v <= 50, 'a frame rate above 0 and at most 50')
  const megabytes = (name, fallback) => number(name, fallback, (v) => v > 0 && v < Infinity, 'a size in megabytes above 0')

  if (command === 'gif' && p.length === 2) {
    const o = { fps: fps(), width: width(640), colors: whole('colors', 128, 2, 256, 'colours') }
    return ffmpeg(gifArgs({ frames: readFrames(p[0]), out: p[1], ...o }), p[1], ['.gif'])
  }
  const quality = () => whole('quality', 60, 1, 100, 'quality')
  if (command === 'clip' && p.length >= 2) {
    const sets = p.slice(0, -1).map(readFrames)
    sameSize(sets)
    return ffmpeg(clipArgs({ sets, out: p.at(-1), fps: fps(), width: width(640), quality: quality() }), p.at(-1), ['.webp'])
  }
  if (command === 'hold' && p.length >= 2) {
    const o = { seconds: number('seconds', 1.2, (v) => v >= 0.02 && v <= 60, 'a time in seconds from 0.02 to 60'), width: width(800) }
    const [out, ...stills] = p
    sameSize(stills.map(readPng))
    return ffmpeg(holdArgs({ stills, out, ...o }), out, ['.gif'])
  }
  if (command === 'side' && p.length === 3) {
    const o = { fps: fps(), width: width(800), quality: quality() }
    const [left, right] = [readFrames(p[0]), readFrames(p[1])]
    sameSize([left, right])
    return ffmpeg(sideArgs({ left, right, out: p[2], ...o }), p[2], ['.gif', '.webp'])
  }
  if (command === 'sheet' && p.length >= 2) {
    const o = { columns: whole('columns', 4, 1, 12, 'columns'), width: width(1600) }
    const [out, ...stills] = p
    sameSize(stills.map(readPng))
    return ffmpeg(sheetArgs({ stills, out, ...o }), out, ['.jpg', '.jpeg'])
  }
  if (command === 'still' && p.length === 2) {
    const o = { width: width(960) }
    readPng(p[0])
    if (resolve(p[0]) === resolve(p[1])) throw new Error('the output is the input file: give the resized still another name')
    return ffmpeg(stillArgs({ input: p[0], out: p[1], ...o }), p[1], ['.png'])
  }
  if (command === 'report' && p.length >= 1) {
    const limits = { maxFileMb: megabytes('max-file-mb', 2.5), maxTotalMb: megabytes('max-total-mb', 8) }
    const { lines, over } = sizeReport(p.map((name) => {
      if (!existsSync(name) || !statSync(name).isFile()) throw new Error(`"${name}" was not found`)
      return { name, bytes: statSync(name).size }
    }), limits)
    console.log(lines.join('\n'))
    if (over.length) { console.error(over.join('\n')); process.exitCode = 1 }
    return
  }
  if (command === 'compare' && p.length === 2) {
    const [a, b] = p.map((dir) => {
      readFrames(dir)
      return readdirSync(dir).filter((name) => /^\d{4}\.png$/.test(name)).map((name) => ({ name, bytes: readFileSync(join(dir, name)) }))
    })
    const { frames, missing, different } = compareSets(a, b)
    if (!missing.length && !different.length) return console.log(`identical: ${frames} frames in "${p[0]}" and "${p[1]}"`)
    const few = (names) => `${names.slice(0, 8).join(', ')}${names.length > 8 ? `, and ${names.length - 8} more` : ''}`
    if (missing.length) console.error(`${missing.length} of ${frames} frames are in one folder only: ${few(missing)}`)
    if (different.length) console.error(`${different.length} of ${frames} frames differ: ${few(different)}`)
    process.exitCode = 1
    return
  }
  throw usageError(USAGE)
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = e.exitCode ?? 1 }
}
