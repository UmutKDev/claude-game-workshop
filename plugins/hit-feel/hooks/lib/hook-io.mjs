// Shared by every hook in this marketplace. scripts/sync-shared.mjs copies this file into each
// plugin's hooks/lib/, because an installed plugin cannot read files outside its own folder.
// Edit shared/hook-io.mjs only, then run the sync script.
//
// A hook must never break a session: on any unexpected error it prints nothing and exits 0.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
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

export const projectDir = (input) => process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()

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
