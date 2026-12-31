import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { againstPlan, checkScene, compareStates, fitVoices, stillsOf, wavSeconds } from '../../plugins/cutscenes/scripts/scene-check.mjs'

const script = fileURLToPath(new URL('../../plugins/cutscenes/scripts/scene-check.mjs', import.meta.url))
const formatPage = fileURLToPath(new URL('../../plugins/cutscenes/skills/cutscene-contract/references/scene-file.md', import.meta.url))

// The example of the format page is the fixture: what the page shows is what the script accepts.
const example = () => JSON.parse(/```json\n([\s\S]*?)```/.exec(readFileSync(formatPage, 'utf8'))[1])
const sounds = { 'voice/drawbridge-01.wav': 1.9 }
const after = (change, options = { sounds }) => { const scene = example(); change(scene); return checkScene(scene, options) }
const has = (list, pattern) => assert.ok(list.some((one) => pattern.test(one)), `${pattern} not in ${JSON.stringify(list, null, 1)}`)
const wav = (seconds, rate = 8000) => {
  const data = Buffer.alloc(Math.round(seconds * rate))
  const head = Buffer.alloc(44)
  head.write('RIFF', 0, 'latin1'); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8, 'latin1')
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate, 28); head.writeUInt16LE(1, 32); head.writeUInt16LE(8, 34)
  head.write('data', 36, 'latin1'); head.writeUInt32LE(data.length, 40)
  return Buffer.concat([head, data])
}

test('the example of the format page has no error and no note', () => {
  const { errors, notes, summary } = checkScene(example(), { sounds })
  assert.deepEqual(errors, [])
  assert.deepEqual(notes, [])
  assert.equal(summary, 'drawbridge: 7 s, 3 shots (2.5, 2, 2.5 s), 1 line, 4 cues')
})

test('time without a camera is an error at the start, between two shots and at the end', () => {
  has(after((s) => { s.shots[0].start = 0.4; s.shots[0].seconds = 2.1 }).errors, /no camera from 0 to 0.4 s, before chain/)
  has(after((s) => { s.shots[1].start = 2.7; s.shots[1].seconds = 1.8 }).errors, /no camera from 2.5 to 2.7 s, before guard/)
  has(after((s) => { s.shots[2].seconds = 2 }).errors, /no camera from 6.5 to 7 s, at the end/)
  has(after((s) => { s.shots = [] }).errors, /no shot/)
})

test('shots may overlap by the length of a blend and no further', () => {
  has(after((s) => { s.shots[1].start = 2; s.shots[1].seconds = 2.5 }).errors, /chain and guard overlap from 2 to 2.5 s/)
  assert.deepEqual(after((s) => { Object.assign(s.shots[1], { start: 2, seconds: 2.5, blend: 0.5 }) }).errors, [])
  has(after((s) => { Object.assign(s.shots[1], { start: 1.8, seconds: 2.7, blend: 0.5 }) }).errors, /overlap/)
  has(after((s) => { Object.assign(s.shots[1], { start: 2, seconds: 2.5, blend: 3 }) }).errors, /"blend" has to be a time no longer than the shot/)
  has(after((s) => { s.shots = [{ id: 'wide', start: 0, seconds: 7, subject: 'chain' }, { id: 'in', start: 1, seconds: 1, subject: 'guard' }, { id: 'late', start: 5, seconds: 2, subject: 'bridge' }] }).errors, /wide and late overlap from 5 to 7 s/)
})

test('times rounded to milliseconds at any common frame rate are no gap and no overlap, a missing frame is', () => {
  const ms = (v) => Math.round(v * 1000) / 1000
  for (const fps of [24, 25, 30, 60, 120]) {
    const cuts = [0, 40, 73, 121, 187, 240]
    const shots = cuts.slice(1).map((to, i) => ({ id: `s${i}`, start: ms(cuts[i] / fps), seconds: ms((to - cuts[i]) / fps), subject: 'chain' }))
    const scene = (list) => ({ ...example(), seconds: ms(240 / fps), shots: list, lines: [], cues: [] })
    assert.deepEqual(checkScene(scene(shots)).errors, [], `${fps} frames a second`)
    has(checkScene(scene(shots.map((shot, i) => (i === 2 ? { ...shot, seconds: ms(shot.seconds - 1 / fps) } : shot)))).errors, /no camera from/)
  }
})

