#!/usr/bin/env node
// Measures a sound file the way the source notes measured the sword-impact video:
// 24 kHz mono, RMS in dBFS, a third-order Butterworth high-pass at 1.8 kHz for the "metallic" band,
// loudest short window, and integrated loudness through FFmpeg's loudnorm filter.
// These numbers describe a mixed recording. They do not measure an engine's hit-stop time,
// and they do not give the level of one layer inside a mix.
import { realpathSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const SAMPLE_RATE = 24000

export function rmsDb(samples, from = 0, to = samples.length) {
  let sum = 0
  for (let i = from; i < to; i++) sum += samples[i] * samples[i]
  return to > from && sum > 0 ? 10 * Math.log10(sum / (to - from)) : -Infinity
}

// Third-order Butterworth high-pass: a first-order section followed by a biquad with Q = 1.
export function highpass3(samples, cutoffHz, sampleRate = SAMPLE_RATE) {
  const k = Math.tan((Math.PI * cutoffHz) / sampleRate)
  const b0 = 1 / (1 + k)
  const a1 = (k - 1) / (k + 1)
  const w0 = (2 * Math.PI * cutoffHz) / sampleRate
  const cos = Math.cos(w0)
  const alpha = Math.sin(w0) / 2
  const c0 = (1 + cos) / 2 / (1 + alpha)
  const c1 = -(1 + cos) / (1 + alpha)
  const d1 = (-2 * cos) / (1 + alpha)
  const d2 = (1 - alpha) / (1 + alpha)
  const out = new Float64Array(samples.length)
  let x1 = 0, y1 = 0, u1 = 0, u2 = 0, v1 = 0, v2 = 0
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i]
    const u = b0 * (x - x1) - a1 * y1
    x1 = x; y1 = u
    const v = c0 * u + c1 * u1 + c0 * u2 - d1 * v1 - d2 * v2
    u2 = u1; u1 = u; v2 = v1; v1 = v
    out[i] = v
  }
  return out
}

// Start time and level of the loudest window. hopMs sets the time resolution.
export function loudestWindow(samples, windowMs, { sampleRate = SAMPLE_RATE, hopMs = 5, from = 0, to = samples.length } = {}) {
  // A one-shot shorter than the window is measured whole; otherwise it would read as silence.
  const size = Math.min(Math.round((windowMs * sampleRate) / 1000), Math.max(0, to - from))
  const hop = Math.max(1, Math.round((hopMs * sampleRate) / 1000))
  let best = { startSec: from / sampleRate, db: -Infinity }
  for (let start = from; start + size <= to; start += hop) {
    const db = rmsDb(samples, start, start + size)
    if (db > best.db) best = { startSec: start / sampleRate, db }
  }
  return best
}

// Times where the level jumps: candidates for "the moment of contact" in a screen recording.
export function onsets(samples, { sampleRate = SAMPLE_RATE, riseDb = 12, floorDb = -50, hopMs = 5, refractoryMs = 80 } = {}) {
  const hop = Math.round((hopMs * sampleRate) / 1000)
  const levels = []
  for (let s = 0; s + hop <= samples.length; s += hop) levels.push(rmsDb(samples, s, s + hop))
  const found = []
  for (let i = 0; i < levels.length; i++) {
    const before = Math.max(floorDb, ...levels.slice(Math.max(0, i - 4), i))
    const sec = (i * hop) / sampleRate
    if (levels[i] - before >= riseDb && (!found.length || sec - found.at(-1) >= refractoryMs / 1000)) found.push(sec)
  }
  return found
}

