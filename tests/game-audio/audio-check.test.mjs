// audio-check.mjs on sounds made here, each in a good version and with one fault. Synthetic: the limits themselves
// were tried on recorded sounds, which are no part of this repository.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { faults, flatTops, monoLoss, trebleEdge } from '../../plugins/game-audio/scripts/audio-check.mjs'

const RATE = 48000
const make = (seconds, at) => Float64Array.from({ length: Math.round(seconds * RATE) }, (_, i) => at(i / RATE, i))
const sine = (hz, t) => Math.sin(2 * Math.PI * hz * t)
// Noise that is the same in every run.
function noise(seed = 1) {
  let s = seed
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 1073741824 - 1 }
}
const hiss = noise()
const hit = make(0.4, (t) => (0.2 * hiss() * Math.exp(-t / 0.01) + 0.6 * sine(140, t) * Math.exp(-t / 0.05)) * Math.min(1, (0.4 - t) / 0.02))
const wind = noise(7)
let [low, slow] = [0, 0]
const bed = make(2, () => { low += 0.1 * (wind() - low); slow += 0.01 * (low - slow); return low - slow }) // dull noise without a rest in it
const drone = make(2, (t) => 0.3 * sine(110, t) + 0.1 * sine(220, t)) // whole cycles, so it closes without a seam

const found = (channels, options, truePeakDb = -6) => faults({ channels: Array.isArray(channels) ? channels : [channels], sampleRate: RATE, truePeakDb }, options).map(({ level, what }) => `${level} ${what}`)

test('good sounds have no fault', () => {
  assert.deepEqual(found(hit), [])
  assert.deepEqual(found([hit, hit]), [])
  assert.deepEqual(found(drone, { loop: true }), [])
})

test('a sound cut off in the middle, one that starts late and one that is empty', () => {
  assert.deepEqual(found(hit.subarray(0, 2000)), ['fault end'])
  const late = new Float64Array(hit.length + 0.06 * RATE)
  late.set(hit, 0.06 * RATE)
  assert.deepEqual(found(late), ['note start'])
  assert.deepEqual(found(new Float64Array(100)), ['fault silent'])
})

test('clipping is found after the sound was turned down too; a round top is none', () => {
  const clipped = hit.map((v) => 0.5 * Math.max(-1, Math.min(1, v * 4)))
  assert.deepEqual(found(clipped), ['fault clipped'])
  assert.equal(flatTops(make(1, (t) => 0.9 * sine(60, t)), 0.9), 0)
  assert.deepEqual(found(hit, {}, 0.4), ['fault peak'])
  assert.deepEqual(found(hit, {}, -0.4), ['note peak'])
})

test('channels that cancel each other, a wave off zero and a sound blown up from 16 kHz', () => {
  assert.deepEqual(found([hit, hit.map((v) => -v)]), ['fault mono'])
  assert.ok(monoLoss([hit, hit], RATE).lossDb < 0.01)
  assert.ok(found(hit.map((v) => v + 0.05)).includes('fault offset'))
  const bright = noise(3)
  assert.ok(trebleEdge(make(1, bright), RATE).fallDb < 6, 'white noise has no edge')
  const dull = Array.from({ length: 24 }, (_, k) => 200 * 1.2 ** k).filter((hz) => hz < 8000)
  assert.ok(trebleEdge(make(1, (t) => dull.reduce((sum, hz) => sum + sine(hz, t), 0) / 20), RATE).fallDb > 35, 'nothing above 8 kHz')
})

test('a loop: a hole, ends that fade, a click and a jump in level where it closes', () => {
  assert.deepEqual(found(bed.map((v, i) => (i > 40000 && i < 40000 + 0.005 * RATE ? 0 : v)), { loop: true }), ['fault hole'])
  assert.deepEqual(found(bed.map((v, i) => v * Math.min(1, i / 960, (bed.length - 1 - i) / 960)), { loop: true }), ['fault dip'])
  assert.deepEqual(found(drone.subarray(0, drone.length - 100), { loop: true }), ['fault click'])
  assert.ok(found(bed.map((v, i) => v * (1 - (0.6 * i) / bed.length)), { loop: true }).includes('fault step'))
})

