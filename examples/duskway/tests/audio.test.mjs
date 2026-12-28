// src/audio.js on a small fake audio context: which sounds are started for which event, when, and
// which voices are left. Synthetic, and silent: node has no Web Audio, so nothing here says how a
// sound sounds or how loud it is. That takes a render in a browser and a person who listens.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { STEP, tuning, isFinalBlow } from '../src/state.js'
import { MIN_GAP, createRoute } from '../src/route.js'
import { createRun } from '../src/run.js'
import { countEvents, demoPresses, playList } from '../src/demo.js'
import { createSound, layers, soundStats } from '../src/audio.js'

// As much of an AudioContext as audio.js uses. Every source is kept in `sources` with the time it
// was started at and the time it stops at; advance() moves the audio clock and ends what has stopped.
function fakeContext() {
  const param = (value = 0) => ({ value, events: [], setValueAtTime(v, t) { this.events.push(['set', v, t]) }, linearRampToValueAtTime(v, t) { this.events.push(['line', v, t]) }, exponentialRampToValueAtTime(v, t) { this.events.push(['curve', v, t]) }, setTargetAtTime(v, t) { this.events.push(['target', v, t]) } })
  const node = (kind, more = {}) => ({ kind, to: null, connect(next) { this.to = next; return next }, ...more })
  const sources = []
  const buffers = []
  const source = (kind, more) => {
    const made = node(kind, {
      startedAt: null, stopsAt: Infinity, ended: false, onended: null,
      start(when = 0, offset) { assert.equal(this.startedAt, null, 'a source is started once'); this.startedAt = when; this.offset = offset },
      stop(when = 0) { assert.notEqual(this.startedAt, null, 'a source is stopped after it was started'); this.stopsAt = when },
      ...more,
    })
    sources.push(made)
    return made
  }
  return {
    sampleRate: 8000, currentTime: 0, state: 'running', sources, buffers,
    destination: node('destination'),
    createGain: () => node('gain', { gain: param(1) }),
    createBiquadFilter: () => node('filter', { type: '', frequency: param(), Q: param() }),
    createOscillator: () => source('tone', { type: '', frequency: param() }),
    createBufferSource: () => source('noise', { buffer: null, loop: false }),
    createBuffer(channels, length, sampleRate) { const data = new Float32Array(length); buffers.push(data); return { length, sampleRate, getChannelData: () => data } },
    advance(seconds) {
      this.currentTime += seconds
      for (const one of sources) if (one.startedAt !== null && !one.ended && one.stopsAt <= this.currentTime) { one.ended = true; one.onended?.() }
    },
  }
}

const swing = (swingId = 1) => ({ name: 'swing-started', swingId, windupSteps: tuning.swingWindup, activeSteps: tuning.swingActive, recoverySteps: tuning.swingRecovery })
const hit = (targetKind, hpLeft, swingId = 1) => ({ name: 'hit', swingId, targetKind, hpLeft, felled: hpLeft === 0 })
// The sources one event started, and how long the longest of them sounds.
function sounded(sound, event, when) {
  const before = sound.context.sources.length
  sound.on(event, when)
  const made = sound.context.sources.slice(before)
  return { made, seconds: Math.max(0, ...made.map((one) => one.stopsAt - one.startedAt)) }
}

