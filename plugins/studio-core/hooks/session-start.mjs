#!/usr/bin/env node
// SessionStart: tell Claude which engine and version the project really uses, read from its files.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { run, addContext, gameDirs, place, sessionState } from './lib/hook-io.mjs'
import { RECORDS_DIR, isGame } from './lib/project.mjs'
import { detect, brief } from '../scripts/engine-detect.mjs'

// What a session has to know about the place it runs in. An ordinary session at the computer needs no word.
const PLACE = {
  cloud: 'This session runs in the cloud. No game editor, no Blender and no person at the screen are here, and frame times measured here say nothing about the player\'s machine. Do the part that needs none of these, commit and push it, and hand the rest to a thread on the user\'s computer: studio-core:where-work-runs has the list and the hand-over.',
  'remote-control': 'Remote Control is on for this session: it runs on the user\'s computer, with its editors, tools and display, and the user may be away from it. If this is a thread of a project, or a hand-over names a branch, load studio-core:where-work-runs before the first change.',
}

run((input) => {
  const games = gameDirs(input, isGame)
  if (!games.length) return
  const state = sessionState(input, 'studio-core')
  state.data.isGameProject = true
  state.save()

  const baseline = join(RECORDS_DIR, 'baseline.json')
  addContext('SessionStart', [
    "claude-game-workshop: facts read from this project's files. Do not infer engine, genre, platform or target frame rate from examples or from skill documentation.",
    // shortcut: a session above more than three games hears of the first three; name the rest too if anyone works that way.
    ...games.slice(0, 3).flatMap(({ dir, name }) => [
      ...(name ? [`In ${name}/, and with paths from there:`] : []),
      brief(detect(dir)),
      existsSync(join(dir, baseline))
        ? `A fixed test baseline exists at ${baseline}. Reuse its start position, camera, light and seed for every before/after comparison.`
        : `No fixed test baseline is recorded yet (${baseline}). Record one before judging a visual or game-feel change.`,
    ]),
    'With many skills installed the skill list shows some by name only. For work on this game load studio-core:gamedev-method first, unless the message is a work order: its table names the skill for each situation.',
    'Keep the installed versions. A newer version named in a skill or README is not, on its own, a reason to upgrade.',
    ...(PLACE[place()] ? [PLACE[place()]] : []),
  ].join('\n'))
})
