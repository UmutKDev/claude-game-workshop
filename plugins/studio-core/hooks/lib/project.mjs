// Is this session in a game project? A yes is remembered for the session. A no is asked again,
// because this may be the session that creates the game.
import { existsSync } from 'node:fs'
import { join, sep } from 'node:path'
import { projectDir, sessionState } from './hook-io.mjs'
import { detect } from '../../scripts/engine-detect.mjs'

export const RECORDS_DIR = 'game-records'

// An engine counts in the project root or one folder below it. A deeper hit is usually an old demo
// inside an unrelated repository, and it would turn every session in that folder into a game session.
export const isGame = (root, result = detect(root)) =>
  existsSync(join(root, RECORDS_DIR)) || result.detections.some((d) => !d.path.includes(sep) && !d.path.includes('/'))

export function gameProject(input) {
  const state = sessionState(input, 'studio-core')
  if (state.data.isGameProject !== true && isGame(projectDir(input))) {
    state.data.isGameProject = true
    state.save()
  }
  return { isGame: state.data.isGameProject === true, state }
}
