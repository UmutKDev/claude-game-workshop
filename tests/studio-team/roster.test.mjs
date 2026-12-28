import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const plugin = fileURLToPath(new URL('../../plugins/studio-team/', import.meta.url))
const read = (rel) => readFileSync(join(plugin, rel), 'utf8')

// The table in design-documents is the single source for file, owner, limit and template.
const ROSTER = [...read('skills/design-documents/SKILL.md').matchAll(/^\| `(design\/[\w-]+\.md)` \| `studio-team:([\w-]+)` \| (\d+) lines \|.*\| `(references\/[\w-]+\.md)` \|$/gm)]
  .map(([, file, role, limit, template]) => ({ file, role, limit: Number(limit), template }))
const WITH_BASH = ['qa-lead', 'technical-director']

test('the roster table lists ten documents, each with its own owner, agent file and template', () => {
  assert.equal(ROSTER.length, 10)
  assert.equal(new Set(ROSTER.map((r) => r.file)).size, 10)
  assert.deepEqual(ROSTER.map((r) => `${r.role}.md`).sort(), readdirSync(join(plugin, 'agents')).sort())
  for (const r of ROSTER) assert.ok(existsSync(join(plugin, 'skills/design-documents', r.template)), r.template)
})

test('every agent names the document, limit and template the roster table gives it', () => {
  for (const r of ROSTER) {
    const raw = read(`agents/${r.role}.md`)
    const text = raw.replace(/\s+/g, ' ') // a phrase may wrap across lines
    const body = raw.slice(raw.indexOf('\n---\n', 4) + 5).trim().split('\n')
    assert.ok(body.length >= 40 && body.length <= 100, `${r.role}: body is ${body.length} lines`)
    assert.ok(text.includes(`\`${r.file}\` in the game project, at most ${r.limit} lines`), `${r.role}: what it owns`)
    assert.ok(text.includes(`\${CLAUDE_PLUGIN_ROOT}/skills/design-documents/${r.template}`), `${r.role}: template path`)
    assert.ok(text.includes(`DOCUMENT: ${r.file}, <n> of ${r.limit} lines`), `${r.role}: output block`)
    assert.ok(text.includes(`Keep to ${r.limit} lines.`), `${r.role}: limit rule`)
    const tools = `tools: Read, Grep, Glob, Write, Edit${WITH_BASH.includes(r.role) ? ', Bash' : ''}\n`
    assert.ok(raw.includes(tools), `${r.role}: ${tools.trim()}`)
    for (const rule of ['Never invent the engine', 'carries one mark', 'One change at a time', 'Never install', 'unrun check as passed', 'comes next', 'controls (key']) {
      assert.ok(text.includes(rule), `${r.role}: hard rule "${rule}"`)
    }
  }
})

test('every template states the owner, file and limit of the roster table', () => {
  for (const r of ROSTER) {
    assert.ok(read(`skills/design-documents/${r.template}`).includes(`Owner: \`${r.role}\`. File in the game project: \`${r.file}\`. Limit: ${r.limit} lines.`), r.template)
  }
})

const source = read('workflows/preproduction.js')
const AsyncFunction = (async () => {}).constructor
const doc = (extra = {}) => ({ written: true, lines: 50, engine: 'not chosen', decided: 1, assumed: 2, open: 1, openQuestions: ['which engine?'], next: 'someone', notChecked: ['nothing was played'], ...extra })

// Runs the script the way the workflow runner does: its globals are passed in, and its top-level return is the result.
async function runWorkflow(answer, args = 'a one-button runner') {
  const calls = []
  const logs = []
  const agent = async (prompt, opts) => { calls.push({ prompt, ...opts }); return answer(opts.label) }
  const parallel = (thunks) => Promise.all(thunks.map((t) => t().catch(() => null)))
  const report = await new AsyncFunction('args', 'agent', 'parallel', 'log', source.replace('export const meta', 'const meta'))(args, agent, parallel, (m) => logs.push(m))
  return { calls, logs, report }
}

test('the workflow script has a literal meta and uses nothing the runner forbids', () => {
  const meta = new Function(`${source.slice(0, source.indexOf('\n}\n') + 2).replace('export const meta =', 'return')}`)()
  assert.equal(meta.name, 'preproduction')
  assert.deepEqual(meta.phases.map((p) => p.title), ['Vision', 'Departments', 'Plan'])
  assert.doesNotMatch(source, /\bDate\b|Math\.random|\bimport\b|\brequire\b|\bprocess\b|node:/)
})

test('the director writes first, four departments follow together, then the producer and the QA lead', async () => {
  const { calls, report } = await runWorkflow((label) => doc(label === 'producer' ? { lines: 130, conflicts: [{ documents: 'gdd against tdd', disagreement: 'x', settledBy: 'open' }] } : label === 'qa-lead' ? { conflicts: [] } : {}))
  const labels = calls.map((c) => c.label)
  assert.equal(labels[0], 'game-director')
  assert.deepEqual(labels.slice(1, 5).sort(), ['art-director', 'audio-director', 'game-designer', 'technical-director'])
  assert.deepEqual(labels.slice(5).sort(), ['producer', 'qa-lead'])
  assert.deepEqual(calls.map((c) => c.phase), ['Vision', 'Departments', 'Departments', 'Departments', 'Departments', 'Plan', 'Plan'])
  for (const c of calls) {
    const r = ROSTER.find((x) => x.role === c.label)
    assert.ok(c.prompt.includes(`Your document: ${r.file}, at most ${r.limit} lines.`), `${c.label}: file and limit`)
    for (const rule of ['a one-button runner', 'Never invent the engine', '[decided]', 'Change only your own document', 'Never install anything', 'unrun check as passed', 'act next', 'controls (key']) {
      assert.ok(c.prompt.includes(rule), `${c.label}: prompt carries "${rule}"`)
    }
    assert.ok(c.schema.required.every((k) => k in c.schema.properties), `${c.label}: schema`)
  }
  assert.equal(report.documents.length, 7)
  assert.deepEqual(report.documents.filter((d) => d.overLimit).map((d) => d.file), ['design/production-plan.md'])
  assert.deepEqual(report.conflicts, [{ reportedBy: 'producer', documents: 'gdd against tdd', disagreement: 'x', settledBy: 'open' }])
  assert.equal(report.openQuestions.length, 7)
})

test('without a vision no other role is started', async () => {
  const { calls, report } = await runWorkflow(() => doc({ written: false, lines: 0, reason: 'no idea and no game' }), '  ')
  assert.equal(calls.length, 1)
  assert.equal(report.stoppedAt, 'Vision')
  assert.match(calls[0].prompt, /none was passed/)
})

test('a role that returns nothing is reported and named to the planners, never counted as written', async () => {
  const { calls, logs, report } = await runWorkflow((label) => (label === 'art-director' ? null : doc(label === 'producer' || label === 'qa-lead' ? { conflicts: [] } : {})))
  assert.deepEqual(report.failedRoles, ['art-director'])
  assert.equal(report.documents.length, 6)
  assert.ok(calls.filter((c) => c.phase === 'Plan').every((c) => c.prompt.includes('No result came back from: art-director')))
  assert.ok(logs.some((m) => m.includes('No result for: art-director')))
  assert.ok(logs.at(-1).startsWith('6 of 7 documents written'))
})
