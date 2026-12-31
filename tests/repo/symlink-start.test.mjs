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
  ['plugins/game-audio/scripts/audio-check.mjs', [], 2],
  ['plugins/game-audio/scripts/blind-listen.mjs', [], 2],
  ['plugins/asset-pipeline/scripts/asset-ledger.mjs', [], 2],
  ['plugins/gen-media/scripts/gpu-preflight.mjs', [], 0],
  ['plugins/cutscenes/scripts/scene-check.mjs', [], 2],
  ['plugins/game-genres/scripts/voxels.mjs', [], 1],
  ['plugins/render-pipeline/scripts/camera-log.mjs', [], 2],
  ['plugins/character-motion/scripts/motion-check.mjs', [], 2],
  ['plugins/level-building/scripts/level-check.mjs', [], 2],
  ['plugins/engine-web/skills/web-interface-check/kit/interface-check.mjs', [], 2],
  // What these three exit with depends on the state of the repo, so the linked start is compared with a direct one.
  ['scripts/validate.mjs', []],
  ['scripts/sync-shared.mjs', ['--check']],
  ['scripts/catalog.mjs', ['--check']],
]

test('every CLI runs when it is started through a symlinked folder', { skip: process.platform === 'win32' && 'symlinks need privileges on Windows' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'workshop-link-'))
  try {
    const link = join(dir, 'repo-link')
    symlinkSync(repo, link, 'dir')
    for (const [script, args, status] of CASES) {
      const start = (root) => spawnSync(process.execPath, [join(root, script), ...args], { cwd: dir, encoding: 'utf8' })
      const r = start(link)
      assert.equal(r.status, status ?? start(repo).status, `${script}: ${r.stderr}`)
      assert.ok((r.stdout + r.stderr).trim().length > 0, `${script} printed nothing`)
    }
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
