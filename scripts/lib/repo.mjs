// Helpers shared by the repo tools in scripts/. Nothing here is copied into a plugin.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = fileURLToPath(new URL('../../', import.meta.url))
export const MARKETPLACE = '.claude-plugin/marketplace.json'
export const REGISTRY = 'references/registry.json'
// A plugin with none of these folders is a bundle: it only installs other plugins.
export const CONTENT_DIRS = ['skills', 'agents', 'hooks', 'scripts', 'workflows']

export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))

const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)

// Files under dir, as sorted paths relative to it with forward slashes. A missing dir is empty.
export function walk(dir, prefix = '') {
  let entries
  try { entries = readdirSync(join(dir, prefix), { withFileTypes: true }) } catch { return [] }
  return entries.sort(byName).flatMap((e) => {
    if (e.name === 'node_modules' || e.name === '.git') return []
    const rel = prefix ? `${prefix}/${e.name}` : e.name
    return e.isDirectory() ? walk(dir, rel) : [rel]
  })
}

export function listDirs(dir) {
  try { return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => e.name).sort() } catch { return [] }
}

function scalar(raw, line) {
  if (raw === 'true') return true
  if (raw === 'false') return false
  if (raw.startsWith('"')) {
    try { return JSON.parse(raw) } catch { throw new Error(`line ${line}: the double-quoted value is not closed or has a bad escape`) }
  }
  if (raw.startsWith("'")) {
    if (raw.length < 2 || !raw.endsWith("'")) throw new Error(`line ${line}: the single-quoted value is not closed`)
    return raw.slice(1, -1).replace(/''/g, "'")
  }
  if (/^(- |[[{&*!|>%@`])/.test(raw)) throw new Error(`line ${line}: lists, maps and other YAML syntax are not used here; write one plain or quoted value`)
  if (/: | #|:$/.test(raw)) throw new Error(`line ${line}: a plain value cannot contain ": " or " #"; quote it or use a folded block (>-)`)
  return raw
}

// The YAML subset this repo uses in frontmatter: one "key: value" per line, where the value is a
// plain or quoted scalar, true/false, or a folded (>) or literal (|) block. Anything else throws,
// because "claude plugin validate" does not check frontmatter and a typo would load silently.
// shortcut: more-indented lines inside a folded block are folded like the rest; use a real YAML parser if a skill ever needs them kept.
export function parseFrontmatter(text) {
  const lines = text.split(/\r?\n/)
  if (lines[0] !== '---') throw new Error('the file must start with a "---" line')
  const end = lines.indexOf('---', 1)
  if (end < 0) throw new Error('the frontmatter has no closing "---" line')
  const data = {}
  for (let i = 1; i < end; i++) {
    if (!lines[i].trim() || lines[i].startsWith('#')) continue
    const m = /^([A-Za-z_][\w-]*):(?:\s+(.*))?$/.exec(lines[i])
    if (!m) throw new Error(`line ${i + 1}: expected "key: value" (lists and nested maps are not used here)`)
    const [, key, rest = ''] = m
    if (key in data) throw new Error(`line ${i + 1}: key "${key}" is given twice`)
    const block = /^([>|])([+-]?)$/.exec(rest.trim())
    if (!block) { data[key] = scalar(rest.trim(), i + 1); continue }
    const body = []
    while (i + 1 < end && (/^\s/.test(lines[i + 1]) || !lines[i + 1].trim())) body.push(lines[++i])
    while (body.length && !body.at(-1).trim()) body.pop()
    const indent = Math.min(...body.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length))
    const joined = body.map((l) => l.slice(indent)).join('\n')
    const value = block[1] === '|' ? joined : joined.replace(/([^\n])\n(?!\n)/g, '$1 ').replace(/\n\n/g, '\n')
    data[key] = block[2] === '-' ? value : `${value}\n`
  }
  return { data, body: lines.slice(end + 1).join('\n') }
}

const repoKey = (url) => String(url).toLowerCase().replace(/\.git$/, '').replace(/\/$/, '')

// The registry entry a marketplace plugin source points at, or undefined for a local source.
export function registryEntryFor(source, registry) {
  if (!source || typeof source !== 'object') return undefined
  const url = source.repo ? `https://github.com/${source.repo}` : source.url
  return url && (registry?.entries ?? []).find((e) => repoKey(e.url) === repoKey(url))
}
