#!/usr/bin/env node
// The repo's own linter. "claude plugin validate" checks manifests, but not frontmatter, the files a
// skill points at, or the conventions in CONTRIBUTING.md, so a mistake there would load silently.
// Every check is a pure function that returns findings; validateRepo() reads the files and calls them.
import { existsSync, readFileSync, statSync, realpathSync } from 'node:fs'
import { join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT, MARKETPLACE, REGISTRY, CONTENT_DIRS, listDirs, parseFrontmatter, readJson, registryEntryFor, walk } from './lib/repo.mjs'
import { SHARED, copyOf, staleCopies } from './sync-shared.mjs'

export const MARKETPLACE_REPO = 'UmutKDev/claude-game-workshop'

// Skill names the linked gamedev plugin already uses. A second skill with one of these names would
// collide when a user installs skills flat. Update this list together with the gamedev pin.
export const TAKEN_SKILL_NAMES = new Set(`
router godot-gdscript godot-nodes-scenes godot-signals-groups godot-2d-movement godot-tilemap godot-physics
godot-ui-control godot-animation godot-shaders godot-3d-essentials godot-resources godot-audio godot-multiplayer
godot-export godot-csharp godot-gdscript-headless-testing unity-csharp-scripting unity-input-system unity-physics
unity-animation unity-scriptableobjects unity-tilemap-2d unity-navmesh unity-build-pipeline unity-build-size
unreal-blueprints unreal-cpp-gameplay unreal-enhanced-input unreal-behavior-trees unreal-niagara unreal-packaging
ebitengine-game web-game-playtest phaser-core phaser-arcade-physics pixijs-rendering threejs-scene-setup
threejs-gltf-loading threejs-materials-lighting bevy-ecs pygame-core love2d-core defold-core roblox-luau
roblox-datastores roblox-ui roblox-networking roblox-characters roblox-physics roblox-studio-workflow
roblox-simulator-economy create-game-assets game-visuals game-ai procedural-gen dialogue-systems save-systems
audio-design shader-programming physics-tuning level-design input-systems game-feel game-ui-ux camera-systems
performance-optimization ai-behavior-trees-utility-ai platformer roguelike rpg fps-shooter tower-defense
card-game visual-novel survival-crafting puzzle game-loop game-jam prototype-fast steam-publish itch-publish
game-docs`.trim().split(/\s+/))

const RESERVED_PREFIXES = ['claude-', 'anthropic-', 'anthropics-', 'cc-plugin-']
const SKILL_KEYS = ['name', 'description', 'disable-model-invocation', 'argument-hint']
const AGENT_KEYS = ['name', 'description', 'tools', 'color', 'model']
// Every skill description is loaded into every session, so the limits are tight. An action skill
// (disable-model-invocation: true) is started by the user and needs no "Use when" or "Not for".
const KNOWLEDGE_DESCRIPTION = { min: 160, max: 360, parts: ['Use when', 'Not for'] }
const ACTION_DESCRIPTION = { min: 60, max: 200, parts: [], without: ['Use when', 'Not for'] }
const MAX_AGENT_DESCRIPTION = 260
// The repository is English only. The letters are written as escapes and each old name with a
// one-letter class, so this file passes its own rules.
const TURKISH_LABEL = /T[u\u00fc]rk[c\u00e7]e\s*:/i
const TURKISH_HEADING = /^#+\s*T[u\u00fc]rk[c\u00e7]e\s*$/im
const AUTHOR = 'Umut K\u0131z\u0131lo\u011flu'
const LANGUAGE_RULES = [
  { what: 'a Turkish letter', re: /[\u00e7\u011f\u0131\u0130\u00f6\u015f\u00fc\u00c7\u011e\u00d6\u015e\u00dc]/, fix: 'Write the text in English. Only the author\'s name and the files in ENGLISH_EXCEPTIONS (scripts/validate.mjs) keep Turkish letters.' },
  { what: 'an old name', re: /[a]tolye|MIMAR[I]|KAYNAK-ESLEM[E]|KATALO[G]|docs\/kayna[k]/i, fix: 'Use the new name: claude-game-workshop, game-workshop, game-workshop-full, game-records/, docs/ARCHITECTURE.md, docs/SOURCE-MAP.md, docs/CATALOG.md, docs/source/source-notes.md.' },
  { what: 'a timecode with a decimal comma', re: /(?<!\d)\d{2}:\d{2},\d/, fix: 'Write mm:ss.t with a decimal point, for example 00:18.3.' },
]
// Files that hold input in another language on purpose. Keep the list as short as it can be.
export const ENGLISH_EXCEPTIONS = [
  /^plugins\/studio-core\/hooks\/(vague-prompt|evidence-gate)\.mjs$/, // the Turkish wording these two hooks recognise
  /^tests\/studio-core\/[^/]+\.test\.mjs$/, // the prompts and reports that test that wording
]
const BODY_SECTIONS = ['## Do this', '## Verify']
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/
const VERSION = /^\d+\.\d+\.\d+$/
const CORE = 'studio-core'
// Turned on for the claude.ai account, where dependencies are not added; threads get every other plugin from their setup script.
const COORDINATOR = 'studio-coordinator'
// Layers: content about one engine lives in that engine's plugin, plugins/engine-<name>. The keys are
// the words a file name carries, the values the plugin that holds that engine's side of a method.
const ENGINE_PREFIX = 'engine-'
const ENGINE_HOMES = { godot: 'engine-godot', unity: 'engine-unity', unreal: 'engine-unreal', threejs: 'engine-web' }
const FORBIDDEN_MANIFEST_KEYS = {
  homepage: 'Remove it; this repo does not declare it.',
  repository: 'Remove it; this repo does not declare it.',
  skills: 'Remove it; default folders are found automatically.',
  agents: 'Remove it; default folders are found automatically.',
  commands: 'Remove it; default folders are found automatically.',
  hooks: 'Remove it; default folders are found automatically.',
}
// The hook lifecycle table of the Claude Code hooks reference as read on 2026-12-28. An event name
// outside it is ignored at runtime, so a misspelt one would switch the hook off silently.
const HOOK_EVENTS = new Set(`
SessionStart Setup UserPromptSubmit UserPromptExpansion PreSkillShellCommand PreToolUse PermissionRequest
PermissionDenied PostToolUse PostToolUseFailure PostToolBatch Notification MessageDisplay SubagentStart
SubagentStop TaskCreated TaskCompleted Stop StopFailure Interrupt TeammateIdle InstructionsLoaded ConfigChange
CwdChanged DirectoryAdded FileChanged WorktreeCreate WorktreeRemove PreCompact PostCompact PreModelSwitch
PostModelSwitch Elicitation ElicitationResult SessionEnd`.trim().split(/\s+/))
const PLUGIN_ROOT = '${CLAUDE_PLUGIN_ROOT}/'
const MAX_HOOK_TIMEOUT = 30
const MIN_BODY_LINES = 40
const MAX_BODY_LINES = 150