test('a camera that cannot be read is an error', () => {
  for (const [key, value] of [['eye', '4,1,3'], ['aim', [0, null, 0]], ['eyeEnd', [1, 2]], ['fov', 400], ['blend', '0.5'], ['with', 'guard']]) has(after((s) => { s.shots[1][key] = value }).errors, new RegExp(`guard: "${key}" has to be`))
})

test('what runs past the end is an error for a shot and a line, a note for a cue', () => {
  has(after((s) => { s.shots[2].seconds = 3 }).errors, /bridge runs to 7.5 s, and the scene ends at 7 s/)
  has(after((s) => { s.lines[0].seconds = 6 }).errors, /drawbridge-01 runs to/)
  const { errors, notes } = after((s) => { s.cues[3].seconds = 5 })
  assert.deepEqual(errors, [])
  has(notes, /past the end/)
})

test('a name that is not in the cast, or that the project does not have, is an error', () => {
  has(after((s) => { s.shots[0].subject = 'chane' }).errors, /chain: "chane" is not in "cast"/)
  has(after((s) => { s.shots[0].with = ['ghost'] }).errors, /"ghost"/)
  has(after((s) => { s.lines[0].speaker = 'gaurd' }).errors, /"gaurd"/)
  has(after((s) => { s.cues[0].who = 'nobody' }).errors, /"nobody"/)
  const names = ['chain', 'guard', 'bridge', 'Chain_Turn', 'Walk', 'Guard_Shout', 'Bridge_Lower', 'bridge-slam']
  assert.deepEqual(after(() => {}, { sounds, names }).errors, [])
  has(after(() => {}, { sounds, names: names.filter((n) => n !== 'Guard_Shout') }).errors, /the project has no "Guard_Shout"/)
  has(after(() => {}, { sounds, names: names.filter((n) => n !== 'guard') }).errors, /cast: the project has no "guard"/)
  const radio = after((s) => { s.cast.push('radio'); s.lines.push({ id: 'two', start: 5, seconds: 1, speaker: 'radio', text: 'Now!' }) }, { sounds, names })
  assert.deepEqual([radio.errors, radio.notes], [[], []], 'a voice needs no model')
})

test('a voice longer than its line, an empty one, a missing file and an unknown length are told apart', () => {
  has(after(() => {}, { sounds: { 'voice/drawbridge-01.wav': 2.4 } }).errors, /the voice lasts 2.4 s and the line 2 s/)
  has(after(() => {}, { sounds: {} }).errors, /there is no file voice\/drawbridge-01.wav/)
  has(after((s) => { s.lines[0].audio = 'constructor' }).errors, /there is no file constructor/)
  has(after(() => {}, { sounds: { 'voice/drawbridge-01.wav': 0 } }).errors, /holds no sound/)
  const unknown = after(() => {}, { sounds: { 'voice/drawbridge-01.wav': null } })
  assert.deepEqual(unknown.errors, [])
  has(unknown.notes, /was not read/)
})

test('a lasting change that finish forgets or contradicts is an error; the last cue decides', () => {
  has(after((s) => { delete s.finish['bridge.down'] }).errors, /leaves bridge.down = true and "finish" does not set it: a player who skips never gets it/)
  has(after((s) => { s.finish['bridge.down'] = false }).errors, /"finish" sets false/)
  has(after((s) => { delete s.finish }).errors, /"finish" is missing/)
  assert.deepEqual(after((s) => { s.cues[0].leaves = { 'bridge.down': false } }).errors, [], 'an earlier cue may leave another value')
  has(after((s) => { s.cues[3].leaves = {}; s.finish = {} }).notes, /"finish" is empty/)
})

