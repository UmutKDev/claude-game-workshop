#!/usr/bin/env node
// Records frame-time measurements and compares two of them, but only when they were taken under
// the same conditions: same device, resolution, route and random seed, and the same scene content
// when a run states it. A faster number from a different route is not an improvement, so the
// comparison is refused instead of reported.
import { appendFileSync, readFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs'
import { dirname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const DEFAULT_LOG = 'game-records/perf-log.jsonl'
export const CONDITIONS = ['device', 'resolution', 'route', 'seed']
// What the scene holds, when that is the thing being held constant: "trees=5000". Compared only if either run states it.
const OPTIONAL_CONDITIONS = ['content']
// shortcut: a fixed 3% band stands in for run-to-run noise; replace it with the spread of repeated runs once a project records several per change.
const NOISE = 0.03
// A frame presented exactly on time measures a hair over 1000/fps about as often as under it. Without
// a tolerance, a run that holds its target reads as missing it on half of its frames.
// shortcut: a fixed 3% covers timer steps up to 0.1 ms; with a 1 ms timer a held 90 or 120 FPS run still reads as over. Derive it from the timer step once a project measures at those rates.
const TOLERANCE = 0.03

export const budgetMs = (fps) => 1000 / fps
export const withinBudget = (ms, budget) => ms <= budget * (1 + TOLERANCE)

export function summarize(frameMs, targetFps) {
  if (!frameMs.length) throw new Error('no frame times given')
  if (frameMs.some((v) => !(v > 0 && Number.isFinite(v)))) throw new Error('frame times must be positive, finite numbers in milliseconds')
  const sorted = [...frameMs].sort((a, b) => a - b)
  const pick = (q) => sorted[Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1)]
  const budget = budgetMs(targetFps)
  return {
    frames: sorted.length,
    avgMs: sorted.reduce((a, b) => a + b, 0) / sorted.length,
    p50Ms: pick(0.5),
    p95Ms: pick(0.95),
    maxMs: sorted.at(-1),
    budgetMs: budget,
    overBudgetShare: sorted.filter((v) => !withinBudget(v, budget)).length / sorted.length,
  }
}

export function makeEntry({ label, device, resolution, route, seed, content, targetFps, frameMs, drawCalls, triangles, notes, commit, at }) {
  const missing = ['label', ...CONDITIONS].filter((k) => [undefined, ''].includes({ label, device, resolution, route, seed }[k]))
  if (missing.length) throw new Error(`missing ${missing.join(', ')}. A measurement without its conditions cannot be compared later.`)
  if (!(targetFps > 0)) throw new Error('target FPS must be a positive number chosen for this project (it is not taken from any example)')
  return {
    label, at, commit, device, resolution, route, seed: String(seed), content, targetFps,
    ...summarize(frameMs, targetFps),
    drawCalls, triangles, notes,
  }
}

export function compare(before, after) {
  const differing = [...CONDITIONS, ...OPTIONAL_CONDITIONS].filter((k) => before[k] !== after[k])
  if (differing.length) {
    return { comparable: false, differing: differing.map((k) => ({ field: k, before: before[k], after: after[k] })) }
  }
  const delta = (k) => (before[k] === undefined || after[k] === undefined ? undefined : { before: before[k], after: after[k], change: after[k] - before[k], ratio: before[k] ? after[k] / before[k] - 1 : undefined })
  const avg = delta('avgMs')
  // A line edited by hand, or one written before Infinity was refused, would otherwise give a verdict from nothing.
  if (![avg?.ratio, before.p95Ms, after.p95Ms, before.budgetMs, after.budgetMs].every(Number.isFinite)) throw new Error(`"${before.label}" or "${after.label}" has no usable avgMs, p95Ms or budgetMs. Record the run again with perf-log.mjs record.`)
  const verdict = Math.abs(avg.ratio) <= NOISE ? 'within-noise' : avg.ratio < 0 ? 'faster' : 'slower'
  return {
    comparable: true,
    verdict,
    avgMs: avg, p95Ms: delta('p95Ms'), maxMs: delta('maxMs'), drawCalls: delta('drawCalls'), triangles: delta('triangles'),
    budgetMs: after.budgetMs,
    meetsBudget: { before: withinBudget(before.p95Ms, before.budgetMs), after: withinBudget(after.p95Ms, after.budgetMs) },
    targetFpsChanged: before.targetFps !== after.targetFps,
  }
}

export function readLog(file) {
  if (!existsSync(file)) return []
  return readFileSync(file, 'utf8').split('\n').flatMap((l, i) => {
    if (!l.trim()) return []
    let entry
    try { entry = JSON.parse(l) } catch { throw new Error(`${file} line ${i + 1} is not valid JSON`) }
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) throw new Error(`${file} line ${i + 1} is not a log entry`)
    return [entry]
  })
}

