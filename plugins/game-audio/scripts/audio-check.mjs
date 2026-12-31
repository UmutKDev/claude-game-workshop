#!/usr/bin/env node
// Looks for faults a sound file carries: a cut end, clipping, a hole or a click where a loop closes, channels
// that cancel each other. It says "broken" or "no known fault", never "good": that takes a person who listens.
// The limits were tried on 154 recorded sounds (interface sounds and background loops, few steps or hits) that
// a computer held on 2026-12-31, some of them damaged on purpose. Skill: game-audio:loudness-measurement.
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { highpass3, loudness, read, rmsDb } from './audio-measure.mjs'

const db = (ratio) => 20 * Math.log10(Math.max(ratio, 1e-12))
const largest = (values) => values.reduce((most, v) => Math.max(most, v), -Infinity)
const median = (values) => Float64Array.from(values).sort()[values.length >> 1]
const peakOf = (channels) => largest(channels.map((samples) => samples.reduce((most, v) => Math.max(most, Math.abs(v)), 0)))

// The level of each step of a sound, in dB.
function levels(channels, sampleRate, ms) {
  const size = Math.round((sampleRate * ms) / 1000)
  const found = []
  for (let start = 0; start + size <= channels[0].length; start += size) found.push(rmsDb(channels, start, start + size))
  return found
}

// Runs of samples that stand still at the top with a corner beside them. A round top has no corner, and in a very
// quiet file a step or two of 16-bit sound is none either.
export function flatTops(samples, peak) {
  let runs = 0
  for (let start = 0, i = 1; i <= samples.length; i++) {
    if (i < samples.length && Math.abs(samples[i]) > 0.89 * peak && Math.abs(samples[i] - samples[i - 1]) < 0.0001 * peak) continue
    const step = (at) => Math.abs((samples[at] ?? 0) - (samples[at - 1] ?? 0))
    if (i - start >= 4 && Math.max(step(start - 1), step(i + 1)) >= Math.max(0.002 * peak, 2.5 / 32768)) runs++
    start = i
  }
  return runs
}

// How far the wave sits off zero all the way through: the smallest mean of its four quarters, and 0 when they
// disagree on the side. Rumble has a mean too, but it wanders.
export function offsetOf(samples) {
  const quarter = Math.floor(samples.length / 4)
  const means = [0, 1, 2, 3].map((q) => samples.subarray(q * quarter, (q + 1) * quarter).reduce((sum, v) => sum + v, 0) / quarter)
  return means.every((mean) => mean * means[0] > 0) ? Math.min(...means.map(Math.abs)) : 0
}

// Mean power for each frequency, over the whole sound (windows of 4096 samples that overlap by half).
const SIZE = 4096
function spectrum(samples) {
  const power = new Float64Array(SIZE / 2)
  for (let from = 0; from === 0 || from + SIZE <= samples.length; from += SIZE / 2) {
    const re = Float64Array.from({ length: SIZE }, (_, i) => (samples[from + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE)))
    const im = new Float64Array(SIZE)
    fft(re, im)
    for (let k = 0; k < power.length; k++) power[k] += re[k] ** 2 + im[k] ** 2
  }
  return power
}
function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] }
  }
  for (let span = 2; span <= n; span *= 2) {
    for (let k = 0; k < span / 2; k++) {
      const cos = Math.cos((-2 * Math.PI * k) / span)
      const sin = Math.sin((-2 * Math.PI * k) / span)
      for (let a = k; a < n; a += span) {
        const b = a + span / 2
        const r = re[b] * cos - im[b] * sin
        const s = re[b] * sin + im[b] * cos
        re[b] = re[a] - r; im[b] = im[a] - s
        re[a] += r; im[a] += s
      }
    }
  }
}
const bandPower = (power, from, to, sampleRate) => {
  let sum = 1e-20
  for (let k = Math.ceil((from * SIZE) / sampleRate); k < Math.min(power.length, (to * SIZE) / sampleRate); k++) sum += power[k]
  return sum
}

// What the worst octave loses, in dB, when two channels become one. Octaves 30 dB under the whole are left out.
export function monoLoss([left, right], sampleRate) {
  const [l, r, sum] = [left, right, left.map((v, i) => (v + right[i]) / 2)].map(spectrum)
  const both = (from, to) => (bandPower(l, from, to, sampleRate) + bandPower(r, from, to, sampleRate)) / 2
  let worst = { lossDb: 0, hz: null }
  for (const hz of [63, 125, 250, 500, 1000, 2000, 4000, 8000]) {
    const [from, to] = [hz / Math.SQRT2, hz * Math.SQRT2]
    if (both(from, to) < both(20, 20000) / 1000) continue
    const lossDb = 10 * Math.log10(both(from, to) / bandPower(sum, from, to, sampleRate))
    if (lossDb > worst.lossDb) worst = { lossDb, hz }
  }
  return worst
}