test('an object and its dotted name are the same change, and a tie between two cues is said', () => {
  const two = (finish) => after((s) => { s.cues[0].leaves = { door: { open: true } }; s.cues[1].leaves = { door: { locked: false } }; s.finish = { 'bridge.down': true, ...finish } }).errors
  assert.match(two({ door: 'shut' }).join(), /door is given a value, and so is its part door.open/)
  assert.match(two({ door: { open: true, locked: false }, 'door.open': false }).join(), /gives one name twice/)
  has(two({ door: { locked: false } }), /leaves door.open = true and "finish" does not set it/)
  assert.deepEqual(two({ door: { open: true, locked: false } }), [])
  assert.deepEqual(two({ 'door.open': true, 'door.locked': false }), [])
  const tie = after((s) => { s.cues = [{ id: 'opens', start: 1.1, seconds: 2.2, leaves: { door: 'open' } }, { id: 'shuts', start: 3, seconds: 0.3, leaves: { door: 'shut' } }]; s.finish = { door: 'shut' } })
  assert.deepEqual(tie.errors, [], '1.1 + 2.2 is not later than 3 + 0.3')
  has(tie.notes, /opens and shuts end together/)
  const frames = after((s) => { s.cues = [{ id: 'opens', start: 0.042, seconds: 1.042, leaves: { door: 'open' } }, { id: 'shuts', start: 0.083, seconds: 1, leaves: { door: 'shut' } }]; s.finish = { door: 'shut' } })
  assert.deepEqual(frames.errors, [], 'both end on frame 26 of 24 a second, rounded to 1.084 and 1.083')
})

test('subtitle limits are notes, never errors', () => {
  const long = after((s) => { s.lines[0].text = 'Lower the bridge now, before every one of them is over the wall and in the yard' })
  assert.deepEqual(long.errors, [])
  has(long.notes, /a row of \d+ characters/)
  has(long.notes, /characters a second/)
  has(after((s) => { s.lines[0].text = 'One\ntwo\nthree' }).notes, /3 rows/)
  assert.deepEqual(after((s) => { delete s.lines[0].speaker }).notes, [], 'a narrator alone needs no name')
  has(after((s) => { s.lines.push({ id: 'two', start: 5, seconds: 1, text: 'Now!' }) }).notes, /two: no "speaker"/)
  assert.deepEqual(after((s) => { s.lines[0].text = `${'x'.repeat(38)}e\u0301\r\n`; s.lines[0].seconds = 2.3 }).notes, [], 'a row is counted as it is read')
})

test('two lines at once: an error for one voice, a note for two', () => {
  const second = (speaker) => (s) => { s.lines.push({ id: 'two', start: 3.5, seconds: 1, speaker, text: 'Now!' }) }
  has(after(second('guard')).errors, /one voice speaks both/)
  for (const speaker of ['bridge', undefined]) {
    const two = after((s) => { second(speaker)(s); if (!speaker) delete s.lines[0].speaker })
    assert.deepEqual(two.errors, [])
    has(two.notes, /on at the same time/)
  }
})

test('a small turn between two shots of one subject is a note', () => {
  const near = (s) => { s.shots[1].subject = 'chain'; Object.assign(s.shots[1], { eye: [4.2, 1.6, 2.4], aim: [0, 1.2, 0] }) }
  const { errors, notes } = after(near)
  assert.deepEqual(errors, [])
  has(notes, /can read as a jump/)
  const closer = after((s) => { near(s); s.shots[1].eye = [2, 1.6, 1.1] })
  assert.deepEqual(closer.notes, [], 'a clear change of size is a cut')
})

test('a misspelt field, a missing field and a broken entry are said, not passed over', () => {
  has(after((s) => { s.cues[0].leave = {} }).notes, /"leave" is no field/)
  for (const key of ['id', 'tells', 'form', 'plays', 'skip', 'seconds', 'cast']) has(after((s) => { delete s[key] }).errors, new RegExp(`"${key}" is missing`))
  has(after((s) => { s.shots[1].start = '2.5' }).errors, /guard: "start" and "seconds" have to be numbers/)
  has(after((s) => { s.lines[0].seconds = 0 }).errors, /"seconds" above 0/)
  has(after((s) => { s.cues[0].start = -1 }).errors, /numbers from 0 up$/)
  has(after((s) => { s.cues[0].clip = 5 }).errors, /"clip" has to be a name/)
  has(after((s) => { s.cues[0].start = 30 }).errors, /it never plays/)
  has(after((s) => { delete s.shots[0].id }).errors, /shots\[0\] has no "id"/)
  has(after((s) => { s.cues[0].id = 'guard' }).errors, /used twice/)
  has(after((s) => { s.shots = {} }).errors, /"shots" is not a list/)
  for (const value of [null, [], 'x', 3]) assert.equal(checkScene(value).errors.length, 1)
})

