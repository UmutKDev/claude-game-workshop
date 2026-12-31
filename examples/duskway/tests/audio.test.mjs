// src/audio.js on a small fake audio context: which sounds are started for which event, when, and
// which voices are left. Synthetic, and silent: node has no Web Audio, so nothing here says how a
// sound sounds or how loud it is. That takes a render in a browser and a person who listens.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { HIT_POINTS, STEP, tuning, isFinalBlow } from '../src/state.js'
import { MIN_GAP, REGIONS, createRoute } from '../src/route.js'
import { createRun } from '../src/run.js'
import { EVENT_NAMES, countEvents, demoPresses, playList } from '../src/demo.js'
import { STRIDE } from '../src/cast/poses.js'
import { createStages } from '../src/stages.js'
import { createSound, layers, soundStats } from '../src/audio.js'
import { EIGHTH, LOOP, LOST, WON, notesAt } from '../src/sound/music.js'
import { FADE } from '../src/sound/voices.js'

// As much of an AudioContext as audio.js uses. Every source is kept in `sources` with the time it
// was started at and the time it stops at; advance() moves the audio clock and ends what has stopped.
// A node keeps the last one it was connected to in `to` and all of them in `ways`.
function fakeContext() {
  const param = (value = 0) => ({ value, events: [], setValueAtTime(v, t) { this.events.push(['set', v, t]) }, linearRampToValueAtTime(v, t) { this.events.push(['line', v, t]) }, exponentialRampToValueAtTime(v, t) { this.events.push(['curve', v, t]) }, setTargetAtTime(v, t) { this.events.push(['target', v, t]) } })
  const node = (kind, more = {}) => ({ kind, to: null, ways: [], connect(next) { this.to = next; this.ways.push(next); return next }, ...more })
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
    createConvolver: () => node('hall', { buffer: null }),
    createStereoPanner: () => node('pan', { pan: param() }),
    createBiquadFilter: () => node('filter', { type: '', frequency: param(), Q: param() }),
    createOscillator: () => source('tone', { type: '', frequency: param() }),
    createBufferSource: () => source('noise', { buffer: null, loop: false }),
    createBuffer(channels, length, sampleRate) { const data = new Float32Array(length); buffers.push(data); return { length, sampleRate, getChannelData: () => data } },
    suspend() { this.state = 'suspended' },
    resume() { this.state = 'running' },
    advance(seconds) {
      this.currentTime += seconds
      for (const one of sources) if (one.startedAt !== null && !one.ended && one.stopsAt <= this.currentTime) { one.ended = true; one.onended?.() }
    },
  }
}

const swing = (swingId = 1) => ({ name: 'swing-started', swingId, windupSteps: tuning.swingWindup, activeSteps: tuning.swingActive, recoverySteps: tuning.swingRecovery })
const hit = (targetKind, hpLeft, swingId = 1) => ({ name: 'hit', swingId, targetKind, hpLeft, felled: hpLeft === 0 })
// The sources one event started, and how long the longest of them sounds.
function sounded(sound, event, when, state) {
  const before = sound.context.sources.length
  sound.on(event, when, state)
  const made = sound.context.sources.slice(before)
  return { made, seconds: Math.max(0, ...made.map((one) => one.stopsAt - one.startedAt)) }
}

