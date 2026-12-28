#!/usr/bin/env node
// PreToolUse on `git commit`: an asset file that enters the repository without a source and licence
// record is the user's decision, not a side effect. Licences differ per item.
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { run, option, isOff, decidePreToolUse, addContext, projectDir } from './lib/hook-io.mjs'
import { isGameProject } from './lib/project.mjs'
import { DEFAULT_LEDGER, GIT_OUTPUT_LIMIT, stagedAssets, readLedger, check, isAsset } from '../scripts/asset-ledger.mjs'

// `git add assets && git commit` stages inside the command, after this hook has run. Git is asked which
// untracked files those pathspecs name, so the usual one-line add-and-commit is not a way around the gate.
// Only what comes before the last `git commit` can stage files for a commit: the words "git add" in its message stage nothing.
// shortcut: reads plain and quoted arguments only; a pathspec built from a variable, a glob the shell expands or a `cd` inside the command is not seen, and a message that holds "git add" and later "git commit" is read as a command. Parse the command with a shell grammar if that proves too loose.
function addedInCommand(command, root) {
  const found = []
  const beforeCommit = command.slice(0, [...command.matchAll(/\bgit\s+commit(\s|$)/g)].at(-1).index)
  for (const m of beforeCommit.matchAll(/\bgit\s+add\b([^|;&\n]*)/g)) {
    const args = (m[1].match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((a) => a.replace(/^(["'])(.*)\1$/, '$2'))
    if (args.some((a) => ['-u', '--update', '-n', '--dry-run'].includes(a))) continue
    try {
      const out = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '-z', '--', ...args.filter((a) => !a.startsWith('-'))], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: GIT_OUTPUT_LIMIT })
      found.push(...out.toString().split('\0').filter((p) => p && isAsset(p)))
    } catch { /* a pathspec git cannot read: that git add stages nothing either */ }
  }
  return found
}

run((input) => {
  const command = String(input.tool_input?.command ?? '')
  if (!/\bgit\s+commit(\s|$)/.test(command)) return
  const mode = String(option('license_gate', 'ask')).toLowerCase()
  if (isOff(mode)) return
  const root = projectDir(input)
  if (!isGameProject(root)) return
  // A staged list git could not give is not an empty one: the gate says the commit was not checked, and the user decides.
  let staged = []
  let unseen = ''
  try { staged = stagedAssets(root) } catch (e) { unseen = e.message }
  const entering = [...new Set([...staged, ...addedInCommand(command, root)])]
  if (!entering.length && !unseen) return

  // The whole check sits inside the try: whatever stops it, the files count as unrecorded and the gate still speaks.
  let unrecorded
  let incomplete = []
  let unreadable = ''
  try { ({ unrecorded, incomplete } = check(readLedger(join(root, DEFAULT_LEDGER)), entering)) } catch (e) { unrecorded = entering; unreadable = ` The ledger could not be read: ${e.message}.` }
  const found = unrecorded.length + incomplete.length
  if (!found && !unseen) return

  const list = (paths) => `${paths.slice(0, 10).join(', ')}${paths.length > 10 ? `, and ${paths.length - 10} more` : ''}`
  const lacking = [...new Set(incomplete.flatMap((i) => i.errors))]
  const reason = [
    unseen && `This commit was not checked for asset files without a source and licence record: ${unseen}. If the repository is in another folder, \`node "${fileURLToPath(new URL('../scripts/asset-ledger.mjs', import.meta.url))}" check --staged --root <that folder>\` reads what is staged there. Approve only if no model, texture, sound or font goes in unrecorded.`,
    unrecorded.length && `${unrecorded.length} asset file(s) in this commit have no source and licence record in ${DEFAULT_LEDGER}: ${list(unrecorded)}.${unreadable}`,
    incomplete.length && `${incomplete.length} asset file(s) in this commit have a ledger entry that is not complete, so it is not a record yet: ${list(incomplete.map((i) => i.path))}. Missing: ${lacking.slice(0, 5).join('; ')}${lacking.length > 5 ? `; and ${lacking.length - 5} more` : ''}.`,
    found && 'Licences differ per item. Record each file, or its folder, first with source, author, licence id and the date the terms were read: the procedure and the entry format are in the asset-pipeline:license-ledger skill, and the user can run /asset-pipeline:record-asset <path> <source url>. Never guess a licence. Approve only if these files are meant to go in without a record.',
  ].filter(Boolean).join(' ')
  if (mode === 'warn') addContext('PreToolUse', `claude-game-workshop: ${reason}`)
  // deny refuses files known to be unrecorded. What could not be seen is asked about: no record would lift a refusal.
  else decidePreToolUse(mode === 'deny' && found ? 'deny' : 'ask', reason)
})