const error = (message, fix) => ({ level: 'error', message, fix })
const warning = (message, fix) => ({ level: 'warning', message, fix })
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const cleanSource = (source) => source.replace(/^\.\//, '').replace(/\/$/, '')
// A dependency is "name", "name@marketplace" or { "name", "marketplace" }.
const dependsOn = (manifest, name) => [].concat(manifest?.dependencies ?? []).some((d) => String(d?.name ?? d).split('@')[0] === name)

// has(relativePath) says whether a path exists under the marketplace root.
export function checkMarketplace(market, { pluginDirs, has }) {
  if (!Array.isArray(market?.plugins)) return [error('"plugins" is missing or is not an array', 'Add a "plugins" array with one entry per plugin.')]
  const out = []
  const seen = new Set()
  const listed = new Set()
  for (const p of market.plugins.filter((p) => p && typeof p === 'object')) {
    if (seen.has(p.name)) out.push(error(`plugin name "${p.name}" is listed more than once`, 'Keep one entry per plugin name.'))
    seen.add(p.name)
    if (typeof p.source !== 'string') continue
    if (!p.source.startsWith('./')) out.push(error(`source "${p.source}" of "${p.name}" does not start with "./"`, 'Write "./plugins/<name>".'))
    const dir = cleanSource(p.source)
    listed.add(dir)
    // The plugin manifest must carry the folder name, so this also keeps the entry equal to the "name" in plugin.json.
    if (p.name !== dir.split('/').at(-1)) out.push(error(`entry "${p.name ?? ''}" points at ${dir}`, 'Make the entry name equal to the plugin folder name, which is also the "name" in its plugin.json.'))
    if (!has(dir)) out.push(error(`source "${p.source}" of "${p.name}" does not exist`, 'Create the plugin folder or remove the entry.'))
    else if (!has(`${dir}/.claude-plugin/plugin.json`)) out.push(error(`source "${p.source}" of "${p.name}" has no .claude-plugin/plugin.json`, 'Add the plugin manifest.'))
  }
  for (const dir of pluginDirs) {
    if (!listed.has(`plugins/${dir}`)) out.push(error(`plugins/${dir} is not listed in the marketplace`, `Add an entry with "source": "./plugins/${dir}", or delete the folder.`))
  }
  // "renames" maps the name a plugin had to the name it has now, or to null when the plugin was
  // removed. A rename is finished when the old name is gone and the new one is offered.
  const renames = market.renames ?? {}
  if (typeof renames !== 'object' || Array.isArray(renames)) out.push(error('"renames" is not an object', 'Write { "<old plugin name>": "<new plugin name>" }.'))
  else for (const [old, now] of Object.entries(renames)) {
    if (now !== null && !seen.has(now)) out.push(error(`"renames" sends "${old}" to ${JSON.stringify(now)}, which is not a plugin of this marketplace`, 'Point at the name the plugin has now, or write null when the plugin was removed.'))
    if (seen.has(old) || pluginDirs.includes(old)) out.push(error(`"renames" lists "${old}", which is still a plugin`, 'Remove the entry, or finish the rename: move the folder and the marketplace entry to the new name.'))
  }
  return out
}

// A linked plugin is pinned in two places. They must agree, or the registry describes another commit.
export function checkPins(market, registry) {
  const out = []
  for (const p of market?.plugins ?? []) {
    if (!p.source || typeof p.source !== 'object') continue
    const entry = registryEntryFor(p.source, registry)
    if (!entry) out.push(error(`linked plugin "${p.name}" has no entry in ${REGISTRY}`, 'Add the repository to the registry with its pin, licence and caveats.'))
    else if (p.source.sha !== entry.pin) out.push(error(`"${p.name}" is pinned to ${p.source.sha ?? 'no sha'} but ${REGISTRY} says ${entry.pin}`, 'Change both files together when a pin moves.'))
  }
  return out
}

// bundle: the plugin has no skills, agents, hooks, scripts or workflows of its own and only installs other plugins.
export function checkPluginManifest(manifest, dir, { bundle = false } = {}) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) return [error('is not a JSON object', 'Write the manifest as an object with "name", "version" and the other fields.')]
  const out = []
  const name = String(manifest.name ?? '')
  if (name !== dir) out.push(error(`"name" is "${name}" but the folder is "${dir}"`, 'Make the name equal to the folder name.'))
  const prefix = RESERVED_PREFIXES.find((p) => name.startsWith(p))
  if (prefix) out.push(error(`name starts with "${prefix}", which is reserved for Anthropic's own plugins`, 'Name the plugin for what it does.'))
  for (const key of ['version', 'description', 'license']) {
    if (!manifest[key]) out.push(error(`"${key}" is missing`, `Add "${key}".`))
    else if (typeof manifest[key] !== 'string') out.push(error(`"${key}" is not a string`, `Write "${key}" as text in double quotes.`))
  }
  if (typeof manifest.version === 'string' && !VERSION.test(manifest.version)) out.push(error(`"version" is "${manifest.version}"`, 'Write three numbers separated by dots, for example "0.1.0".'))
  if (!manifest.author?.name) out.push(error('"author.name" is missing', 'Add "author": { "name": "..." }.'))
  if (!('network' in manifest)) out.push(error('"network" is missing', 'Add "network": { "hosts": [] } when the plugin itself reaches no host; otherwise list the hosts.'))
  else if (!Array.isArray(manifest.network?.hosts) || manifest.network.hosts.some((h) => typeof h !== 'string')) {
    out.push(error('"network" is not an object with a "hosts" array of host names', 'Write "network": { "hosts": [] }, or list the hosts the plugin reaches.'))
  }
  for (const [key, fix] of Object.entries(FORBIDDEN_MANIFEST_KEYS)) {
    if (key in manifest) out.push(error(`"${key}" is not declared in this repo`, fix))
  }
  const dependencies = manifest.dependencies ?? []
  if (!Array.isArray(dependencies)) out.push(error('"dependencies" is not an array', 'Write a list of plugin names, for example ["studio-core"].'))
  else if (name === COORDINATOR) {
    if (dependencies.length) out.push(error(`"${COORDINATOR}" has dependencies`, 'Remove them: the claude.ai account does not add a dependency, and a thread would get it twice.'))
  } else if (dependsOn(manifest, COORDINATOR)) out.push(error(`"dependencies" lists "${COORDINATOR}"`, 'Remove it: it comes from the claude.ai account, and two copies in a thread hide each other\'s skills.'))
  else if (name !== CORE && !bundle && !dependsOn(manifest, CORE)) {
    out.push(error(`"dependencies" does not list "${CORE}"`, `Add "dependencies": ["${CORE}"]: skills lean on ${CORE}'s skills and its records format, so the plugin must bring it along.`))
  }
  return out
}