const num = (v, digits = 2) => (v === undefined ? 'n/a' : Number(v).toFixed(digits))
const pct = (r) => (r === undefined ? '' : ` (${r >= 0 ? '+' : ''}${(r * 100).toFixed(1)}%)`)

export function formatComparison(before, after, c) {
  if (!c.comparable) {
    return [`Not comparable: "${before.label}" and "${after.label}" were measured under different conditions.`,
      ...c.differing.map((d) => `  ${d.field}: ${d.before ?? 'not stated'} vs ${d.after ?? 'not stated'}`),
      'Re-measure one of them under the other\'s conditions, then compare.'].join('\n')
  }
  const row = (name, d, digits) => d && `  ${name.padEnd(10)} ${num(d.before, digits).padStart(9)} -> ${num(d.after, digits).padStart(9)}${pct(d.ratio)}`
  const words = { faster: 'faster', slower: 'slower', 'within-noise': 'no measurable change (inside the 3% noise band; repeat the run before drawing a conclusion)' }
  return [
    `${before.label} -> ${after.label}   [${after.device}, ${after.resolution}, route ${after.route}, seed ${after.seed}${after.content ? `, ${after.content}` : ''}]`,
    row('avg ms', c.avgMs), row('p95 ms', c.p95Ms), row('max ms', c.maxMs), row('draw calls', c.drawCalls, 0), row('triangles', c.triangles, 0),
    `  budget ${num(c.budgetMs, 1)} ms at ${after.targetFps} FPS (3% tolerance): p95 ${c.meetsBudget.before ? 'met' : 'missed'} before, ${c.meetsBudget.after ? 'met' : 'missed'} after`,
    c.targetFpsChanged ? '  note: the target FPS differs between the two entries' : null,
    `Result: ${words[c.verdict]}.`,
  ].filter(Boolean).join('\n')
}

const VALUE_FLAGS = ['label', 'device', 'resolution', 'route', 'seed', 'content', 'target-fps', 'frame-ms', 'frame-ms-file', 'draw-calls', 'triangles', 'notes', 'file', 'before', 'after']
const usageError = (message) => Object.assign(new Error(message), { exitCode: 2 })

// A flag without its value, or a mistyped flag, is refused: "--label --device d" would otherwise
// record the label "true", and "--contnet trees=5000" would drop a condition without a word.
export function parseArgs(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const name = argv[i].startsWith('--') ? argv[i].slice(2) : undefined
    if (name === undefined) out._.push(argv[i])
    else if (name === 'json') out.json = true
    else if (!VALUE_FLAGS.includes(name)) throw usageError(`unknown flag --${name}`)
    else if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw usageError(`--${name} needs a value`)
    else out[name] = argv[++i]
  }
  return out
}

function count(a, name) {
  if (a[name] === undefined) return undefined
  const n = a[name].trim() === '' ? NaN : Number(a[name])
  // Whole numbers only: 1.200 written with a thousands point would otherwise be recorded as 1.2.
  if (!(Number.isInteger(n) && n >= 0)) throw new Error(`--${name} must be a number of 0 or more, whole and without separators, got "${a[name]}"`)
  return n
}

const gitCommit = () => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return undefined } }