test('the length of a WAV file comes from its header, and other bytes give null', () => {
  assert.equal(wavSeconds(wav(1.5)), 1.5)
  const streamed = wav(1); streamed.writeUInt32LE(0xffffffff, 40)
  assert.equal(wavSeconds(streamed), 1, 'a size nobody filled in: what is in the file counts')
  const compressed = wav(1); compressed.writeUInt16LE(17, 20)
  assert.equal(wavSeconds(compressed), null, 'a compressed file has no exact length by its byte rate')
  for (const bytes of [Buffer.alloc(0), Buffer.from('OggS and more bytes'), wav(1).subarray(0, 30)]) assert.equal(wavSeconds(bytes), null)
})

test('two states are the same, or the difference is named by its path', () => {
  const watched = { door: { open: true }, seen: ['opening'], clock: { now: 7 } }
  assert.deepEqual(compareStates(watched, structuredClone(watched)), [])
  assert.deepEqual(compareStates(watched, { ...watched, door: { open: false } }), [['door.open', true, false]])
  assert.deepEqual(compareStates(watched, { ...watched, clock: { now: 1 } }, ['clock']), [])
  assert.equal(compareStates(watched, { ...watched, clock: { now: 1 } }, ['clo']).length, 1, 'a path is a whole name')
  assert.deepEqual(compareStates(watched, { ...watched, seen: [] }), [['seen.0', 'opening', undefined]])
})

test('a state is held against what the plan promises', () => {
  const finish = { 'bridge.down': true, chain: { place: [600, 200, 250] } }
  const state = { rules: { bridge: { down: true } }, actors: { chain: { place: [600, 200, 250] } } }
  const broken = (dump, ignore) => againstPlan(finish, dump, ignore).broken
  assert.deepEqual(againstPlan(finish, state), { checked: 2, broken: [] })
  assert.deepEqual(broken({ ...state, rules: { bridge: { down: false } } }), [['rules.bridge.down', true, false]])
  assert.deepEqual(broken({ rules: { drawbridge: { down: true } }, actors: state.actors }), [['bridge.down', true, undefined]], 'a name that only ends alike is another one')
  assert.deepEqual(againstPlan(finish, { actors: state.actors }, ['bridge']), { checked: 1, broken: [] })
  assert.deepEqual(againstPlan(finish, { ...state, rules: { bridge: { down: false } } }, ['rules.bridge.down']), { checked: 1, broken: [] }, 'the path that is printed can be ignored')
  assert.deepEqual(broken({ ...state, bridge: { down: true }, rules: { bridge: { down: false } } }), [], 'the exact name counts, not a second place')
  const single = againstPlan({ place: [1.6, 0, 2.4], height: 3.3 }, { place: [1.6, 0, 2.4].map(Math.fround), height: Math.fround(3.3) })
  assert.deepEqual(single.broken, [], '32-bit numbers of an engine')
  assert.equal(againstPlan({ height: 3.3 }, { height: 3.31 }).broken.length, 1)
})

test('the stills of a scene: both sides of each cut, what each has to show, and the first second of play', () => {
  const scene = example()
  const stills = stillsOf(scene, 30)
  assert.deepEqual(stills.map((still) => still.at), [0.017, 1.25, 2.483, 2.517, 3.483, 4.483, 4.517, 5.75, 6.983, 7.017, 7.517, 8.017])
  assert.deepEqual(stills[4], { file: 'drawbridge-02-guard-middle.png', at: 3.483, shows: ['guard', 'chain'], text: ['guard: Bridge is coming down!\nMind your feet!'], clips: { chain: 'Chain_Turn', guard: 'Guard_Shout' } })
  assert.deepEqual(stills.at(-1), { file: 'drawbridge-04-play-second.png', at: 8.017, shows: [], text: [], clips: {} })
  assert.equal(new Set(stills.map((still) => still.file)).size, stills.length)
})

test('the stills of a blend show both, and a shot of one frame gives one still', () => {
  const scene = example()
  Object.assign(scene.shots[1], { start: 2, seconds: 2.5, blend: 0.5 })
  const blended = stillsOf(scene, 60).filter((still) => /chain-last|guard/.test(still.file))
  assert.deepEqual(blended.map((still) => [still.file.split('-').at(-1), still.at]), [['last.png', 1.992], ['blend.png', 2.258], ['first.png', 2.508], ['middle.png', 3.492], ['last.png', 4.492]])
  assert.deepEqual(blended[1].shows, ['guard', 'chain'])
  const flash = { id: 'a/b', seconds: 1 / 30, shots: [{ id: 'x', start: 0, seconds: 1 / 30, subject: 'door' }] }
  assert.deepEqual(stillsOf(flash, 30).filter((still) => still.shows.length).map((still) => still.file), ['a_b-01-x-first.png'])
})

