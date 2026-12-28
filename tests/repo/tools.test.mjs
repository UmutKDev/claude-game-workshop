// Tests for the smaller repo tools: sync-shared, catalog and verify-references.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tempProject } from '../helpers/run-hook.mjs'
import { walk } from '../../scripts/lib/repo.mjs'
import { pluginsWithHooks, staleCopies, sync } from '../../scripts/sync-shared.mjs'
import { buildCatalog, firstSentence } from '../../scripts/catalog.mjs'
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
  'plugins/zeta/workflows/deep-pass.js': 'export const meta = {}\n',
  'plugins/zeta/hooks/hooks.json': { hooks: {
    SessionStart: [{ hooks: [{ type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/start.mjs'], timeout: 10 }] }],
    PreToolUse: [{ matcher: 'Edit|Write', hooks: [{ type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/guard.mjs'], timeout: 10 }] }],
  } },
  'plugins/bundle/.claude-plugin/plugin.json': { name: 'bundle', description: 'Installs zeta.', dependencies: ['zeta', { name: 'linked' }] },
})

test('catalog: one section per plugin with skills, agents, hooks and settings, then the linked plugins', () => {
  const root = tempProject(catalogRepo())
  try {
    const text = buildCatalog(root)
    assert.equal(text, buildCatalog(root), 'same files, same text')
    assert.ok(text.includes('| [`zeta`](#zeta) | 2 | 1 | 2 | 2 |'))
    assert.ok(text.includes('## zeta\n\nZeta does things.\n\nKurulum: `/plugin install zeta --marketplace UmutKDev/oyun-atolyesi`'))
    assert.ok(text.includes('| `zeta:a-action` | Eylem (kullanıcı başlatır) | Writes the baseline file. |\n| `zeta:b-knowledge` | Bilgi | Explains a\\|b choices. |'))
    assert.ok(text.includes('| `zeta:reviewer` | Reviews one frame. |'))
    assert.ok(text.includes('İş akışları: `zeta:deep-pass`'))
    assert.ok(text.includes('| `SessionStart` | tümü | `hooks/start.mjs` |\n| `PreToolUse` | `Edit\\|Write` | `hooks/guard.mjs` |'))
    assert.ok(text.includes('| `guard_mode` | Guard mode | `ask` |\n| `quiet` | Quiet | yok |'))
    assert.ok(text.includes('Birlikte kurduğu eklentiler: `zeta`, `linked`'))
    assert.ok(text.includes(`| \`linked\` | https://github.com/o/r | \`${PIN}\` | Apache-2.0 |`), 'pin and licence come from the registry')
    assert.ok(text.includes('| [Some server](https://example.org/server) | MCP sunucusu | köprü eklentisi | `zeta` | MIT |'))
    assert.ok(!text.includes('unfinished'), 'a folder without SKILL.md is not a skill')
    assert.ok(text.indexOf('## zeta') < text.indexOf('## bundle') && text.indexOf('## bundle') < text.indexOf('## Bağlı kataloglar'), 'marketplace order')
    assert.ok(text.endsWith('\n') && !text.endsWith('\n\n'))
  } finally { rmSync(root, { recursive: true }) }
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
