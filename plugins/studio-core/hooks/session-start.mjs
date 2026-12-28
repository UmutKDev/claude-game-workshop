#!/usr/bin/env node
// SessionStart: tell Claude which engine and version the project really uses, read from its files.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { run, addContext, projectDir, sessionState } from './lib/hook-io.mjs'
import { RECORDS_DIR, isGame } from './lib/project.mjs'
import { detect, brief } from '../scripts/engine-detect.mjs'

run((input) => {
  const root = projectDir(input)
  const result = detect(root)
  if (!isGame(root, result)) return
  const state = sessionState(input, 'studio-core')
  state.data.isGameProject = true
  state.save()

  const baseline = join(RECORDS_DIR, 'baseline.json')
  addContext('SessionStart', [
    "claude-game-workshop: facts read from this project's files. Do not infer engine, genre, platform or target frame rate from examples or from skill documentation.",
    brief(result),
    'Keep the installed versions. A newer version named in a skill or README is not, on its own, a reason to upgrade.',
    existsSync(join(root, baseline))
      ? `A fixed test baseline exists at ${baseline}. Reuse its start position, camera, light and seed for every before/after comparison.`
      : `No fixed test baseline is recorded yet (${baseline}). Record one before judging a visual or game-feel change.`,
  ].join('\n'))
})