// The run's state as the page hands it to update(), standing at a place on the road.
const at = (distance, enemies = []) => ({ runner: { distance, offset: 0 }, enemies })
// Every way from a node to the loudspeaker, each as the list of the nodes on it.
const waysOut = (from, to) => (from === to ? [[to]] : (from.ways ?? []).flatMap((next) => waysOut(next, to).map((way) => [from, ...way])))
// What the gains on a way were last told to go to.
const levelsOn = (way) => way.flatMap((one) => (one.gain?.events.at(-1)?.[0] === 'target' ? [one.gain.events.at(-1)[1]] : []))
const ALL = { body: true, attack: true, tail: true, fall: true, ambience: true, music: true, steps: true }
const NONE = { air: 0, body: 0, attack: 0, tail: 0, fall: 0, string: 0, crack: 0, ring: 0, rush: 0, blow: 0, fail: 0, win: 0, rattle: 0, bell: 0, step: 0, wind: 0 }
const SILENT = ['run-started', 'swing-missed'] // by intent: every other event has a sound
const UNHEARD = Object.fromEntries(EVENT_NAMES.filter((name) => !SILENT.includes(name)).map((name) => [name, 0]))
const MAX_VOICES = 32 // of audio.js: the runner's effects and bells
// The events the enemies' answers brought, and the layer each is counted under.
const ANSWERS = { 'bolt-loosed': 'string', 'bolt-struck': 'crack', blocked: 'ring', 'enemy-dodged': 'rush', hurt: 'blow' }

test('the sounds started for the demo run equal its events, a foot lands twice a stride, and the voices stay far under their caps', () => {
  const route = createRoute()
  const run = createRun(route)
  const context = fakeContext()
  const sound = createSound(context)
  sound.begin()
  run.subscribe((event) => sound.on(event, undefined, run.record.state))
  playList(run, demoPresses(route, tuning))
  run.restart('test')
  let most = 0
  const tick = () => {
    run.tick(STEP)
    sound.update(run.record.state.phase, run.record.state)
    most = Math.max(most, sound.voices)
    context.advance(STEP) // the audio clock runs on beside the ticks
  }
  for (let ticks = 0; ticks < 20000 && (run.record.state.phase === 'running' || !ticks); ticks++) tick()
  const { 'run-started': starts, 'swing-missed': misses, ...events } = countEvents(run.log.events)
  assert.equal(events['run-won'], 1)
  assert.ok(misses > 0 && starts === 1)
  assert.deepEqual(sound.counts, events, 'a sound for every event but the start and the miss, which are silent by intent')
  const felled = run.log.events.filter((e) => e.name === 'hit' && e.felled).length
  const feet = Math.round((route.length / STRIDE) * 2)
  assert.ok(Math.abs(sound.started.step - feet) <= 1, `${sound.started.step} footfalls on ${route.length} m`)
  assert.deepEqual({ ...sound.started, step: 0 }, {
    ...NONE, air: events['swing-started'], body: events.hit, attack: events.hit, tail: events.hit, fall: felled, win: 1, rattle: route.enemies.length, bell: route.checkpoints.length - 1, wind: 1,
    ...Object.fromEntries(Object.entries(ANSWERS).map(([name, layer]) => [layer, events[name]])),
  })
  assert.ok(events['bolt-loosed'] > 0 && events['bolt-struck'] > 0)
  assert.ok(most <= 60, `at most ${most} voices at once, the wind and the music among them`)
  const wind = 8
  for (let ticks = 0; ticks < 60 * 6; ticks++) tick()
  assert.ok(sound.voices > wind && sound.voices < 32, 'after the run the wind and the calm loop are left')
  sound.stopAll()
  assert.equal(sound.voices, 0)
})

