import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { tempProject } from '../helpers/run-hook.mjs'
import { parseFrontmatter, readJson } from '../../scripts/lib/repo.mjs'
import {
  TAKEN_SKILL_NAMES, checkActionMentions, checkAgent, checkCrossRefs, checkDependencies, checkHooks, checkImports,
  checkMarketplace, checkPaths, checkPins, checkPluginManifest, checkReadme, checkSkill, findCrossRefs, format,
  importMapKeys, installLine, validateRepo,
} from '../../scripts/validate.mjs'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const messages = (findings) => findings.map((f) => f.message).join('\n')
const PIN = 'a'.repeat(40)

const DESCRIPTION = 'Counts how many times one swing damages a target and names the code path that adds the second hit. Use when a hit lands twice or a miss still plays the contact sound. Türkçe: vuruş iki kez hasar veriyor, ıskada ses çıkıyor. Not for tuning how a hit feels (hit-feel:impact-layers).'
const ACTION_DESCRIPTION = 'Counts the damage events of one swing in the open scene and writes the count to atolye/iterations.md. Türkçe: vuruşu say.'
const ACTION = 'disable-model-invocation: true\n'
// A description of exactly n characters that keeps the parts of the given one.
const sized = (text, n) => text.padEnd(n, ' word').replace(/ $/, 'x')
const folded = (text) => text.match(/.{1,90}(?: |$)/g).map((l) => `  ${l.trim()}`).join('\n')
const TAIL = `\n## Do this\n\n${'1. Count once.\n'.repeat(36)}\n## Verify\n\nReport which checks were run.\n`
const skill = ({ name = 'hit-count', description = DESCRIPTION, extra = '', body = '# Hit count\n\nCount the damage events of one swing.\n', tail = TAIL } = {}) =>
  `---\nname: ${name}\ndescription: >-\n${folded(description)}\n${extra}---\n\n${body}${tail}`
const everything = { dir: 'hit-count', skillFile: () => true, pluginFile: () => true }
const nothing = { dir: 'hit-count', skillFile: () => false, pluginFile: () => false }

test('frontmatter: folded and literal blocks, booleans and quoted values are read', () => {
  const { data, body } = parseFrontmatter('---\nname: a-skill\ndescription: >-\n  first line\n  second line\n\n  new paragraph\nnotes: |\n  kept\n  as written\ndisable-model-invocation: true\nargument-hint: "[--json] <file>"\nplain: it\'s fine\nsingle: \'a: b\'\n---\n\n# Title\ntext\n')
  assert.equal(data.name, 'a-skill')
  assert.equal(data.description, 'first line second line\nnew paragraph')
  assert.equal(data.notes, 'kept\nas written\n')
  assert.equal(data['disable-model-invocation'], true)
  assert.equal(data['argument-hint'], '[--json] <file>')
  assert.equal(data.plain, "it's fine")
  assert.equal(data.single, 'a: b')
  assert.equal(body, '\n# Title\ntext\n')
})

test('frontmatter: anything outside the subset is rejected with the line and the reason', () => {
  assert.throws(() => parseFrontmatter('\n---\nname: x\n---\n'), /must start with/)
  assert.throws(() => parseFrontmatter('# Title\n'), /must start with/)
  assert.throws(() => parseFrontmatter('---\nname: x\n'), /no closing/)
  assert.throws(() => parseFrontmatter('---\ntools:\n  - Read\n---\n'), /line 3: expected "key: value"/)
  assert.throws(() => parseFrontmatter('---\ntools: [Read, Grep]\n---\n'), /line 2: lists, maps/)
  assert.throws(() => parseFrontmatter('---\ndescription: Use when: it breaks\n---\n'), /line 2: a plain value cannot contain/)
  assert.throws(() => parseFrontmatter('---\nname: a\nname: b\n---\n'), /"name" is given twice/)
  assert.throws(() => parseFrontmatter('---\nhint: "open\n---\n'), /not closed/)
})

test('skill: a file that follows the rules has no findings', () => {
  assert.equal(parseFrontmatter(skill()).data.description, DESCRIPTION)
  const body = '# Hit count\n\nRun `node "${CLAUDE_PLUGIN_ROOT}/scripts/count.mjs"` and read ${CLAUDE_SKILL_DIR}/kit/hit-kit.mjs.\nFor Godot read `references/godot.md`.\n'
  assert.deepEqual(checkSkill(skill({ body }), everything), [])
  assert.deepEqual(checkSkill(skill({ body, description: ACTION_DESCRIPTION, extra: `${ACTION}argument-hint: "<scene>"\n` }), everything), [])
})

test('skill: a knowledge description is 200 to 420 characters with its three parts in order', () => {
  const found = (description) => messages(checkSkill(skill({ description }), everything))
  assert.equal(found(sized(DESCRIPTION, 420)), '')
  assert.equal(found(sized('Counts hits. Use when a hit lands twice. Türkçe: vuruş iki kez. Not for feel.', 200)), '')
  assert.equal(found(sized(DESCRIPTION, 421)), 'description is 421 characters')
  assert.equal(found(sized('Counts hits. Use when a hit lands twice. Türkçe: vuruş iki kez. Not for feel.', 199)), 'description is 199 characters')
  assert.match(checkSkill(skill({ description: sized(DESCRIPTION, 421) }), everything)[0].fix, /200 to 420 characters for a knowledge skill/)
  assert.equal(found(DESCRIPTION.replace('Use when', 'Apply if')), 'description has no "Use when" part')
  assert.equal(found(DESCRIPTION.replace('Türkçe:', 'Turkish:')), 'description has no "Türkçe:" part')
  assert.equal(found(DESCRIPTION.replace('Not for', 'Skip for')), 'description has no "Not for" part')
  const swapped = sized('Counts how many times one swing damages a target. Not for tuning how a hit feels. Türkçe: vuruş iki kez hasar veriyor. Use when a hit lands twice.', 220)
  assert.equal(found(swapped), 'description parts are in the wrong order')
})