test('the sounds started for the demo run equal its events: one air sound a swing, one contact a hit, none for the miss', () => {
  const route = createRoute()
  const run = createRun(route)
  const context = fakeContext()
  const sound = createSound(context)
  run.subscribe((event) => sound.on(event))
  playList(run, demoPresses(route, tuning))
  run.restart('test')
  let most = 0
  for (let ticks = 0; run.record.state.phase === 'running' && ticks < 20000; ticks++) {
    run.tick(STEP)
    most = Math.max(most, sound.voices)
    context.advance(STEP) // the audio clock runs on beside the ticks
  }
  const events = countEvents(run.log.events)
  assert.deepEqual([events['swing-started'], events.hit, events['swing-missed'], events['run-won']], [13, 12, 1, 1])
  assert.deepEqual(sound.counts, { ...events, 'swing-missed': 0 }, 'a sound for every event but the miss, which is silent by intent')
  const felled = run.log.events.filter((e) => e.name === 'hit' && e.felled).length
  assert.deepEqual(sound.started, { air: 13, body: 12, attack: 12, tail: 12, fall: felled, fail: 0, win: 1, wind: 1 })
  assert.equal(felled, 10)
  assert.ok(most <= 10, `at most ${most} voices at once`)
  context.advance(3)
  assert.equal(sound.voices, 1, 'when the tails have ended the wind alone is left')
})

test('the contact layers start in the same call, at the time handed in, and each has its own switch', () => {
  const sound = createSound(fakeContext())
  const husk = sounded(sound, hit('husk', 0), 1.25)
  assert.deepEqual(husk.made.map((one) => one.startedAt), [1.25, 1.25, 1.25, 1.25], 'body, attack, tail and fall, with no wait')
  assert.deepEqual(husk.made.map((one) => one.kind), ['tone', 'noise', 'noise', 'noise'])
  sound.context.currentTime = 7
  assert.deepEqual(sounded(sound, hit('keeper', 2)).made.map((one) => one.startedAt), [7, 7, 7, 7], 'without a time it is the context\'s own now')
  assert.deepEqual(sound.started, { air: 0, body: 2, attack: 2, tail: 2, fall: 1, fail: 0, win: 0, wind: 0 })

  const switches = { body: true, attack: false, tail: false, fall: false, ambience: false }
  const one = createSound(fakeContext(), switches)
  assert.equal(sounded(one, hit('husk', 0)).made.length, 1)
  switches.body = false
  switches.attack = true
  assert.deepEqual(sounded(one, hit('husk', 0)).made.map((made) => made.kind), ['noise'])
  switches.attack = false
  assert.equal(sounded(one, hit('husk', 0)).made.length, 0)
  assert.equal(sounded(one, { name: 'run-started' }).made.length, 0, 'ambience off: no wind')
  assert.deepEqual(one.started, { air: 0, body: 1, attack: 1, tail: 0, fall: 0, fail: 0, win: 0, wind: 0 })
  assert.deepEqual([one.counts.hit, one.counts['run-started']], [2, 0], 'an event that started no voice is not counted')
  assert.equal(sounded(one, swing()).made.length, 1, 'the air sound belongs to the swing, not to a contact layer')
})

test('a miss is silent, the air sound is as long as the windup and the active window, and fail and win use no contact layer', () => {
  const sound = createSound(fakeContext())
  assert.equal(sounded(sound, { name: 'swing-missed', swingId: 1 }).made.length, 0)
  const air = sounded(sound, swing())
  assert.equal(air.made.length, 1)
  assert.ok(Math.abs(air.seconds - (tuning.swingWindup + tuning.swingActive) * STEP) < 1e-9)
  assert.deepEqual(sounded(sound, { name: 'run-failed', cause: 'husk' }).made.map((one) => one.kind), ['tone'])
  const win = sounded(sound, { name: 'run-won' }, 2)
  assert.deepEqual(win.made.map((one) => one.kind), ['tone', 'tone'])
  assert.ok(win.made[1].startedAt > win.made[0].startedAt && win.made[1].frequency.events[0][1] > win.made[0].frequency.events[0][1], 'two tones, the second later and higher')
  assert.deepEqual(sound.started, { air: 1, body: 0, attack: 0, tail: 0, fall: 0, fail: 1, win: 1, wind: 0 })
  assert.deepEqual(sound.counts, { 'run-started': 0, 'swing-started': 1, 'swing-missed': 0, hit: 0, 'run-failed': 1, 'run-won': 1 })
})

