#!/usr/bin/env node
// Asks each linked repository for its current HEAD and compares it with the pin in the registry.
// This is the only script in the repo that uses the network, and only when a person runs it.
// It changes nothing: a moved HEAD is information for whoever decides to review and move the pin.
import { realpathSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { ROOT, REGISTRY, readJson } from './lib/repo.mjs'

const TIMEOUT_MS = 10_000

export function headOf(lsRemoteOutput) {
  return /^([0-9a-f]{40})\tHEAD$/m.exec(lsRemoteOutput ?? '')?.[1] ?? null
}

// 'current' when HEAD is still the pin, 'moved' when it is another commit, 'unreachable' when no HEAD was read.
export function pinStatus(lsRemoteOutput, pin) {
  const head = headOf(lsRemoteOutput)
  return { status: head === null ? 'unreachable' : head === pin ? 'current' : 'moved', head }
}

const lsRemote = (url) => promisify(execFile)('git', ['ls-remote', url, 'HEAD'], { timeout: TIMEOUT_MS, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
  .then((r) => r.stdout, () => null)

async function main(argv) {
  if (argv.some((a) => a !== '--strict')) {
    console.error('Usage: verify-references.mjs [--strict]')
    process.exitCode = 2
    return
  }
  const pinned = readJson(join(ROOT, REGISTRY)).entries.filter((e) => e.pin)
  const results = await Promise.all(pinned.map(async (e) => ({ ...e, ...pinStatus(await lsRemote(e.url), e.pin) })))
  const words = { current: 'reachable    HEAD is the pin', moved: 'reachable    HEAD has moved ', unreachable: 'unreachable                 ' }
  for (const r of results) console.log(`${words[r.status]}  ${r.url}${r.status === 'moved' ? `\n    pin  ${r.pin}\n    HEAD ${r.head}` : ''}`)
  const tally = (s) => results.filter((r) => r.status === s).length
  console.log(`\n${tally('current')} current, ${tally('moved')} moved, ${tally('unreachable')} unreachable of ${results.length} pinned repositories`)
  if (argv.includes('--strict') && tally('unreachable')) process.exitCode = 1
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exitCode = 1 })
}
