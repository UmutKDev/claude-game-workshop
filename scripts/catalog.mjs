#!/usr/bin/env node
// Generates docs/CATALOG.md from the marketplace manifest, the plugin manifests and the frontmatter
// of skills and agents, so the catalogue cannot drift from what the plugins really contain.
// Plugins are grouped by layer (CONTRIBUTING.md, "Layers"), in marketplace order inside a layer.
// The output has no dates and a fixed order: the same files always give the same text.
import { existsSync, mkdirSync, readFileSync, writeFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT, MARKETPLACE, REGISTRY, CONTENT_DIRS, listDirs, parseFrontmatter, readJson, registryEntryFor, walk } from './lib/repo.mjs'
import { installLine } from './validate.mjs'

export const OUTPUT = 'docs/CATALOG.md'

const KINDS = {
  'claude-plugin-source': 'skill catalog',
  'mcp-server': 'MCP server',
  'editor-plugin': 'editor plugin',
  'project-template': 'project template',
  'gpu-tool': 'tool that needs a graphics card',
  'asset-site': 'asset site',
  'extra-not-in-source-document': 'not in the source document',
}
const LINKS = { 'marketplace-entry': 'marketplace entry', 'bundle-dependency': 'dependency of our bundles', 'bridge-plugin': 'bridge plugin', 'guide-only': 'guide only' }

// The layers in catalog order, each with what it holds.
const LAYERS = [
  ['Base', 'The method, the hooks, the studio roster and its design documents, and the coordinator of a Claude Code project. Every plugin but the coordinator depends on `studio-core`.'],
  ['Disciplines', 'Engine-neutral rules, tools and tests. Each one works with no engine plugin installed.'],
  ['Engines', 'The editor bridge (MCP), the editor loop and the engine-specific side of each discipline.'],
  ['Tools', 'Tools outside a game engine.'],
  ['Bundles', 'One-step installs. A bundle has no content of its own.'],
]
// An engine is told by its name and a bundle by having no content; only these two layers are listed by name.
const BASE = ['studio-core', 'studio-team', 'studio-coordinator']
const TOOLS = ['blender-bridge', 'gen-media']
export const layerOf = ({ name, bundle }) => (bundle ? 'Bundles' : name.startsWith('engine-') ? 'Engines' : BASE.includes(name) ? 'Base' : TOOLS.includes(name) ? 'Tools' : 'Disciplines')

const code = (v) => `\`${v}\``
const cell = (v) => String(v ?? '').replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim()
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n')

export function firstSentence(text) {
  const flat = String(text ?? '').replace(/\s+/g, ' ').trim()
  return /^.*?[.!?](?= |$)/.exec(flat)?.[0] ?? flat
}

const jsonOr = (file, fallback) => { try { return readJson(file) } catch { return fallback } }
// A file the linter rejects still gets a row, with an empty description.
const frontmatter = (file) => { try { return parseFrontmatter(readFileSync(file, 'utf8')).data } catch { return {} } }

