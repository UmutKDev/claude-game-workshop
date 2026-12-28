// Tests for the smaller repo tools: sync-shared, catalog and verify-references.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tempProject } from '../helpers/run-hook.mjs'
import { walk } from '../../scripts/lib/repo.mjs'
import { pluginsWithHooks, staleCopies, sync } from '../../scripts/sync-shared.mjs'
import { buildCatalog, firstSentence, layerOf } from '../../scripts/catalog.mjs'
import { headOf, pinStatus } from '../../scripts/verify-references.mjs'

const PIN = 'a'.repeat(40)
const OTHER = 'b'.repeat(40)

test('walk lists files in a fixed order and skips node_modules', () => {
  const root = tempProject({ 'b.txt': '', 'a/z.txt': '', 'a/b/c.txt': '', 'node_modules/x/index.js': '' })
  try {
    assert.deepEqual(walk(root), ['a/b/c.txt', 'a/z.txt', 'b.txt'])
    assert.deepEqual(walk(join(root, 'missing')), [])
  } finally { rmSync(root, { recursive: true }) }
})

test('sync-shared: finds missing and differing copies, repairs them, and leaves plugins without hooks alone', () => {
  const root = tempProject({
    'shared/hook-io.mjs': 'export const v = 2\n',
    'plugins/current/hooks/lib/hook-io.mjs': 'export const v = 2\n',
    'plugins/stale/hooks/lib/hook-io.mjs': 'export const v = 1\n',
    'plugins/missing/hooks/hooks.json': { hooks: {} },
    'plugins/no-hooks/README.md': '# no hooks\n',
  })
  try {
    assert.deepEqual(pluginsWithHooks(root), ['current', 'missing', 'stale'])
    assert.deepEqual(staleCopies(root), ['missing', 'stale'])
    assert.deepEqual(sync(root), ['missing', 'stale'])
    assert.deepEqual(staleCopies(root), [])
    assert.equal(readFileSync(join(root, 'plugins/missing/hooks/lib/hook-io.mjs'), 'utf8'), 'export const v = 2\n')
    assert.equal(existsSync(join(root, 'plugins/no-hooks/hooks')), false)
    assert.deepEqual(sync(root), [])
  } finally { rmSync(root, { recursive: true }) }
})

test('first sentence stops at the first full stop that ends a sentence', () => {
  assert.equal(firstSentence('Builds a three.js r188 scene.\n  Use when the page is empty.'), 'Builds a three.js r188 scene.')
  assert.equal(firstSentence('No full stop here'), 'No full stop here')
  assert.equal(firstSentence(undefined), '')
})