test('skill: an action description is 90 to 240 characters and needs only the Turkish phrase', () => {
  const found = (description) => messages(checkSkill(skill({ description, extra: ACTION }), everything))
  assert.equal(found(sized(ACTION_DESCRIPTION, 240)), '')
  assert.equal(found(sized('Counts the hits of one swing. Türkçe: vuruşu say.', 90)), '')
  assert.equal(found(sized(ACTION_DESCRIPTION, 241)), 'description is 241 characters')
  assert.equal(found(sized('Counts the hits of one swing. Türkçe: vuruşu say.', 89)), 'description is 89 characters')
  assert.match(checkSkill(skill({ description: DESCRIPTION, extra: ACTION }), everything)[0].fix, /90 to 240 characters for an action skill/)
  assert.equal(found(ACTION_DESCRIPTION.replace('Türkçe:', 'Turkish:')), 'description has no "Türkçe:" part')
  assert.equal(found(`${ACTION_DESCRIPTION} Use when a hit lands twice.`), 'an action description has a "Use when" part')
  assert.equal(found(`${ACTION_DESCRIPTION} Not for tuning.`), 'an action description has a "Not for" part')
})

test('skill: the description is a folded block', () => {
  const front = (description) => `---\nname: hit-count\n${description}\n---\n\n# Hit count\n${TAIL}`
  assert.equal(messages(checkSkill(front(`description: |\n${folded(DESCRIPTION)}`), everything)), 'description is not a folded block')
  assert.equal(messages(checkSkill(front(`description: ${JSON.stringify(DESCRIPTION)}`), everything)), 'description is not a folded block')
  assert.deepEqual(checkSkill(front(`description: >-\n${folded(DESCRIPTION)}`).replace(/\n/g, '\r\n'), everything), [], 'a CRLF checkout reads the same')
})

test('skill: frontmatter rules', () => {
  const cases = [
    [skill({ extra: 'allowed-tools: Read\n' }), /key "allowed-tools" is not allowed/],
    [skill({ name: 'other-name' }), /"name" is "other-name" but the folder is "hit-count"/],
    [skill({ name: 'Broken_Skill' }), /"name" is "Broken_Skill" but the folder is "hit-count"/],
    [skill({ extra: 'disable-model-invocation: yes\n' }), /"disable-model-invocation" is not true or false/],
    [skill({ extra: 'argument-hint: "<scene>"\n' }), /"argument-hint" is on a knowledge skill/],
    [skill({ extra: 'disable-model-invocation: false\nargument-hint: "<scene>"\n' }), /"argument-hint" is on a knowledge skill/],
    ['# No frontmatter\n', /frontmatter: the file must start with/],
    ['---\nname: hit-count\n---\n\nBody\n', /"description" is missing/],
  ]
  for (const [text, expected] of cases) assert.match(messages(checkSkill(text, everything)), expected)
  assert.ok(checkSkill(skill({ extra: 'allowed-tools: Read\n' }), everything).every((f) => f.level === 'error' && f.fix))
})

test('skill: names taken by the linked plugins are refused', () => {
  assert.match(messages(checkSkill(skill({ name: 'game-feel' }), { ...everything, dir: 'game-feel' })), /already a skill of the linked gamedev plugin/)
  assert.match(messages(checkSkill(skill({ name: 'threejs-water' }), { ...everything, dir: 'threejs-water' })), /"threejs-" prefix belongs to/)
})

test('skill: the folder name is kebab-case', () => {
  for (const name of ['Broken_Skill', 'hitCount', 'hit--count', '-hit', 'hit-']) {
    assert.equal(messages(checkSkill(skill({ name }), { ...everything, dir: name })), `folder name "${name}" is not kebab-case`)
  }
  assert.deepEqual(checkSkill(skill({ name: 'hit-count-2' }), { ...everything, dir: 'hit-count-2' }), [])
})

test('skill: an empty body and a missing section are errors, a body outside 40 to 150 lines is a warning', () => {
  const found = (options) => checkSkill(skill({ tail: '', ...options }), everything).map((f) => [f.level, f.message])
  const sections = '# T\n## Do this\n## Verify\n'
  assert.deepEqual(found({ body: '' }), [['error', 'the body is empty']])
  assert.deepEqual(found({ body: '\n  \n' }), [['error', 'the body is empty']])
  assert.deepEqual(found({ body: `${sections}${'line\n'.repeat(37)}` }), [])
  assert.deepEqual(found({ body: `${sections}${'line\n'.repeat(36)}` }), [['warning', 'body is 39 lines']])
  assert.deepEqual(found({ body: `${sections}${'line\n'.repeat(147)}` }), [])
  assert.deepEqual(found({ body: `${sections}${'line\n'.repeat(148)}` }), [['warning', 'body is 151 lines']])
  assert.deepEqual(found({ body: `# T\n## Do this\n${'line\n'.repeat(40)}` }), [['error', 'body has no "## Verify" section']])
  assert.deepEqual(found({ body: `# T\n### Do this\nSee ## Do this.\n## Verify\n${'line\n'.repeat(40)}` }), [['error', 'body has no "## Do this" section']])
})