test('a still lies in its own shot, and every shot has one, at any length and frame rate', () => {
  const ms = (v) => Math.round(v * 1000) / 1000
  for (const fps of [24, 30, 60]) for (const frames of [1, 2, 3, 7]) for (let from = 1; from < 120; from++) {
    const cuts = [0, from, from + frames, from + frames + 40].map((frame) => ms(frame / fps))
    const shots = ['a', 'b', 'c'].map((id, i) => ({ id, start: cuts[i], seconds: ms(cuts[i + 1] - cuts[i]), subject: id }))
    const stills = stillsOf({ id: 's', seconds: cuts[3], shots }, fps).filter((still) => still.shows.length)
    for (const { at, shows, file } of stills) assert.equal(shots.findLast((shot) => shot.start <= at).id, shows[0], `${file} at ${at}, ${fps} a second`)
    assert.equal(stills.filter((still) => still.shows[0] === 'b').length, Math.min(3, frames), `${frames} frames from ${from}, ${fps} a second`)
  }
})

test('measured voices are written into the file and nothing else moves', () => {
  const text = `\uFEFF{ "lines": [\r\n  { "id": "a", "start": 1, "seconds": 2, "text": "She said \\"seconds\\": 9 }", "audio": "a.wav" },\r\n\t{"id":"b","start":4.5,"text":"[no]","audio":"b.wav"},\r\n  { "id": "c", "start": 7, "seconds": 1, "text": "silent" },\r\n  { "id": "d", "start": 9, "seconds": 1.5, "text": "same", "audio": "d.wav" }\r\n], "seconds": 12 }\n`
  const { text: fitted, rows } = fitVoices(text, { 'a.wav': 2.4079166, 'b.wav': 0.551, 'd.wav': 1.5 })
  assert.equal(fitted, text.replace('"seconds": 2,', '"seconds": 2.408,').replace('"start":4.5,', '"start":4.5, "seconds": 0.551,'))
  assert.deepEqual(rows.map((row) => row.seconds), [2.408, 0.551, undefined, 1.5])
  assert.match(rows[2].open, /estimate/)
  for (const [sound, why] of [[undefined, /no file/], [null, /not read/], [0, /no sound/]]) {
    const left = fitVoices(text, { 'a.wav': sound, 'b.wav': sound, 'd.wav': sound })
    assert.equal(left.text, text)
    assert.match(left.rows[0].problem, why)
  }
})

