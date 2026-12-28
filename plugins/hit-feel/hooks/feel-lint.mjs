#!/usr/bin/env node
// PostToolUse: two mistakes that spoil a hit are visible in the text an edit adds.
// Each is mentioned once per file per session, and only in a game project. This hook reminds; it never blocks.
import { join, extname, basename, isAbsolute, resolve } from 'node:path'
import { run, addContext, option, isOff, projectDir, sessionState } from './lib/hook-io.mjs'
import { isGameProject } from './lib/project.mjs'

const WEB = new Set(['.js', '.mjs', '.cjs', '.ts', '.jsx', '.tsx'])
const SOURCE = new Set([...WEB, '.gd', '.cs', '.cpp', '.h', '.hpp'])

// "=" that assigns: not "==", and not the "=>" of an arrow function.
const ASSIGN = String.raw`\s*[-+*/]?=(?![=>])`
const ENGINE_TIME = new RegExp(String.raw`\bTime\.timeScale${ASSIGN}|\bEngine\.(?:time_scale|TimeScale)${ASSIGN}|\bSetGlobalTimeDilation\s*\(|\bCustomTimeDilation${ASSIGN}`)
// In JavaScript every animation action, mixer, tween and sprite has a timeScale of its own, and matching a
// clip's speed to movement is its commonest use. Only a receiver named like the clock the whole game runs on counts.
const JS_TIME = new RegExp(String.raw`\w*(?:game|time|clock|world|app|engine|timing|debug)\.timeScale${ASSIGN}`, 'i')
const OVERLAP = /\bOn(?:Trigger|Collision)Stay(?:2D)?\b|\bget_overlapping_(?:bodies|areas)\b|\bintersects(?:Box|Sphere)\b/
const DAMAGE = new RegExp(String.raw`\b\w*[Dd]amage\w*\s*\(|\b\w*(?:[Hh]ealth\w*|[Hh][Pp])(?:\.\w+)*${ASSIGN}`)

// A commented-out line writes nothing: "//" in every language read here, "# " in GDScript.
const COMMENT = /^\s*(?:\/\/|#\s)/

// Only what the edit adds is judged: a line that was already there is not this edit's doing.
function addedText(input) {
  const t = input.tool_input ?? {}
  let pairs = (t.edits ?? [t]).map((e) => [e.old_string, e.new_string])
  if (typeof t.content === 'string') {
    // This hook runs after the write, so the file on disk already holds the new text. The text it
    // replaced is in the tool result; a created file replaced nothing. With neither, nothing is judged.
    const r = input.tool_response ?? {}
    if (typeof r.originalFile !== 'string' && r.type !== 'create') return ''
    pairs = [[r.originalFile, t.content]]
  }
  return pairs.map(([before, after]) => {
    if (typeof after !== 'string') return ''
    const old = new Set(String(before ?? '').split('\n').map((line) => line.trim()))
    return after.split('\n').filter((line) => !old.has(line.trim()) && !COMMENT.test(line)).join('\n')
  }).join('\n')
}

const timeNote = (what, name) => [
  `claude-game-workshop: this edit writes a time scale (${what}) in ${name}. Three leaks to close before moving on:`,
  '(1) expiry: a freeze or slow motion must end on real (unscaled) time or on a count of main-loop ticks, because a timer that runs on scaled time never fires at scale 0;',
  '(2) reset: restart and scene change must put the scale back to 1;',
  '(3) overlap: when hit stop and slow motion overlap, the slowest applies and each ends on its own, through one owner of the scale.',
  'Method and tests: hit-feel:hitstop-and-time. If this line sets the speed of one animation, tween or sprite and not the clock the game runs on, say so and leave it.',
].join('\n')

const overlapNote = (what, name) => [
  `claude-game-workshop: this edit changes health or applies damage next to an overlap check (${what}) in ${name}. If that code runs on every frame or physics step while the weapon is inside the target, one swing deals damage several times.`,
  'The rule is once per swing: give the attack an identity, keep a per-attack set of targets already hit, clear it when the attack ends, and let damage, contact sound, sparks and the reaction pose subscribe to one hit event.',
  'Pattern and expected counts: hit-feel:hit-event-contract. A deliberate damage-over-time zone is a different mechanic; if this is one, say so and leave it.',
].join('\n')

run((input) => {
  if (isOff(option('feel_lint', 'true'))) return
  const t = input.tool_input ?? {}
  if (typeof t.file_path !== 'string') return
  const ext = extname(t.file_path).toLowerCase()
  if (!SOURCE.has(ext)) return
  const added = addedText(input)
  const time = added.match(WEB.has(ext) ? JS_TIME : ENGINE_TIME)
  const overlap = DAMAGE.test(added) && added.match(OVERLAP)
  if (!time && !overlap) return

  const root = resolve(projectDir(input))
  const state = sessionState(input, 'hit-feel')
  // Only a yes is remembered. After a no the folder is read again, because this session may be the one that creates the game.
  if (state.data.game !== true && !isGameProject(root)) return
  state.data.game = true
  const file = isAbsolute(t.file_path) ? t.file_path : join(root, t.file_path)
  const told = (state.data.told ??= {})
  const notes = []
  const once = (rule, note) => { if (!told[`${rule} ${file}`]) { told[`${rule} ${file}`] = true; notes.push(note) } }
  if (time) once('time', timeNote(time[0].trim(), basename(file)))
  if (overlap) once('overlap', overlapNote(overlap[0], basename(file)))
  if (!notes.length) return
  state.save()
  addContext('PostToolUse', notes.join('\n\n'))
})