// plugins: every plugin name this marketplace offers; marketplace: its own name. A dependency that
// names another marketplace cannot be checked offline and is left alone.
export function checkDependencies(manifest, { plugins, marketplace }) {
  const list = Array.isArray(manifest?.dependencies) ? manifest.dependencies : []
  return list.flatMap((d) => {
    const [name, from = d?.marketplace] = String(d?.name ?? d).split('@')
    if ((from && from !== marketplace) || plugins.has(name)) return []
    return [error(`dependency "${name}" is not a plugin of this marketplace`, 'Correct the name, or write "name@marketplace" when the plugin lives in another marketplace.')]
  })
}

export const installLine = (plugin) => `/plugin install ${plugin} --marketplace ${MARKETPLACE_REPO}`

export function checkReadme(text, plugin, { dependsOnCore = false } = {}) {
  const out = []
  const words = text.split(/\s+/).filter(Boolean).length
  if (words < 40) out.push(error(`README has ${words} words`, 'Write at least 40 words.'))
  if (!new RegExp(`^[\\s>*\`-]*${escapeRe(installLine(plugin))}[\\s\`]*$`, 'm').test(text)) out.push(error('the install line is missing', `Add this line: ${installLine(plugin)}`))
  if (TURKISH_HEADING.test(text)) out.push(error('the README has a Turkish section', 'Remove the section. Nothing replaces it.'))
  if (dependsOnCore && !text.includes(CORE)) out.push(error(`the README does not mention ${CORE}`, `Say that installing this plugin installs ${CORE} too.`))
  return out
}

