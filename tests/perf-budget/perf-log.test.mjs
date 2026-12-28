import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { budgetMs, summarize, makeEntry, compare, formatComparison, parseFrameTimes, parseArgs, readLog } from '../../plugins/perf-budget/scripts/perf-log.mjs'

const base = { device: 'M2 Air', resolution: '1920x1080', route: 'forest-loop', seed: 42, targetFps: 60 }
const entry = (label, frameMs, extra = {}) => makeEntry({ ...base, label, frameMs, ...extra })

test('frame budgets: 60 FPS is 16.7 ms and 30 FPS is 33.3 ms', () => {
  assert.equal(budgetMs(60).toFixed(1), '16.7')
  assert.equal(budgetMs(30).toFixed(1), '33.3')
})

test('summary reports average, percentiles, max and the share of frames over budget', () => {
  const s = summarize([10, 10, 10, 10, 10, 10, 10, 10, 20, 40], 60)
  assert.equal(s.frames, 10)
  assert.equal(s.avgMs, 14)
  assert.equal(s.p50Ms, 10)
  assert.equal(s.p95Ms, 40)
  assert.equal(s.maxMs, 40)
  assert.equal(s.overBudgetShare, 0.2)
})

test('bad input is rejected with a reason', () => {
  assert.throws(() => summarize([], 60), /no frame times/)
  assert.throws(() => summarize([16, -1], 60), /positive/)
  for (const v of [Infinity, Number('1e400'), NaN]) assert.throws(() => summarize([v, 16.7], 60), /positive, finite numbers/, String(v))
  assert.throws(() => makeEntry({ ...base, route: undefined, label: 'x', frameMs: [16] }), /missing route/)
  assert.throws(() => makeEntry({ ...base, targetFps: undefined, label: 'x', frameMs: [16] }), /target FPS/)
})

test('same conditions: instancing cuts draw calls and frame time', () => {
  const before = entry('trees-individual', [22, 23, 24, 22, 23], { drawCalls: 1800 })
  const after = entry('trees-instanced', [12, 13, 12, 13, 12], { drawCalls: 140 })
  const c = compare(before, after)
  assert.equal(c.comparable, true)
  assert.equal(c.verdict, 'faster')
  assert.equal(c.drawCalls.change, -1660)
  assert.deepEqual(c.meetsBudget, { before: false, after: true })
  assert.match(formatComparison(before, after, c), /Result: faster\./)
})

test('a slower result and a result inside the noise band are named as such', () => {
  assert.equal(compare(entry('a', [10, 10]), entry('b', [13, 13])).verdict, 'slower')
  assert.equal(compare(entry('a', [10, 10]), entry('b', [10.2, 10.2])).verdict, 'within-noise')
})

test('different route, seed, device or resolution refuses the comparison and names the field', () => {
  const before = entry('a', [20, 20])
  for (const [field, value] of [['route', 'canyon'], ['seed', 7], ['device', 'Steam Deck'], ['resolution', '1280x720']]) {
    const c = compare(before, entry('b', [10, 10], { [field]: value }))
    assert.equal(c.comparable, false, field)
    assert.deepEqual(c.differing.map((d) => d.field), [field])
    assert.match(formatComparison(before, entry('b', [10, 10], { [field]: value }), c), /Not comparable/)
  }
})

