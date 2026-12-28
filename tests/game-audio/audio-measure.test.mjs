import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SAMPLE_RATE, rmsDb, highpass3, loudestWindow, onsets, measure, decode, loudness } from '../../plugins/game-audio/scripts/audio-measure.mjs'

const sine = (hz, seconds, amp = 1) => Float64Array.from({ length: Math.round(seconds * SAMPLE_RATE) }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE))
const near = (actual, expected, tolerance, label) => assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual.toFixed(2)} not within ${tolerance} of ${expected.toFixed(2)}`)
// Skip the filter's start-up transient when reading a steady-state level.
const steady = (s) => rmsDb(s, Math.round(0.2 * SAMPLE_RATE))

test('RMS of a full-scale sine is -3.01 dBFS and silence is -infinity', () => {
  near(rmsDb(sine(1000, 1)), -3.01, 0.01, 'sine')
  assert.equal(rmsDb(new Float64Array(100)), -Infinity)
})

test('high-pass is third-order Butterworth: -3 dB at the cutoff, 18 dB per octave below, flat above', () => {
  const cutoff = 1800
  const gainAt = (hz) => steady(highpass3(sine(hz, 1), cutoff)) - steady(sine(hz, 1))
  near(gainAt(cutoff), -3.01, 0.05, 'at cutoff')
  // The bilinear transform warps frequency; this is the exact digital response one octave down.
  const warp = (hz) => Math.tan((Math.PI * hz) / SAMPLE_RATE)
  const expected = -10 * Math.log10(1 + (warp(cutoff) / warp(900)) ** 6)
  near(gainAt(900), expected, 0.05, 'one octave below')
  near(gainAt(225), -10 * Math.log10(1 + (warp(cutoff) / warp(225)) ** 6), 0.3, 'three octaves below')
  near(gainAt(7200), 0, 0.05, 'two octaves above')
})

test('a low thud barely registers in the high band while a metallic layer dominates it', () => {
  const thud = sine(120, 0.5, 0.5)
  const withMetal = thud.map((v, i) => v + 0.2 * Math.sin((2 * Math.PI * 5000 * i) / SAMPLE_RATE))
  const a = measure(thud).whole
  const b = measure(withMetal).whole
  assert.ok(b.allDb - a.allDb < 1.5, 'the overall level rises only slightly')
  assert.ok(b.highDb - a.highDb > 20, 'the high band rises by more than 20 dB')
})

test('loudest window finds a burst, and segments are measured separately', () => {
  const samples = new Float64Array(SAMPLE_RATE * 3)
  samples.set(sine(3000, 0.1, 0.8), Math.round(1.4 * SAMPLE_RATE))
  near(loudestWindow(samples, 100).startSec, 1.4, 0.006, 'burst start')
  const m = measure(samples, { segments: [[0, 1], [1, 2]] })
  assert.equal(m.segments[0].allDb, -Infinity)
  near(m.segments[1].highPeak50ms.startSec, 1.4, 0.03, 'high-band peak')
  near(m.durationSec, 3, 1e-9, 'duration')
})

test('onsets finds two clicks and ignores a steady tone', () => {
  const samples = new Float64Array(SAMPLE_RATE * 2)
  for (const at of [0.5, 1.25]) samples.set(sine(2500, 0.03, 0.7), Math.round(at * SAMPLE_RATE))
  const found = onsets(samples)
  assert.equal(found.length, 2)
  near(found[0], 0.5, 0.01, 'first click')
  near(found[1], 1.25, 0.01, 'second click')
  assert.deepEqual(onsets(sine(440, 1, 0.5)).filter((t) => t > 0.05), [])
})

test('a sound shorter than the window is measured whole, not reported as silence', () => {
  const click = sine(3000, 0.06, 0.5)
  near(loudestWindow(click, 100).db, rmsDb(click), 1e-9, 'window clamped to the file')
  near(measure(click, { segments: [[0, 0.03]] }).segments[0].highPeak50ms.db, -9.03, 0.5, 'high-band peak of a 30 ms segment')
  assert.equal(loudestWindow(new Float64Array(SAMPLE_RATE), 100).db, -Infinity, 'real silence still reads as silence')
})

const cli = fileURLToPath(new URL('../../plugins/game-audio/scripts/audio-measure.mjs', import.meta.url))

// Options are checked before the file is opened, so this needs neither a file nor ffmpeg.
test('a decimal comma or a non-number in --rise or --highpass is refused with exit 1', () => {
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })
  for (const [args, message] of [
    [['onsets', 'x.wav', '--rise', '12,5'], /--rise expects a number of dB above 0, got "12,5"/],
    [['onsets', 'x.wav', '--rise', '0'], /--rise expects/],
    [['onsets', 'x.wav', '--highpass', 'abc'], /--highpass expects a cutoff in Hz above 0 and below 12000, got "abc"/],
    [['onsets', 'x.wav', '--highpass'], /--highpass expects .* got no value/],
    [['measure', 'x.wav', '--highpass', '1800,5'], /--highpass expects .* got "1800,5"/],
    [['measure', 'x.wav', '--highpass', '20000'], /--highpass expects/],
  ]) {
    const r = run(...args)
    assert.equal(r.status, 1, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.match(r.stderr, message)
    assert.equal(r.stdout, '')
  }
})

test('an unknown option is a usage error with exit 2, not a run with the default', () => {
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })
  for (const [args, message] of [
    [['onsets', 'x.wav', '--rize', '3'], 'unknown option --rize for onsets'],
    [['measure', 'x.wav', '--hihgpass', '3000'], 'unknown option --hihgpass for measure'],
    [['onsets', 'x.wav', '--segments', '1-2'], 'unknown option --segments for onsets'],
    [['measure', 'x.wav', '--rise', '3'], 'unknown option --rise for measure'],
    [['match', 'a.wav', 'b.wav', '--highpass', '100'], 'unknown option --highpass for match'],
  ]) {
    const r = run(...args)
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.equal(r.stderr.trim(), message)
    assert.equal(r.stdout, '')
  }
})

const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0

test('decodes and measures a real file through ffmpeg', { skip: !hasFfmpeg && 'ffmpeg is not installed' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'audio-measure-'))
  try {
    const wav = join(dir, 'tone.wav')
    // lavfi's sine source has a peak of 1/8, so its RMS is 20*log10(0.125) - 3.01 = -21.07 dBFS.
    assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=1000:duration=2', wav]).status, 0)
    const samples = decode(wav)
    near(samples.length / SAMPLE_RATE, 2, 0.01, 'decoded duration')
    near(rmsDb(samples), -21.07, 0.1, 'decoded level')
    const l = loudness(wav)
    assert.ok(Number.isFinite(l.lufs) && Number.isFinite(l.truePeakDb), 'loudnorm returned numbers')
    near(l.truePeakDb, -18.06, 0.3, 'true peak')

    const out = spawnSync(process.execPath, [cli, 'measure', wav, '--segments', '0-1', '--json'])
    assert.equal(out.status, 0, out.stderr.toString())
    assert.equal(JSON.parse(out.stdout).segments.length, 1)
    assert.equal(spawnSync(process.execPath, [cli, 'measure', wav, '--segments', '3-1']).status, 1, 'a reversed segment is rejected')
    assert.equal(spawnSync(process.execPath, [cli]).status, 2, 'no arguments prints usage')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('an attack in the first milliseconds of a file is listed', () => {
  const samples = new Float64Array(SAMPLE_RATE)
  samples.set(sine(2500, 0.03, 0.7), 0)
  assert.equal(onsets(samples)[0], 0)
})

test('a short one-shot is measured without a loudness figure, and times follow the container clock', { skip: !hasFfmpeg && 'ffmpeg is not installed' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'audio-measure-'))
  try {
    const short = join(dir, 'short.wav')
    assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=1000:duration=0.2', short]).status, 0)
    assert.throws(() => loudness(short), /too short or too quiet/)
    const measured = spawnSync(process.execPath, [cli, 'measure', short], { encoding: 'utf8' })
    assert.equal(measured.status, 0, measured.stderr)
    assert.match(measured.stdout, /no loudness figure/)
    assert.doesNotMatch(measured.stdout, /NaN/)
    assert.doesNotMatch(measured.stdout, /-inf/, 'a 0.2 s tone has a level in every window')
    const withOptions = spawnSync(process.execPath, [cli, 'onsets', short, '--rise', '7.5', '--highpass', '900'], { encoding: 'utf8' })
    assert.equal(withOptions.status, 0, withOptions.stderr)
    assert.equal(withOptions.stdout, '0.000\n', 'valid decimal options still work')
    assert.equal(spawnSync(process.execPath, [cli, 'match', short, short]).status, 1, 'match refuses instead of printing NaN')

    // A recording whose audio stream starts 0.5 s after the video: the click is at 1.0 s on the video clock.
    const late = join(dir, 'late.mkv')
    const made = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=64x64:d=2:r=30', '-itsoffset', '0.5', '-f', 'lavfi', '-i', 'sine=frequency=3000:duration=0.05', '-af', 'adelay=500', '-c:v', 'mpeg4', '-c:a', 'pcm_s16le', late])
    assert.equal(made.status, 0, made.stderr.toString())
    const found = onsets(decode(late))
    assert.equal(found.length, 1)
    near(found[0], 1.0, 0.03, 'onset on the container clock')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