test('the contact layers start in the same call, at the time handed in, and each has its own switch', () => {
  const sound = createSound(fakeContext())
  const husk = sounded(sound, hit('husk', 0), 1.25)
  assert.deepEqual(husk.made.map((one) => one.startedAt), [1.25, 1.25, 1.25, 1.25], 'body, attack, tail and fall, with no wait')
  assert.deepEqual(husk.made.map((one) => one.kind), ['tone', 'noise', 'noise', 'noise'])
  sound.context.currentTime = 7
  assert.deepEqual(sounded(sound, hit('keeper', 2)).made.map((one) => one.startedAt), [7, 7, 7, 7], 'without a time it is the context\'s own now')
  assert.deepEqual(sound.started, { ...NONE, body: 2, attack: 2, tail: 2, fall: 1 })

  const switches = Object.fromEntries(Object.keys(ALL).map((id) => [id, id === 'body']))
  const one = createSound(fakeContext(), switches)
  assert.equal(sounded(one, hit('husk', 0)).made.length, 1)
  switches.body = false
  switches.attack = true
  assert.deepEqual(sounded(one, hit('husk', 0)).made.map((made) => made.kind), ['noise'])
  switches.attack = false
  assert.equal(sounded(one, hit('husk', 0)).made.length, 0)
  assert.equal(sounded(one, { name: 'run-started' }).made.length, 0, 'ambience and music off: a start is silent')
  assert.deepEqual(one.started, { ...NONE, body: 1, attack: 1 })
  assert.equal(one.counts.hit, 2, 'an event that started no voice is not counted')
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
  assert.deepEqual(sound.started, { ...NONE, air: 1, fail: 1, win: 1 })
  assert.deepEqual(sound.counts, { ...UNHEARD, 'swing-started': 1, 'run-failed': 1, 'run-won': 1 })
})

test('a bolt loosed, a bolt struck, a shield, a dodge and a blow taken each have a sound of their own: counted, at the time handed in, and no pile of them passes the cap', () => {
  const state = { runner: { distance: 0, offset: 0 }, enemies: [{ id: 'a', distance: 20, offset: 2 }] }
  for (const [name, layer] of Object.entries(ANSWERS)) {
    const event = { name, enemyId: 'a', swingId: 3, step: 100 }
    const sound = createSound(fakeContext())
    const { made, seconds } = sounded(sound, event, 2, state)
    assert.ok(made.length > 0 && made.every((one) => one.startedAt === 2), name)
    assert.ok(seconds < 1, `${name} is over after ${seconds} s`)
    assert.deepEqual(sound.started, { ...NONE, [layer]: 1 }, 'and none of the contact layers')
    assert.deepEqual(sound.counts, { ...UNHEARD, [name]: 1 })

    // Many of them in one instant of audio time: what does not fit is neither started nor counted.
    for (let n = 0; n < 200; n++) sound.on({ ...event, swingId: n, step: n }, 2, state)
    assert.ok(sound.voices <= MAX_VOICES, `${name}: ${sound.voices} voices`)
    assert.ok(sound.counts[name] > 1 && sound.counts[name] < 200 && sound.counts[name] === sound.started[layer])
    sound.context.advance(2 + seconds)
    const before = sound.counts[name]
    sound.on(event, undefined, state)
    assert.equal(sound.counts[name], before + 1, 'once they have died away the next one is heard')

    // It has no switch of its own, and a render may hand in no state.
    const bare = createSound(fakeContext(), Object.fromEntries(Object.keys(ALL).map((id) => [id, false])))
    assert.equal(sounded(bare, event).made.length, made.length, name)
  }
  const bright = (event) => sounded(createSound(fakeContext()), event).made.some((one) => one.to.type === 'highpass')
  assert.ok(bright(hit('husk', 0)) && bright(hit('keeper', 1)) && !bright({ name: 'hurt', step: 100 }), 'a blow taken has none of the bright crack of a contact')
})