test('the keeper\'s three hits are a progression, and every tail but the keeper\'s fall ends before the next hit can come', () => {
  const sound = createSound(fakeContext())
  const ring = (hpLeft) => {
    const { made, seconds } = sounded(sound, hit('keeper', hpLeft))
    const low = made.find((one) => one.type === 'triangle')
    return { hertz: low.frequency.events[0][1], rings: low.stopsAt - low.startedAt, seconds, body: made[0].frequency.events[0][1] }
  }
  const [first, second, last] = [ring(2), ring(1), ring(0)]
  assert.ok(first.hertz > second.hertz && second.hertz > last.hertz, 'the last ring is the lowest')
  assert.ok(first.rings < second.rings && second.rings < last.rings, 'and the longest')
  // Two husks MIN_GAP apart: the first struck just before it touches, the second as it comes in reach. The keeper takes longer to come back.
  const shortestGap = (MIN_GAP - (tuning.swingReach - tuning.touchDistance)) / (tuning.runSpeed + tuning.huskSpeed)
  const struck = sounded(sound, hit('husk', 0))
  const husk = struck.seconds
  for (const seconds of [husk, first.seconds, second.seconds, sounded(sound, swing()).seconds]) assert.ok(seconds < shortestGap, `${seconds} s`)
  assert.ok(sounded(sound, { name: 'run-failed' }).seconds < 0.7, 'design/audio-direction.md: every sound but the keeper\'s fall and the win ends within 0.7 s')
  assert.ok(last.seconds > shortestGap && last.seconds > sounded(sound, { name: 'run-won' }).seconds, 'the keeper\'s fall is the longest tail of the run')
  assert.ok(struck.made[0].frequency.events[0][1] > first.body, 'the keeper\'s thud starts lower than a husk\'s')
})