// The steepest fall between neighbouring thirds of an octave from 6 to 15 kHz: the edge an older, lower sample rate leaves.
export function trebleEdge(samples, sampleRate) {
  const power = spectrum(samples)
  const third = (i) => { const hz = 2000 * 2 ** (i / 3); return bandPower(power, hz / 1.122, hz * 1.122, sampleRate) }
  let worst = { fallDb: 0, hz: null }
  for (let i = 5; i <= 8; i++) {
    const fallDb = 10 * Math.log10(third(i) / third(i + 1))
    if (fallDb > worst.fallDb) worst = { fallDb, hz: Math.round(2000 * 2 ** (i / 3) * 1.122) }
  }
  return worst
}

// A loop is read turned by half, so that the place where it closes lies in the middle. One shorter than half a
// second is read several times over, or there would be nothing beside the seam to compare it with.
export function seam(channels, sampleRate) {
  const once = channels[0].length
  const at = once * Math.ceil((sampleRate / 4) / once) - (once >> 1) * (once >= sampleRate / 2)
  const length = once >= sampleRate / 2 ? once : 2 * at
  const turned = channels.map((samples) => Float64Array.from({ length }, (_, i) => samples[(((i - at) % once) + once) % once]))
  const ms = (n) => Math.round((n * sampleRate) / 1000)

  const every = levels(turned, sampleRate, 1)
  const quiet = median(every) - 40
  let holeMs = 0
  for (let i = 0, run = 0; i < every.length; i++) { run = every[i] < quiet ? run + 1 : 0; holeMs = Math.max(holeMs, run) }

  let quietest = Infinity
  for (let from = at - ms(25); from < at + ms(20); from += ms(1)) quietest = Math.min(quietest, rmsDb(turned, from, from + ms(5)))
  const dipDb = median(levels(turned, sampleRate, 5)) - quietest

  // A click: treble at the seam that stands alone, louder than the treble on both sides of it.
  const clickDb = largest(turned.map((samples) => {
    const treble = highpass3(samples, Math.min(8000, 0.36 * sampleRate), sampleRate)
    const sides = Math.max(rmsDb(treble, at - ms(22), at - ms(2)), rmsDb(treble, at + ms(4), at + ms(24)), -100)
    return db(peakOf([treble.subarray(at - ms(2), at + ms(2))])) - sides
  }))
  return { holeMs, dipDb, clickDb, stepDb: rmsDb(turned, at, at + ms(100)) - rmsDb(turned, at - ms(100), at) }
}

