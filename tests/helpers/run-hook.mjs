// Runs a hook script the way Claude Code does: JSON on stdin, options in the environment, JSON on stdout.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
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

// script: path relative to the repo root. Returns { status, stdout, stderr, json, context }.
export function runHook(script, input, { options = {}, cwd } = {}) {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: cwd ?? input.cwd ?? '' }
  for (const k of Object.keys(env)) if (k.startsWith('CLAUDE_PLUGIN_OPTION_')) delete env[k]
  for (const [k, v] of Object.entries(options)) env[`CLAUDE_PLUGIN_OPTION_${k.toUpperCase()}`] = String(v)
  const r = spawnSync(process.execPath, [join(repo, script)], { input: JSON.stringify(input), encoding: 'utf8', env })
  let json = null
  if (r.stdout.trim()) json = JSON.parse(r.stdout)
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, json, context: json?.hookSpecificOutput?.additionalContext ?? '' }
}