test('skill: every file the body points at must exist', () => {
  const body = 'Run "${CLAUDE_PLUGIN_ROOT}/scripts/count.mjs" then read ${CLAUDE_SKILL_DIR}/kit/hit-kit.mjs.\nSee `references/godot.md` and references/godot.md again, and `references/<engine>.md` in general.\n'
  const found = checkSkill(skill({ body }), nothing)
  assert.deepEqual(found.map((f) => f.message), [
    '${CLAUDE_PLUGIN_ROOT}/scripts/count.mjs does not exist',
    '${CLAUDE_SKILL_DIR}/kit/hit-kit.mjs does not exist',
    'references/godot.md is mentioned but does not exist',
  ])
  const asked = []
  checkSkill(skill({ body }), { dir: 'hit-count', skillFile: (p) => asked.push(`skill:${p}`), pluginFile: (p) => asked.push(`plugin:${p}`) })
  assert.deepEqual(asked, ['plugin:scripts/count.mjs', 'skill:kit/hit-kit.mjs', 'skill:references/godot.md'])
})

test('paths: a reference file or an agent may name only files inside its own plugin', () => {
  const exists = { skillFile: (p) => p === 'kit/hit-kit.mjs', pluginFile: (p) => p === 'scripts/count.mjs' || p === 'skills/' }
  const found = (text) => checkPaths(text, exists).map((f) => f.message)
  assert.deepEqual(found('Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/count.mjs"`, read ${CLAUDE_SKILL_DIR}/kit/hit-kit.mjs and ${CLAUDE_PLUGIN_ROOT}/skills/<name>/SKILL.md.'), [])
  assert.deepEqual(found('Run ${CLAUDE_PLUGIN_ROOT}/scripts/nope.mjs, then ${CLAUDE_PLUGIN_ROOT}/scripts/nope.mjs again.'), ['${CLAUDE_PLUGIN_ROOT}/scripts/nope.mjs does not exist'])
  // The file exists in the repo, but an installed plugin has only its own folder.
  const everywhere = { skillFile: () => true, pluginFile: () => true }
  assert.deepEqual(checkPaths('Run ${CLAUDE_PLUGIN_ROOT}/../studio-core/scripts/engine-detect.mjs and ${CLAUDE_SKILL_DIR}/../../scripts/count.mjs.', everywhere).map((f) => f.message), [
    '${CLAUDE_PLUGIN_ROOT}/../studio-core/scripts/engine-detect.mjs goes through ".."',
    '${CLAUDE_SKILL_DIR}/../../scripts/count.mjs goes through ".."',
  ])
})

test('agent: allowed keys, name equal to the file name, a description of at most 300 characters, tools listed', () => {
  const agent = (front) => `---\n${front}\n---\n\nYou review frames.\n`
  assert.deepEqual(checkAgent(agent('name: frame-reviewer\ndescription: >-\n  Reviews one frame.\n  Türkçe: kareyi incele.\ntools: Read, Grep, Glob, Bash\ncolor: cyan\nmodel: sonnet'), 'frame-reviewer.md'), [])
  // YAML reads "Türkçe: ..." in a plain value as a nested key, so the description must be folded or quoted.
  assert.match(messages(checkAgent(agent('name: frame-reviewer\ndescription: Reviews one frame. Türkçe: kareyi incele.'), 'frame-reviewer.md')), /frontmatter: line 3: a plain value cannot contain/)
  assert.match(messages(checkAgent(agent('name: frame-reviewer\ndescription: x\npermissionMode: plan'), 'frame-reviewer.md')), /key "permissionMode" is not allowed/)
  assert.match(messages(checkAgent(agent('name: reviewer\ndescription: x'), 'frame-reviewer.md')), /"name" is "reviewer" but the file is "frame-reviewer.md"/)
  assert.match(messages(checkAgent(agent('name: frame-reviewer'), 'frame-reviewer.md')), /"description" is missing/)
  assert.match(messages(checkAgent(agent('name: frame-reviewer\ndescription: x\ntools:\n  - Read'), 'frame-reviewer.md')), /frontmatter: line 5/)
  assert.equal(messages(checkAgent(agent('name: frame-reviewer\ndescription: x'), 'frame-reviewer.md')), '"tools" is missing')
  const described = (n) => checkAgent(agent(`name: frame-reviewer\ndescription: >-\n${folded(sized('Reviews one frame. Türkçe: kareyi incele.', n))}\ntools: Read`), 'frame-reviewer.md')
  assert.deepEqual(described(300), [])
  assert.equal(messages(described(301)), 'description is 301 characters')
})