// One entry for each thing found: { level: 'fault' or 'note', what, text }.
export function faults({ channels, sampleRate, truePeakDb, picture = false }, { loop = false, bpm = null } = {}) {
  const found = []
  const say = (level, what, text) => found.push({ level, what, text })
  const length = channels[0].length
  const peak = peakOf(channels)
  if (length === 0 || peak === 0) return [{ level: 'fault', what: 'silent', text: 'nothing in it' }]

  // 0.2 dB is what EBU Tech 3341 lets a true-peak meter read too high.
  if (truePeakDb > 0.2) say('fault', 'peak', `true peak ${truePeakDb.toFixed(1)} dBTP: over full scale, it clips when it is played. Turn the sound down.`)
  else if (truePeakDb > -1) say('note', 'peak', `true peak ${truePeakDb.toFixed(1)} dBTP: no room left. OGG and MP3 can add up to about 1 dB.`)
  const flat = Math.max(...channels.map((samples) => flatTops(samples, peak)))
  if (flat) say('fault', 'clipped', `${flat} flat tops: it was clipped, even if it was turned down later. A square wave has flat tops by nature.`)

  for (const samples of channels) {
    const offset = offsetOf(samples)
    if (offset > 0.001 && length >= sampleRate / 10 && db(offset) - rmsDb(samples) > -30) { say('fault', 'offset', `the wave does not swing around zero (mean ${offset.toFixed(4)}): it ticks at the start and the end. A high-pass at 20 Hz removes it.`); break }
  }
  if (channels.length === 2) {
    const { lossDb, hz } = monoLoss(channels, sampleRate)
    if (lossDb >= 10) say('fault', 'mono', `around ${hz} Hz it loses ${lossDb.toFixed(0)} dB on one loudspeaker: the channels cancel each other. One of them may be inverted.`)
    else if (lossDb >= 6) say('note', 'mono', `around ${hz} Hz it loses ${lossDb.toFixed(0)} dB on one loudspeaker. A wide background may do that.`)
  }
  if (sampleRate < 44100) say('note', 'treble', `a file of ${sampleRate} Hz holds nothing above ${sampleRate / 2} Hz: dull beside the others.`)
  else {
    const louder = channels.reduce((a, b) => (rmsDb(b) > rmsDb(a) ? b : a))
    const { fallDb, hz } = trebleEdge(louder, sampleRate)
    if (fallDb >= 35) say('note', 'treble', `an edge at about ${hz} Hz (${fallDb.toFixed(0)} dB): blown up from a lower sample rate, or a generator that makes no more. Dull beside the others.`)
  }

  if (picture && !loop) return found // a recording of play begins and ends where somebody pressed a button
  if (!loop) {
    const end = db(Math.max(...channels.flatMap((samples) => [Math.abs(samples[length - 1]), Math.abs(samples[length - 2] ?? 0)])) / peak)
    if (end > -45) say('fault', 'end', `it stops ${(-end).toFixed(0)} dB under its peak instead of at silence: a click. Fade the last 10 ms.`)
    const every = levels(channels, sampleRate, 1)
    const start = every.findIndex((level) => level > largest(every) - 40)
    if (start > 10) say('note', 'start', `${start} ms pass before it begins. For a hit or a key press cut them off; OGG, MP3 and AAC can add some of their own.`)
    return found
  }

  const { holeMs, dipDb, clickDb, stepDb } = seam(channels, sampleRate)
  if (holeMs >= 3) say('fault', 'hole', `${holeMs} ms of silence inside the loop: a hiccup every time round, unless the loop has rests of its own.`)
  else if (dipDb > 15) say('fault', 'dip', `it fades out and in where it closes (${dipDb.toFixed(0)} dB): it breathes every time round. Crossfade the ends.`)
  else if (clickDb >= 22) say('fault', 'click', `a click where the loop closes (${clickDb.toFixed(0)} dB over the treble beside it).`) // shortcut: a hard cut in noise mostly passes, listen to the seam
  if (Math.abs(stepDb) >= 4) say('fault', 'step', `the level jumps by ${stepDb.toFixed(0)} dB where the loop closes.`)
  if (bpm) {
    const beats = (length / sampleRate) * (bpm / 60)
    const offMs = ((beats - Math.round(beats)) * 60000) / bpm
    if (Math.round(beats) === 0 || Math.abs(offMs) > 5) say('fault', 'length', `${beats.toFixed(2)} beats at ${bpm} BPM: ${Math.abs(offMs).toFixed(0)} ms ${offMs > 0 ? 'too long' : 'too short'}, the beat stumbles every time round.`)
    else if (Math.round(beats) % 4) say('note', 'length', `${Math.round(beats)} beats: no whole number of bars of four.`)
  }
  return found
}

function main(argv) {
  const files = []
  const options = {}
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) files.push(argv[i])
    else if (argv[i] === '--loop' || argv[i] === '--json') options[argv[i].slice(2)] = true
    else if (argv[i] === '--bpm') options.bpm = Number(argv[++i])
    else throw Object.assign(new Error(`unknown option ${argv[i]}`), { exitCode: 2 })
  }
  if (!files.length) throw Object.assign(new Error('Usage: audio-check.mjs <file...> [--loop [--bpm 120]] [--json]'), { exitCode: 2 })
  if ('bpm' in options && !(options.loop && options.bpm > 0)) throw Object.assign(new Error('--bpm expects the beats a minute of a loop: --loop --bpm 120'), { exitCode: 2 })

  const results = files.map((file) => {
    try {
      const { channels, sampleRate, picture } = read(file)
      const about = `${(channels[0].length / sampleRate).toFixed(2)} s, ${sampleRate} Hz, ${channels.length === 1 ? 'mono' : 'two channels'}`
      return { file, about, found: faults({ channels, sampleRate, picture, truePeakDb: loudness(file).truePeakDb }, options) }
    } catch (e) {
      if (e.message.startsWith('ffmpeg was not found')) throw e
      return { file, about: 'not read', found: [{ level: 'fault', what: 'unread', text: e.message }] } // the other files are still worth a look
    }
  })
  if (options.json) console.log(JSON.stringify(results, null, 2))
  else {
    for (const { file, about, found } of results) {
      console.log(`${file}  (${about})`)
      for (const { level, what, text } of found) console.log(`  ${level}  ${what.padEnd(7)}  ${text}`)
      if (!found.length) console.log('  no known fault')
    }
    console.log('This finds broken files. It cannot tell whether a sound is good: that takes a person who listens.')
  }
  if (results.some(({ found }) => found.some(({ level }) => level === 'fault'))) process.exitCode = 1
}

const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = e.exitCode ?? 1 }
}
