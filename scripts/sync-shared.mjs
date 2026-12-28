#!/usr/bin/env node
// An installed plugin only has its own folder, so every plugin with hooks carries its own copy of
// shared/hook-io.mjs. This script keeps those copies byte-identical to the original.
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT, listDirs } from './lib/repo.mjs'

export const SHARED = 'shared/hook-io.mjs'
export const copyOf = (plugin) => `plugins/${plugin}/hooks/lib/hook-io.mjs`

export const pluginsWithHooks = (root) => listDirs(join(root, 'plugins')).filter((p) => listDirs(join(root, 'plugins', p)).includes('hooks'))

// Plugins whose copy is missing or differs from the original.
export function staleCopies(root) {
  const original = readFileSync(join(root, SHARED))
  return pluginsWithHooks(root).filter((p) => {
    const copy = join(root, copyOf(p))
    return !existsSync(copy) || !readFileSync(copy).equals(original)
  })
}

export function sync(root) {
  const stale = staleCopies(root)
  for (const p of stale) {
    mkdirSync(dirname(join(root, copyOf(p))), { recursive: true })
    copyFileSync(join(root, SHARED), join(root, copyOf(p)))
  }
  return stale
}

function main(argv) {
  if (argv.some((a) => a !== '--check')) {
    console.error('Usage: sync-shared.mjs [--check]')
    process.exitCode = 2
    return
  }
  const total = pluginsWithHooks(ROOT).length
  if (!argv.includes('--check')) {
    const updated = sync(ROOT)
    return console.log(updated.length ? `updated ${SHARED} copy in: ${updated.join(', ')}` : `all ${total} copies of ${SHARED} already match`)
  }
  const stale = staleCopies(ROOT)
  if (!stale.length) return console.log(`all ${total} copies of ${SHARED} match`)
  console.error(`${SHARED} copy is missing or differs in: ${stale.join(', ')}\nRun: npm run sync`)
  process.exitCode = 1
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = 1 }
}