test('a loop shorter than the slices it is measured in, a silent channel and a quiet 16-bit file are no faults', () => {
  for (const cycles of [1, 4, 8]) assert.deepEqual(found(make(cycles / 200, (t) => 0.5 * sine(200, t)), { loop: true }), [], `${cycles * 5} ms`)
  assert.deepEqual(found(make(0.0123, (t) => 0.5 * sine(200, t)), { loop: true }), ['fault click'], 'and a short one that does not close is still found')
  for (const still of [0, -1 / 32768]) assert.deepEqual(found([hit, new Float64Array(hit.length).fill(still)]), [])
  for (const peak of [0.0035, 0.01, 0.02]) for (const hz of [120, 300, 555]) assert.equal(flatTops(make(1, (t) => Math.round(peak * sine(hz, t) * 32768) / 32768), peak), 0, `${hz} Hz at ${peak}`)
})

test('a recording of play may end where somebody stopped it', () => {
  const cut = [hit.subarray(0, 2000)]
  assert.deepEqual(faults({ channels: cut, sampleRate: RATE, truePeakDb: -6, picture: true }), [])
  assert.deepEqual(faults({ channels: [drone.subarray(0, drone.length - 100)], sampleRate: RATE, truePeakDb: -6, picture: true }, { loop: true }).map(({ what }) => what), ['click'], 'a loop that is asked for is judged')
})

test('a music loop has to be a whole number of beats', () => {
  assert.deepEqual(found(drone, { loop: true, bpm: 120 }), []) // 2 s: four beats
  assert.deepEqual(found(drone, { loop: true, bpm: 90 }), ['note length']) // three beats
  assert.deepEqual(found(drone, { loop: true, bpm: 100 }), ['fault length'])
})

const cli = fileURLToPath(new URL('../../plugins/game-audio/scripts/audio-check.mjs', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0

test('wrong usage exits with 2 before a file is opened', () => {
  const without = spawnSync(process.execPath, [cli, 'x.wav'], { encoding: 'utf8', env: { ...process.env, PATH: '' } })
  assert.deepEqual([without.status, without.stdout], [1, ''], 'without FFmpeg no file is called broken')
  assert.match(without.stderr, /ffmpeg was not found/)
  for (const args of [[], ['x.wav', '--lop'], ['x.wav', '--bpm', '120'], ['x.wav', '--loop', '--bpm', 'fast']]) assert.equal(run(...args).status, 2, args.join(' '))
})

test('several files at once: exit 1 when one of them has a fault, and the words that keep a pass from reading as praise', { skip: !hasFfmpeg && 'ffmpeg is not installed' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'audio-check-'))
  try {
    const [good, cut] = ['good.wav', 'cut.wav'].map((name) => join(dir, name))
    assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=700:duration=0.5', '-af', 'afade=t=out:st=0.4:d=0.1', '-ar', '48000', good]).status, 0)
    assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=700:duration=0.4996', '-ar', '48000', cut]).status, 0)
    const pass = run(good)
    assert.equal(pass.status, 0, pass.stdout + pass.stderr)
    assert.match(pass.stdout, /no known fault/)
    assert.match(pass.stdout, /It cannot tell whether a sound is good/)
    const both = run(good, cut)
    assert.equal(both.status, 1)
    assert.match(both.stdout, /fault  end/)
    assert.equal(JSON.parse(run(good, cut, '--json').stdout)[1].found[0].what, 'end')
    const missing = run(join(dir, 'missing.wav'), good)
    assert.equal(missing.status, 1)
    assert.match(missing.stdout, /missing\.wav  \(not read\)\n  fault  unread .*\n.*good\.wav.*\n  no known fault/, 'one that cannot be read does not hide the others')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
