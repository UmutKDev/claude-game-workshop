// Is this session in a game project? A yes is remembered for the session. A no is asked again,
// because this may be the session that creates the game.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { gameDirs, sessionState } from './hook-io.mjs'
import { detect } from '../../scripts/engine-detect.mjs'

export const RECORDS_DIR = 'game-records'

// An engine counts in the project root or one folder below it. A deeper hit is usually an old demo
// inside an unrelated repository, and it would turn every session in that folder into a game session.
export const isGame = (root, depth = 1) => existsSync(join(root, RECORDS_DIR)) || detect(root, depth).detections.length > 0

export function gameProject(input) {
  const state = sessionState(input, 'studio-core')
  if (state.data.isGameProject !== true && gameDirs(input, isGame).length) {
    state.data.isGameProject = true
    state.save()
  }
  return { isGame: state.data.isGameProject === true, state }
}
