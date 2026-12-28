// A script started through a symlinked folder must still run. Before this was fixed, every CLI here
// printed nothing and exited 0 in that case, which reads as a pass.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, symlinkSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const CASES = [
  ['plugins/studio-core/scripts/engine-detect.mjs', [], 0],
  ['plugins/perf-budget/scripts/perf-log.mjs', [], 2],
  ['plugins/game-audio/scripts/audio-measure.mjs', [], 2],
  ['plugins/asset-pipeline/scripts/asset-ledger.mjs', [], 2],
  ['plugins/gen-media/scripts/gpu-preflight.mjs', [], 0],
  ['scripts/validate.mjs', [], 0],
  ['scripts/sync-shared.mjs', ['--check'], 0],
  ['scripts/catalog.mjs', ['--check'], 0],
]

test('every CLI runs when it is started through a symlinked folder', { skip: process.platform === 'win32' && 'symlinks need privileges on Windows' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'atolye-link-'))
  try {
    const link = join(dir, 'repo-link')
    symlinkSync(repo, link, 'dir')
    for (const [script, args, status] of CASES) {
      const r = spawnSync(process.execPath, [join(link, script), ...args], { cwd: dir, encoding: 'utf8' })
      assert.equal(r.status, status, `${script}: ${r.stderr}`)
      assert.ok((r.stdout + r.stderr).trim().length > 0, `${script} printed nothing`)
    }
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