test('hooks: exec form with node, an existing script and a timeout of at most 30 seconds', () => {
  const handler = (extra = {}) => ({ type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/guard.mjs'], timeout: 10, ...extra })
  const config = (h) => ({ description: 'd', hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [h] }] } })
  const exists = (p) => p === 'hooks/guard.mjs'
  assert.deepEqual(checkHooks(config(handler()), exists), [])
  assert.match(messages(checkHooks({ PreToolUse: [] }, exists)), /no top-level "hooks" object/)
  assert.match(messages(checkHooks(config({ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/hooks/guard.mjs"', timeout: 10 }), exists)), /PreToolUse: a handler is not in exec form/)
  assert.match(messages(checkHooks(config(handler({ command: 'bash' })), exists)), /not in exec form/)
  assert.match(messages(checkHooks(config(handler({ args: ['hooks/guard.mjs'] })), exists)), /not in exec form/)
  assert.match(messages(checkHooks(config(handler({ args: ['${CLAUDE_PLUGIN_ROOT}/hooks/gone.mjs'] })), exists)), /hooks\/gone\.mjs does not exist/)
  assert.match(messages(checkHooks(config(handler({ timeout: undefined })), exists)), /has no timeout/)
  assert.match(messages(checkHooks(config(handler({ timeout: 31 })), exists)), /timeout is 31 seconds/)
  assert.equal(messages(checkHooks(config(handler({ timeout: '10' })), exists)), 'PreToolUse: timeout is "10"')
  assert.equal(messages(checkHooks(config(handler({ timeout: 0 })), exists)), 'PreToolUse: timeout is 0')
  assert.equal(messages(checkHooks(config(handler({ args: ['${CLAUDE_PLUGIN_ROOT}/../studio-core/hooks/guard.mjs'] })), () => true)), 'PreToolUse: ${CLAUDE_PLUGIN_ROOT}/../studio-core/hooks/guard.mjs goes through ".."')
  assert.deepEqual(checkHooks(config(handler({ timeout: 30 })), exists), [])
  assert.match(messages(checkHooks({ hooks: { Stop: {} } }, exists)), /Stop is not an array/)
  assert.match(messages(checkHooks({ hooks: { Stop: [{ hooks: [null] }] } }, exists)), /Stop: a handler is not an object/)
})

test('hooks: a file in the wrong shape is an error, not an empty list of handlers', () => {
  const handler = { type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/guard.mjs'], timeout: 10 }
  const found = (hooks) => messages(checkHooks({ hooks }, () => true))
  assert.equal(found({ Stop: [handler] }), 'Stop: a matcher group has no handlers in "hooks"', 'a handler placed straight in the event array')
  assert.equal(found({ Stop: [{ matcher: 'x' }] }), 'Stop: a matcher group has no handlers in "hooks"')
  assert.equal(found({ Stop: [{ hooks: [] }] }), 'Stop: a matcher group has no handlers in "hooks"')
  assert.equal(found({ Stop: [null] }), 'Stop: a matcher group has no handlers in "hooks"')
  assert.equal(found({ PreTooluse: [{ matcher: 'Bash', hooks: [handler] }] }), '"PreTooluse" is not a hook event')
  assert.equal(found({ PostTooluse: [handler] }), '"PostTooluse" is not a hook event\nPostTooluse: a matcher group has no handlers in "hooks"')
  for (const event of ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'Stop', 'SubagentStop', 'SessionEnd']) assert.equal(found({ [event]: [{ hooks: [handler] }] }), '')
})

const good = { name: 'hit-feel', version: '0.1.0', description: 'd', author: { name: 'A' }, license: 'MIT', network: { hosts: [] }, dependencies: ['studio-core'] }

test('plugin manifest: name, required fields, network and reserved prefixes', () => {
  assert.deepEqual(checkPluginManifest(good, 'hit-feel'), [])
  assert.match(messages(checkPluginManifest(good, 'other')), /"name" is "hit-feel" but the folder is "other"/)
  assert.match(messages(checkPluginManifest('text', 'hit-feel')), /is not a JSON object/)
  const bare = messages(checkPluginManifest({ name: 'hit-feel', author: {} }, 'hit-feel'))
  for (const key of ['version', 'description', 'license', 'author.name', 'network']) assert.match(bare, new RegExp(`"${key}" is missing`))
  for (const name of ['claude-games', 'anthropic-games', 'anthropics-games', 'cc-plugin-games']) {
    assert.match(messages(checkPluginManifest({ ...good, name }, name)), /is reserved for Anthropic/)
  }
})

test('plugin manifest: values have the right type and the keys this repo leaves out are refused', () => {
  const found = (change) => messages(checkPluginManifest({ ...good, ...change }, 'hit-feel'))
  assert.equal(found({ version: 'banana' }), '"version" is "banana"')
  assert.equal(found({ version: '0.1' }), '"version" is "0.1"')
  assert.equal(found({ version: 1 }), '"version" is not a string')
  assert.equal(found({ description: ['d'] }), '"description" is not a string')
  for (const network of ['none', null, [], {}, { hosts: 'example.org' }, { hosts: [1] }]) assert.equal(found({ network }), '"network" is not an object with a "hosts" array of host names', JSON.stringify(network))
  assert.equal(found({ network: { hosts: ['cdn.jsdelivr.net'] } }), '')
  for (const key of ['homepage', 'repository']) assert.match(checkPluginManifest({ ...good, [key]: 'https://example.org' }, 'hit-feel').map((f) => `${f.message} / ${f.fix}`).join('\n'), new RegExp(`^"${key}" is not declared in this repo / Remove it; this repo does not declare it\\.$`))
  for (const key of ['skills', 'agents', 'commands', 'hooks']) assert.match(checkPluginManifest({ ...good, [key]: './nope' }, 'hit-feel').map((f) => `${f.message} / ${f.fix}`).join('\n'), new RegExp(`^"${key}" is not declared in this repo / Remove it; default folders are found automatically\\.$`))
  assert.equal(found({ mcpServers: { godot: { command: 'node' } }, userConfig: { guard_mode: { type: 'string' } }, keywords: ['hit'] }), '')
})

test('plugin manifest: every plugin with content of its own depends on studio-core', () => {
  const found = (dependencies, name = 'hit-feel', options) => messages(checkPluginManifest({ ...good, name, dependencies }, name, options))
  assert.equal(found(undefined), '"dependencies" does not list "studio-core"')
  assert.equal(found([]), '"dependencies" does not list "studio-core"')
  assert.equal(found(['perf-budget', 'studio-core-extras']), '"dependencies" does not list "studio-core"')
  assert.equal(found('studio-core'), '"dependencies" is not an array')
  for (const form of ['studio-core', 'studio-core@oyun-atolyesi', { name: 'studio-core' }]) assert.equal(found(['perf-budget', form]), '', JSON.stringify(form))
  assert.equal(found(undefined, 'studio-core'), '', 'studio-core does not depend on itself')
  assert.equal(found(['atolye', 'gamedev'], 'atolye-full', { bundle: true }), '', 'a bundle only installs other plugins')
})

test('dependencies: every name is a plugin of this marketplace', () => {
  const offered = { plugins: new Set(['studio-core', 'render-pipeline', 'gamedev']), marketplace: 'oyun-atolyesi' }
  const found = (dependencies) => messages(checkDependencies({ dependencies }, offered))
  assert.equal(found(['studio-core', 'gamedev', 'render-pipeline@oyun-atolyesi', { name: 'studio-core' }, { name: 'gamedev', marketplace: 'oyun-atolyesi' }]), '')
  assert.equal(found(['studio-core', 'render-pipline']), 'dependency "render-pipline" is not a plugin of this marketplace')
  assert.equal(found([{ name: 'hit-fel', version: '0.1.0' }]), 'dependency "hit-fel" is not a plugin of this marketplace')
  assert.equal(found(['hit-fel@oyun-atolyesi']), 'dependency "hit-fel" is not a plugin of this marketplace')
  assert.equal(found(['x@other', { name: 'y', marketplace: 'other' }]), '', 'a plugin of another marketplace cannot be checked offline')
  assert.equal(found(undefined), '')
  assert.equal(found('studio-core'), '', 'checkPluginManifest reports a value that is not an array')
})

test('imports: a plugin script reads only its own folder and node: built-ins', () => {
  const found = (text, file = 'hooks/guard.mjs', mapped) => checkImports(text, file, mapped).map((f) => f.message)
  const outside = (spec) => `imports ${spec}, which is outside the plugin folder`
  const foreign = (spec) => `imports "${spec}", which is neither a file of the plugin nor a node: built-in`
  const fine = [
    "import { run } from './lib/hook-io.mjs'",
    "import { check } from '../scripts/ledger.mjs'",
    "import {\n  join,\n  dirname,\n} from 'node:path'",
    "import * as fs from 'node:fs'",
    "import assert, { equal } from 'node:assert/strict'",
    "export { detect } from '../scripts/engine-detect.mjs'",
    "export * from './lib/project.mjs'",
    "import 'node:test'",
    "const os = await import('node:os')",
    "export const BELOW = 'below documented minimum'",
    "export function from(a) { return importMapKeys(a) }",
    "// import the helper from 'left-pad' is what this repo avoids",
    "if (import.meta.url) required('x')",
  ].join('\n')
  assert.deepEqual(found(fine), [])
  assert.deepEqual(found("import { run } from '../../../shared/hook-io.mjs'"), [outside('../../../shared/hook-io.mjs')])
  assert.deepEqual(found("import { walk } from '../../scripts/lib/repo.mjs'"), [outside('../../scripts/lib/repo.mjs')], 'the repo tools, not the scripts of the plugin')
  assert.deepEqual(found("export { detect } from '../../../studio-core/scripts/engine-detect.mjs'", 'hooks/lib/project.mjs'), [outside('../../../studio-core/scripts/engine-detect.mjs')])
  assert.deepEqual(found("import a from 'node:fs'; import b from '../../x.mjs'\nimport '../../y.mjs'\nawait import('../../z.mjs')"), ['../../x.mjs', '../../y.mjs', '../../z.mjs'].map(outside))
  assert.deepEqual(found("import leftPad from 'left-pad'\nconst _ = require('lodash')\nawait import('chalk')\nimport 'core-js'\nimport fs from 'fs'\nimport x from '/tmp/x.mjs'"), ['left-pad', 'lodash', 'chalk', 'core-js', 'fs', '/tmp/x.mjs'].map(foreign))
  assert.deepEqual(found("import a from 'left-pad'\nimport b from 'left-pad'"), [foreign('left-pad')], 'one finding per module')
  assert.ok(checkImports("import a from 'left-pad'\nimport b from '../../x.mjs'", 'hooks/guard.mjs').every((f) => f.level === 'error' && f.fix))

  // A browser file may import what an import map in the plugin's own HTML declares.
  const page = '<script type="importmap">\n{ "imports": { "three": "https://cdn.example/three.module.js", "three/addons/": "https://cdn.example/jsm/" } }\n</script>\n<script type="module" src="./src/main.js"></script>'
  assert.deepEqual(importMapKeys(page), ['three', 'three/addons/'])
  assert.deepEqual(importMapKeys('<script type="importmap">{ not json }</script><p>no map</p>'), [])
  const browser = "import * as THREE from 'three'\nimport { OrbitControls } from 'three/addons/controls/OrbitControls.js'\nimport { reset } from './game.js'"
  assert.deepEqual(found(browser, 'skills/new-slice/template/src/main.js', importMapKeys(page)), [])
  assert.deepEqual(found(browser, 'skills/new-slice/template/src/main.js'), [foreign('three'), foreign('three/addons/controls/OrbitControls.js')])
  assert.deepEqual(found("import x from 'three-stdlib'", 'skills/new-slice/template/src/main.js', importMapKeys(page)), [foreign('three-stdlib')])
})

test('README: word count, the exact install line and a Turkish section', () => {
  const words = 'A plugin that checks hits. '.repeat(10)
  const good = `# hit-feel\n\n${words}\n\n\`\`\`\n${installLine('hit-feel')}\n\`\`\`\n\n## Türkçe\n\nTek vuruş tek hasar verir.\n`
  assert.equal(installLine('hit-feel'), '/plugin install hit-feel --marketplace UmutKDev/oyun-atolyesi')
  assert.deepEqual(checkReadme(good, 'hit-feel'), [])
  assert.deepEqual(checkReadme(good.replace(/```\n/g, '').replace(installLine('hit-feel'), `- \`${installLine('hit-feel')}\``), 'hit-feel'), [])
  assert.match(messages(checkReadme(good, 'hit-feel-pro')), /install line is missing/)
  assert.match(messages(checkReadme(good.replace('UmutKDev/oyun-atolyesi', 'someone/else'), 'hit-feel')), /install line is missing/)
  assert.match(messages(checkReadme(good.replace('## Türkçe', '## Turkish'), 'hit-feel')), /no "## Türkçe" section/)
  assert.match(messages(checkReadme(`# hit-feel\n\n${installLine('hit-feel')}\n\n## Türkçe\n`, 'hit-feel')), /README has \d+ words/)
  assert.equal(messages(checkReadme(good, 'hit-feel', { dependsOnCore: true })), 'the README does not mention studio-core')
  assert.deepEqual(checkReadme(good.replace('## Türkçe', 'Installing it installs studio-core too.\n\n## Türkçe'), 'hit-feel', { dependsOnCore: true }), [])
})

test('marketplace: sources exist with a manifest, names are unique, every plugin folder is listed', () => {
  const market = { plugins: [{ name: 'alpha', source: './plugins/alpha' }, { name: 'linked', source: { source: 'github', repo: 'o/r', sha: PIN } }] }
  const paths = new Set(['plugins/alpha', 'plugins/alpha/.claude-plugin/plugin.json'])
  const has = (p) => paths.has(p)
  assert.deepEqual(checkMarketplace(market, { pluginDirs: ['alpha'], has }), [])
  assert.match(messages(checkMarketplace({}, { pluginDirs: [], has })), /"plugins" is missing/)
  assert.match(messages(checkMarketplace(market, { pluginDirs: ['alpha', 'beta'], has })), /plugins\/beta is not listed/)
  assert.match(messages(checkMarketplace(market, { pluginDirs: ['alpha'], has: (p) => p === 'plugins/alpha' })), /has no \.claude-plugin\/plugin\.json/)
  assert.match(messages(checkMarketplace(market, { pluginDirs: [], has: () => false })), /source "\.\/plugins\/alpha" of "alpha" does not exist/)
  const twice = { plugins: [...market.plugins, { name: 'alpha', source: './plugins/alpha' }] }
  assert.match(messages(checkMarketplace(twice, { pluginDirs: ['alpha'], has })), /"alpha" is listed more than once/)
})

test('marketplace: a local entry carries the name of its plugin folder and a source that starts with "./"', () => {
  const paths = new Set(['plugins/alpha', 'plugins/alpha/.claude-plugin/plugin.json'])
  const found = (entry) => messages(checkMarketplace({ plugins: [entry] }, { pluginDirs: ['alpha'], has: (p) => paths.has(p) }))
  assert.equal(found({ name: 'alpha', source: './plugins/alpha/' }), '')
  assert.equal(found({ name: 'alfa', source: './plugins/alpha' }), 'entry "alfa" points at plugins/alpha')
  assert.equal(found({ source: './plugins/alpha' }), 'entry "" points at plugins/alpha')
  assert.equal(found({ name: 'alpha', source: 'plugins/alpha' }), 'source "plugins/alpha" of "alpha" does not start with "./"')
})

test('pins: a linked plugin must carry the same commit as the registry', () => {
  const market = (sha) => ({ plugins: [{ name: 'local', source: './plugins/local' }, { name: 'linked', source: { source: 'github', repo: 'Owner/Repo', sha } }] })
  const registry = { entries: [{ url: 'https://github.com/owner/repo', pin: PIN }] }
  assert.deepEqual(checkPins(market(PIN), registry), [])
  assert.match(messages(checkPins(market('b'.repeat(40)), registry)), /"linked" is pinned to b{40} but references\/registry\.json says a{40}/)
  assert.match(messages(checkPins(market(undefined), registry)), /pinned to no sha/)
  assert.match(messages(checkPins(market(PIN), { entries: [] })), /"linked" has no entry in references\/registry\.json/)
  const byUrl = { plugins: [{ name: 'linked', source: { source: 'url', url: 'https://github.com/owner/repo.git', sha: PIN } }] }
  assert.deepEqual(checkPins(byUrl, registry), [])
})

test('cross-references: own plugins must resolve, plugins outside the repo are left alone', () => {
  const index = new Map([['studio-core', new Set(['engine-version-check', 'frame-reviewer'])], ['atolye', new Set()], ['atolye-full', new Set()]])
  const fine = 'Load `studio-core:engine-version-check`, run /studio-core:engine-version-check, ask @agent-studio-core:frame-reviewer.\nIf installed, also load `gamedev:camera-systems` and threejs-skills:threejs-fundamentals. studio-core: the method. See studio-core:version_guard.'
  assert.deepEqual(checkCrossRefs(fine, index), [])
  const found = checkCrossRefs('Use studio-core:baseline, then studio-core:baseline again and atolye-full:everything.', index)
  assert.deepEqual(found.map((f) => f.message), ['studio-core:baseline does not resolve to a skill, agent or workflow', 'atolye-full:everything does not resolve to a skill, agent or workflow'])
  assert.deepEqual(checkCrossRefs('anything', new Map()), [])
  assert.deepEqual(findCrossRefs('studio-core:a then atolye-full:b, not gamedev:c', index.keys()), [['studio-core', 'a'], ['atolye-full', 'b']])
})

test('action skills: a text Claude reads names them as a command the user runs', () => {
  const actions = ['studio-core:baseline', 'hit-feel:add-juice']
  assert.deepEqual(checkActionMentions('The user can run `/studio-core:baseline`, or "/hit-feel:add-juice 60". Load studio-core:baseline-frame and my-studio-core:baseline.', actions), [])
  const found = checkActionMentions('Load `studio-core:baseline`, then studio-core:baseline again and (hit-feel:add-juice). The user can also run /hit-feel:add-juice.', actions)
  assert.deepEqual(found.map((f) => f.message), ['studio-core:baseline is an action skill and is named without a leading slash', 'hit-feel:add-juice is an action skill and is named without a leading slash'])
  assert.ok(found.every((f) => f.level === 'error' && f.fix.includes('the user can run /')))
  assert.deepEqual(checkActionMentions('Load studio-core:baseline.', []), [])
})

const hooksJson = { description: 'd', hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node', args: ['${CLAUDE_PLUGIN_ROOT}/hooks/guard.mjs'], timeout: 10 }] }] } }
const cleanRepo = () => ({
  '.claude-plugin/marketplace.json': { name: 'm', owner: { name: 'o' }, plugins: [{ name: 'alpha', source: './plugins/alpha' }, { name: 'pack', source: './plugins/pack' }, { name: 'linked', source: { source: 'github', repo: 'o/r', sha: PIN } }, { name: 'studio-core', source: { source: 'github', repo: 'o/r', sha: PIN } }] },
  'references/registry.json': { entries: [{ url: 'https://github.com/o/r', pin: PIN }] },
  'shared/hook-io.mjs': 'export const shared = 1\n',
  'plugins/alpha/.claude-plugin/plugin.json': { name: 'alpha', version: '0.1.0', description: 'd', author: { name: 'A' }, license: 'MIT', network: { hosts: [] }, dependencies: ['studio-core'] },
  // A README is written for people and lists the action skill by its bare name.
  'plugins/alpha/README.md': `# alpha\n\n${'A plugin that checks hits. '.repeat(10)}Installing it installs studio-core too.\n\n| \`alpha:count-now\` | action |\n\n${installLine('alpha')}\n\n## Türkçe\n\nVuruşları sayar.\n`,
  'plugins/alpha/skills/hit-count/SKILL.md': skill({ body: '# Hit count\n\nRun "${CLAUDE_PLUGIN_ROOT}/scripts/count.mjs", read ${CLAUDE_SKILL_DIR}/kit/tool.mjs and `references/godot.md`.\nThen ask alpha:reviewer. If installed, load gamedev:game-feel. The user can run `/alpha:count-now`.\n' }).replace('hit-feel:impact-layers', 'alpha:reviewer'),
  'plugins/alpha/skills/count-now/SKILL.md': skill({ name: 'count-now', description: ACTION_DESCRIPTION, extra: ACTION }),
  // A bundle has no content of its own, so it does not have to depend on studio-core.
  'plugins/pack/.claude-plugin/plugin.json': { name: 'pack', version: '0.1.0', description: 'd', author: { name: 'A' }, license: 'MIT', network: { hosts: [] }, dependencies: ['alpha'] },
  'plugins/pack/README.md': `# pack\n\n${'A bundle that installs alpha. '.repeat(10)}\n\n${installLine('pack')}\n\n## Türkçe\n\nAlpha eklentisini kurar.\n`,
  // A browser file: the import map of the page next to it declares the module it imports.
  'plugins/alpha/skills/hit-count/kit/tool.mjs': "import * as THREE from 'three'\nexport {}\n",
  'plugins/alpha/skills/hit-count/kit/index.html': '<script type="importmap">{ "imports": { "three": "https://cdn.example/three.module.js" } }</script>\n',
  'plugins/alpha/skills/godot-side/SKILL.md': skill({ name: 'godot-side', body: '# Godot side\n\nLoad `alpha:hit-count` and read its `references/godot.md`. For a full pass run /alpha:deep-audit.\n' }).replace('hit-feel:impact-layers', 'alpha:hit-count'),
  'plugins/alpha/workflows/deep-audit.js': 'export const meta = {}\n',
  'plugins/alpha/skills/hit-count/references/godot.md': '# Godot\n\nRun `node "${CLAUDE_PLUGIN_ROOT}/scripts/count.mjs"` and read ${CLAUDE_SKILL_DIR}/kit/tool.mjs.\n',
  'plugins/alpha/scripts/count.mjs': 'export {}\n',
  'plugins/alpha/agents/reviewer.md': '---\nname: reviewer\ndescription: Reviews a hit count.\ntools: Read, Grep, Glob, Bash\n---\n\nYou review. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/count.mjs"`.\n',
  'plugins/alpha/hooks/hooks.json': hooksJson,
  'plugins/alpha/hooks/guard.mjs': "import { existsSync } from 'node:fs'\nimport { shared } from './lib/hook-io.mjs'\nexport * from '../scripts/count.mjs'\n",
  'tests/alpha/hooks.test.mjs': '',
  'plugins/alpha/hooks/lib/hook-io.mjs': 'export const shared = 1\n',
})

test('whole repo: a small repo that follows every rule has no findings', () => {
  const root = tempProject(cleanRepo())
  try {
    assert.deepEqual(validateRepo(root), [])
    assert.equal(format([]), 'No findings.')
  } finally { rmSync(root, { recursive: true }) }
})

test('whole repo: each kind of mistake is reported once, on the file that has it', () => {
  const clean = cleanRepo()
  delete clean['tests/alpha/hooks.test.mjs']
  const root = tempProject({
    ...clean,
    'plugins/alpha/README.md': clean['plugins/alpha/README.md'].replace('studio-core', 'the core plugin'),
    'plugins/alpha/hooks/guard.mjs': "import { shared } from '../../../shared/hook-io.mjs'\nimport leftPad from 'left-pad'\n",
    'plugins/pack/.claude-plugin/plugin.json': { ...clean['plugins/pack/.claude-plugin/plugin.json'], dependencies: ['alpha', 'alhpa', 'other@elsewhere'] },
    'plugins/alpha/hooks/lib/hook-io.mjs': 'export const shared = 2\n',
    'plugins/alpha/skills/empty/notes.txt': 'no SKILL.md here\n',
    'plugins/alpha/data/broken.json': '{ "a": 1, }',
    'plugins/alpha/hooks/hooks.json': { description: 'd', hooks: { PreTooluse: hooksJson.hooks.PreToolUse[0].hooks } },
    'plugins/alpha/skills/hit-count/references/godot.md': '# Godot\n\nThen load `alpha:count-now` and run ${CLAUDE_PLUGIN_ROOT}/../beta/count.mjs.\n',
    'plugins/alpha/agents/reviewer.md': '---\nname: reviewer\ndescription: Reviews a hit count.\n---\n\nYou review. Run ${CLAUDE_PLUGIN_ROOT}/scripts/nope.mjs.\n',
    'plugins/beta/skills/hit-count/SKILL.md': skill({ body: '# Hit count\n\nThen use alpha:count-now.\n' }).replace('hit-feel:impact-layers', 'alpha:missing-skill'),
  })
  try {
    const findings = validateRepo(root)
    const got = findings.map((f) => `${f.file}: ${f.message}`)
    const expected = [
      /^\.claude-plugin\/marketplace\.json: plugins\/beta is not listed in the marketplace$/,
      /^plugins\/alpha\/README\.md: the README does not mention studio-core$/,
      /^plugins\/alpha\/agents\/reviewer\.md: "tools" is missing$/,
      /^plugins\/alpha\/agents\/reviewer\.md: \$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/nope\.mjs does not exist$/,
      /^plugins\/alpha\/data\/broken\.json: is not valid JSON/,
      /^plugins\/alpha\/hooks\/hooks\.json: "PreTooluse" is not a hook event$/,
      /^plugins\/alpha\/hooks\/hooks\.json: PreTooluse: a matcher group has no handlers in "hooks"$/,
      /^plugins\/alpha\/hooks\/guard\.mjs: imports \.\.\/\.\.\/\.\.\/shared\/hook-io\.mjs, which is outside the plugin folder$/,
      /^plugins\/alpha\/hooks\/guard\.mjs: imports "left-pad", which is neither a file of the plugin nor a node: built-in$/,
      /^plugins\/alpha\/hooks\/lib\/hook-io\.mjs: is missing or differs from shared\/hook-io\.mjs$/,
      /^plugins\/alpha\/skills\/empty\/SKILL\.md: is missing$/,
      /^plugins\/alpha\/skills\/hit-count\/SKILL\.md: skill name "hit-count" is used by 2 plugins$/,
      /^plugins\/alpha\/skills\/hit-count\/references\/godot\.md: alpha:count-now is an action skill and is named without a leading slash$/,
      /^plugins\/alpha\/skills\/hit-count\/references\/godot\.md: \$\{CLAUDE_PLUGIN_ROOT\}\/\.\.\/beta\/count\.mjs goes through "\.\."$/,
      /^plugins\/beta\/\.claude-plugin\/plugin\.json: is missing$/,
      /^plugins\/beta\/README\.md: is missing$/,
      /^plugins\/beta\/skills\/hit-count\/SKILL\.md: alpha:count-now is an action skill and is named without a leading slash$/,
      /^plugins\/beta\/skills\/hit-count\/SKILL\.md: alpha:missing-skill does not resolve to a skill, agent or workflow$/,
      /^plugins\/beta\/skills\/hit-count\/SKILL\.md: skill name "hit-count" is used by 2 plugins$/,
      /^plugins\/pack\/\.claude-plugin\/plugin\.json: dependency "alhpa" is not a plugin of this marketplace$/,
      /^tests\/alpha\/hooks\.test\.mjs: is missing$/,
    ]
    for (const re of expected) assert.equal(got.filter((line) => re.test(line)).length, 1, `${re} in:\n${got.join('\n')}`)
    assert.equal(got.length, expected.length, got.join('\n'))
    const text = format(findings)
    assert.match(text, /^\.claude-plugin\/marketplace\.json\n {2}error {4}plugins\/beta is not listed in the marketplace\n {11}fix: /)
    assert.match(text, /\n21 errors, 0 warnings in 15 files$/)
  } finally { rmSync(root, { recursive: true }) }
})

test('whole repo: a missing marketplace manifest or shared helper is an error, not a crash', () => {
  const root = tempProject({ 'plugins/alpha/notes.txt': 'x' })
  try {
    const got = validateRepo(root).map((f) => `${f.file}: ${f.message}`)
    assert.ok(got.includes('.claude-plugin/marketplace.json: is missing'))
    assert.ok(got.includes('shared/hook-io.mjs: is missing'))
  } finally { rmSync(root, { recursive: true }) }
})

test('the taken-name list holds the 83 skills of the linked gamedev plugin', () => {
  assert.equal(TAKEN_SKILL_NAMES.size, 83)
  const file = `${repo}.claude-plugin/marketplace.json`
  const paths = existsSync(file) ? readJson(file).plugins.find((p) => p.name === 'gamedev')?.skills : undefined
  if (!paths) return
  // When the gamedev pin moves and upstream adds or renames a skill, this list must move with it.
  assert.deepEqual(paths.map((p) => p.split('/').at(-1)).sort(), [...TAKEN_SKILL_NAMES].sort())
})

test('CLI: --json prints the findings and the exit code is 1 exactly when there are errors', () => {
  const r = spawnSync(process.execPath, [`${repo}scripts/validate.mjs`, '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 })
  const out = JSON.parse(r.stdout)
  assert.equal(out.errors, out.findings.filter((f) => f.level === 'error').length)
  assert.equal(r.status, out.errors ? 1 : 0)
  for (const f of out.findings) assert.ok(f.file && f.message && f.fix && ['error', 'warning'].includes(f.level), JSON.stringify(f))
  assert.equal(spawnSync(process.execPath, [`${repo}scripts/validate.mjs`, '--nope'], { encoding: 'utf8' }).status, 2)
})