test('the keeper\'s hits are a progression, and every tail but the keeper\'s fall ends before the next hit can come', () => {
  const sound = createSound(fakeContext())
  const ring = (hpLeft) => {
    const { made, seconds } = sounded(sound, hit('keeper', hpLeft))
    const low = made.find((one) => one.type === 'triangle')
    return { hertz: low.frequency.events[0][1], rings: low.stopsAt - low.startedAt, seconds, body: made[0].frequency.events[0][1] }
  }
  const rings = Array.from({ length: HIT_POINTS.keeper }, (_, i) => ring(HIT_POINTS.keeper - 1 - i))
  const [first, last] = [rings[0], rings.at(-1)]
  for (const [i, one] of rings.slice(1).entries()) assert.ok(one.hertz < rings[i].hertz && one.rings > rings[i].rings, 'each ring is lower and longer than the one before')
  // Two husks that are met MIN_GAP apart, both in their lunge: the first struck just before it touches,
  // the second as it comes in reach. The keeper takes longer to come back.
  const shortestGap = MIN_GAP / tuning.runSpeed - (tuning.swingReach - tuning.touchDistance) / (tuning.runSpeed + tuning.huskLungeSpeed)
  const struck = sounded(sound, hit('husk', 0))
  const husk = struck.seconds
  for (const seconds of [husk, ...rings.slice(0, -1).map((one) => one.seconds), sounded(sound, swing()).seconds]) assert.ok(seconds < shortestGap, `${seconds} s`)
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

test('ten fast restarts leave one wind and one loop: every voice of an older run is stopped, and neither bed is doubled', () => {
  const context = fakeContext()
  const sound = createSound(context)
  sound.begin()
  const beds = sound.voices
  assert.equal(beds, 8, 'the wind and its colours, and no note before the first tick')
  for (let run = 0; run < 10; run++) {
    sound.on({ name: 'run-started' })
    sound.on(swing(1))
    sound.on(hit('keeper', 0))
    sound.on({ name: 'run-won' })
    context.advance(0.01) // R again, long before a tail has ended
  }
  const before = context.sources.length
  sound.on({ name: 'run-started' })
  assert.equal(sound.voices, beds)
  assert.equal(context.sources.length, before, 'a start begins no second wind')
  assert.equal(sound.started.wind, 1)
  const old = context.sources.filter((one) => !one.loop && one.stopsAt !== Infinity)
  assert.ok(old.length > 100 && old.every((one) => one.stopsAt <= context.currentTime + 0.31), 'every older source stops within a short fade')
  sound.update('title', at(0))
  const loop = context.sources.length - before
  sound.update('title', at(0))
  sound.begin()
  sound.update('title', at(0))
  assert.equal(context.sources.length - before, loop, 'the first bar is put on the clock once')
  sound.stopWind()
  sound.stopMusic()
  assert.equal(sound.voices, 0)
})

test('the way back to the title clears what a new run clears: the effects and the bells stop, and the wind comes back up', () => {
  for (const name of ['run-started', 'run-left']) {
    const context = fakeContext()
    const sound = createSound(context)
    sound.begin()
    const wind = waysOut(context.sources.find((one) => one.loop), context.destination)[0]
    const made = [hit('keeper', 0), { name: 'checkpoint' }, { name: 'hurt', step: 9 }].flatMap((event) => sounded(sound, event).made)
    sound.on({ name: 'run-failed' })
    assert.ok(levelsOn(wind)[0] < 1, 'the wind drops under the end of a run')
    context.advance(0.01)
    const before = context.sources.length
    sound.on({ name })
    assert.ok(made.every((one) => one.stopsAt <= context.currentTime + FADE), `${name}: every voice of the run stops within a short fade`)
    assert.equal(levelsOn(wind)[0], 1)
    assert.deepEqual([context.sources.length, sound.started.wind], [before, 1], `${name} starts nothing`)
  }
})

test('the levels of the player: a slider counts squared, and reaches the music and the effects apart, on the straight way and through the hall', () => {
  const context = fakeContext()
  const sound = createSound(context)
  const [music, effects] = [0.5, 0.6]
  sound.setLevels({ music, effects })
  sound.begin()
  // The levels of the sliders on each way from the sources of `play` to the loudspeaker, and which ways go through the hall.
  const heard = (play) => {
    const before = context.sources.length
    play()
    const ways = context.sources.slice(before).flatMap((one) => waysOut(one, context.destination))
    assert.ok(ways.length > 0)
    return { levels: new Set(ways.map((way) => levelsOn(way).filter((level) => [music ** 2, effects ** 2, 1].includes(level)).join())), halls: new Set(ways.map((way) => way.some((one) => one.kind === 'hall'))) }
  }
  const loop = () => sound.update('title', at(0))
  assert.deepEqual(heard(loop), { levels: new Set([String(music ** 2)]), halls: new Set([true, false]) }, 'the music, dry and in the hall')
  assert.deepEqual(heard(() => sound.on({ name: 'checkpoint' })), { levels: new Set([String(effects ** 2)]), halls: new Set([true, false]) }, 'a bell, dry and in the hall')
  const blow = () => sound.on(hit('husk', 0))
  assert.deepEqual(heard(blow), { levels: new Set([String(effects ** 2)]), halls: new Set([false]) }, 'a contact is dry')
  sound.on({ name: 'run-started' })
  assert.deepEqual(heard(blow).levels, new Set([String(effects ** 2)]), 'a new run keeps the levels')
  sound.setLevels({ music: 1 })
  assert.deepEqual(heard(blow).levels, new Set(['1']), 'a level that is not named is a whole one')
  for (const end of [0, 1]) {
    sound.setLevels({ music: end, effects: end })
    const way = waysOut(context.sources.at(-1), context.destination)[0]
    assert.ok(levelsOn(way).includes(end), `a slider at ${end} is ${end}`)
  }
})

test('the loop plays on through a restart, gives way to the phrase of an end, and comes back at its first bar', () => {
  const context = fakeContext()
  const sound = createSound(context, { ...ALL, ambience: false })
  const until = (seconds, phase = 'running') => { while (context.currentTime < seconds) { sound.update(phase, at(0)); context.advance(STEP) } }
  sound.begin()
  until(5, 'title')
  const live = () => context.sources.filter((one) => !one.ended).length
  const playing = live()
  sound.on({ name: 'run-started' })
  assert.equal(live(), playing)
  assert.ok(context.sources.every((one) => one.ended || one.stopsAt > 5.03), 'the start of a run cuts no note')
  const notes = sound.notes
  sound.on({ name: 'run-failed' })
  assert.equal(sound.notes, notes + LOST.notes.length)
  const phrase = sound.notes
  until(5 + LOST.length * EIGHTH - 0.2, 'failed')
  assert.equal(sound.notes, phrase, 'the phrase stands alone')
  until(5 + LOST.length * EIGHTH + 1, 'failed')
  assert.ok(sound.notes > phrase, 'then the loop')
  sound.on({ name: 'run-failed' })
  const again = sound.notes
  sound.on({ name: 'run-started' }) // a retry before the phrase is over
  context.advance(0.4)
  sound.update('running', at(0))
  assert.ok(sound.notes > again, 'a retry does not wait for the phrase')
})

test('the score: every note is of D minor or the A major chord, the parts add to the loop, and only the calm parts play without an enemy', () => {
  const allowed = new Set([2, 4, 5, 7, 9, 10, 0, 1]) // D E F G A B flat C, and the C sharp that leads home
  const parts = (options) => new Set(Array.from({ length: LOOP * 2 }, (_, i) => notesAt(i, options)).flat().map((one) => one.part))
  for (let i = 0; i < LOOP * 2; i++) for (const one of notesAt(i, { second: true, pulse: true })) assert.ok(allowed.has(one.note % 12) && one.note >= 38 && one.note <= 84, `step ${i}: ${one.part} ${one.note}`)
  assert.deepEqual([...parts({})].sort(), ['pad', 'tune'])
  assert.deepEqual([...parts({ second: true })].sort(), ['bass', 'pad', 'second', 'tune'])
  assert.ok(parts({ pulse: true }).has('pulse'))
  assert.deepEqual(notesAt(3), notesAt(3), 'the same step is the same notes')
  const tune = ({ notes }) => notes.filter((one) => one.part === 'tune').map((one) => one.note)
  assert.ok(tune(LOST).every((note, i, all) => !i || note < all[i - 1]), 'the phrase of a lost run only falls')
  assert.ok(WON.notes.some((one) => one.note % 12 === 6), 'the phrase of a won run ends in major: F sharp')
})

test('the parts of the music are read from the run: the second with the first enemy awake, the pulse while the keeper is awake and stands', () => {
  const lowest = (enemies) => {
    const sound = createSound(fakeContext(), { ...ALL, ambience: false })
    sound.begin()
    sound.update('running', at(0, enemies))
    return sound.notes
  }
  const calm = lowest([{ kind: 'husk', wokeAt: 0, hp: 1 }])
  const husk = lowest([{ kind: 'husk', wokeAt: 9, hp: 1 }])
  const keeper = lowest([{ kind: 'keeper', wokeAt: 9, hp: 3 }])
  assert.ok(calm < husk && husk < keeper)
  assert.equal(lowest([{ kind: 'keeper', wokeAt: 9, hp: 0 }]), husk, 'the pulse ends with the keeper')
})

test('footsteps: none while the runner stands, one for each half stride, a floor for each region, and no two alike in a row', () => {
  const context = fakeContext()
  const sound = createSound(context, { ...ALL, ambience: false, music: false })
  sound.on({ name: 'run-started' })
  for (let i = 0; i < 100; i++) sound.update('running', at(7))
  assert.equal(sound.started.step, 0)
  sound.update('running', at(7 + STRIDE / 2))
  sound.update('running', at(7 + STRIDE / 2)) // a hit stop: the same place again
  sound.update('running', at(7 + STRIDE))
  assert.equal(sound.started.step, 2)
  const tones = context.sources.filter((one) => one.kind === 'tone').map((one) => one.frequency.events[0][1])
  assert.notEqual(tones[0], tones[1])
  sound.update('failed', at(7 + 2 * STRIDE))
  assert.equal(sound.started.step, 2, 'an ended run takes no step')

  const floors = REGIONS.map((region) => {
    const one = createSound(fakeContext(), { ...ALL, ambience: false, music: false })
    one.update('running', at(region.from + 20))
    one.update('running', at(region.from + 20 + STRIDE / 2))
    return one.context.sources.find((made) => made.kind === 'noise').to.type
  })
  assert.equal(new Set(floors).size, REGIONS.length, floors.join())
})

test('an enemy that wakes rattles on its own side of the road and quieter the farther it is; the far bell tolls in the graveyard alone', () => {
  const rattle = (distance, offset) => {
    const sound = createSound(fakeContext())
    const { made } = sounded(sound, { name: 'enemy-woke', enemyId: 'a', enemyKind: 'husk' }, undefined, { runner: { distance: 0, offset: 0 }, enemies: [{ id: 'a', distance, offset }] })
    const envelope = made[0].to.to
    return { made, peak: envelope.gain.events[1][1], pan: envelope.to.pan.value, seconds: made.at(-1).stopsAt }
  }
  const [near, far] = [rattle(10, 2), rattle(42, -2)]
  assert.ok(near.peak > far.peak && near.pan > 0 && far.pan < 0 && near.seconds < 0.4)
  // So is what else an enemy does: a bolt let go, a dodge.
  for (const name of ['bolt-loosed', 'enemy-dodged']) {
    const [right, left] = [[10, 2], [42, -2]].map(([distance, offset]) => sounded(createSound(fakeContext()), { name, enemyId: 'a', step: 1 }, undefined, { runner: { distance: 0, offset: 0 }, enemies: [{ id: 'a', distance, offset }] }).made.map((one) => {
      const envelope = [one.to, one.to.to].find((node) => node.kind === 'gain')
      return { peak: envelope.gain.events[1][1], pan: envelope.to.pan.value }
    }))
    right.forEach((one, i) => assert.ok(one.peak > left[i].peak && one.pan > 0 && left[i].pan < 0, name))
  }

  for (const { id, from } of REGIONS) {
    const context = fakeContext()
    const sound = createSound(context, { ...ALL, music: false, steps: false })
    sound.begin()
    let tolls = 0
    for (let i = 0; i < 60 * 30; i++) {
      const before = context.sources.length
      sound.update('running', at(from + 1))
      if (context.sources.length > before) tolls++
      context.advance(STEP)
    }
    assert.equal(tolls, id === 'graveyard' ? 3 : 0, id)
  }
})

test('each sound the opening asks for is one this file has: heard in the middle, counted for no event, and gone when the run starts', () => {
  const { cues } = JSON.parse(readFileSync(new URL('../cutscenes/opening.json', import.meta.url), 'utf8'))
  const names = new Set(cues.map((cue) => cue.sound).filter(Boolean))
  assert.ok(names.size)
  const sound = createSound(fakeContext())
  for (const name of names) {
    const { made, seconds } = sounded(sound, { name: 'scene-sound', sound: name }, 0)
    assert.ok(made.length > 0 && seconds > 0 && seconds < 2, name)
  }
  assert.deepEqual(sound.counts, UNHEARD)
  const { sources } = sound.context
  sound.on({ name: 'run-started' }, 0.01)
  assert.ok(sources.filter((one) => one.startedAt < 0.01).every((one) => one.stopsAt < 0.1), 'a skip leaves none of them behind')
})

test('no random number at play time: the noise is filled once from a fixed seed, and a burst of events cannot pile up voices', () => {
  const [a, b] = [fakeContext(), fakeContext()]
  const sound = createSound(a)
  createSound(b)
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
  assert.ok(sound.voices <= MAX_VOICES)
  assert.equal(sound.counts['swing-started'], sound.started.air)
  assert.ok(sound.started.air < 200)
})

test('the page layers: silent with no audio context, one context from the first key press, on the title as in a run', () => {
  const byId = Object.fromEntries(layers.map((one) => [one.id, one]))
  assert.deepEqual(layers.map((one) => one.id), ['sound', 'body', 'attack', 'tail', 'fall', 'ambience', 'music', 'steps'])
  const ctx = { state: { ...at(0), phase: 'running', step: 0 }, moment: { phase: 'title' } }
  for (const one of layers) one.enter(ctx)
  byId.sound.gesture(ctx)
  byId.sound.on({ name: 'run-started' }, ctx)
  byId.sound.update(ctx)
  assert.equal(soundStats(), null, 'node has no AudioContext: the layers do nothing and say so')

  let made = 0
  globalThis.AudioContext = function () { made++; return Object.assign(fakeContext(), { state: 'suspended' }) }
  try {
    byId.sound.on(swing(), ctx)
    assert.equal(soundStats(), null, 'no context is made outside a key or pointer press')
    byId.sound.gesture(ctx)
    byId.sound.update(ctx)
    const { state, started, notes, voices } = soundStats()
    assert.equal(state, 'running')
    assert.deepEqual(started, { ...NONE, wind: 1 }, 'the wind plays on the title')
    assert.ok(notes > 0, 'and so does the music')
    byId.sound.gesture(ctx)
    byId.sound.update(ctx)
    assert.deepEqual([made, soundStats().voices, soundStats().notes], [1, voices, notes], 'a second key makes no second context and doubles nothing')

    // Each layer's switch is its enter and exit.
    byId.sound.on(hit('husk', 0), ctx)
    byId.attack.exit(ctx)
    byId.sound.on(hit('husk', 0), ctx)
    assert.deepEqual(soundStats().started, { ...NONE, wind: 1, body: 2, attack: 1, tail: 2, fall: 2 })
    byId.attack.enter(ctx)
    const all = soundStats().voices
    byId.music.exit(ctx)
    const quiet = soundStats().voices
    byId.ambience.exit(ctx)
    assert.ok(quiet < all)
    assert.equal(soundStats().voices, 7, 'the music and the wind stopped, the contacts sound on')
    byId.ambience.enter(ctx)
    byId.music.enter(ctx)
    byId.sound.update(ctx)
    assert.ok(soundStats().started.wind === 2 && soundStats().notes > notes, 'switched on again, both start at once')
    byId.sound.exit(ctx)
    assert.equal(soundStats().voices, 0, 'the sound switched off stops every voice')
    byId.sound.on({ name: 'run-started' }, ctx)
  } finally {
    delete globalThis.AudioContext
    for (const one of [...layers].reverse()) one.exit(ctx)
  }
})

// ---- The pause and the levels on a page: the sound layers behind the real switches of stages.js.

let pages = 0
// A page of its own, with one more copy of audio.js: that module holds one sound for the page it is loaded in.
async function onPage(check) {
  const { layers, setLevels } = await import(`../src/audio.js?page=${++pages}`)
  const contexts = []
  let turned = null
  globalThis.AudioContext = function () { contexts.push(fakeContext()); return contexts.at(-1) } // running from the start: it is made inside a key press
  globalThis.document = { hidden: false, addEventListener(name, listener) { assert.equal(name, 'visibilitychange'); turned = listener } }
  const ctx = { state: { ...at(0), phase: 'running', step: 9 }, moment: { phase: 'running' } }
  const stages = createStages(ctx, { stage: 2, stageList: [{ number: 1, name: 'no sound', layers: [] }, { number: 2, name: 'sound', layers }] })
  try {
    await check({
      stages, setLevels, contexts,
      get heard() { return contexts.length > 0 && contexts[0].state === 'running' },
      show(visible) { document.hidden = !visible; turned() },
    })
  } finally {
    stages.setStage(1)
    delete globalThis.AudioContext
    delete globalThis.document
  }
}

test('a pause holds the audio clock until the game goes on: no key wakes it, and neither does a tab that comes back', () => onPage((page) => {
  page.stages.gesture()
  assert.equal(page.heard, true)
  page.show(false)
  assert.equal(page.heard, false, 'a hidden tab is silent')
  page.show(true)
  assert.equal(page.heard, true, 'and a game that is not paused sounds again when it comes back')

  page.stages.pause(true)
  assert.equal(page.heard, false)
  page.stages.gesture()
  assert.equal(page.heard, false, 'a key in the menu')
  page.show(false)
  page.show(true)
  assert.equal(page.heard, false, 'a tab that comes back while paused')
  page.stages.pause(false)
  assert.equal(page.heard, true)
  assert.equal(page.contexts.length, 1)
}))

test('the levels set before the first key wait for the sound, and one slider leaves the other where it is', () => onPage(({ stages, setLevels, contexts }) => {
  setLevels({ music: 0.5, effects: 0.6 })
  stages.gesture()
  const [context] = contexts
  const ofEffects = () => {
    const before = context.sources.length
    stages.emit(hit('husk', 0))
    return levelsOn(waysOut(context.sources[before], context.destination)[0])[0]
  }
  assert.equal(ofEffects(), 0.6 ** 2)
  setLevels({ music: 0.1 })
  assert.equal(ofEffects(), 0.6 ** 2)
  setLevels({ effects: 0.2 })
  assert.equal(ofEffects(), 0.2 ** 2)
}))

// stages.js tells the pause to the layers that are entered, and the sound that is off is not one of them.
test('the sound switched off in the pause menu and on again in the run is heard', () => onPage((page) => {
  page.stages.gesture()
  page.stages.pause(true)
  page.stages.setLayer('sound', false)
  page.stages.pause(false)
  page.stages.setLayer('sound', true)
  page.stages.gesture()
  assert.equal(page.heard, true)
}))

test('the sound switched on in the pause menu stays silent until the game goes on', () => onPage((page) => {
  page.stages.gesture()
  page.stages.setLayer('sound', false)
  page.stages.pause(true)
  page.stages.setLayer('sound', true)
  page.stages.gesture()
  assert.equal(page.heard, false)
}))