test('CLI records two runs and compares them; mismatched conditions exit with 3', () => {
  const dir = mkdtempSync(join(tmpdir(), 'perf-log-'))
  const cli = fileURLToPath(new URL('../../plugins/perf-budget/scripts/perf-log.mjs', import.meta.url))
  const file = join(dir, 'nested', 'perf.jsonl')
  const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--file', file], { cwd: dir, encoding: 'utf8' })
  const common = ['--device', 'laptop', '--resolution', '1280x720', '--seed', '1', '--target-fps', '30']
  try {
    assert.equal(run('record', '--label', 'before', '--route', 'r1', '--frame-ms', '40,41,42', '--draw-calls', '900', ...common).status, 0)
    assert.equal(run('record', '--label', 'after', '--route', 'r1', '--frame-ms', '30 31 30', '--draw-calls', '300', ...common).status, 0)
    assert.equal(readFileSync(file, 'utf8').trim().split('\n').length, 2)
    const ok = run('compare')
    assert.equal(ok.status, 0, ok.stderr)
    assert.match(ok.stdout, /Result: faster\./)
    assert.equal(run('record', '--label', 'other-route', '--route', 'r2', '--frame-ms', '20 20', ...common).status, 0)
    const refused = run('compare', '--before', 'before', '--after', 'other-route')
    assert.equal(refused.status, 3)
    assert.match(refused.stdout, /route: r1 vs r2/)
    assert.equal(run('compare', '--before', 'nope', '--after', 'after').status, 1)
    assert.equal(run('record', '--label', 'x').status, 1, 'missing conditions are an error')
    assert.match(run('budget', '60').stdout, /16\.7 ms/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('decimal commas are read as decimals, and an unclear input is refused instead of guessed', () => {
  assert.deepEqual(parseFrameTimes('16.1,16.9,17'), [16.1, 16.9, 17])
  assert.deepEqual(parseFrameTimes('16.1, 16.9\n17'), [16.1, 16.9, 17])
  assert.deepEqual(parseFrameTimes('40,41,42'), [40, 41, 42])
  assert.deepEqual(parseFrameTimes('16,7 16,6\n17,1'), [16.7, 16.6, 17.1], 'Turkish-locale output')
  assert.deepEqual(parseFrameTimes('16,7;16,6'), [16.7, 16.6])
  assert.throws(() => parseFrameTimes('16,7'), /ambiguous/)
  assert.throws(() => parseFrameTimes('16,7 16.6'), /ambiguous/)
})

test('comma-separated values with decimal points are read across several lines', () => {
  assert.deepEqual(parseFrameTimes('16.1,16.9\n16.2,16.8'), [16.1, 16.9, 16.2, 16.8])
  assert.deepEqual(parseFrameTimes('16.1,16.9,17.0,\r\n16.2,16.8,17.1\r\n'), [16.1, 16.9, 17, 16.2, 16.8, 17.1], 'trailing comma, Windows line ends')
  assert.deepEqual(parseFrameTimes('16.1,16.9\n17'), [16.1, 16.9, 17])
  assert.throws(() => parseFrameTimes('16.1,16.9\n16,7'), /ambiguous/, 'a line without a decimal point may hold a decimal comma')
  assert.throws(() => parseFrameTimes('16,7,16,6\n16,5,17,0'), /ambiguous/, 'no decimal point anywhere')
})

test('a frame counts as over budget only above budget x 1.03, and p95 is judged the same way', () => {
  const stamps = Array.from({ length: 601 }, (_, i) => Math.round(i * 1000 / 60 * 10) / 10) // a display on time at 60 Hz, timer rounded to 0.1 ms
  const steady = stamps.slice(1).map((t, i) => t - stamps[i])
  assert.ok(steady.some((v) => v > budgetMs(60)), 'the series has frames a hair over 1000/60')
  assert.equal(summarize(steady, 60).overBudgetShare, 0)
  assert.equal(summarize([16, 17, 17, 17.1, 17.2], 60).overBudgetShare, 0.2, '17.2 ms is more than 3% over 16.67 ms')
  const held = entry('held', steady)
  const slow = entry('slow', [17.5, 17.5, 17.5])
  const c = compare(held, slow)
  assert.deepEqual(c.meetsBudget, { before: true, after: false })
  assert.match(formatComparison(held, slow, c), /budget 16\.7 ms at 60 FPS \(3% tolerance\): p95 met before, missed after/)
})

test('a flag without its value and an unknown flag are usage errors, not the value true', () => {
  assert.deepEqual(parseArgs(['compare', '--before', 'a', '--json']), { _: ['compare'], before: 'a', json: true })
  for (const argv of [['record', '--label', '--device', 'd'], ['record', '--seed'], ['record', '--notes', '--draw-calls', '3']]) {
    assert.throws(() => parseArgs(argv), (e) => e.exitCode === 2 && /^--(label|seed|notes) needs a value$/.test(e.message))
  }
  assert.throws(() => parseArgs(['record', '--contnet', 'trees=5000']), (e) => e.exitCode === 2 && e.message === 'unknown flag --contnet')
})

test('CLI: bad flags write nothing, and a bad log line is reported by its line number in the file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'perf-log-'))
  const cli = fileURLToPath(new URL('../../plugins/perf-budget/scripts/perf-log.mjs', import.meta.url))
  const file = join(dir, 'perf.jsonl')
  const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--file', file], { cwd: dir, encoding: 'utf8' })
  const good = ['record', '--label', 'a', '--device', 'd', '--resolution', '1x1', '--route', 'r', '--seed', '1', '--target-fps', '60', '--frame-ms', '16.7 16.6']
  try {
    const noValue = run('record', '--label', '--device', 'd', '--resolution', '1x1', '--route', 'r', '--seed', '1', '--target-fps', '60', '--frame-ms', '16 17')
    assert.equal(noValue.status, 2)
    assert.equal(noValue.stderr.trim(), '--label needs a value')
    for (const bad of ['abc', '-1', '', '1.200', 'Infinity']) { // 1.200 is 1200 written with a thousands point
      const r = run(...good, '--draw-calls', bad)
      assert.equal(r.status, 1, bad)
      assert.match(r.stderr, /^--draw-calls must be a number of 0 or more, whole and without separators/)
    }
    for (const bad of ['Infinity 16.7', '1e400 16.7']) {
      const r = run(...good.slice(0, -1), bad)
      assert.equal(r.status, 1, bad)
      assert.equal(r.stderr.trim(), 'frame times must be positive, finite numbers in milliseconds')
    }
    assert.equal(existsSync(file), false, 'nothing was recorded')

    const ok = run(...good, '--content', 'trees=5000', '--draw-calls', '0', '--triangles', '1.5e6')
    assert.equal(ok.status, 0, ok.stderr)
    assert.match(ok.stdout, /^recorded "a": avg 16\.65 ms, p95 16\.70 ms, 0\.0% of 2 frames over the 16\.7 ms budget \(3% tolerance\)/)
    const [saved] = readLog(file)
    assert.equal(saved.content, 'trees=5000')
    assert.equal(saved.drawCalls, 0)
    assert.equal(saved.triangles, 1500000)

    writeFileSync(file, readFileSync(file, 'utf8') + '\n{"label": "cut off\n')
    assert.throws(() => readLog(file), /line 3 is not valid JSON/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a stated scene content is a condition: 5000 trees is not comparable with 500', () => {
  const a = entry('a', [20, 20], { content: 'trees=5000' })
  assert.equal(compare(a, entry('b', [10, 10], { content: 'trees=5000' })).comparable, true)
  const c = compare(a, entry('b', [10, 10], { content: 'trees=500' }))
  assert.equal(c.comparable, false)
  assert.deepEqual(c.differing.map((d) => d.field), ['content'])
  assert.equal(compare(a, entry('b', [10, 10])).comparable, false, 'one side states it, the other does not')
  assert.equal(compare(entry('a', [20, 20]), entry('b', [10, 10])).comparable, true, 'neither states it')
})

test('CLI: labels without --before and --after are a usage error, not a comparison of the last two entries', () => {
  const dir = mkdtempSync(join(tmpdir(), 'perf-log-'))
  const cli = fileURLToPath(new URL('../../plugins/perf-budget/scripts/perf-log.mjs', import.meta.url))
  const file = join(dir, 'perf.jsonl')
  const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--file', file], { cwd: dir, encoding: 'utf8' })
  try {
    writeFileSync(file, [entry('a', [20, 20]), entry('b', [10, 10]), entry('v', [15, 15]), entry('w', [15, 15])].map((e) => JSON.stringify(e)).join('\n') + '\n')
    const positional = run('compare', 'a', 'b')
    assert.equal(positional.status, 2)
    assert.equal(positional.stdout, '')
    assert.equal(positional.stderr.trim(), 'unexpected argument "a": labels go after --before and --after')
    assert.match(run('compare', '--before', 'a', '--after', 'b').stdout, /^a -> b .*\n(.*\n)*Result: faster\.$/m)
    assert.match(run('compare').stdout, /^v -> w /)
    for (const argv of [['budget', '60', '30'], ['record', 'junk', '--label', 'x']]) {
      const r = run(...argv)
      assert.equal(r.status, 2, argv.join(' '))
      assert.match(r.stderr, /^unexpected argument "(30|junk)"\n$/)
    }
    assert.equal(readLog(file).length, 4, 'nothing was recorded')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a log line without usable numbers, or one that is not an entry, is an error and not a verdict', () => {
  const good = entry('b', [10, 10])
  const { avgMs, ...noAverage } = entry('a', [20, 20])
  assert.throws(() => compare(noAverage, good), /"a" or "b" has no usable avgMs, p95Ms or budgetMs/)
  assert.throws(() => compare({ ...good, label: 'inf', avgMs: null, p95Ms: null }, good), /"inf" or "b" has no usable/, 'what JSON keeps of an Infinity entry')
  assert.throws(() => compare(good, { ...good, label: 'c', budgetMs: undefined }), /no usable/)
  const dir = mkdtempSync(join(tmpdir(), 'perf-log-'))
  try {
    const file = join(dir, 'perf.jsonl')
    for (const line of ['null', '42', '[]', '"text"']) {
      writeFileSync(file, `${JSON.stringify(good)}\n${line}\n`)
      assert.throws(() => readLog(file), /line 2 is not a log entry/, line)
    }
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
