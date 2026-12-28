#!/usr/bin/env node
// Generates docs/KATALOG.md from the marketplace manifest, the plugin manifests and the frontmatter
// of skills and agents, so the catalogue cannot drift from what the plugins really contain.
// The output has no dates and a fixed order: the same files always give the same text.
import { existsSync, mkdirSync, readFileSync, writeFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT, MARKETPLACE, REGISTRY, listDirs, parseFrontmatter, readJson, registryEntryFor, walk } from './lib/repo.mjs'
import { installLine } from './validate.mjs'

export const OUTPUT = 'docs/KATALOG.md'

const KINDS = {
  'claude-plugin-source': 'skill kataloğu',
  'mcp-server': 'MCP sunucusu',
  'editor-plugin': 'editör eklentisi',
  'project-template': 'proje şablonu',
  'gpu-tool': 'ekran kartı isteyen araç',
  'asset-site': 'varlık sitesi',
  'extra-not-in-source-document': 'belgede yok',
}
const LINKS = { 'marketplace-entry': 'pazaryeri girişi', 'bridge-plugin': 'köprü eklentisi', 'guide-only': 'yalnızca başvuru' }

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
    workflows: walk(join(base, 'workflows')).filter((f) => /^[^/]+\.js$/.test(f)).map((f) => f.slice(0, -3)),
    settings: Object.entries(manifest.userConfig ?? {}),
  }
}

function pluginSection(p) {
  const parts = [`## ${p.name}`, p.description, `Kurulum: ${code(installLine(p.name))}`]
  if (p.dependencies.length) parts.push(`Birlikte kurduğu eklentiler: ${p.dependencies.map(code).join(', ')}`)
  if (p.skills.length) {
    parts.push("### Skill'ler", table(['Skill', 'Tür', 'Ne yapar?'],
      p.skills.map((s) => [code(`${p.name}:${s.name}`), s['disable-model-invocation'] === true ? 'Eylem (kullanıcı başlatır)' : 'Bilgi', firstSentence(s.description)])))
  }
  if (p.agents.length) {
    parts.push('### Ajanlar', table(['Ajan', 'Ne için?'], p.agents.map((a) => [code(`${p.name}:${a.name}`), firstSentence(a.description)])))
  }
  if (p.workflows.length) parts.push(`İş akışları: ${p.workflows.map((w) => code(`${p.name}:${w}`)).join(', ')}`)
  if (p.hooks.length) {
    parts.push("### Hook'lar", table(['Olay', 'Eşleştirici', 'Betik'], p.hooks.map((h) => [code(h.event), h.matcher ? code(h.matcher) : 'tümü', code(h.script)])))
  }
  if (p.settings.length) {
    parts.push('### Ayarlar', table(['Ayar', 'Başlık', 'Varsayılan'],
      p.settings.map(([key, o]) => [code(key), o.title, o.default === undefined ? 'yok' : code(String(o.default))])))
  }
  return parts.join('\n\n')
}

export function buildCatalog(root) {
  const market = readJson(join(root, MARKETPLACE))
  const registry = jsonOr(join(root, REGISTRY), { entries: [] })
  const local = market.plugins.filter((e) => typeof e.source === 'string').map((e) => readPlugin(root, e))
  const linked = market.plugins.filter((e) => typeof e.source !== 'string')

  const parts = [
    '# Katalog',
    `Bu dosyayı \`scripts/catalog.mjs\` betiği üretir. Elle düzenleme. İçeriği değiştirmek için kaynak dosyayı düzelt, sonra \`npm run catalog\` komutunu çalıştır.`,
    '## Özet',
    table(['Eklenti', 'Skill', 'Ajan', 'Hook', 'Ayar'], local.map((p) => [`[${code(p.name)}](#${p.name})`, p.skills.length, p.agents.length, p.hooks.length, p.settings.length])),
    ...local.map(pluginSection),
  ]
  if (linked.length) {
    parts.push('## Bağlı kataloglar',
      'Bu eklentilerin içeriği kendi depolarında durur. Pazaryeri onları kopyalamaz, sabit bir commit ile gösterir.',
      table(['Eklenti', 'Depo', 'Sabit commit', 'Lisans'], linked.map((e) => {
        const r = registryEntryFor(e.source, registry)
        const url = r?.url ?? (e.source.repo ? `https://github.com/${e.source.repo}` : e.source.url)
        return [code(e.name), url, code(r?.pin ?? e.source.sha ?? 'sabitlenmemiş'), r?.license ?? e.license ?? 'kayıtta yok']
      })))
  }
  const references = (registry.entries ?? []).filter((e) => e.link !== 'marketplace-entry')
  if (references.length) {
    parts.push('## Başvuru depoları ve siteler',
      `Bu kaynakların hiçbiri pazaryeri girişi değildir. Sabit commit kimlikleri ve bilinen sakıncalar \`${REGISTRY}\` dosyasındadır.`,
      table(['Kaynak', 'Tür', 'Bağlanma biçimi', 'Kullanan eklenti', 'Lisans'],
        references.map((e) => [`[${e.name}](${e.url})`, KINDS[e.kind] ?? e.kind, LINKS[e.link] ?? e.link, e.used_by ? code(e.used_by) : 'yok', e.license])))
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