const catalogRepo = () => ({
  '.claude-plugin/marketplace.json': { name: 'm', owner: { name: 'o' }, plugins: [
    { name: 'zeta', source: './plugins/zeta', description: 'entry text' },
    { name: 'bundle', source: './plugins/bundle' },
    { name: 'engine-zed', source: './plugins/engine-zed' },
    { name: 'studio-team', source: './plugins/studio-team' },
    { name: 'linked', source: { source: 'github', repo: 'o/r', sha: PIN }, license: 'MIT' },
  ] },
  'references/registry.json': { entries: [
    { name: 'Linked skills', url: 'https://github.com/o/r', kind: 'claude-plugin-source', link: 'marketplace-entry', pin: PIN, license: 'Apache-2.0' },
    { name: 'Some server', url: 'https://example.org/server', kind: 'mcp-server', link: 'bridge-plugin', used_by: 'zeta', license: 'MIT' },
  ] },
  'plugins/zeta/.claude-plugin/plugin.json': { name: 'zeta', description: 'Zeta does things.', userConfig: { guard_mode: { type: 'string', title: 'Guard mode', description: 'd', default: 'ask' }, quiet: { type: 'boolean', title: 'Quiet', description: 'd' } } },
  'plugins/zeta/skills/b-knowledge/SKILL.md': '---\nname: b-knowledge\ndescription: >-\n  Explains a|b choices. Use when unsure.\n---\n\nBody\n',
  'plugins/zeta/skills/a-action/SKILL.md': '---\nname: a-action\ndescription: Writes the baseline file. Use when asked.\ndisable-model-invocation: true\n---\n\nBody\n',
  'plugins/zeta/skills/unfinished/notes.txt': 'not a skill yet',
  'plugins/zeta/agents/reviewer.md': '---\nname: reviewer\ndescription: Reviews one frame. Delegate when a screenshot exists.\ntools: Read\n---\n\nBody\n',
  'plugins/zeta/workflows/deep-pass.js': "export const meta = {\n  name: 'deep-pass',\n  description: 'Runs a deep pass over the scene. Then it refutes each finding.',\n}\nconst other = { description: 'not the meta' }\n",
  'plugins/zeta/workflows/no-meta.js': 'export default 1\n',
  'plugins/zeta/hooks/hooks.json': { hooks: {
    SessionStart: [{ hooks: [{ type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/start.mjs'], timeout: 10 }] }],
    PreToolUse: [{ matcher: 'Edit|Write', hooks: [{ type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/guard.mjs'], timeout: 10 }] }],
  } },
  'plugins/bundle/.claude-plugin/plugin.json': { name: 'bundle', description: 'Installs zeta.', dependencies: ['zeta', { name: 'linked' }] },
  'plugins/engine-zed/.claude-plugin/plugin.json': { name: 'engine-zed', description: 'The Zed side.' },
  'plugins/engine-zed/skills/zed-loop/SKILL.md': '---\nname: zed-loop\ndescription: Runs the Zed editor loop.\n---\n\nBody\n',
  'plugins/studio-team/.claude-plugin/plugin.json': { name: 'studio-team', description: 'The roster.' },
  'plugins/studio-team/agents/director.md': '---\nname: director\ndescription: Sets the direction.\ntools: Read\n---\n\nBody\n',
})

test('catalog: plugins grouped by layer, one section each with skills, agents, workflows, hooks and settings, then the linked plugins', () => {
  const root = tempProject(catalogRepo())
  try {
    const text = buildCatalog(root)
    assert.equal(text, buildCatalog(root), 'same files, same text')
    assert.ok(text.includes('| Layer | Plugin | Skills | Agents | Workflows | Hooks | Settings |'))
    assert.ok(text.includes('| Disciplines | [`zeta`](#zeta) | 2 | 1 | 2 | 2 | 2 |'))
    assert.ok(text.includes('| Bundles | [`bundle`](#bundle) | 0 | 0 | 0 | 0 | 0 |'))
    assert.ok(text.includes('\n### zeta\n\nZeta does things.\n\nInstall: `/plugin install zeta --marketplace UmutKDev/claude-game-workshop`'))
    assert.ok(text.includes('| `zeta:a-action` | Action (the user starts it) | Writes the baseline file. |\n| `zeta:b-knowledge` | Knowledge | Explains a\\|b choices. |'))
    assert.ok(text.includes('| `zeta:reviewer` | Reviews one frame. |'))
    assert.ok(text.includes('#### Workflows\n\n| Workflow | What it does |\n| --- | --- |\n| `zeta:deep-pass` | Runs a deep pass over the scene. |\n| `zeta:no-meta` |  |'), 'the description is the first sentence of meta.description')
    assert.ok(text.includes('| `SessionStart` | all | `hooks/start.mjs` |\n| `PreToolUse` | `Edit\\|Write` | `hooks/guard.mjs` |'))
    assert.ok(text.includes('| `guard_mode` | Guard mode | `ask` |\n| `quiet` | Quiet | none |'))
    assert.ok(text.includes('Also installs: `zeta`, `linked`'))
    assert.ok(text.includes(`| \`linked\` | https://github.com/o/r | \`${PIN}\` | Apache-2.0 |`), 'pin and licence come from the registry')
    assert.ok(text.includes('| [Some server](https://example.org/server) | MCP server | bridge plugin | `zeta` | MIT |'))
    assert.ok(!text.includes('unfinished'), 'a folder without SKILL.md is not a skill')
    // The marketplace lists zeta, bundle, engine-zed, studio-team; the catalog orders them by layer.
    const order = ['## Summary', '## Base', '### studio-team', '## Disciplines', '### zeta', '## Engines', '### engine-zed', '## Bundles', '### bundle', '## Linked', '## Reference repositories and sites'].map((h) => text.indexOf(`\n${h}\n`))
    assert.deepEqual(order, [...order].sort((a, b) => a - b), 'layer order')
    assert.ok(order.every((i) => i > 0))
    assert.ok(!text.includes('## Tools'), 'a layer with no plugin has no heading')
    const rows = text.split('\n').filter((l) => /^\| (Base|Disciplines|Engines|Tools|Bundles) \|/.test(l)).map((l) => l.split(' | ')[0].slice(2))
    assert.deepEqual(rows, ['Base', 'Disciplines', 'Engines', 'Bundles'], 'the summary follows the same order')
    assert.ok(text.endsWith('\n') && !text.endsWith('\n\n'))
  } finally { rmSync(root, { recursive: true }) }
})

test('catalog: a layer is told by content, name or list, and an unlisted plugin with content is a discipline', () => {
  const layers = { 'studio-core': 'Base', 'studio-team': 'Base', 'hit-feel': 'Disciplines', 'some-new-plugin': 'Disciplines', 'engine-godot': 'Engines', 'engine-web': 'Engines', 'blender-bridge': 'Tools', 'gen-media': 'Tools' }
  for (const [name, layer] of Object.entries(layers)) assert.equal(layerOf({ name, bundle: false }), layer, name)
  for (const name of ['game-workshop', 'workshop-godot', 'engine-empty']) assert.equal(layerOf({ name, bundle: true }), 'Bundles', name)
})

test('verify-references: HEAD is read from ls-remote output and compared with the pin', () => {
  assert.equal(headOf(`${PIN}\tHEAD\n`), PIN)
  assert.deepEqual(pinStatus(`${PIN}\tHEAD\n`, PIN), { status: 'current', head: PIN })
  assert.deepEqual(pinStatus(`${OTHER}\tHEAD\n${PIN}\trefs/heads/old\n`, PIN), { status: 'moved', head: OTHER })
  assert.deepEqual(pinStatus(`${PIN}\trefs/heads/main\n`, PIN), { status: 'unreachable', head: null }, 'no HEAD line')
  assert.deepEqual(pinStatus('', PIN), { status: 'unreachable', head: null })
  assert.deepEqual(pinStatus(null, PIN), { status: 'unreachable', head: null }, 'git failed or timed out')
  assert.equal(headOf('fatal: unable to access\n'), null)
})
