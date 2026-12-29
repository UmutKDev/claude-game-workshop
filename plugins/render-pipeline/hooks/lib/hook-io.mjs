// Shared by every hook in this marketplace. scripts/sync-shared.mjs copies this file into each
// plugin's hooks/lib/, because an installed plugin cannot read files outside its own folder.
// Edit shared/hook-io.mjs only, then run the sync script.
//
// A hook must never break a session: on any unexpected error it prints nothing and exits 0.
import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { tmpdir } from 'node:os'

// Claude Code replaces a hook text field longer than 10,000 characters with a file path.
const LIMIT = 9000

export function readInput() {
  try { return JSON.parse(readFileSync(0, 'utf8')) } catch { return {} }
}

// A plugin option set by the user (plugin.json userConfig) reaches hooks as CLAUDE_PLUGIN_OPTION_<KEY>.
export function option(key, fallback) {
  const v = process.env[`CLAUDE_PLUGIN_OPTION_${key.toUpperCase()}`]
  return v === undefined || v === '' ? fallback : v
}
export const isOff = (value) => ['false', '0', 'off', 'no'].includes(String(value).toLowerCase())

const emit = (obj) => process.stdout.write(JSON.stringify(obj))

export function addContext(event, text) {
  if (text) emit({ hookSpecificOutput: { hookEventName: event, additionalContext: text.slice(0, LIMIT) } })
}
// decision: "ask" shows the reason to the user, "deny" shows it to Claude.
export function decidePreToolUse(decision, reason) {
  emit({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: reason.slice(0, LIMIT) } })
}
export function blockStop(reason) {
  emit({ decision: 'block', reason: reason.slice(0, LIMIT) })
}

// Where this session runs: 'cloud' (a cloud session or a cloud thread of a project), 'remote-control' (on the
// user's computer, steered from claude.ai, which is how a project runs a thread there) or 'computer'.
export const place = (env = process.env) => (env.CLAUDE_CODE_REMOTE === 'true' ? 'cloud' : env.CLAUDE_CODE_BRIDGE_SESSION_ID ? 'remote-control' : 'computer')

export const real = (p) => { try { return realpathSync(p) } catch { return resolve(p) } }
const inside = (path, folder) => { const rel = relative(real(folder), real(path)); return !rel.startsWith('..') && !isAbsolute(rel) }
// The top folder of the repository that holds `from`, or null.
export function gitTop(from) {
  for (let d = resolve(from); ; d = dirname(d)) {
    if (existsSync(join(d, '.git'))) return d
    if (dirname(d) === d) return null
  }
}
// The git folder a checkout belongs to. In a worktree, a submodule or a clone with its git folder elsewhere,
// .git is a file that names it; the worktrees of one repository all lead to the same folder.
function repository(top) {
  try {
    const dir = /^gitdir:\s*(.+?)\s*$/m.exec(readFileSync(join(top, '.git'), 'utf8'))?.[1]
    if (dir) return real(resolve(top, dir.replace(/[\\/]worktrees[\\/][^\\/]+$/, '')))
  } catch { /* a folder, not a file: the main checkout */ }
  return real(join(top, '.git'))
}

// The folder of the project the work is in; `from` is the folder the work happens in, by default the cwd.
// CLAUDE_PROJECT_DIR is where the session started and does not follow Claude. In a session of the desktop
// app with a worktree of its own it names the main checkout, and a cloud session with several repositories
// starts above the clones. The cwd names the right checkout in both.
export function projectDir(input, from = input.cwd) {
  const started = process.env.CLAUDE_PROJECT_DIR
  if (!started) return input.cwd || process.cwd()
  const top = from ? gitTop(from) : null
  if (!top) return started
  const home = gitTop(started)
  if (!home) return inside(top, started) ? top : started
  if (real(top) === real(home)) return started
  // Another repository is not the project. In the cloud one that lies beside it is: a thread can add a repository to itself.
  if (repository(top) !== repository(home)) return place() === 'cloud' && real(dirname(top)) === real(dirname(home)) ? top : started
  const moved = join(top, relative(home, resolve(started))) // the project may be a subfolder of its repository
  return existsSync(moved) ? moved : top
}

// isGame(folder, depth) is the plugin's own test; depth 0 asks about the folder alone, 1 also about the folders in it.

// The game that work in `from` belongs to, or null. A session may start in a subfolder of the game, such as scripts/.
export function gameDir(input, from, isGame) {
  const dir = projectDir(input, from)
  if (isGame(dir, 1)) return dir
  const top = gitTop(dir)
  return top && isGame(top, 0) ? top : null
}

// The games of this session as { dir, name }: the project, or each game among the folders of a start folder that
// holds clones. name is '' for the project itself and the folder's name for one below it.
// shortcut: reads the first 100 folders below the start folder; a game in a later one is found once Claude works in it.
export function gameDirs(input, isGame) {
  const dir = projectDir(input)
  let below = []
  if (!isGame(dir, 0)) {
    try { below = readdirSync(dir, { withFileTypes: true }).filter((e) => !e.isFile() && !e.name.startsWith('.') && e.name !== 'node_modules').slice(0, 100).map((e) => ({ dir: join(dir, e.name), name: e.name })) } catch { /* not a folder that can be read */ }
  }
  const clones = below.filter((b) => existsSync(join(b.dir, '.git')))
  const own = clones.length ? below.filter((b) => !clones.includes(b) && isGame(b.dir, 0)) : []
  // A game in a folder of the start folder's own repository keeps its records at the top of that repository.
  if (clones.length && !(own.length && gitTop(dir))) return [...own, ...clones.filter((b) => isGame(b.dir, 1))]
  const game = gameDir(input, input.cwd, isGame)
  return game ? [{ dir: game, name: '' }] : []
}

// Small per-session memory, so a reminder is given once instead of on every edit.
export function sessionState(input, name) {
  const dir = input.scratchpad_dir ?? join(tmpdir(), 'claude-game-workshop')
  const id = String(input.session_id ?? 'no-session').replace(/[^\w-]/g, '_')
  const file = join(dir, `${name}-${id}.json`)
  let data = {}
  try { data = JSON.parse(readFileSync(file, 'utf8')) } catch { /* first use in this session */ }
  return {
    data,
    save() { try { mkdirSync(dir, { recursive: true }); writeFileSync(file, JSON.stringify(data)) } catch { /* state is a convenience, never a failure */ } },
  }
}

export function run(handler) {
  try { handler(readInput()) } catch (e) { if (process.env.GAME_WORKSHOP_HOOK_DEBUG) console.error(e) }
}
