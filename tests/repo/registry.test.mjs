// The registry is data that other files quote, so its shape is tested like code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { readJson } from '../../scripts/lib/repo.mjs'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const registry = readJson(`${repo}references/registry.json`)
const KINDS = ['claude-plugin-source', 'mcp-server', 'editor-plugin', 'project-template', 'gpu-tool', 'asset-site', 'extra-not-in-source-document']
const LINKS = ['marketplace-entry', 'bundle-dependency', 'bridge-plugin', 'guide-only']

test('registry: the date it was checked and one unique kebab-case id per entry', () => {
  assert.match(registry.checked, /^\d{4}-\d{2}-\d{2}$/)
  const ids = registry.entries.map((e) => e.id)
  assert.equal(new Set(ids).size, ids.length, 'ids are unique')
  for (const id of ids) assert.match(id, /^[a-z0-9]+([.-][a-z0-9]+)*$/)
})

test('registry: every entry states kind, link, licence, source and at least one caveat', () => {
  for (const e of registry.entries) {
    assert.ok(e.name && /^https:\/\//.test(e.url), `${e.id}: name and https url`)
    assert.ok(KINDS.includes(e.kind), `${e.id}: kind ${e.kind}`)
    assert.ok(LINKS.includes(e.link), `${e.id}: link ${e.link}`)
    assert.ok(typeof e.license === 'string' && e.license, `${e.id}: licence`)
    assert.equal(typeof e.in_source_document, 'boolean', `${e.id}: in_source_document`)
    assert.equal(e.in_source_document, e.kind !== 'extra-not-in-source-document', `${e.id}: kind and in_source_document agree`)
    assert.ok(Array.isArray(e.posts) && e.posts.every((p) => /^\d{2}$/.test(p)), `${e.id}: posts are two-digit post numbers`)
    if (!e.in_source_document) assert.deepEqual(e.posts, [], `${e.id}: an extra has no post`)
    assert.ok(Array.isArray(e.caveats) && e.caveats.length && e.caveats.every((c) => typeof c === 'string' && /[.!?]$/.test(c)), `${e.id}: caveats are sentences`)
    for (const part of e.license_parts ?? []) assert.ok(part.scope && part.terms, `${e.id}: licence part`)
  }
})

test('registry: repositories carry a full commit id, sites carry none', () => {
  for (const e of registry.entries) {
    if (!/^https:\/\/(github\.com|gitlab\.com|codeberg\.org|bitbucket\.org|huggingface\.co|projects\.blender\.org)\//.test(e.url)) { assert.equal(e.pin, undefined, `${e.id}: a site has no pin`); continue }
    assert.match(e.pin, /^[0-9a-f]{40}$/, `${e.id}: pin is a full lowercase SHA`)
    if (e.commit_date !== undefined) assert.match(e.commit_date, /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}Z)?$/, `${e.id}: commit date`)
  }
  const pins = registry.entries.filter((e) => e.pin).map((e) => e.pin)
  assert.equal(new Set(pins).size, pins.length, 'no two repositories share a pin')
})

test('registry: the plugins it names exist in the marketplace', { skip: !existsSync(`${repo}.claude-plugin/marketplace.json`) && 'no marketplace manifest yet' }, () => {
  const names = readJson(`${repo}.claude-plugin/marketplace.json`).plugins.map((p) => p.name)
  for (const e of registry.entries) {
    for (const name of [].concat(e.used_by ?? [])) assert.ok(names.includes(name), `${e.id}: used_by ${name}`)
    assert.equal(e.link === 'marketplace-entry', e.marketplace_entry !== undefined, `${e.id}: only a marketplace entry names one`)
    if (e.marketplace_entry) assert.ok(names.includes(e.marketplace_entry), `${e.id}: marketplace_entry ${e.marketplace_entry}`)
    if (e.link === 'bridge-plugin') assert.ok(e.used_by, `${e.id}: a bridge names the plugin that uses it`)
  }
})

test('registry: sources the document only cites have a name and a role', () => {
  for (const c of registry.cited_only) {
    assert.ok(c.name && c.role, JSON.stringify(c))
    if (c.url !== undefined) assert.match(c.url, /^https:\/\//)
  }
})