test('the command line: exit codes, a linked folder, and no silent pass', () => {
  const dir = mkdtempSync(join(tmpdir(), 'scene-check-'))
  const file = (name, value) => { writeFileSync(join(dir, name), typeof value === 'string' ? value : JSON.stringify(value)); return name }
  const go = (...args) => { const r = spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' }); return { code: r.status, text: r.stdout + r.stderr } }
  try {
    const scene = example()
    scene.lines[0].audio = 'line.wav'
    writeFileSync(join(dir, 'line.wav'), wav(1.9))
    const good = go(file('good.json', scene))
    assert.equal(good.code, 0, good.text)
    assert.match(good.text, /no error in the file/)
    assert.match(good.text, /A person decides/)
    writeFileSync(join(dir, 'line.wav'), wav(2.6))
    assert.equal(go('good.json').code, 1, 'the sound file itself is read')
    assert.equal(go('good.json', '--names', file('names.json', ['chain'])).code, 1)
    assert.equal(go(file('broken.json', '{')).code, 1)
    for (const args of [[], ['nowhere.json'], ['good.json', '--fast'], ['good.json', '--names'], ['compare', 'good.json']]) assert.equal(go(...args).code, 2, args.join(' '))

    file('watched.json', { door: true, clock: 7 })
    assert.equal(go('compare', 'watched.json', file('same.json', { door: true, clock: 7 })).code, 0)
    const other = go('compare', 'watched.json', 'same.json', file('other.json', { door: false, clock: 1 }))
    assert.equal(other.code, 1)
    assert.match(other.text, /other.json: not the same as watched.json, differences: 2/)
    assert.match(other.text, /door: watched true, left early false/)
    assert.equal(go('compare', 'watched.json', file('late.json', { door: true, clock: 1 }), '--ignore', 'clock').code, 0)
    const plan = file('plan.json', { ...scene, finish: { door: true } })
    assert.equal(go('compare', 'watched.json', 'same.json', '--plan', plan).code, 0)
    const wrong = go('compare', file('shut.json', { door: false }), 'shut.json', '--plan', plan)
    assert.equal(wrong.code, 1, 'a finish() that is wrong every time is not the same as a right one')
    assert.match(wrong.text, /door: the plan says true, the dump false/)
    assert.match(go('compare', file('other-name.json', { gate: true }), 'other-name.json', '--plan', plan).text, /holds no such name/)
    assert.equal(go('compare', 'watched.json', 'same.json', '--plan', file('no-finish.json', {})).code, 1)
    assert.equal(go('compare', 'watched.json', 'same.json', '--plan').code, 2)
    assert.match(go('compare', 'watched.json', 'same.json', '--plan', plan, '--ignore', 'door').text, /every name of "finish"/)
    assert.equal(go('compare', file('empty.json', {}), 'empty.json').code, 1, 'two empty dumps prove nothing')
    assert.match(go('compare', 'watched.json', 'other.json', '--ignore', 'door,clock').text, /nothing can be compared/)
    assert.equal(go('compare', file('mark.json', `\uFEFF${JSON.stringify({ door: true, clock: 7 })}`), 'same.json').code, 0, 'a byte order mark is no fault')
    scene.lines[0].audio = '.'
    assert.match(go(file('folder.json', scene)).text, /there is no file \./)

    const stills = go('stills', 'good.json', '--fps', '30')
    assert.equal(stills.code, 0, stills.text)
    assert.equal(JSON.parse(stills.text).length, 12)
    assert.equal(go('stills', file('no-voice-yet.json', { ...scene, lines: [{ ...scene.lines[0], audio: 'later.wav' }] })).code, 0, 'pictures do not wait for a voice')
    assert.equal(go('stills', file('gap.json', { ...scene, shots: scene.shots.slice(1) })).code, 1)
    for (const args of [['stills', 'good.json', '--fps', 'x'], ['stills', 'good.json', 'good.json'], ['stills'], ['voices'], ['voices', 'good.json', '--fps', '30'], ['good.json', '--write']]) assert.equal(go(...args).code, 2, args.join(' '))

    writeFileSync(join(dir, 'line.wav'), wav(1.25))
    scene.lines[0].audio = 'line.wav'
    const before = readFileSync(join(dir, file('spoken.json', JSON.stringify(scene, null, 2))), 'utf8')
    assert.match(go('voices', 'spoken.json').text, /1.25 s, the file said 2[\s\S]*nothing was written/)
    assert.equal(readFileSync(join(dir, 'spoken.json'), 'utf8'), before)
    assert.equal(go('voices', 'spoken.json', '--write').code, 0)
    assert.equal(JSON.parse(readFileSync(join(dir, 'spoken.json'), 'utf8')).lines[0].seconds, 1.25)
    const talk = { ...scene, lines: [{ ...scene.lines[0], start: 2, seconds: 1, speaker: 'guard' }, { id: 'answer', start: 3, seconds: 1, speaker: 'chain', text: 'No.' }] }
    const over = go('voices', file('talk.json', talk), '--write')
    assert.equal(over.code, 0)
    assert.match(over.text, /note with these lengths: drawbridge-01 and answer are on at the same time/)
    writeFileSync(join(dir, 'old.json'), Buffer.from('{ "id": "t\u00fcr" }', 'latin1'))
    assert.match(go('voices', 'old.json', '--write').text, /not UTF-8/)
    assert.equal(readFileSync(join(dir, 'old.json')).length, 15, 'a file in another encoding stays as it is')
    writeFileSync(join(dir, 'line.wav'), wav(9))
    const tooLong = go('voices', 'spoken.json', '--write')
    assert.equal(tooLong.code, 1)
    assert.match(tooLong.text, /drawbridge-01 runs to 11.6 s, and the scene ends at 7 s/)

    const long = go('compare', file('long.json', { save: `${'x'.repeat(200)}awake` }), file('long2.json', { save: `${'x'.repeat(200)}asleep` })).text
    assert.match(long, /xawake"/)
    assert.match(long, /xasleep"/)
    symlinkSync(join(script, '..'), join(dir, 'linked'))
    const linked = spawnSync(process.execPath, [join(dir, 'linked', 'scene-check.mjs')], { encoding: 'utf8' })
    assert.equal(linked.status, 2)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