const uniqueMatches = (text, re) => [...new Set([...text.matchAll(re)].map((m) => m[1]))]

// Every ${CLAUDE_SKILL_DIR}/... and ${CLAUDE_PLUGIN_ROOT}/... a text names must be a file of the plugin.
// skillFile(path) and pluginFile(path) say whether a path exists under the skill folder or the plugin root.
export function checkPaths(text, { skillFile, pluginFile }) {
  const out = []
  // A path at the end of a sentence drags the full stop along; drop it before looking the file up.
  const refs = uniqueMatches(text, /(\$\{CLAUDE_(?:SKILL_DIR|PLUGIN_ROOT)\}\/[\w./-]+)/g).map((r) => r.replace(/[.,;:]+$/, ''))
  for (const ref of new Set(refs)) {
    const path = ref.slice(ref.indexOf('/') + 1)
    if (path.split('/').includes('..')) out.push(error(`${ref} goes through ".."`, 'An installed plugin has only its own folder. Write the path from the plugin root without "..".'))
    else if (!(ref.startsWith(PLUGIN_ROOT) ? pluginFile(path) : skillFile(path))) out.push(error(`${ref} does not exist`, 'Create the file or correct the path.'))
  }
  return out
}

// referenceFile(path) answers the same for a bare "references/x.md" mention, which may also name a
// file of another skill the body tells Claude to load ("load hit-feel:x and read its references/y.md").
// prefix: set for a skill of an engine plugin, whose knowledge skills carry the engine's name ("godot-").
export function checkSkill(text, { dir, skillFile, pluginFile, referenceFile = skillFile, prefix }) {
  let parsed
  try { parsed = parseFrontmatter(text) } catch (e) {
    return [error(`frontmatter: ${e.message}`, 'Start the file with "---", give one "key: value" per line, and close with "---".')]
  }
  const { data, body } = parsed
  const out = []
  for (const key of Object.keys(data)) {
    if (!SKILL_KEYS.includes(key)) out.push(error(`frontmatter key "${key}" is not allowed`, `Use only: ${SKILL_KEYS.join(', ')}.`))
  }
  const name = String(data.name ?? '')
  if (name !== dir) out.push(error(`"name" is "${name}" but the folder is "${dir}"`, 'Make the name equal to the folder name.'))
  if (!KEBAB.test(dir)) out.push(error(`folder name "${dir}" is not kebab-case`, 'Use lower-case letters, digits and single hyphens, for example "hit-count".'))
  if (TAKEN_SKILL_NAMES.has(name)) out.push(error(`"${name}" is already a skill of the linked gamedev plugin`, 'Choose another name and point to the upstream skill as gamedev:<name>.'))
  else if (name.startsWith('threejs-')) out.push(error('the "threejs-" prefix belongs to the linked threejs-skills plugin', 'Choose a name without that prefix.'))

  const action = data['disable-model-invocation'] === true
  // Claude picks a knowledge skill by its name and description, so the name says which engine it is for. The user picks an action skill.
  if (prefix && !action && !name.startsWith(prefix)) out.push(error(`"${name}" does not start with "${prefix}"`, `Name a knowledge skill of an engine plugin "${prefix}<topic>". A skill that is the same in every engine belongs in the base or a discipline.`))
  const { min, max, parts, without = [] } = action ? ACTION_DESCRIPTION : KNOWLEDGE_DESCRIPTION
  const order = 'Order: what it does, "Use when ...", "Not for ...".'
  const description = typeof data.description === 'string' ? data.description.trim() : ''
  if (!description) out.push(error('"description" is missing', `Add a folded (>-) description of ${min} to ${max} characters.`))
  else {
    if (!/^description: >-\s*$/m.test(text)) out.push(error('description is not a folded block', 'Write "description: >-" and put the text on the indented lines below it.'))
    if (description.length < min || description.length > max) out.push(error(`description is ${description.length} characters`, `Write ${min} to ${max} characters for ${action ? 'an action' : 'a knowledge'} skill.`))
    const at = parts.map((part) => description.indexOf(part))
    parts.forEach((part, i) => { if (at[i] < 0) out.push(error(`description has no "${part}" part`, order)) })
    if (at.every((i) => i >= 0) && at.some((i, n) => n && i < at[n - 1])) out.push(error('description parts are in the wrong order', order))
    for (const part of without) if (description.includes(part)) out.push(error(`an action description has a "${part}" part`, 'Remove it. The user starts an action skill; Claude never chooses it.'))
    if (TURKISH_LABEL.test(description)) out.push(error('description has a Turkish part', 'Remove it. Descriptions are English only.'))
  }
  if ('disable-model-invocation' in data && typeof data['disable-model-invocation'] !== 'boolean') {
    out.push(error('"disable-model-invocation" is not true or false', 'Write true for an action skill, or remove the key.'))
  }
  if ('argument-hint' in data && !action) out.push(error('"argument-hint" is on a knowledge skill', 'Remove it. Only an action skill (disable-model-invocation: true) takes arguments from the user.'))

  if (!body.trim()) out.push(error('the body is empty', `Write the instructions: a title, then ${BODY_SECTIONS.map((s) => `"${s}"`).join(' and ')}.`))
  else {
    const lines = body.trim().split('\n').length
    if (lines > MAX_BODY_LINES) out.push(warning(`body is ${lines} lines`, `Keep it at ${MAX_BODY_LINES} or fewer; move long or engine-specific material to references/.`))
    if (lines < MIN_BODY_LINES) out.push(warning(`body is ${lines} lines`, `Write at least ${MIN_BODY_LINES}: each technique says what the player notices, how to apply it and how to test it.`))
    for (const section of BODY_SECTIONS) {
      if (!new RegExp(`^${section}\\s*$`, 'm').test(body)) out.push(error(`body has no "${section}" section`, `Add a "${section}" heading on its own line.`))
    }
  }

  out.push(...checkPaths(body, { skillFile, pluginFile }))
  for (const file of uniqueMatches(body, /(?<![\w./}-])(references\/[\w.-]+\.md)/g)) {
    if (!referenceFile(file)) out.push(error(`${file} is mentioned but does not exist`, 'Create the file in this skill folder, or name the skill that owns it as plugin:skill.'))
  }
  return out
}