function readPlugin(root, entry) {
  const base = join(root, entry.source)
  const manifest = jsonOr(join(base, '.claude-plugin/plugin.json'), {})
  const hooks = Object.entries(jsonOr(join(base, 'hooks/hooks.json'), {}).hooks ?? {}).flatMap(([event, groups]) =>
    (Array.isArray(groups) ? groups : []).flatMap((g) => (g?.hooks ?? []).map((h) => ({
      event, matcher: g.matcher, script: String(h.args?.[0] ?? h.command ?? '').replace('${CLAUDE_PLUGIN_ROOT}/', ''),
    }))))
  return {
    name: entry.name,
    description: manifest.description ?? entry.description ?? '',
    dependencies: (manifest.dependencies ?? []).map((d) => (typeof d === 'string' ? d : d.name)),
    skills: listDirs(join(base, 'skills')).filter((s) => existsSync(join(base, 'skills', s, 'SKILL.md'))).map((s) => ({ ...frontmatter(join(base, 'skills', s, 'SKILL.md')), name: s })),
    agents: walk(join(base, 'agents')).filter((f) => /^[^/]+\.md$/.test(f)).map((f) => ({ ...frontmatter(join(base, 'agents', f)), name: f.slice(0, -3) })),
    hooks,
    // shortcut: the first description: '...' of the file is taken as meta.description, without running the workflow. Import the module if a workflow ever builds its meta at run time.
    workflows: walk(join(base, 'workflows')).filter((f) => /^[^/]+\.js$/.test(f)).map((f) => ({
      name: f.slice(0, -3), description: /\bdescription:\s*(['"`])((?:\\.|(?!\1).)*)\1/s.exec(readFileSync(join(base, 'workflows', f), 'utf8'))?.[2] ?? '',
    })),
    settings: Object.entries(manifest.userConfig ?? {}),
    bundle: !CONTENT_DIRS.some((d) => existsSync(join(base, d))),
  }
}

function pluginSection(p) {
  const parts = [`### ${p.name}`, p.description, `Install: ${code(installLine(p.name))}`]
  if (p.dependencies.length) parts.push(`Also installs: ${p.dependencies.map(code).join(', ')}`)
  if (p.skills.length) {
    parts.push('#### Skills', table(['Skill', 'Kind', 'What it does'],
      p.skills.map((s) => [code(`${p.name}:${s.name}`), s['disable-model-invocation'] === true ? 'Action (the user starts it)' : 'Knowledge', firstSentence(s.description)])))
  }
  if (p.agents.length) {
    parts.push('#### Agents', table(['Agent', 'What it is for'], p.agents.map((a) => [code(`${p.name}:${a.name}`), firstSentence(a.description)])))
  }
  if (p.workflows.length) {
    parts.push('#### Workflows', table(['Workflow', 'What it does'], p.workflows.map((w) => [code(`${p.name}:${w.name}`), firstSentence(w.description)])))
  }
  if (p.hooks.length) {
    parts.push('#### Hooks', table(['Event', 'Matcher', 'Script'], p.hooks.map((h) => [code(h.event), h.matcher ? code(h.matcher) : 'all', code(h.script)])))
  }
  if (p.settings.length) {
    parts.push('#### Settings', table(['Setting', 'Title', 'Default'],
      p.settings.map(([key, o]) => [code(key), o.title, o.default === undefined ? 'none' : code(String(o.default))])))
  }
  return parts.join('\n\n')
}

export function buildCatalog(root) {
  const market = readJson(join(root, MARKETPLACE))
  const registry = jsonOr(join(root, REGISTRY), { entries: [] })
  const local = market.plugins.filter((e) => typeof e.source === 'string').map((e) => readPlugin(root, e))
  const linked = market.plugins.filter((e) => typeof e.source !== 'string')
  const layers = LAYERS.map(([layer, holds]) => [layer, holds, local.filter((p) => layerOf(p) === layer)])

  const parts = [
    '# Catalog',
    'This file is generated by `scripts/catalog.mjs`. Do not edit it by hand. To change what it says, correct the source file, then run `npm run catalog`.',
    '## Summary',
    table(['Layer', 'Plugin', 'Skills', 'Agents', 'Workflows', 'Hooks', 'Settings'],
      layers.flatMap(([layer, , plugins]) => plugins.map((p) => [layer, `[${code(p.name)}](#${p.name})`, p.skills.length, p.agents.length, p.workflows.length, p.hooks.length, p.settings.length]))),
    ...layers.flatMap(([layer, holds, plugins]) => (plugins.length ? [`## ${layer}`, holds, ...plugins.map(pluginSection)] : [])),
  ]
  if (linked.length) {
    parts.push('## Linked',
      'Upstream plugins. The content of these plugins stays in their own repositories. The marketplace does not copy them; it points at each one by a pinned commit.',
      table(['Plugin', 'Repository', 'Pinned commit', 'Licence'], linked.map((e) => {
        const r = registryEntryFor(e.source, registry)
        const url = r?.url ?? (e.source.repo ? `https://github.com/${e.source.repo}` : e.source.url)
        return [code(e.name), url, code(r?.pin ?? e.source.sha ?? 'not pinned'), r?.license ?? e.license ?? 'not in the registry']
      })))
  }
  const references = (registry.entries ?? []).filter((e) => e.link !== 'marketplace-entry')
  if (references.length) {
    parts.push('## Reference repositories and sites',
      `None of these sources is a marketplace entry. Their pinned commit ids and known caveats are in \`${REGISTRY}\`.`,
      table(['Source', 'Kind', 'How it is linked', 'Used by', 'Licence'],
        references.map((e) => [`[${e.name}](${e.url})`, KINDS[e.kind] ?? e.kind, LINKS[e.link] ?? e.link, [].concat(e.used_by ?? []).map(code).join(', ') || 'none', e.license])))
  }
  return `${parts.join('\n\n')}\n`
}

function main(argv) {
  if (argv.some((a) => a !== '--check')) {
    console.error('Usage: catalog.mjs [--check]')
    process.exitCode = 2
    return
  }
  const text = buildCatalog(ROOT)
  const file = join(ROOT, OUTPUT)
  const current = existsSync(file) ? readFileSync(file, 'utf8') : null
  if (!argv.includes('--check')) {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, text)
    return console.log(current === text ? `${OUTPUT} is already up to date` : `wrote ${OUTPUT}`)
  }
  if (current === text) return console.log(`${OUTPUT} is up to date`)
  console.error(`${OUTPUT} is ${current === null ? 'missing' : 'out of date'}\nRun: npm run catalog`)
  process.exitCode = 1
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = 1 }
}
