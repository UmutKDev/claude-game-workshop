// The WAV encoder of the web-audio skill, and the skill's own createSound code on a stand-in context.
// Node has no Web Audio: nothing here says how a sound sounds in a browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { encodeWav } from '../../plugins/engine-web/skills/web-audio/kit/wav.mjs'
// The encoder's output is made for the game-audio plugin's measuring script, so the two are tested together.
import { SAMPLE_RATE, decode, loudness, rmsDb } from '../../plugins/game-audio/scripts/audio-measure.mjs'

// As much of an AudioBuffer as the encoder reads.
const audioBuffer = (sampleRate, ...channels) => ({ sampleRate, numberOfChannels: channels.length, length: channels[0].length, getChannelData: (c) => Float32Array.from(channels[c]) })
const near = (actual, expected, tolerance, label) => assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} not within ${tolerance} of ${expected}`)

function header(bytes) {
  const view = new DataView(bytes)
  const text = (at) => String.fromCharCode(...new Uint8Array(bytes, at, 4))
  return {
    ids: [text(0), text(8), text(12), text(36)], riffSize: view.getUint32(4, true), fmtSize: view.getUint32(16, true),
    format: view.getUint16(20, true), channels: view.getUint16(22, true), rate: view.getUint32(24, true),
    byteRate: view.getUint32(28, true), frameBytes: view.getUint16(32, true), bits: view.getUint16(34, true), dataSize: view.getUint32(40, true),
  }
}

test('16-bit PCM mono: the header fits the data, and a sample past full scale is clipped', () => {
  const wav = encodeWav(audioBuffer(44100, [0, 1, -1, 0.5, 2, -2]), { float: false })
  assert.equal(wav.byteLength, 44 + 12)
  assert.deepEqual(header(wav), { ids: ['RIFF', 'WAVE', 'fmt ', 'data'], riffSize: 48, fmtSize: 16, format: 1, channels: 1, rate: 44100, byteRate: 88200, frameBytes: 2, bits: 16, dataSize: 12 })
  assert.deepEqual([...new Int16Array(wav, 44)], [0, 32767, -32767, 16384, 32767, -32767])
})

test('32-bit float stereo: the channels are interleaved, and a sample past full scale is kept', () => {
  const wav = encodeWav(audioBuffer(48000, [0.5, 2], [-0.25, -1]))
  assert.deepEqual(header(wav), { ids: ['RIFF', 'WAVE', 'fmt ', 'data'], riffSize: 52, fmtSize: 16, format: 3, channels: 2, rate: 48000, byteRate: 384000, frameBytes: 8, bits: 32, dataSize: 16 })
  assert.deepEqual([...new Float32Array(wav, 44)], [0.5, -0.25, 2, -1])
  assert.throws(() => encodeWav(audioBuffer(48000, [0], [0], [0])), /mono or stereo, got 3 channels/)
})

const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0

test('audio-measure.mjs reads the files and finds the known tone', { skip: !hasFfmpeg && 'ffmpeg is not installed' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'web-audio-'))
  try {
    const tone = (amplitude) => Array.from({ length: 96000 }, (_, i) => amplitude * Math.sin((2 * Math.PI * 1000 * i) / 48000))
    const write = (name, buffer, options) => { const file = join(dir, name); writeFileSync(file, new Uint8Array(encodeWav(buffer, options))); return file }
    // Half of full scale: a peak of -6.02 dBFS and an RMS of -9.03 dBFS.
    for (const [name, options] of [['float.wav', {}], ['pcm.wav', { float: false }]]) {
      const file = write(name, audioBuffer(48000, tone(0.5)), options)
      const samples = decode(file)
      near(samples[0].length / SAMPLE_RATE, 2, 0.01, `${name} duration`)
      near(rmsDb(samples), -9.03, 0.05, `${name} RMS`)
      near(loudness(file).truePeakDb, -6.02, 0.1, `${name} true peak`)
    }
    const loud = audioBuffer(48000, tone(2))
    near(loudness(write('over.wav', loud)).truePeakDb, 6.02, 0.1, 'float keeps what is over full scale')
    assert.ok(loudness(write('clipped.wav', loud, { float: false })).truePeakDb < 3, '16-bit PCM clips it')
    near(loudness(write('stereo.wav', audioBuffer(48000, tone(0.5), tone(0.25)))).truePeakDb, -6.02, 0.1, 'stereo true peak is the louder channel')

    const cli = fileURLToPath(new URL('../../plugins/game-audio/scripts/audio-measure.mjs', import.meta.url))
    const measured = spawnSync(process.execPath, [cli, 'measure', join(dir, 'float.wav')], { encoding: 'utf8' })
    assert.equal(measured.status, 0, measured.stderr)
    assert.match(measured.stdout, /all -9\.0 dBFS/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the createSound code printed in the skill: a hit starts one voice, and stopAll silences it and leaves room for the next run', async () => {
  const skill = readFileSync(new URL('../../plugins/engine-web/skills/web-audio/SKILL.md', import.meta.url), 'utf8')
  const code = skill.match(/```js\n(\s*export function createSound[\s\S]*?)```/)[1]
  const { createSound } = await import(`data:text/javascript,${encodeURIComponent(code)}`)

  const sources = []
  const node = (more) => ({ connect(next) { this.to = next; return next }, ...more })
  const param = () => { const calls = []; return new Proxy({ calls }, { get: (target, name) => target[name] ?? ((...args) => { calls.push([name, ...args]) }) }) }
  const context = {
    currentTime: 3, destination: node(),
    createGain: () => node({ gain: param() }),
    createOscillator: () => { const made = node({ frequency: param(), start(t) { this.startedAt = t }, stop(t) { this.stopsAt = t } }); sources.push(made); return made },
  }
  const sound = createSound(context)
  sound.hit()
  sound.hit()
  assert.equal(sound.voices, 1, 'one sound for one instant')
  assert.equal(sources[0].startedAt, 3, 'at the context clock when no time is given')
  assert.equal(sources[0].to.gain.value, 0, 'the envelope is closed before the start time too')
  near(sources[0].stopsAt, 3.14, 1e-9, 'its own end')
  const oldBus = sources[0].to.to
  assert.equal(oldBus.to, context.destination)

  context.currentTime = 3.05
  sound.stopAll()
  assert.equal(sound.voices, 0)
  near(sources[0].stopsAt, 3.075, 1e-9, 'stopped after the fade')
  assert.deepEqual(oldBus.gain.calls, [['setValueAtTime', 1, 3.05], ['linearRampToValueAtTime', 0, 3.05 + 0.02]])
  sound.hit()
  sound.hit()
  assert.equal(sound.voices, 1)
  assert.notEqual(sources[1].to.to, oldBus, 'the new run does not play into the faded bus')
  sources[1].onended()
  assert.equal(sound.voices, 0, 'a voice that ended is no longer live')
})