export function checkAgent(text, fileName) {
  let data
  try { ({ data } = parseFrontmatter(text)) } catch (e) {
    return [error(`frontmatter: ${e.message}`, 'Start the file with "---", give one "key: value" per line, and close with "---".')]
  }
  const out = []
  for (const key of Object.keys(data)) {
    if (!AGENT_KEYS.includes(key)) out.push(error(`frontmatter key "${key}" is not allowed`, `Use only: ${AGENT_KEYS.join(', ')}.`))
  }
  const expected = fileName.replace(/\.md$/, '')
  if (data.name !== expected) out.push(error(`"name" is "${data.name ?? ''}" but the file is "${fileName}"`, 'Make the name equal to the file name without ".md".'))
  const description = typeof data.description === 'string' ? data.description.trim() : ''
  if (!description) out.push(error('"description" is missing', 'Say what the agent is for and when to delegate to it.'))
  else if (description.length > MAX_AGENT_DESCRIPTION) out.push(error(`description is ${description.length} characters`, `Keep it at ${MAX_AGENT_DESCRIPTION} or fewer.`))
  if (TURKISH_LABEL.test(description)) out.push(error('description has a Turkish part', 'Remove it. Descriptions are English only.'))
  // Without "tools" a plugin agent inherits every tool, so a read-only reviewer would lose its limit unnoticed.
  if (typeof data.tools !== 'string' || !data.tools.trim()) out.push(error('"tools" is missing', 'List the tools on one line; a read-only agent gets: Read, Grep, Glob, Bash.'))
  return out
}

// pluginFile(path) says whether a file exists under the plugin root.
export function checkHooks(config, pluginFile) {
  const events = config?.hooks
  if (!events || typeof events !== 'object' || Array.isArray(events)) return [error('there is no top-level "hooks" object', 'Wrap the event map: { "hooks": { "<Event>": [...] } }.')]
  const out = []
  for (const [event, groups] of Object.entries(events)) {
    if (!HOOK_EVENTS.has(event)) out.push(error(`"${event}" is not a hook event`, 'Check the spelling and the capitals, for example "PreToolUse".'))
    if (!Array.isArray(groups)) { out.push(error(`${event} is not an array of matcher groups`, 'Use [{ "matcher": "...", "hooks": [...] }].')); continue }
    for (const group of groups) {
      // A handler placed straight in the event array lands here too: it has no "hooks" list of its own.
      if (!Array.isArray(group?.hooks) || !group.hooks.length) { out.push(error(`${event}: a matcher group has no handlers in "hooks"`, 'Wrap the handlers: { "matcher": "...", "hooks": [{ "type": "command", ... }] }.')); continue }
      for (const handler of group.hooks) {
        if (!handler || typeof handler !== 'object') { out.push(error(`${event}: a handler is not an object`, 'Write each handler as { "type": "command", ... }.')); continue }
        const script = Array.isArray(handler.args) ? String(handler.args[0] ?? '') : ''
        if (handler.type !== 'command' || handler.command !== 'node' || !script.startsWith(PLUGIN_ROOT)) {
          out.push(error(`${event}: a handler is not in exec form`, `Use { "type": "command", "command": "node", "args": ["${PLUGIN_ROOT}hooks/<file>.mjs"], "timeout": 10 }.`))
        } else if (script.split('/').includes('..')) {
          out.push(error(`${event}: ${script} goes through ".."`, 'An installed plugin has only its own folder. Point at a script inside this plugin.'))
        } else if (!pluginFile(script.slice(PLUGIN_ROOT.length))) {
          out.push(error(`${event}: ${script} does not exist`, 'Create the script or correct the path.'))
        }
        if (handler.timeout === undefined) out.push(error(`${event}: a handler has no timeout`, 'Add "timeout" in seconds.'))
        // "10" > 0 is true in JavaScript, so a quoted number needs its own test.
        else if (typeof handler.timeout !== 'number' || !(handler.timeout > 0)) out.push(error(`${event}: timeout is ${JSON.stringify(handler.timeout)}`, 'Write the seconds as a number above 0, without quotes.'))
        else if (handler.timeout > MAX_HOOK_TIMEOUT) out.push(error(`${event}: timeout is ${handler.timeout} seconds`, `Keep it at ${MAX_HOOK_TIMEOUT} or below.`))
      }
    }
  }
  return out
}