test('the keeper\'s fall is the finisher of the run: it starts for the hit that isFinalBlow names and for no other', () => {
  for (const event of [hit('keeper', 2), hit('keeper', 1), hit('keeper', 0), hit('husk', 0)]) {
    const { seconds } = sounded(createSound(fakeContext()), event)
    assert.equal(seconds > 1, isFinalBlow(event), `${event.targetKind} with hpLeft ${event.hpLeft}: the longest voice lasts ${seconds} s`)
  }
  // The end condition is written once, in src/state.js: the sound asks it and does not derive it again.
  assert.match(readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8'), /if \(isFinalBlow\(event\)\)/)
})

test('every voice is stopped on run-started: after ten fast restarts the live voices are the wind alone, once', () => {
  const context = fakeContext()
  const sound = createSound(context)
  for (let run = 0; run < 10; run++) {
    sound.on({ name: 'run-started' })
    sound.on(swing(1))
    sound.on(hit('keeper', 0))
    sound.on({ name: 'run-won' })
    context.advance(0.01) // R again, long before a tail has ended
  }
  const before = context.sources.length
  sound.on({ name: 'run-started' })
  assert.equal(sound.voices, 1)
  const [wind] = context.sources.slice(before)
  assert.equal(wind.stopsAt, Infinity, 'the one voice left is the new wind')
  assert.ok(wind.loop && wind.buffer.length === context.sampleRate * 8)
  for (const old of context.sources.slice(0, before)) assert.ok(old.stopsAt <= context.currentTime + 0.05, 'every older source stops within a short fade')
  assert.equal(sound.started.wind, 11, 'the wind starts once a run')
  context.advance(1)
  assert.equal(context.sources.filter((one) => one.startedAt !== null && !one.ended).length, 1, 'nothing else plays after a retry')
  // The wind is not doubled by a second start, and its own switch stops it.
  assert.equal(sound.startWind(), false)
  sound.stopWind()
  assert.equal(sound.voices, 0)
})

test('no random number at play time: the noise is filled once from a fixed seed, and a burst of events cannot pile up voices', () => {
  const [a, b] = [fakeContext(), fakeContext()]
  const sound = createSound(a)
  createSound(b)
  assert.equal(a.buffers.length, 2, 'one buffer for the bursts and one for the wind')
  assert.deepEqual(a.buffers, b.buffers, 'two contexts hold the same noise')
  assert.ok(a.buffers[0].some((value) => value !== 0) && a.buffers[0].every((value) => value >= -1 && value <= 1))
  sound.on(hit('husk', 0, 4))
  sound.on(hit('husk', 0, 4))
  const offsets = a.sources.filter((one) => one.kind === 'noise').map((one) => one.offset)
  assert.deepEqual(offsets.slice(0, 3), offsets.slice(3), 'the same swing gives the same sound')
  sound.on(hit('husk', 0, 5))
  assert.notDeepEqual(a.sources.filter((one) => one.kind === 'noise').slice(6).map((one) => one.offset), offsets.slice(0, 3), 'another swing varies it')

  // A check that plays whole runs in one instant of audio time: the sounds that do not fit are not started, and not counted.
  for (let n = 0; n < 200; n++) sound.on(swing(n))
  assert.ok(sound.voices <= 32)
  assert.equal(sound.counts['swing-started'], sound.started.air)
  assert.ok(sound.started.air < 200)
})

test('the page layers: silent with no audio context, one context from the first key press, the wind for a run in progress', () => {
  const [soundLayer, , , , , ambience] = layers
  assert.deepEqual(layers.map((one) => one.id), ['sound', 'body', 'attack', 'tail', 'fall', 'ambience'])
  const ctx = { state: { phase: 'running', step: 0 } }
  for (const one of layers) one.enter(ctx)
  soundLayer.gesture(ctx)
  soundLayer.on({ name: 'run-started' }, ctx)
  assert.equal(soundStats(), null, 'node has no AudioContext: the layers do nothing and say so')

  let made = 0
  globalThis.AudioContext = function () { made++; return Object.assign(fakeContext(), { state: 'suspended', resume() { this.state = 'running' } }) }
  try {
    soundLayer.on(swing(), ctx)
    assert.equal(soundStats(), null, 'no context is made outside a key or pointer press')
    ctx.state.step = 50 // a key in the middle of a run
    soundLayer.gesture(ctx)
    soundLayer.gesture(ctx)
    assert.equal(made, 1, 'one context for the page')
    assert.deepEqual(soundStats(), { state: 'running', counts: { 'run-started': 0, 'swing-started': 0, 'swing-missed': 0, hit: 0, 'run-failed': 0, 'run-won': 0 }, started: { air: 0, body: 0, attack: 0, tail: 0, fall: 0, fail: 0, win: 0, wind: 1 }, voices: 1 })
    soundLayer.on(hit('husk', 0), ctx)
    assert.deepEqual([soundStats().counts.hit, soundStats().voices], [1, 5])

    // Each layer's switch is its enter and exit.
    layers[2].exit(ctx)
    soundLayer.on(hit('husk', 0), ctx)
    assert.deepEqual(soundStats().started, { air: 0, body: 2, attack: 1, tail: 2, fall: 2, fail: 0, win: 0, wind: 1 })
    layers[2].enter(ctx)
    ambience.exit(ctx)
    assert.equal(soundStats().voices, 7, 'the wind stopped, the contacts sound on')
    ambience.enter(ctx)
    assert.equal(soundStats().started.wind, 2, 'switched on in a run in progress, the wind starts at once')
    soundLayer.exit(ctx)
    assert.equal(soundStats().voices, 0, 'the sound switched off stops every voice')
    soundLayer.enter(ctx)
    ctx.state.phase = 'failed'
    soundLayer.gesture(ctx)
    assert.equal(soundStats().voices, 0, 'no wind for a run that has ended')
  } finally {
    delete globalThis.AudioContext
    for (const one of [...layers].reverse()) one.exit(ctx)
  }
})
