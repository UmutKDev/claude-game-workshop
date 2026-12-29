// Runs a hook script the way Claude Code does: JSON on stdin, options in the environment, JSON on stdout.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = fileURLToPath(new URL('../../', import.meta.url))

export function tempProject(files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'workshop-hook-'))
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), typeof content === 'string' ? content : JSON.stringify(content))
  }
  return root
}

// script: path relative to the repo root. cwd: the folder the session started in, when it is not the one
// the input names. env: more of the environment, for the place a session runs in. Returns { status, stdout, stderr, json, context }.
export function runHook(script, input, { options = {}, cwd, env: more = {} } = {}) {
  const { CLAUDE_CODE_REMOTE, CLAUDE_CODE_BRIDGE_SESSION_ID, ...own } = process.env // the machine that runs the tests may be a thread itself
  const env = { ...own, CLAUDE_PROJECT_DIR: cwd ?? input.cwd ?? '', ...more }
  for (const k of Object.keys(env)) if (k.startsWith('CLAUDE_PLUGIN_OPTION_')) delete env[k]
  for (const [k, v] of Object.entries(options)) env[`CLAUDE_PLUGIN_OPTION_${k.toUpperCase()}`] = String(v)
  const r = spawnSync(process.execPath, [join(repo, script)], { input: JSON.stringify(input), encoding: 'utf8', env })
  let json = null
  if (r.stdout.trim()) json = JSON.parse(r.stdout)
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, json, context: json?.hookSpecificOutput?.additionalContext ?? '' }
}

export const hasGit = spawnSync('git', ['--version']).status === 0

// Folders as the threads of a Claude Code project have them: a main checkout with a worktree, and a folder
// that holds two clones and is no repository itself. files: what the game's repository starts with.
export function threads(t, files) {
  const root = realpathSync(tempProject())
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const git = (cwd, ...args) => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd, encoding: 'utf8' })
    if (r.status !== 0) throw new Error(r.stderr)
  }
  const write = (dir, more) => { for (const [path, content] of Object.entries(more)) { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), typeof content === 'string' ? content : JSON.stringify(content)) } }
  const repo = (dir, start) => { write(dir, start); git(dir, 'init', '-q'); git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'start'); return dir }
  const main = repo(join(root, 'main'), files)
  const tree = join(main, '.claude', 'worktrees', 'thread-a')
  git(main, 'worktree', 'add', '-q', tree, '-b', 'thread-a')
  const above = join(root, 'above')
  const [game, site] = [repo(join(above, 'game'), files), repo(join(above, 'site'), { 'README.md': 'a web service' })]
  const pad = join(root, 'pad')
  return { main, tree, above, game, site, pad, git, write }
}