// The three forms: import or export ... from 'x', import 'x', and import('x') or require('x').
// shortcut: a regex, not a parser. A statement inside a string or a block comment is read too, and a
// module name built at run time is not. Use a parser if a plugin ever needs either told apart.
const IMPORTED = /(?:^|;)\s*(?:import|export)\b\s*(?:[\w$*\s,]|\{[^}]*\})*?\s*from\s*['"]([^'"]+)['"]|(?:^|;)\s*import\s*['"]([^'"]+)['"]|\b(?:import|require)\s*\(\s*['"]([^'"]+)['"]\s*\)/gm

// The keys of every import map in an HTML file: the module names a browser resolves by itself.
export const importMapKeys = (html) => [...html.matchAll(/<script\b[^>]*\btype\s*=\s*["']importmap["'][^>]*>([\s\S]*?)<\/script>/gi)]
  .flatMap(([, map]) => { try { return Object.keys(JSON.parse(map).imports ?? {}) } catch { return [] } })

// file: the script's path from the plugin root. mapped: the import-map keys of the plugin's HTML files.
// An installed plugin has only its own folder and no node_modules.
export function checkImports(text, file, mapped = []) {
  const out = []
  for (const spec of new Set([...text.matchAll(IMPORTED)].map(([, a, b, c]) => a ?? b ?? c))) {
    if (spec.startsWith('.')) {
      if (posix.normalize(posix.join(posix.dirname(file), spec)).startsWith('..')) out.push(error(`imports ${spec}, which is outside the plugin folder`, 'An installed plugin cannot read shared/, scripts/ or another plugin. Keep a copy inside the plugin (npm run sync for hook-io.mjs).'))
    } else if (!spec.startsWith('node:') && !mapped.some((key) => spec === key || (key.endsWith('/') && spec.startsWith(key)))) {
      out.push(error(`imports "${spec}", which is neither a file of the plugin nor a node: built-in`, 'A plugin has no dependencies. Use a built-in with its prefix ("node:fs"), or for a browser file declare the module in the import map of its HTML page.'))
    }
  }
  return out
}

// Every "plugin:name" in the text whose plugin is one of the given names, as [plugin, name] pairs.
// References to plugins outside the repo (gamedev:..., threejs-skills:...) never match: they cannot
// be checked offline.
export function findCrossRefs(text, pluginNames) {
  const names = [...pluginNames].sort((a, b) => b.length - a.length).map(escapeRe)
  if (!names.length) return []
  const re = new RegExp(`(?<![\\w-])(?:@agent-)?(${names.join('|')}):([a-z0-9]+(?:-[a-z0-9]+)*)(?![\\w-])`, 'g')
  return [...text.matchAll(re)].map(([, plugin, name]) => [plugin, name])
}

// index maps each plugin of this repo to the names of its skills, agents and workflows.
export function checkCrossRefs(text, index) {
  const missing = new Set(findCrossRefs(text, index.keys()).filter(([plugin, name]) => !index.get(plugin).has(name)).map((r) => r.join(':')))
  return [...missing].map((ref) => error(`${ref} does not resolve to a skill, agent or workflow`, `Create it in plugins/${ref.split(':')[0]}, or correct the reference.`))
}

// actions holds every action skill of this repo as "plugin:skill". Claude cannot load a skill with
// disable-model-invocation, so a text Claude reads must name it as a command the user runs: "/plugin:skill".
export function checkActionMentions(text, actions) {
  if (!actions.length) return []
  const bare = uniqueMatches(text, new RegExp(`(?<![\\w/-])(${actions.map(escapeRe).join('|')})(?![\\w-])`, 'g'))
  return bare.map((ref) => error(`${ref} is an action skill and is named without a leading slash`, `Claude cannot load it. Write "the user can run /${ref}", or point at the knowledge skill that carries the method.`))
}

// file: a path that starts with "plugins/<plugin>/". Outside the engine plugins a skill is the same in
// every engine, so one of its files named for a single engine (godot.md, capture-unity.md) is in the wrong plugin.
export function checkLayer(file) {
  const [, plugin, folder, ...rest] = file.split('/')
  if (plugin.startsWith(ENGINE_PREFIX) || folder !== 'skills') return []
  const stem = rest.at(-1).replace(/\..*$/, '')
  const engine = Object.keys(ENGINE_HOMES).find((e) => stem === e || stem.includes(`-${e}`))
  if (!engine) return []
  return [error(`is named for one engine (${engine}) outside the engine plugins`, `Move it into that engine's plugin, plugins/${ENGINE_HOMES[engine]}, and point at the skill there conditionally. A comparison of engines keeps a neutral name.`)]
}

// One finding per rule and file: the first line that breaks the rule and how many more do.
export function checkLanguage(text) {
  const lines = text.replaceAll(AUTHOR, '').split('\n')
  return LANGUAGE_RULES.flatMap(({ what, re, fix }) => {
    const hits = lines.flatMap((line, i) => (re.test(line) ? [i + 1] : []))
    if (!hits.length) return []
    const more = hits.length > 1 ? ` (and ${hits.length - 1} more ${hits.length > 2 ? 'lines' : 'line'})` : ''
    return [error(`${what} on line ${hits[0]}: ${lines[hits[0] - 1].match(re)[0]}${more}`, fix)]
  })
}

export function validateRepo(root) {
  const findings = []
  const report = (file, list) => { for (const f of list) findings.push({ file, ...f }) }
  const at = (rel) => join(root, rel)
  const has = (rel) => existsSync(at(rel))
  const isFile = (rel) => statSync(at(rel), { throwIfNoEntry: false })?.isFile() ?? false
  const read = (rel) => readFileSync(at(rel), 'utf8')
  const json = (rel) => {
    try { return readJson(at(rel)) } catch (e) { report(rel, [error(`is not valid JSON (${e.message})`, 'Fix the JSON syntax.')]) }
  }

  const pluginDirs = listDirs(at('plugins'))
  const files = walk(at('plugins')).map((f) => `plugins/${f}`)
  const parsed = new Map(files.filter((f) => f.endsWith('.json')).map((f) => [f, json(f)]))

  // Linked plugins have no folder here, so the names come from the folders and from the manifest.
  const offered = { plugins: new Set(pluginDirs), marketplace: undefined }
  if (!has(MARKETPLACE)) report(MARKETPLACE, [error('is missing', 'Create the marketplace manifest.')])
  else {
    const market = json(MARKETPLACE)
    if (market) {
      offered.marketplace = market.name
      for (const p of Array.isArray(market.plugins) ? market.plugins : []) if (typeof p?.name === 'string') offered.plugins.add(p.name)
      report(MARKETPLACE, checkMarketplace(market, { pluginDirs, has }))
      if (!has(REGISTRY)) report(REGISTRY, [error('is missing', 'Restore the registry of linked repositories.')])
      else { const registry = json(REGISTRY); if (registry) report(MARKETPLACE, checkPins(market, registry)) }
    }
  }

  const index = new Map(pluginDirs.map((p) => [p, new Set([
    ...listDirs(at(`plugins/${p}/skills`)).filter((s) => has(`plugins/${p}/skills/${s}/SKILL.md`)),
    ...walk(at(`plugins/${p}/agents`)).filter((f) => /^[^/]+\.md$/.test(f)).map((f) => f.slice(0, -3)),
    ...walk(at(`plugins/${p}/workflows`)).filter((f) => /^[^/]+\.js$/.test(f)).map((f) => f.slice(0, -3)),
  ])]))
  const skillFiles = new Map()
  const isAction = (file) => { try { return parseFrontmatter(read(file)).data['disable-model-invocation'] === true } catch { return false } }
  const actions = pluginDirs.flatMap((p) => listDirs(at(`plugins/${p}/skills`)).filter((s) => has(`plugins/${p}/skills/${s}/SKILL.md`) && isAction(`plugins/${p}/skills/${s}/SKILL.md`)).map((s) => `${p}:${s}`))

  for (const plugin of pluginDirs) {
    const base = `plugins/${plugin}`
    const manifest = `${base}/.claude-plugin/plugin.json`
    if (!parsed.has(manifest)) report(manifest, [error('is missing', 'Add the plugin manifest.')])
    else if (parsed.get(manifest)) {
      report(manifest, checkPluginManifest(parsed.get(manifest), plugin, { bundle: !CONTENT_DIRS.some((d) => has(`${base}/${d}`)) }))
      report(manifest, checkDependencies(parsed.get(manifest), offered))
    }

    const readme = `${base}/README.md`
    report(readme, has(readme) ? checkReadme(read(readme), plugin, { dependsOnCore: dependsOn(parsed.get(manifest), CORE) }) : [error('is missing', 'Write a README with at least 40 words and the install line.')])

    for (const dir of listDirs(at(`${base}/skills`))) {
      const file = `${base}/skills/${dir}/SKILL.md`
      if (!has(file)) { report(file, [error('is missing', 'Add SKILL.md or remove the empty skill folder.')]); continue }
      const text = read(file)
      const skillFile = (p) => has(`${base}/skills/${dir}/${p}`)
      const named = findCrossRefs(text, pluginDirs).map(([plugin, name]) => `plugins/${plugin}/skills/${name}`)
      const prefix = plugin.startsWith(ENGINE_PREFIX) ? `${plugin.slice(ENGINE_PREFIX.length)}-` : undefined
      report(file, checkSkill(text, { dir, skillFile, pluginFile: (p) => has(`${base}/${p}`), referenceFile: (p) => skillFile(p) || named.some((other) => has(`${other}/${p}`)), prefix }))
      skillFiles.set(dir, [...(skillFiles.get(dir) ?? []), file])
      // Claude reads a skill's other .md files too, so the paths they name must exist as well.
      for (const other of walk(at(`${base}/skills/${dir}`)).filter((f) => f.endsWith('.md') && f !== 'SKILL.md')) {
        report(`${base}/skills/${dir}/${other}`, checkPaths(read(`${base}/skills/${dir}/${other}`), { skillFile, pluginFile: (p) => has(`${base}/${p}`) }))
      }
    }

    for (const file of walk(at(`${base}/agents`)).filter((f) => /^[^/]+\.md$/.test(f))) {
      const text = read(`${base}/agents/${file}`)
      report(`${base}/agents/${file}`, [...checkAgent(text, file), ...checkPaths(text, { skillFile: () => false, pluginFile: (p) => has(`${base}/${p}`) })])
    }

    const hooks = `${base}/hooks/hooks.json`
    if (parsed.get(hooks)) report(hooks, checkHooks(parsed.get(hooks), (p) => isFile(`${base}/${p}`)))
    const hookTests = `tests/${plugin}/hooks.test.mjs`
    if (has(hooks) && !isFile(hookTests)) report(hookTests, [error('is missing', `Test every hook of ${plugin} there with tests/helpers/run-hook.mjs.`)])

    const inPlugin = files.filter((f) => f.startsWith(`${base}/`))
    for (const file of inPlugin) report(file, checkLayer(file))
    const mapped = inPlugin.filter((f) => f.endsWith('.html')).flatMap((f) => importMapKeys(read(f)))
    for (const file of inPlugin.filter((f) => /\.(mjs|js)$/.test(f))) report(file, checkImports(read(file), file.slice(base.length + 1), mapped))

    for (const file of inPlugin.filter((f) => f.endsWith('.md'))) {
      const text = read(file)
      report(file, checkCrossRefs(text, index))
      // A README lists the action skills by name for people; skills, their reference files and agents are read by Claude.
      if (/^(skills|agents)\//.test(file.slice(base.length + 1))) report(file, checkActionMentions(text, actions))
    }
  }

  for (const [name, where] of skillFiles) {
    if (where.length > 1) for (const file of where) report(file, [error(`skill name "${name}" is used by ${where.length} plugins`, 'Skill names are unique across the marketplace; rename one.')])
  }

  // shortcut: reads every file under the root except the folders .gitignore names, not the list git tracks. Ask git if untracked text ever has to be left alone.
  const ignored = has('.gitignore') ? read('.gitignore').split(/\r?\n/).filter((line) => line.endsWith('/')) : []
  for (const file of walk(root)) {
    if (ignored.some((dir) => file.startsWith(dir)) || ENGLISH_EXCEPTIONS.some((re) => re.test(file)) || !isFile(file)) continue
    const bytes = readFileSync(at(file))
    if (!bytes.includes(0)) report(file, checkLanguage(bytes.toString('utf8')))
  }

  if (!has(SHARED)) report(SHARED, [error('is missing', 'Restore the shared hook helper.')])
  else for (const plugin of staleCopies(root)) report(copyOf(plugin), [error(`is missing or differs from ${SHARED}`, 'Run: npm run sync')])

  const rank = { error: 0, warning: 1 }
  return findings.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : rank[a.level] - rank[b.level]))
}

export const count = (findings, level) => findings.filter((f) => f.level === level).length

export function format(findings) {
  if (!findings.length) return 'No findings.'
  const files = [...new Set(findings.map((f) => f.file))]
  const groups = files.map((file) => [file, ...findings.filter((f) => f.file === file).map((f) => `  ${f.level.padEnd(8)} ${f.message}\n           fix: ${f.fix}`)].join('\n'))
  return `${groups.join('\n\n')}\n\n${count(findings, 'error')} errors, ${count(findings, 'warning')} warnings in ${files.length} files`
}

function main(argv) {
  if (argv.some((a) => a !== '--json')) {
    console.error('Usage: validate.mjs [--json]')
    process.exitCode = 2
    return
  }
  const findings = validateRepo(ROOT)
  const errors = count(findings, 'error')
  console.log(argv.includes('--json') ? JSON.stringify({ errors, warnings: count(findings, 'warning'), findings }, null, 2) : format(findings))
  if (errors) process.exitCode = 1
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(`validate.mjs stopped: ${e.message}`); process.exitCode = 1 }
}