export function measure(samples, { highpassHz = 1800, segments = [], sampleRate = SAMPLE_RATE } = {}) {
  const high = highpass3(samples, highpassHz, sampleRate)
  const span = (fromSec, toSec) => [Math.max(0, Math.round(fromSec * sampleRate)), Math.min(samples.length, Math.round(toSec * sampleRate))]
  const one = (fromSec, toSec) => {
    const [from, to] = span(fromSec, toSec)
    return {
      fromSec, toSec,
      allDb: rmsDb(samples, from, to),
      highDb: rmsDb(high, from, to),
      highPeak50ms: loudestWindow(high, 50, { sampleRate, from, to }),
    }
  }
  return {
    durationSec: samples.length / sampleRate,
    highpassHz,
    whole: one(0, samples.length / sampleRate),
    loudest100ms: loudestWindow(samples, 100, { sampleRate }),
    segments: segments.map(([a, b]) => one(a, b)),
  }
}

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...args], { maxBuffer: 1 << 30 })
  if (r.error?.code === 'ENOENT') throw new Error('ffmpeg was not found on PATH. Install FFmpeg, or measure with another tool and say so in the report.')
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr.toString().trim().split('\n').slice(-3).join(' | ')}`)
  return r
}

export function decode(file) {
  // first_pts=0 pads the start with silence when the audio stream begins later than the container,
  // so every time printed here is on the same clock as the video frames of a screen recording.
  const { stdout } = ffmpeg(['-v', 'error', '-i', file, '-vn', '-af', 'aresample=async=1:first_pts=0', '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 'f32le', '-'])
  return new Float32Array(stdout.buffer, stdout.byteOffset, Math.floor(stdout.byteLength / 4))
}

// Integrated loudness (LUFS), loudness range (LU) and true peak (dBTP).
export function loudness(file) {
  const { stderr } = ffmpeg(['-i', file, '-vn', '-af', 'loudnorm=print_format=json', '-f', 'null', '-'])
  const json = stderr.toString().match(/\{[^{}]*"input_i"[^{}]*\}/)
  if (!json) throw new Error('loudnorm printed no measurement (is there an audio stream?)')
  const m = JSON.parse(json[0])
  const lufs = Number(m.input_i)
  // loudnorm needs about 0.4 s of signal; below that it reports -inf.
  if (!Number.isFinite(lufs)) throw new Error(`${file} is too short or too quiet for an integrated loudness figure (about 0.4 s of signal is needed). Compare RMS levels from "measure" instead.`)
  return { lufs, lraLu: Number(m.input_lra), truePeakDb: Number(m.input_tp) }
}

const fmt = (db) => (Number.isFinite(db) ? db.toFixed(1) : '-inf')

function report(file, m, loud) {
  const row = (s) => `  ${s.fromSec.toFixed(2)}-${s.toSec.toFixed(2)} s   all ${fmt(s.allDb)} dBFS   above ${m.highpassHz} Hz ${fmt(s.highDb)} dBFS   high-band peak (50 ms) at ${s.highPeak50ms.startSec.toFixed(2)} s`
  return [
    `${file}  (${m.durationSec.toFixed(2)} s, measured at ${SAMPLE_RATE} Hz mono)`,
    loud ? `  loudness ${loud.lufs} LUFS   range ${loud.lraLu} LU   true peak ${loud.truePeakDb} dBTP` : null,
    `  loudest 100 ms window starts at ${m.loudest100ms.startSec.toFixed(2)} s (${fmt(m.loudest100ms.db)} dBFS RMS)`,
    row(m.whole),
    ...m.segments.map(row),
  ].filter(Boolean).join('\n')
}

function main(argv) {
  const [command, ...rest] = argv
  const files = []
  const options = {}
  // A mistyped option ("--rize 3") would otherwise swallow its value and the default would answer in its place.
  const known = { measure: ['segments', 'highpass'], onsets: ['highpass', 'rise'], match: [] }[command]
  for (let i = 0; i < rest.length; i++) {
    if (!rest[i].startsWith('--')) files.push(rest[i])
    else if (rest[i] === '--json') options.json = true
    else if (Array.isArray(known) && !known.includes(rest[i].slice(2))) throw Object.assign(new Error(`unknown option ${rest[i]} for ${command}`), { exitCode: 2 })
    else options[rest[i].slice(2)] = rest[++i]
  }
  const opt = (name, fallback) => options[name] ?? fallback
  const json = options.json === true
  // Number('12,5') is NaN, and a NaN cutoff or rise gives a confident wrong answer instead of an error.
  const number = (name, fallback, ok, expects) => {
    const v = Number(name in options ? options[name] : fallback)
    if (!ok(v)) throw new Error(`--${name} expects ${expects}, got ${options[name] === undefined ? 'no value' : `"${options[name]}"`}. Write decimals with a dot.`)
    return v
  }
  const cutoff = (fallback) => number('highpass', fallback, (v) => v > 0 && v < SAMPLE_RATE / 2, `a cutoff in Hz above 0 and below ${SAMPLE_RATE / 2}`)

  if (command === 'measure' && files.length === 1) {
    const segments = (opt('segments', '') || '').split(',').filter(Boolean).map((s) => s.split('-').map(Number))
    if (segments.some((s) => s.length !== 2 || s.some(Number.isNaN) || s[1] <= s[0])) throw new Error('--segments expects start-end pairs in seconds, for example 2-5.8,6-11.25')
    const highpassHz = cutoff(1800)
    const m = measure(decode(files[0]), { highpassHz, segments })
    // A short one-shot has no integrated loudness; its RMS and band levels are still worth printing.
    let loud = null
    let note = ''
    try { loud = loudness(files[0]) } catch (e) { note = `\n  no loudness figure: ${e.message}` }
    return console.log(json ? JSON.stringify({ file: files[0], loudness: loud, ...m }, null, 2) : report(files[0], m, loud) + note)
  }
  if (command === 'onsets' && files.length === 1) {
    const riseDb = number('rise', 12, (v) => v > 0 && v < Infinity, 'a number of dB above 0')
    const hp = 'highpass' in options ? cutoff() : null
    const samples = decode(files[0])
    const times = onsets(hp ? highpass3(samples, hp) : samples, { riseDb })
    return console.log(json ? JSON.stringify(times) : times.map((t) => t.toFixed(3)).join('\n') || 'no onsets found')
  }
  if (command === 'match' && files.length === 2) {
    const [a, b] = files.map(loudness)
    const gain = a.lufs - b.lufs
    return console.log(json ? JSON.stringify({ a, b, gainDbForB: gain }) : `A ${a.lufs} LUFS, B ${b.lufs} LUFS. Apply ${gain >= 0 ? '+' : ''}${gain.toFixed(1)} dB to B before comparing, or the louder one will simply sound "better".`)
  }
  console.error(`Usage:
  audio-measure.mjs measure <file> [--segments 2-5.8,6-11.25] [--highpass 1800] [--json]
  audio-measure.mjs onsets  <file> [--highpass 1800] [--rise 12] [--json]
  audio-measure.mjs match   <a> <b> [--json]`)
  process.exitCode = 2
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = e.exitCode ?? 1 }
}
