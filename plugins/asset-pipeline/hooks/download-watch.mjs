#!/usr/bin/env node
// PostToolUse on Bash: when a command brought files into the project, name the asset files that have no
// source and licence record while the page they came from is still at hand. A reminder, never a block.
import { join } from 'node:path'
import { run, option, isOff, addContext, gameDirs, sessionState } from './lib/hook-io.mjs'
import { isGameProject } from './lib/project.mjs'
import { DEFAULT_LEDGER, scanAssets, readLedger, check } from '../scripts/asset-ledger.mjs'

// curl that writes a file (-o, -O, --output, or `> file`, but not to /dev/null or to stdout with `-o -`), tar extract, git lfs pull, and wget, unzip, cp or mv
// where they are the command being run: `brew install wget` and `which unzip` bring nothing in.
// shortcut: cp and mv count wherever they copy to, because the destination cannot be read reliably from the text; the scan that follows decides whether anything unrecorded is in the project.
// shortcut: wget, unzip, cp and mv behind xargs, find -exec, env or time are not seen; the commit gate still catches what they bring in.
const ARGS = `(?:"[^"]*"|'[^']*'|[^|;&\\n"'])*` // the rest of one command; quoted text is skipped whole, so a URL holding & does not end it
const BROUGHT_IN = new RegExp([
  `\\bcurl\\b${ARGS}(?:\\s(?:-[a-zA-Z]*O\\b|--remote-name\\b|(?:-[a-zA-Z]*o\\b|--output\\b)(?![\\s=]*(?:/dev/null|-)(?![\\w./-])))|(?<![\\d&>])>\\s*(?!/dev/null\\b)[^\\s&>])`, // not 2>, &>, >>, > /dev/null, -o /dev/null or -o -
  `(?:^|[;&|(\\n])\\s*(?:sudo\\s+)?(?:wget|unzip|cp|mv)\\s`,
  `(?<![\\w.-])tar\\s+(?:-?[a-zA-Z]*x|--extract\\b)`,
  `(?<![\\w.-])tar\\s${ARGS}\\s(?:-[a-zA-Z]*x[a-zA-Z]*|--extract)\\b`, // the x is not always in the first argument: tar -C assets -xzf pack.tgz
  `\\bgit\\s+lfs\\s+pull\\b`,
].join('|'))

run((input) => {
  if (!BROUGHT_IN.test(String(input.tool_input?.command ?? '')) || isOff(option('license_gate', 'ask'))) return
  const games = gameDirs(input, isGameProject)
  if (!games.length) return
  // An unreadable ledger throws here and the hook stays silent: the commit gate and the check command report it.
  const unrecorded = games.flatMap(({ dir, name }) => check(readLedger(join(dir, DEFAULT_LEDGER)), scanAssets(dir)).unrecorded.map((path) => ({ file: join(dir, path), shown: name ? `${name}/${path}` : path })))

  const state = sessionState(input, 'asset-pipeline')
  const told = new Set(state.data.told ?? [])
  const fresh = unrecorded.filter((u) => !told.has(u.file))
  if (!fresh.length) return
  // Only the files named below are marked as told: the ones past the tenth are named after a later command.
  state.data.told = [...told, ...fresh.slice(0, 10).map((u) => u.file)]
  state.save()

  addContext('PostToolUse', [
    `claude-game-workshop: ${fresh.length} asset file(s) have no source and licence record in ${DEFAULT_LEDGER}:`,
    ...fresh.slice(0, 10).map((u) => `  ${u.shown}`),
    ...(fresh.length > 10 ? [`  ... and ${fresh.length - 10} more`] : []),
    'If this command brought them in, record source and licence now, while the page they came from is still at hand: one entry per file, or one for the folder when every file in it shares the same terms. The entry format is in the asset-pipeline:license-ledger skill.',
    "Read the licence from the item's own page or the pack's own licence file, note where it was read and today's date, and never guess a licence. If the terms cannot be found, say so and leave the file unrecorded.",
  ].join('\n'))
})
