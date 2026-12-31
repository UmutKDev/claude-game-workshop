#!/usr/bin/env node
// Reads a cutscene's scene file and reports what breaks a scene as software: time without a camera,
// shots that overlap, names nobody declared, a voice longer than its line, and a lasting change that
// a skip would lose. `compare` holds the game's state after a skip against the state after watching, and with
// --plan also against what the plan's "finish" promises. `stills` lists the pictures a review needs and what each has to
// show. `voices` measures the recorded lines and writes their lengths into the file.
// The format is described in skills/cutscene-contract/references/scene-file.md.
import { readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const USAGE = `usage: node scene-check.mjs <scene.json>... [--names <names.json>]
       node scene-check.mjs compare <watched.json> <left early.json>... [--plan <scene.json>] [--ignore <path,path>]
       node scene-check.mjs stills <scene.json> [--fps <frames a second, 60>]
       node scene-check.mjs voices <scene.json>... [--write]
Run it from the project folder: sound files are looked up from there.`
const SLACK = 0.002 // seconds: a start and a length rounded to milliseconds are no gap, and a frame at 240 a second is longer
const ROW = 40 // characters of a subtitle row, and
const ROWS = 2 // rows at a time: Xbox Accessibility Guideline 104
const SPEED = 20 // characters a second that viewers were measured to follow (doi 10.1371/journal.pone.0199331)
const TURN = 30 // degrees, and
const SIZE = 1.5 // times the size: below both, two shots of one subject can read as a jump
const FIELDS = {
  scene: ['id', 'tells', 'form', 'plays', 'skip', 'seconds', 'cast', 'shots', 'lines', 'cues', 'finish'],
  shots: ['id', 'start', 'seconds', 'subject', 'with', 'blend', 'eye', 'aim', 'eyeEnd', 'aimEnd', 'fov', 'note'],
  lines: ['id', 'start', 'seconds', 'speaker', 'text', 'audio', 'note'],
  cues: ['id', 'start', 'seconds', 'who', 'clip', 'sound', 'from', 'to', 'leaves', 'note'],
}
const NEEDED = {
  id: 'the name of the scene',
  tells: 'what the player knows after it that play does not show',
  form: 'its form, and why no cheaper one carries it',
  plays: 'when it plays, and whether it plays again on a retry',
  skip: 'how the player leaves it',
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const isText = (v) => typeof v === 'string' && v.trim() !== ''
const isTime = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0
const isPoint = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)
const round = (v) => Math.round(v * 1000) / 1000
const show = (v) => JSON.stringify(v)
// Two values side by side, cut to the part where they begin to differ.
function sideBySide(a, b) {
  const texts = [a, b].map((v) => show(v) ?? 'not there')
  let at = 0
  while (at < texts[0].length && texts[0][at] === texts[1][at]) at++
  const from = at > 60 ? at - 20 : 0
  return texts.map((text) => `${from ? '...' : ''}${text.slice(from, from + 80)}${text.length > from + 80 ? '...' : ''}`)
}
const same = (a, b) => differences(a, b).length === 0
const own = (object, key) => (Object.hasOwn(object, key) ? object[key] : undefined)
const letters = new Intl.Segmenter() // what a reader counts as one character
// { door: { open: true } } and { 'door.open': true } say the same. A list stays one value.
const flat = (object, path = '') => Object.entries(object).flatMap(([key, value]) => (isObject(value) && Object.keys(value).length ? flat(value, `${path}${key}.`) : [[path + key, value]]))

// Every place where two JSON values differ, as [path, a, b].
export function differences(a, b, path = '') {
  const both = (isObject(a) && isObject(b)) || (Array.isArray(a) && Array.isArray(b))
  if (!both) return a === b ? [] : [[path, a, b]]
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((key) => differences(own(a, key), own(b, key), path ? `${path}.${key}` : key))
}

// Seconds of a WAV file, or null when the bytes are not one or are compressed, where a byte rate gives no exact length.
export function wavSeconds(bytes) {
  const word = (at) => bytes.toString('latin1', at, at + 4)
  if (word(0) !== 'RIFF' || word(8) !== 'WAVE') return null
  let rate = 0
  for (let at = 12; at + 8 <= bytes.length;) {
    const size = bytes.readUInt32LE(at + 4)
    if (word(at) === 'fmt ' && at + 20 <= bytes.length) rate = [1, 3, 6, 7, 0xfffe].includes(bytes.readUInt16LE(at + 8)) ? bytes.readUInt32LE(at + 16) : 0
    if (word(at) === 'data') return rate ? Math.min(size, bytes.length - at - 8) / rate : null
    at += 8 + size + (size % 2)
  }
  return null
}

// The angle between two views and the change of the subject's size across the cut, or null.
function acrossCut(a, b) {
  const [eyeA, aimA] = [a.eyeEnd ?? a.eye, a.aimEnd ?? a.aim]
  if (![eyeA, aimA, b.eye, b.aim].every(isPoint)) return null
  const view = (eye, aim) => aim.map((v, i) => v - eye[i])
  const [u, v] = [view(eyeA, aimA), view(b.eye, b.aim)]
  const [lu, lv] = [Math.hypot(...u), Math.hypot(...v)]
  if (!lu || !lv) return null
  const cos = u.reduce((sum, x, i) => sum + x * v[i], 0) / (lu * lv)
  const wide = (shot) => (Number.isFinite(shot.fov) ? Math.tan((shot.fov * Math.PI) / 360) : 1)
  const size = a.fov && b.fov ? (lu * wide(a)) / (lv * wide(b)) : lu / lv
  return { turn: (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI, size: Math.max(size, 1 / size) }
}

// scene: the parsed file. names: what the project really has, or null. sounds: path -> seconds,
// null for a file whose length is not known, undefined for one that does not exist.
export function checkScene(scene, { names = null, sounds = {} } = {}) {
  const errors = []
  const notes = []
  if (!isObject(scene)) return { errors: ['the file holds no scene: a JSON object is expected'], notes, summary: '' }
  const strange = (item, kind, where) => { for (const key of Object.keys(item)) if (!FIELDS[kind].includes(key)) notes.push(`${where}: "${key}" is no field of the format, nothing here reads it`) }
  strange(scene, 'scene', 'scene')
  for (const [key, why] of Object.entries(NEEDED)) if (!isText(scene[key])) errors.push(`"${key}" is missing or no text: ${why}`)
  const whole = scene.seconds
  if (!isTime(whole) || whole === 0) errors.push('"seconds" is missing or no number above 0: the length of the scene')

  // A list of the file, in order of time, without the entries whose times cannot be read.
  const ids = new Set()
  const list = (kind) => {
    if (scene[kind] !== undefined && !Array.isArray(scene[kind])) { errors.push(`"${kind}" is not a list`); return [] }
    return (scene[kind] ?? []).flatMap((item, i) => {
      if (!isObject(item) || !isText(item.id)) { errors.push(`${kind}[${i}] has no "id"`); return [] }
      if (ids.has(item.id)) errors.push(`the id "${item.id}" is used twice`)
      ids.add(item.id)
      strange(item, kind, item.id)
      const seconds = kind === 'cues' ? item.seconds ?? 0 : item.seconds
      if (!isTime(item.start) || !isTime(seconds) || (kind !== 'cues' && seconds === 0)) { errors.push(`${item.id}: "start" and "seconds" have to be numbers from 0 up${kind === 'cues' ? '' : ', and "seconds" above 0'}`); return [] }
      return [{ ...item, seconds, end: item.start + seconds }]
    }).sort((a, b) => a.start - b.start)
  }
  const [shots, lines, cues] = [list('shots'), list('lines'), list('cues')]

  const cast = new Set(Array.isArray(scene.cast) ? scene.cast : [])
  if (!Array.isArray(scene.cast)) errors.push('"cast" is missing or no list: everyone and everything the scene moves, shows or lets speak')
  const inCast = (name, where) => { if (name !== undefined && !cast.has(name)) errors.push(`${where}: ${show(name)} is not in "cast"`) }
  const wrong = (item, key, fits, what) => { if (item[key] !== undefined && !fits(item[key])) errors.push(`${item.id}: "${key}" has to be ${what}`) }
  const inProject = (name, where) => { if (names && name !== undefined && !names.includes(name)) errors.push(`${where}: the project has no ${show(name)}`) }
  // A voice without a body is in "cast" too, and the project has no model of it.
  const bodies = [...shots.flatMap((shot) => [shot.subject, ...(Array.isArray(shot.with) ? shot.with : [])]), ...cues.map((cue) => cue.who)]
  for (const name of cast) if (bodies.includes(name)) inProject(name, 'cast')

  // Exactly one camera at every moment. A blend may overlap by its own length.
  if (!shots.length) errors.push('no shot: the scene has no camera')
  let covered = 0
  let before = null
  for (const shot of shots) {
    if (shot.start > covered + SLACK) errors.push(`no camera from ${round(covered)} to ${round(shot.start)} s, before ${shot.id}`)
    for (const key of ['eye', 'aim', 'eyeEnd', 'aimEnd']) wrong(shot, key, isPoint, 'three numbers')
    wrong(shot, 'fov', (v) => Number.isFinite(v) && v > 0 && v < 180, 'an angle between 0 and 180 degrees')
    wrong(shot, 'blend', (v) => isTime(v) && v <= shot.seconds + SLACK, 'a time no longer than the shot')
    wrong(shot, 'with', Array.isArray, 'a list of names')
    if (before && shot.start < covered - (isTime(shot.blend) ? shot.blend : 0) - SLACK) errors.push(`${before.id} and ${shot.id} overlap from ${round(shot.start)} to ${round(Math.min(covered, shot.end))} s`)
    if (!isText(shot.subject)) errors.push(`${shot.id}: "subject" is missing or no name, so nobody can say what the shot has to show`)
    else inCast(shot.subject, shot.id)
    for (const name of Array.isArray(shot.with) ? shot.with : []) inCast(name, shot.id)
    const cut = before && !shot.blend && before.subject === shot.subject ? acrossCut(before, shot) : null
    if (cut && cut.turn < TURN && cut.size < SIZE) notes.push(`the cut from ${before.id} to ${shot.id} turns the camera by ${Math.round(cut.turn)} degrees and hardly changes the size: it can read as a jump`)
    if (shot.end >= covered) before = shot // a shot inside another one does not end it
    covered = Math.max(covered, shot.end)
  }
  if (shots.length && isTime(whole) && covered < whole - SLACK) errors.push(`no camera from ${round(covered)} to ${round(whole)} s, at the end`)
  for (const item of [...shots, ...lines]) if (isTime(whole) && item.end > whole + SLACK) errors.push(`${item.id} runs to ${round(item.end)} s, and the scene ends at ${round(whole)} s`)

  for (const [i, line] of lines.entries()) {
    if (!isText(line.text)) { errors.push(`${line.id}: no "text"`); continue }
    if (line.speaker !== undefined) inCast(line.speaker, line.id)
    else if (lines.some((other) => other.speaker !== undefined)) notes.push(`${line.id}: no "speaker", and other lines have one; name whoever speaks at each change of speaker`)
    const rows = line.text.trimEnd().split(/\r?\n/).map((row) => [...letters.segment(row)].length)
    if (Math.max(...rows) > ROW) notes.push(`${line.id}: a row of ${Math.max(...rows)} characters; ${ROW} is the recommended limit, break it with \\n`)
    if (rows.length > ROWS) notes.push(`${line.id}: ${rows.length} rows; ${ROWS} at a time are recommended`)
    const speed = rows.reduce((sum, n) => sum + n, 0) / line.seconds
    if (speed > SPEED) notes.push(`${line.id}: ${Math.round(speed)} characters a second; ${SPEED} were measured to be readable`)
    for (const other of lines.slice(i + 1)) {
      if (other.start >= line.end - SLACK) continue
      if (line.speaker !== undefined && other.speaker === line.speaker) errors.push(`${line.id} and ${other.id} are on at the same time, and one voice speaks both`)
      else notes.push(`${line.id} and ${other.id} are on at the same time`)
    }
    if (line.audio === undefined) continue
    const long = own(sounds, line.audio)
    if (long === undefined) errors.push(`${line.id}: there is no file ${line.audio}`)
    else if (long === null) notes.push(`${line.id}: the length of ${line.audio} was not read, only uncompressed WAV files are`)
    else if (long === 0) errors.push(`${line.id}: ${line.audio} holds no sound, or its header says so`)
    else if (long > line.seconds + SLACK) errors.push(`${line.id}: the voice lasts ${round(long)} s and the line ${round(line.seconds)} s`)
  }

  // The timeline shows; "finish" makes it last. What a cue leaves behind and finish does not set is lost by a skip.
  const left = new Map()
  for (const cue of cues) {
    inCast(cue.who, cue.id)
    inProject(cue.clip, cue.id)
    inProject(cue.sound, cue.id)
    for (const key of ['clip', 'sound']) wrong(cue, key, isText, 'a name')
    if (isTime(whole) && cue.start > whole + SLACK) errors.push(`${cue.id} starts at ${round(cue.start)} s, after the end at ${round(whole)} s: it never plays`)
    else if (isTime(whole) && cue.end > whole + SLACK) notes.push(`${cue.id} runs to ${round(cue.end)} s, past the end at ${round(whole)} s: finish has to stop it or let it go on`)
  }
  // Two that end on one frame can differ by their rounding; then the later start decides.
  for (const cue of [...cues].sort((a, b) => (Math.abs(a.end - b.end) <= SLACK ? a.start - b.start : a.end - b.end))) {
    if (cue.leaves !== undefined && !isObject(cue.leaves)) errors.push(`${cue.id}: "leaves" is not an object of name and value`)
    else for (const [key, value] of flat(cue.leaves ?? {})) {
      const earlier = left.get(key)
      if (earlier && cue.end - earlier.at <= SLACK && !same(earlier.value, value)) notes.push(`${earlier.by} and ${cue.id} end together and leave ${key} differently; ${cue.id} is taken as the last`)
      left.set(key, { value, by: cue.id, at: cue.end })
    }
  }
  if (!isObject(scene.finish)) errors.push('"finish" is missing or no object: the state the game is in afterwards, whether the scene was watched or left')
  else {
    if (!Object.keys(scene.finish).length) notes.push('"finish" is empty: the game does not even remember that the scene was seen')
    const given = flat(scene.finish)
    const finish = new Map(given)
    if (finish.size < given.length) errors.push('"finish" gives one name twice, once with a dot and once as an object')
    const keys = [...new Set([...left.keys(), ...finish.keys()])]
    for (const key of keys) for (const part of keys) if (part.startsWith(`${key}.`)) errors.push(`${key} is given a value, and so is its part ${part}: use one form`)
    for (const [key, { value, by }] of left) {
      if (!finish.has(key)) errors.push(`${by} leaves ${key} = ${show(value)} and "finish" does not set it: a player who skips never gets it`)
      else if (!same(finish.get(key), value)) errors.push(`${by} leaves ${key} = ${show(value)}, but "finish" sets ${show(finish.get(key))}: picture and game end differently`)
    }
  }
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
  const summary = `${scene.id ?? '?'}: ${isTime(whole) ? round(whole) : '?'} s, ${count(shots.length, 'shot')} (${shots.map((shot) => round(shot.seconds)).join(', ')} s), ${count(lines.length, 'line')}, ${count(cues.length, 'cue')}`
  return { errors, notes, summary }
}

// watched, left: two dumps of the game's state. ignore: paths that may differ, each with all below it.
const ignored = (path, ignore) => ignore.some((one) => path === one || path.startsWith(`${one}.`))
export const compareStates = (watched, left, ignore = []) => differences(watched, left).filter(([path]) => !ignored(path, ignore))
// Engines keep 32-bit numbers: 1.6 comes back as 1.600000023841858, and that is no fault of finish().
const near = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= Math.max(1e-4, Math.abs(a) * 1e-6)
  : Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((v, i) => near(v, b[i])) : same(a, b))
// Holds a dump against the plan's "finish". A dump may hold a name deeper: "bridge.down" is also found as
// "rules.bridge.down"; where it stands under exactly this name, only that place counts. Without this a finish() that is
// wrong every time counts as the same. checked: how many names were held against it. broken: [name, promised, found].
export function againstPlan(finish, state, ignore = []) {
  const held = flat(state)
  const result = { checked: 0, broken: [] }
  for (const [key, want] of flat(finish)) {
    const exact = held.filter(([path]) => path === key)
    const all = exact.length ? exact : held.filter(([path]) => path.endsWith(`.${key}`))
    const found = all.filter(([path]) => !ignored(path, ignore))
    if (ignored(key, ignore) || (all.length && !found.length)) continue
    result.checked++
    result.broken.push(...(found.length ? found.filter(([, value]) => !near(want, value)).map(([path, value]) => [path, want, value]) : [[key, want, undefined]]))
  }
  return result
}
// How many values of a state the comparison looks at.
const looked = (value, ignore, path = '') => (ignored(path, ignore) ? 0 : value !== null && typeof value === 'object' ? Object.entries(value).reduce((sum, [key, v]) => sum + looked(v, ignore, path ? `${path}.${key}` : key), 0) : 1)

// The pictures a review needs, from the plan alone: first, middle and last frame of each shot, which are also both sides
// of each cut, the middle of a blend, and the first second of play. Every time is the middle of a frame that is drawn, so
// that a start rounded to milliseconds does not land one frame early.
export function stillsOf(scene, fps = 60) {
  const frameOf = (time) => Math.ceil(round(time * fps - 0.5)) // the first frame whose middle is not before this time
  const middle = (frame) => (frame + 0.5) / fps
  const inOrder = (list) => [...(list ?? [])].sort((a, b) => a.start - b.start)
  const [shots, lines, cues] = [scene.shots, scene.lines, scene.cues].map(inOrder)
  const on = (list, at) => list.filter((entry) => entry.start <= at && at < entry.start + (entry.seconds ?? 0))
  const still = (n, name, moment, at, shows) => ({
    file: `${scene.id}-${String(n).padStart(2, '0')}-${name}-${moment}.png`.replace(/[\\/:*?"<>|\s]+/g, '_'), at: round(at), shows,
    text: on(lines, at).map((line) => (line.speaker ? `${line.speaker}: ${line.text}` : line.text)),
    clips: Object.fromEntries(on(cues, at).filter((cue) => cue.who && cue.clip).map((cue) => [cue.who, cue.clip])),
  })
  const pictures = shots.flatMap((shot, i) => {
    const next = shots[i + 1]
    const blend = shot.blend ?? 0
    const until = next?.start ?? Math.min(shot.start + shot.seconds, scene.seconds)
    const [first, last] = [frameOf(shot.start + blend), frameOf(until) - 1]
    const who = [shot.subject, ...(shot.with ?? [])]
    // A shot shorter than a frame is never drawn; its one still shows what is there in its place.
    const frames = last < first ? [['first', (shot.start + until) / 2]] : [['first', middle(first)], ['middle', middle((first + last) >> 1)], ['last', middle(last)]]
    const moments = frames.filter(([, at], j) => !frames.slice(0, j).some(([, before]) => before === at))
    return [...(blend ? [still(i + 1, shot.id, 'blend', middle(frameOf(shot.start + blend / 2)), [...new Set([...who, shots[i - 1]?.subject].filter(Boolean))])] : []), ...moments.map(([name, at]) => still(i + 1, shot.id, name, at, who))]
  })
  const play = [['first', 0], ['half', 0.5], ['second', 1]].map(([name, after]) => ({ ...still(shots.length + 1, 'play', name, middle(frameOf(scene.seconds + after)), []), text: [], clips: {} }))
  return [...pictures, ...play]
}

// Where one value stands in a JSON text, as [from, to]. Writing only there keeps the layout the author gave the file.
function spanOf(text, path) {
  let at = 0
  const skip = () => { while (at < text.length && ' \t\r\n:,\uFEFF'.includes(text[at])) at++ }
  const word = () => {
    const from = at
    if (text[at] === '"') { at++; while (text[at] !== '"') at += text[at] === '\\' ? 2 : 1; at++ } else while (at < text.length && !' \t\r\n:,]}'.includes(text[at])) at++
    return text.slice(from, at)
  }
  const walk = (rest) => {
    skip()
    const from = at
    let found
    if (text[at] === '{' || text[at] === '[') {
      const list = text[at++] === '['
      for (let i = 0; skip(), text[at] !== (list ? ']' : '}'); i++) {
        const key = list ? i : JSON.parse(word())
        const inside = walk(rest?.[0] === key ? rest.slice(1) : null)
        if (rest?.[0] === key) found = inside // a key that stands twice: the last one counts, as in JSON.parse
      }
      at++
    } else word()
    return rest && (rest.length ? found : [from, at])
  }
  return walk(path)
}

// Writes the measured length of each recorded line into the text of a scene file. sounds as in checkScene. Starts, shots
// and everything else stay: whether the picture waits for a longer line or the line is cut is a decision, no arithmetic.
export function fitVoices(text, sounds) {
  const rows = []
  for (const [i, line] of (JSON.parse(text.replace(/^\uFEFF/, '')).lines ?? []).entries()) {
    if (!isText(line?.audio)) { rows.push({ id: line?.id, open: 'no "audio", its time stays an estimate' }); continue }
    const long = own(sounds, line.audio)
    const problem = long === undefined ? `there is no file ${line.audio}` : long === null ? `the length of ${line.audio} was not read, only uncompressed WAV files are` : long === 0 ? `${line.audio} holds no sound` : null
    if (problem) { rows.push({ id: line.id, problem }); continue }
    const seconds = Math.ceil(round(long * 1000)) / 1000
    if (seconds !== line.seconds) {
      const [there, start] = ['seconds', 'start'].map((key) => spanOf(text, ['lines', i, key]))
      const [from, to] = there ?? start ?? []
      if (from === undefined) { rows.push({ id: line.id, problem: 'no "start", so there is no place to write to' }); continue }
      text = `${text.slice(0, from)}${there ? '' : `${text.slice(from, to)}, "seconds": `}${seconds}${text.slice(to)}`
    }
    rows.push({ id: line.id, was: line.seconds, seconds })
  }
  return { text, rows }
}

const soundSeconds = (path) => {
  if (!statSync(path, { throwIfNoEntry: false })?.isFile()) return undefined
  try { return wavSeconds(readFileSync(path)) } catch { return null } // too large, or no right to read it
}
const usage = (message) => Object.assign(new Error(`${message}\n\n${USAGE}`), { exitCode: 2 })
const textOf = (path) => {
  let bytes
  try { bytes = readFileSync(path) } catch { throw usage(`cannot read ${path}`) }
  // Another encoding would be read with replacement characters, and `voices` would write those back over the words.
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes) } catch { throw Object.assign(new Error(`${path} is not UTF-8: save it in that encoding first`), { exitCode: 1 }) }
}
const read = (path) => {
  const text = textOf(path)
  try { return JSON.parse(text.replace(/^\uFEFF/, '')) } catch (error) { throw Object.assign(new Error(`${path} is not valid JSON: ${error.message}`), { exitCode: 1 }) }
}

function main(argv) {
  const MODES = { check: ['--names'], compare: ['--ignore', '--plan'], stills: ['--fps'], voices: ['--write'] }
  const mode = argv[0] !== 'check' && Object.hasOwn(MODES, argv[0] ?? '') ? argv[0] : 'check'
  const comparing = mode === 'compare'
  const files = []
  const given = {}
  for (let i = mode === 'check' ? 0 : 1; i < argv.length; i++) {
    if (argv[i] === '--write' && mode === 'voices') given['--write'] = true
    else if (MODES[mode].includes(argv[i])) { const option = argv[i]; given[option] = argv[++i]; if (!given[option]) throw usage(`${option} needs a value`) }
    else if (argv[i].startsWith('--')) throw usage(`unknown option ${argv[i]}`)
    else files.push(argv[i])
  }
  if (files.length < (comparing ? 2 : 1)) throw usage(comparing ? 'compare needs two dumps of the state' : 'no scene file given')
  let failed = false

  const measured = (scene) => Object.fromEntries((Array.isArray(scene?.lines) ? scene.lines : []).filter((line) => isText(line?.audio)).map((line) => [line.audio, soundSeconds(line.audio)]))

  if (mode === 'stills') {
    if (files.length > 1) throw usage('stills takes one scene file')
    const fps = Number(given['--fps'] ?? 60)
    if (!(fps > 0 && fps <= 1000)) throw usage(`--fps has to be a number of frames, not ${given['--fps']}`)
    const scene = read(files[0])
    // A voice that is not recorded yet is no reason to have no pictures.
    const { errors } = checkScene(scene, { sounds: Object.fromEntries(Object.keys(measured(scene)).map((path) => [path, null])) })
    if (errors.length) throw Object.assign(new Error(`${files[0]} has errors, so its times cannot be trusted:\n${errors.map((error) => `  ${error}`).join('\n')}`), { exitCode: 1 })
    console.log(`[\n${stillsOf(scene, fps).map((still) => `  ${show(still)}`).join(',\n')}\n]`)
  } else if (mode === 'voices') {
    for (const file of files) {
      const scene = read(file)
      const { text, rows } = fitVoices(textOf(file), measured(scene))
      console.log(file)
      for (const { id, open, problem, was, seconds } of rows) console.log(`  ${id}: ${open ?? problem ?? (was === seconds ? `${seconds} s, as in the file` : `${seconds} s, the file said ${was ?? 'nothing'}`)}`)
      if (!rows.length) console.log('  no line')
      failed ||= rows.some((row) => row.problem)
      const changed = rows.some((row) => row.seconds !== row.was)
      if (changed && given['--write']) { writeFileSync(file, text); console.log('  written. Look at the starts and the shots round the lines that grew') } else if (changed) console.log('  nothing was written, --write does that')
      const { errors, notes } = checkScene(JSON.parse(text.replace(/^\uFEFF/, '')), { sounds: measured(scene) })
      const now = changed ? ' with these lengths' : ''
      for (const error of errors) console.log(`  error${now}: ${error}`)
      for (const note of notes) if (rows.some((row) => note.startsWith(`${row.id} and `) || note.startsWith(`${row.id}: `))) console.log(`  note${now}: ${note}`)
      failed ||= errors.length > 0
    }
  } else if (comparing) {
    const watched = read(files[0])
    const ignore = given['--ignore']?.split(',').map((path) => path.trim()).filter(Boolean) ?? []
    const size = looked(watched, ignore)
    if (watched === null || typeof watched !== 'object' || !size) throw Object.assign(new Error(`${files[0]} holds no state${ignore.length ? ' beside what is ignored' : ''}, so nothing can be compared`), { exitCode: 1 })
    if (given['--plan']) {
      const finish = read(given['--plan'])?.finish
      if (!isObject(finish) || !Object.keys(finish).length) throw Object.assign(new Error(`${given['--plan']} has no "finish", so no state can be held against it`), { exitCode: 1 })
      const { checked, broken } = againstPlan(finish, watched, ignore)
      if (!checked) throw Object.assign(new Error(`every name of "finish" in ${given['--plan']} is ignored, so no state can be held against it`), { exitCode: 1 })
      console.log(broken.length ? `${files[0]}: not what "finish" in ${given['--plan']} says, differences: ${broken.length}` : `${files[0]}: holds what "finish" in ${given['--plan']} says, names: ${checked} of ${flat(finish).length}`)
      for (const [path, want, value] of broken) {
        const [planned, found] = sideBySide(want, value)
        console.log(value === undefined ? `  ${path}: the plan says ${planned}, and the dump holds no such name, so nothing shows that finish() sets it` : `  ${path}: the plan says ${planned}, the dump ${found}`)
      }
      failed ||= broken.length > 0
    }
    for (const file of files.slice(1)) {
      const found = compareStates(watched, read(file), ignore)
      console.log(found.length ? `${file}: not the same as ${files[0]}, differences: ${found.length}` : `${file}: the same as ${files[0]}, ${size} values${ignore.length ? `, not looking at ${ignore.join(', ')}` : ''}`)
      for (const [path, a, b] of found) { const [watchedValue, leftValue] = sideBySide(a, b); console.log(`  ${path}: watched ${watchedValue}, left early ${leftValue}`) }
      failed ||= found.length > 0
    }
  } else {
    const names = given['--names'] ? read(given['--names']) : null
    if (given['--names'] && !Array.isArray(names)) throw Object.assign(new Error(`${given['--names']} has to be a list of names`), { exitCode: 1 })
    for (const file of files) {
      const scene = read(file)
      const { errors, notes, summary } = checkScene(scene, { names, sounds: measured(scene) })
      console.log(`${file}\n${summary}`)
      for (const error of errors) console.log(`  error: ${error}`)
      for (const note of notes) console.log(`  note: ${note}`)
      if (!errors.length) console.log('  no error in the file')
      failed ||= errors.length > 0
    }
    if (!names) console.log('Clip and sound names were not checked, the others against "cast" only. --names holds all of them against what the project has.')
    console.log('This read the file, not the scene. A person decides whether it is understood and well timed.')
  }
  return failed ? 1 : 0
}

// Node resolves symlinks for import.meta.url but not for argv[1]; comparing real paths keeps a linked folder working.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { process.exitCode = main(process.argv.slice(2)) } catch (error) { console.error(error.message); process.exitCode = error.exitCode ?? 1 }
}