// Tools set to a Turkish or other European locale write 16,7 for 16.7. Read as two values, that
// becomes a 16 ms and a 7 ms frame and a wrong average with no error, so an unclear input is refused.
export function parseFrameTimes(text) {
  const tokens = text.trim().split(/[\s;]+/).map((t) => t.replace(/,$/, '')).filter(Boolean)
  const withComma = tokens.filter((t) => t.includes(','))
  if (!withComma.length) return tokens.map(Number)
  const hasDot = text.includes('.')
  const unclear = () => new Error('frame times are ambiguous: a comma can be a decimal mark or a separator. Write decimals with a dot ("16.7 16.6"), or put spaces between decimal-comma values ("16,7 16,6").')
  if (tokens.length === 1) {
    const parts = tokens[0].split(',')
    if (hasDot || parts.length > 2) return parts.map(Number)
    throw unclear()
  }
  // With a decimal point in every comma-joined token, the commas can only be separators: several lines of "16.1,16.9".
  if (hasDot && withComma.every((t) => t.includes('.'))) return tokens.flatMap((t) => t.split(',')).map(Number)
  if (hasDot || withComma.some((t) => !/^\d+,\d+$/.test(t))) throw unclear()
  return tokens.map((t) => Number(t.replace(',', '.')))
}

function main(argv) {
  const a = parseArgs(argv)
  const file = a.file ?? DEFAULT_LOG
  const [command, arg] = a._
  // "compare a b" would otherwise compare the last two entries, whatever their labels.
  const extra = a._[command === 'budget' ? 2 : 1]
  if (extra !== undefined) throw usageError(`unexpected argument "${extra}"${command === 'compare' ? ': labels go after --before and --after' : ''}`)

  if (command === 'budget' && Number(arg) > 0) return console.log(`${budgetMs(Number(arg)).toFixed(1)} ms per frame at ${arg} FPS`)

  if (command === 'record') {
    const frameMs = parseFrameTimes(a['frame-ms-file'] ? readFileSync(a['frame-ms-file'], 'utf8') : String(a['frame-ms'] ?? ''))
    const entry = makeEntry({
      label: a.label, device: a.device, resolution: a.resolution, route: a.route, seed: a.seed,
      content: a.content || undefined,
      targetFps: Number(a['target-fps']), frameMs,
      drawCalls: count(a, 'draw-calls'), triangles: count(a, 'triangles'),
      notes: a.notes || undefined, commit: gitCommit(), at: new Date().toISOString(),
    })
    mkdirSync(dirname(file), { recursive: true })
    appendFileSync(file, JSON.stringify(entry) + '\n')
    return console.log(`recorded "${entry.label}": avg ${num(entry.avgMs)} ms, p95 ${num(entry.p95Ms)} ms, ${(entry.overBudgetShare * 100).toFixed(1)}% of ${entry.frames} frames over the ${num(entry.budgetMs, 1)} ms budget (3% tolerance) -> ${file}`)
  }

  if (command === 'compare') {
    const log = readLog(file)
    const find = (label) => { const e = log.findLast((x) => x.label === label); if (!e) throw new Error(`no entry labelled "${label}" in ${file}`); return e }
    if (log.length < 2 && !(a.before && a.after)) throw new Error(`${file} needs at least two entries to compare`)
    const before = a.before ? find(a.before) : log.at(-2)
    const after = a.after ? find(a.after) : log.at(-1)
    const c = compare(before, after)
    console.log(a.json ? JSON.stringify({ before, after, ...c }, null, 2) : formatComparison(before, after, c))
    if (!c.comparable) process.exitCode = 3
    return
  }

  console.error(`Usage:
  perf-log.mjs budget <fps>
  perf-log.mjs record --label <name> --device <d> --resolution <WxH> --route <r> --seed <s> --target-fps <n>
                      (--frame-ms "16.1,16.9,..." | --frame-ms-file <path>) [--content "trees=5000"] [--draw-calls n] [--triangles n] [--notes "..."] [--file ${DEFAULT_LOG}]
  perf-log.mjs compare [--before <label>] [--after <label>] [--json] [--file ${DEFAULT_LOG}]`)
  process.exitCode = 2
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = e.exitCode ?? 1 }
}
