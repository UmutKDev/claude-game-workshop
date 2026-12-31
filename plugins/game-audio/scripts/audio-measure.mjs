#!/usr/bin/env node
// Measures a sound file close to the way the source notes measured the sword-impact video:
// 24 kHz, RMS in dBFS, a third-order Butterworth high-pass at 1.8 kHz for the "metallic" band,
// loudest short window, and integrated loudness through FFmpeg's loudnorm filter.
// A sound is a list with one array of samples for each channel; one array alone is a mono sound.
// Levels are the mean power of the channels and not of their sum: a mono file then reads the same as two
// equal channels, and a file whose channels cancel each other does not read as silence.
// These numbers describe a mixed recording. They do not measure an engine's hit-stop time,
// and they do not give the level of one layer inside a mix.
import { realpathSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const SAMPLE_RATE = 24000
const ONE_SHOT = 3 // seconds of sound: less than this is compared by its loudest 0.4 s, because an average depends on how much of the tail was saved

const channelsOf = (sound) => (Array.isArray(sound) ? sound : [sound])
const lengthOf = (sound) => channelsOf(sound)[0].length

export function rmsDb(sound, from = 0, to = lengthOf(sound)) {
  const channels = channelsOf(sound)
  let sum = 0
  for (const samples of channels) for (let i = from; i < to; i++) sum += samples[i] * samples[i]
  return to > from && sum > 0 ? 10 * Math.log10(sum / channels.length / (to - from)) : -Infinity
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
export function loudestWindow(sound, windowMs, { sampleRate = SAMPLE_RATE, hopMs = 5, from = 0, to = lengthOf(sound) } = {}) {
  // A one-shot shorter than the window is measured whole; otherwise it would read as silence.
  const size = Math.min(Math.round((windowMs * sampleRate) / 1000), Math.max(0, to - from))
  const hop = Math.max(1, Math.round((hopMs * sampleRate) / 1000))
  let best = { startSec: from / sampleRate, db: -Infinity }
  for (let start = from; start + size <= to; start += hop) {
    const db = rmsDb(sound, start, start + size)
    if (db > best.db) best = { startSec: start / sampleRate, db }
  }
  return best
}

// Times where the level jumps: candidates for "the moment of contact" in a screen recording.
export function onsets(sound, { sampleRate = SAMPLE_RATE, riseDb = 12, floorDb = -50, hopMs = 5, refractoryMs = 80 } = {}) {
  const hop = Math.round((hopMs * sampleRate) / 1000)
  const levels = []
  for (let s = 0; s + hop <= lengthOf(sound); s += hop) levels.push(rmsDb(sound, s, s + hop))
  const found = []
  for (let i = 0; i < levels.length; i++) {
    const before = Math.max(floorDb, ...levels.slice(Math.max(0, i - 4), i))
    const sec = (i * hop) / sampleRate
    if (levels[i] - before >= riseDb && (!found.length || sec - found.at(-1) >= refractoryMs / 1000)) found.push(sec)
  }
  return found
}

export function measure(sound, { highpassHz = 1800, segments = [], sampleRate = SAMPLE_RATE } = {}) {
  const high = channelsOf(sound).map((samples) => highpass3(samples, highpassHz, sampleRate))
  const length = lengthOf(sound)
  const span = (fromSec, toSec) => [Math.max(0, Math.round(fromSec * sampleRate)), Math.min(length, Math.round(toSec * sampleRate))]
  const one = (fromSec, toSec) => {
    const [from, to] = span(fromSec, toSec)
    return {
      fromSec, toSec,
      allDb: rmsDb(sound, from, to),
      highDb: rmsDb(high, from, to),
      highPeak50ms: loudestWindow(high, 50, { sampleRate, from, to }),
    }
  }
  return {
    durationSec: length / sampleRate,
    highpassHz,
    whole: one(0, length / sampleRate),
    loudest100ms: loudestWindow(sound, 100, { sampleRate }),
    segments: segments.map(([a, b]) => one(a, b)),
  }
}

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', ...args], { maxBuffer: 1 << 30 })
  if (r.error?.code === 'ENOENT') throw new Error('ffmpeg was not found on PATH. Install FFmpeg, or measure with another tool and say so in the report.')
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr.toString().trim().split('\n').slice(-3).join(' | ')}`)
  return r
}

// Reads a file as { channels, sampleRate, picture }: one or two channels, at the file's own rate unless another is
// asked for. picture: it is a video, so a recording of play and no sound file.
export function read(file, rate) {
  const decoded = (filters) => ffmpeg(['-nostats', '-i', file, '-vn', '-af', filters, ...(rate ? ['-ar', String(rate)] : []), '-c:a', 'pcm_f32le', '-f', 'wav', '-'])
  const shape = 'aformat=channel_layouts=mono|stereo'
  let { stdout, stderr } = decoded(shape)
  // A recording with a picture is read by its time stamps: silence where the sound starts late or drops out, so
  // that every time printed here is on the clock of the video frames. A sound file is not: some AAC files carry
  // stamps that do not add up, and half of the sound was thrown away.
  const picture = /Stream #.*: Video:(?!.*attached pic)/.test(stderr)
  if (picture) ({ stdout } = decoded(`aresample=async=1:first_pts=0,${shape}`))
  // A WAV and not bare samples, because its header says how many channels came out.
  let at = 12
  let format
  while (stdout.toString('latin1', at, at + 4) !== 'data') {
    if (at + 8 > stdout.length) throw new Error(`${file}: ffmpeg wrote no samples (is there an audio stream?)`)
    if (stdout.toString('latin1', at, at + 4) === 'fmt ') format = { count: stdout.readUInt16LE(at + 10), sampleRate: stdout.readUInt32LE(at + 12) }
    at += 8 + stdout.readUInt32LE(at + 4)
  }
  const { count, sampleRate } = format
  const length = Math.floor((stdout.length - at - 8) / 4 / count)
  const channels = Array.from({ length: count }, () => new Float32Array(length))
  for (let i = 0; i < length; i++) for (let c = 0; c < count; c++) channels[c][i] = stdout.readFloatLE(at + 8 + (i * count + c) * 4)
  return { channels, sampleRate, picture }
}

export const decode = (file) => read(file, SAMPLE_RATE).channels

// Integrated loudness (LUFS, null below about 0.4 s of signal), loudness range (LU), true peak (dBTP), and the
// loudest 0.4 s (maximum momentary loudness, LUFS). A mono file is measured as the two equal speakers it plays on.
export function loudness(file) {
  const { stderr } = ffmpeg(['-i', file, '-vn', '-af', 'loudnorm=dual_mono=true:print_format=json', '-f', 'null', '-'])
  const json = stderr.toString().match(/\{[^{}]*"input_i"[^{}]*\}/)
  if (!json) throw new Error('loudnorm printed no measurement (is there an audio stream?)')
  const m = JSON.parse(json[0])
  const number = (text) => (text.endsWith('inf') ? -Infinity : Number(text))
  // A second of silence behind the sound gives one that is shorter than the window a figure too.
  const { stdout } = ffmpeg(['-v', 'error', '-i', file, '-vn', '-af', 'apad=pad_dur=1,ebur128=dualmono=true:metadata=1,ametadata=print:key=lavfi.r128.M:file=-', '-f', 'null', '-'])
  const loudest = [...stdout.toString().matchAll(/r128\.M=(-?[\d.]+)/g)].reduce((most, [, value]) => Math.max(most, Number(value)), -Infinity)
  const lufs = number(m.input_i)
  return { lufs: Number.isFinite(lufs) ? lufs : null, lraLu: Number(m.input_lra), truePeakDb: number(m.input_tp), momentaryLufs: loudest > -70 ? loudest : null }
}

// How long a file sounds: the time its 100 ms windows spend within 40 dB of the loudest one.
export function soundingSeconds(sound, sampleRate = SAMPLE_RATE) {
  const size = Math.round(sampleRate / 10)
  const levels = []
  for (let start = 0; start < lengthOf(sound); start += size) levels.push(rmsDb(sound, start, Math.min(start + size, lengthOf(sound))))
  const loudest = levels.reduce((most, db) => Math.max(most, db), -Infinity)
  return levels.filter((db) => db > loudest - 40).length / 10
}

// The gain that brings B to A: by integrated loudness for two captures, by the loudest 0.4 s once one of them is a one-shot.
export function match(a, b) {
  const [first, second] = [a, b].map((file) => ({ seconds: soundingSeconds(decode(file)), ...loudness(file) }))
  const by = Math.min(first.seconds, second.seconds) < ONE_SHOT || first.lufs === null || second.lufs === null ? 'momentaryLufs' : 'lufs'
  for (const [file, one] of [[a, first], [b, second]]) if (one[by] === null) throw new Error(`${file} is silent, or too quiet to have a loudness`)
  return { by, a: first, b: second, gainDbForB: first[by] - second[by] }
}

const fmt = (db) => (Number.isFinite(db) ? db.toFixed(1) : '-inf')

function report(file, m, loud) {
  const row = (s) => `  ${s.fromSec.toFixed(2)}-${s.toSec.toFixed(2)} s   all ${fmt(s.allDb)} dBFS   above ${m.highpassHz} Hz ${fmt(s.highDb)} dBFS   high-band peak (50 ms) at ${s.highPeak50ms.startSec.toFixed(2)} s`
  // EBU R 128 advises against a loudness range for less than a minute.
  const range = m.durationSec < 60 ? `${loud.lraLu} LU (rough: under a minute)` : `${loud.lraLu} LU`
  return [
    `${file}  (${m.durationSec.toFixed(2)} s, measured at ${SAMPLE_RATE} Hz)`,
    loud.lufs === null ? `  no loudness figure: about 0.4 s of signal is needed   true peak ${fmt(loud.truePeakDb)} dBTP` : `  loudness ${loud.lufs} LUFS   range ${range}   true peak ${loud.truePeakDb} dBTP`,
    loud.momentaryLufs === null ? '  silent' : `  loudest 0.4 s ${loud.momentaryLufs.toFixed(1)} LUFS (maximum momentary)`,
    `  loudest 100 ms window starts at ${m.loudest100ms.startSec.toFixed(2)} s (${fmt(m.loudest100ms.db)} dBFS RMS)`,
    row(m.whole),
    ...m.segments.map(row),
  ].join('\n')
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
    const loud = loudness(files[0])
    return console.log(json ? JSON.stringify({ file: files[0], loudness: loud, ...m }, null, 2) : report(files[0], m, loud))
  }
  if (command === 'onsets' && files.length === 1) {
    const riseDb = number('rise', 12, (v) => v > 0 && v < Infinity, 'a number of dB above 0')
    const hp = 'highpass' in options ? cutoff() : null
    const sound = decode(files[0])
    const times = onsets(hp ? sound.map((samples) => highpass3(samples, hp)) : sound, { riseDb })
    return console.log(json ? JSON.stringify(times) : times.map((t) => t.toFixed(3)).join('\n') || 'no onsets found')
  }
  if (command === 'match' && files.length === 2) {
    const { by, a, b, gainDbForB: gain } = match(...files)
    if (json) return console.log(JSON.stringify({ by, a, b, gainDbForB: gain }))
    const short = by === 'momentaryLufs'
    const rounded = Math.round(gain * 10) / 10 + 0 // + 0 turns a -0 into 0
    return console.log(`A ${a[by].toFixed(2)} LUFS, B ${b[by].toFixed(2)} LUFS${short ? ' in their loudest 0.4 s' : ''}. Apply ${rounded >= 0 ? '+' : ''}${rounded.toFixed(1)} dB to B before comparing, or the louder one will simply sound "better".`
      + (short ? '\nA sound shorter than 0.4 s reads too quiet here. Trust the gain between sounds of about the same length only.' : ''))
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
