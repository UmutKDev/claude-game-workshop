#!/usr/bin/env node
// PreToolUse on `git commit`: an asset file that enters the repository without a source and licence
// record is the user's decision, not a side effect. Licences differ per item.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { run, option, isOff, decidePreToolUse, addContext, gameDir, gitTop, projectDir, real } from './lib/hook-io.mjs'
import { isGameProject } from './lib/project.mjs'
import { DEFAULT_LEDGER, GIT_OUTPUT_LIMIT, stagedAssets, readLedger, check, isAsset } from '../scripts/asset-ledger.mjs'

// A heredoc body is text, usually the commit message; the rest of the line that opens it is still command.
function withoutHeredocs(command) {
  const lines = command.split('\n')
  const last = new Map(lines.map((line, i) => [line.trim(), i])) // where each possible end is seen for the last time
  const kept = []
  for (let i = 0; i < lines.length; i++) {
    const ends = [...lines[i].matchAll(/(?<!<)<<-?[ \t]*(['"]?)\\?([\w.-]+)\1/g)].map((m) => m[2]).filter((end) => last.get(end) > i)
    kept.push(lines[i])
    for (const end of ends) while (++i < lines.length && lines[i].trim() !== end);
  }
  return kept.join('\n')
}
// In this order: a comment, $'..', "..", '..', an escaped character, plain text, what ends a command, blanks, the rest.
const TOKEN = /(?<![^\s;|&()])(#[^\n]*)|\$'((?:\\[\s\S]|[^'\\])*)'|"((?:\\[\s\S]|[^"\\])*)"|'([^']*)'|\\([\s\S])|([^\s"'\\;|&()]+)|([;|&()\n])|[^\S\n]+|[\s\S]/g
const PREFIX = /^(?:\{|!|if|then|else|elif|do|while|until|time|env|command|sudo|\w+=.*)$/
const VERBS = new Set(['add', 'stage', 'commit', 'reset', 'restore', 'rm', 'stash'])

// The git commands of a shell command that decide what a commit takes, each with the folder it runs in: the cwd, moved
// by each `cd` before it and by `git -C`. Quoted text stays one word, so a message that holds "git commit" is no command.
// shortcut: files that the same command brings in or moves (cp, unzip, git mv, git checkout) and git started from a script are not seen; the download reminder names them right after. Use a shell grammar if that proves too loose.
function gitCalls(command, cwd) {
  const calls = []
  const outer = [] // the folders to return to where a ( closes
  const pushed = []
  let dir = cwd
  let before = cwd
  let words = []
  let open = false // the last word may still grow: my\ folder, --file="a b"
  const move = (from, to) => {
    if (/rev-parse\s+--show-toplevel/.test(to)) return gitTop(from) ?? from
    const next = resolve(from, to.replace(/^~(?=\/|$)|\$\{?HOME\}?/, homedir()).replace(/\$\{?PWD\}?/, from))
    return existsSync(next) ? next : from // a path only the shell can expand
  }
  const go = (to) => { before = dir; dir = to }
  const end = () => {
    const start = words.findIndex((w) => !PREFIX.test(w))
    const [first, ...rest] = start < 0 ? [] : words.slice(start)
    const script = /^(?:.*\/)?(?:ba|z|da)?sh$/.test(first) ? rest.findIndex((w) => /^-\w*c$/.test(w)) : -1
    const to = rest.find((w) => w === '-' || !w.startsWith('-'))
    if (first === 'cd') go(to === '-' ? before : to ? move(dir, to) : dir)
    else if (first === 'pushd') { pushed.push(dir); if (to) go(move(dir, to)) }
    else if (first === 'popd') go(pushed.pop() ?? dir)
    else if (script >= 0) calls.push(...gitCalls(rest[script + 1] ?? '', dir))
    else {
      let i = words.findIndex((w) => /^(?:.*\/)?git$/.test(w)) + 1
      let at = dir
      for (; i > 0 && words[i]?.startsWith('-'); i++) if (words[i] === '-C') at = move(at, words[++i] ?? '.'); else if (words[i] === '-c') i++
      if (i > 0 && VERBS.has(words[i])) calls.push({ verb: words[i] === 'stage' ? 'add' : words[i], dir: at, args: words.slice(i + 1).filter((w, n, all) => !/^\d*[<>]/.test(w) && !/^\d*(?:<{1,3}|>>?)$/.test(all[n - 1] ?? '')) }) // without `> file`
    }
    words = []
    open = false
  }
  for (const [whole, comment, ansi, double, single, escaped, plain, mark] of withoutHeredocs(command).matchAll(TOKEN)) {
    if (comment) continue
    if (mark) {
      end()
      if (mark === '(') outer.push(dir)
      if (mark === ')') dir = outer.pop() ?? dir
    } else if (/^[^\S\n]+$/.test(whole) || escaped === '\n') open = false
    else {
      const text = double?.replace(/\\(["\\$`])/g, '$1') ?? ansi ?? single ?? escaped ?? plain ?? whole
      if (open) words[words.length - 1] += text
      else words.push(text)
      open = true
    }
  }
  end()
  return calls
}

// The project a commit belongs to: the game of this session, or the repository the commit happens in when that is another.
function commitRoot(input, dir) {
  const root = gameDir(input, dir, isGameProject) ?? projectDir(input, dir)
  const top = gitTop(dir)
  return top && real(gitTop(root) ?? root) !== real(top) ? top : root
}

const fromRoot = (root, path) => relative(real(root), path).split(sep).join('/')
// The paths among the arguments, and a test for a file of the project: is it one of them, or in one of them?
const TAKES_VALUE = /^(?:-\w*[mFCct]|--(?:message|file|author|date|template|reuse-message|reedit-message|fixup|squash|source|pathspec-from-file))$/
const pathsOf = (args) => { const at = args.indexOf('--'); return at >= 0 ? args.slice(at + 1) : args.filter((a, i) => !a.startsWith('-') && !TAKES_VALUE.test(args[i - 1] ?? '')) }
const among = (paths, { dir }, root) => { const names = paths.map((p) => fromRoot(root, resolve(real(dir), p))); return (file) => names.some((n) => n === '' || file === n || file.startsWith(`${n}/`)) }
const EXPANDED = /[$`{~*?[]/ // what only the shell or git can expand

// `git add assets && git commit` stages inside the command, after this hook has run. Git is asked which
// untracked files those pathspecs name, so the usual one-line add-and-commit is not a way around the gate.
function addedBy({ dir, args }, root) {
  if (args.some((a) => ['-u', '--update', '-n', '--dry-run'].includes(a))) return []
  let paths = args.filter((a) => !a.startsWith('-'))
  if (paths.some((p) => /[$`{~]/.test(p))) paths = [] // a path only the shell can expand: look at the whole project
  const from = paths.length ? dir : root // `git add -A` takes the whole repository, a path is read from the folder
  const ignored = paths.length && args.some((a) => a === '--force' || /^-\w*f/.test(a)) ? [] : ['--exclude-standard']
  try {
    const out = execFileSync('git', ['ls-files', '--others', ...ignored, '-z', '--', ...paths], { cwd: from, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: GIT_OUTPUT_LIMIT })
    return out.toString().split('\0').filter((p) => p && isAsset(p)).map((p) => fromRoot(root, join(real(from), p))).filter((p) => !p.startsWith('../'))
  } catch { return [] } // a pathspec git cannot read: that git add stages nothing either
}

// The asset files that the commits of the command take in, from what is staged now and what the command adds and takes out.
function takenIn(calls, staged, root) {
  let files = new Set(staged)
  const taken = new Set()
  for (const [i, call] of calls.entries()) {
    const paths = pathsOf(call.args)
    const plain = !paths.some((p) => EXPANDED.test(p))
    if (call.verb === 'add') {
      const next = calls[i + 1] // one question to git for a row of adds in the same folder
      const flags = (c) => c.args.filter((a) => a.startsWith('-')).join()
      if (next?.verb === 'add' && next.dir === call.dir && flags(next) === flags(call) && paths.length && pathsOf(next.args).length) next.args = [...call.args, ...next.args]
      else for (const file of addedBy(call, root)) files.add(file)
    } else if (call.verb === 'commit') {
      if (call.args.includes('--dry-run')) continue
      const only = paths.length && plain ? among(paths, call, root) : () => true
      for (const file of files) if (only(file)) { taken.add(file); files.delete(file) }
    } else if (call.verb === 'stash') {
      if (!/^(?:pop|apply|list|show|drop)$/.test(call.args[0] ?? '')) files = new Set()
    } else if (call.verb !== 'restore' || call.args.some((a) => a === '--staged' || a === '-S')) {
      const named = call.verb === 'reset' && !call.args.includes('--') ? paths.filter((p) => existsSync(resolve(call.dir, p))) : paths // the rest names a commit
      if (call.verb === 'reset' && !named.length) files = new Set()
      else if (plain) { const out = among(named, call, root); files = new Set([...files].filter((file) => !out(file))) }
    }
  }
  return [...taken]
}

// What is wrong with the commits into one project: { found, text }, or null when all is recorded.
function look(root, calls, name) {
  // A staged list git could not give is not an empty one: the gate says the commit was not checked, and the user decides.
  let staged = []
  let unseen = ''
  try { staged = stagedAssets(root) } catch (e) { unseen = e.message }
  const entering = takenIn(calls, staged, root)
  if (!entering.length && !unseen) return null

  // The whole check sits inside the try: whatever stops it, the files count as unrecorded and the gate still speaks.
  let unrecorded
  let incomplete = []
  let unreadable = ''
  try { ({ unrecorded, incomplete } = check(readLedger(join(root, DEFAULT_LEDGER)), entering)) } catch (e) { unrecorded = entering; unreadable = ` The ledger could not be read: ${e.message}.` }
  const found = unrecorded.length + incomplete.length
  if (!found && !unseen) return null

  const list = (paths) => `${paths.slice(0, 10).join(', ')}${paths.length > 10 ? `, and ${paths.length - 10} more` : ''}`
  const lacking = [...new Set(incomplete.flatMap((i) => i.errors))]
  const text = [
    name && `In ${name}/:`,
    unseen && `This commit was not checked for asset files without a source and licence record: ${unseen}. If the repository is in another folder, \`node "${fileURLToPath(new URL('../scripts/asset-ledger.mjs', import.meta.url))}" check --staged --root <that folder>\` reads what is staged there. Approve only if no model, texture, sound or font goes in unrecorded.`,
    unrecorded.length && `${unrecorded.length} asset file(s) in this commit have no source and licence record in ${DEFAULT_LEDGER}: ${list(unrecorded)}.${unreadable}`,
    incomplete.length && `${incomplete.length} asset file(s) in this commit have a ledger entry that is not complete, so it is not a record yet: ${list(incomplete.map((i) => i.path))}. Missing: ${lacking.slice(0, 5).join('; ')}${lacking.length > 5 ? `; and ${lacking.length - 5} more` : ''}.`,
  ].filter(Boolean).join(' ')
  return { found, text }
}

run((input) => {
  const mode = String(option('license_gate', 'ask')).toLowerCase()
  if (isOff(mode)) return
  const calls = gitCalls(String(input.tool_input?.command ?? ''), input.cwd ?? process.cwd()).map((call) => ({ ...call, root: commitRoot(input, call.dir) }))
  const roots = [...new Set(calls.filter((c) => c.verb === 'commit').map((c) => c.root))]
  const results = roots.filter((root) => isGameProject(root)).map((root) => {
    return look(root, calls.filter((c) => c.root === root), roots.length > 1 ? basename(root) : '')
  }).filter(Boolean)
  if (!results.length) return
  const found = results.some((r) => r.found)
  const reason = [
    ...results.map((r) => r.text),
    found && 'Licences differ per item. Record each file, or its folder, first with source, author, licence id and the date the terms were read: the procedure and the entry format are in the asset-pipeline:license-ledger skill, and the user can run /asset-pipeline:record-asset <path> <source url>. Never guess a licence. Approve only if these files are meant to go in without a record.',
  ].filter(Boolean).join(' ')
  if (mode === 'warn') addContext('PreToolUse', `claude-game-workshop: ${reason}`)
  // deny refuses files known to be unrecorded. What could not be seen is asked about: no record would lift a refusal.
  else decidePreToolUse(mode === 'deny' && found ? 'deny' : 'ask', reason)
})
