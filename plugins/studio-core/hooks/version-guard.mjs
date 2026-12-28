#!/usr/bin/env node
// PreToolUse: an engine or library version change must be the user's decision, not a side effect.
import { readFileSync } from 'node:fs'
import { join, resolve, isAbsolute, basename } from 'node:path'
import { run, option, isOff, decidePreToolUse, addContext, projectDir } from './lib/hook-io.mjs'
import { version } from '../scripts/engine-detect.mjs'

const WEB_LIBS = ['three', '@react-three/fiber', 'phaser', '@babylonjs/core', 'babylonjs', 'pixi.js', 'playcanvas', 'excalibur', 'kaplay']
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const read = (p) => { try { return readFileSync(p, 'utf8') } catch { return null } }

// Returns the version-bearing values found in a piece of a project file, keyed by what they are.
function versionsIn(file, text) {
  const found = {}
  const grab = (key, re) => { const m = text.match(re); if (m) found[key] = m[1] }
  const name = basename(file)
  if (name === 'package.json') for (const lib of WEB_LIBS) grab(lib, new RegExp(`"${esc(lib)}"\\s*:\\s*"([^"]+)"`))
  // A project with no build step pins three.js in an import map or a CDN URL, not in package.json.
  // The three/addons/ entry has its own URL: moving only that one mixes two versions on one page.
  else if (name.endsWith('.html')) { grab('three (import map or CDN)', /three(?:@v?|\/)(0\.\d+\.\d+)(?!\d|\/examples\/)/); grab('three addons (import map or CDN)', /three(?:@v?|\/)(0\.\d+\.\d+)\/examples\//) }
  else if (name.endsWith('.uproject')) grab('Unreal EngineAssociation', /"EngineAssociation"\s*:\s*"([^"]*)"/)
  else if (name === 'ProjectVersion.txt') grab('Unity editor', /m_EditorVersion:\s*(\S+)/)
  // Only the version token: the same list also names the renderer, and switching that is not an upgrade.
  else if (name === 'project.godot') { grab('Godot version', /config\/features\s*=\s*PackedStringArray\([^)]*?"(\d+\.\d+(?:\.\d+)?)"/); grab('Godot config_version', /^config_version\s*=\s*(\d+)/m) }
  else if (name === 'Cargo.toml') { grab('bevy', /^\s*bevy\s*=\s*\{[^}]*?version\s*=\s*"([^"]+)"/m); grab('bevy', /^\s*bevy\s*=\s*"([^"]+)"/m) }
  return found
}

function fileChanges(input, root) {
  const t = input.tool_input ?? {}
  if (!t.file_path) return []
  const file = isAbsolute(t.file_path) ? t.file_path : join(root, t.file_path)
  // Name test before any file is read: only these files carry a version that versionsIn() knows.
  if (!/^(package\.json|ProjectVersion\.txt|project\.godot|Cargo\.toml)$|\.(uproject|html)$/.test(basename(file))) return []
  const whole = read(file)
  const edits = (t.edits ?? [t]).filter((e) => typeof e?.old_string === 'string' && typeof e?.new_string === 'string')
  const apply = (text, e) => (e.replace_all ? text.split(e.old_string).join(e.new_string) : text.replace(e.old_string, () => e.new_string))
  // The fragment alone misses an edit that replaces only the number, so the whole file is compared too.
  const pairs = input.tool_name === 'Write'
    ? [[whole, t.content]]
    : [...edits.map((e) => [e.old_string, e.new_string]), ...(whole === null ? [] : [[whole, edits.reduce(apply, whole)]])]
  const changes = []
  for (const [before, after] of pairs) {
    if (typeof before !== 'string' || typeof after !== 'string') continue
    const a = versionsIn(file, before)
    const b = versionsIn(file, after)
    for (const key of Object.keys(a)) if (key in b && a[key] !== b[key]) changes.push(`${key}: ${version(a[key])} -> ${version(b[key])} (${basename(file).replace(/[^\w.\- ]/g, '?').slice(0, 60)})`)
  }
  return [...new Set(changes)]
}

function commandChanges(input, root) {
  // A heredoc body is text, usually a commit message, and not a command that runs here.
  const command = String(input.tool_input?.command ?? '').replace(/<<-?\s*(['"]?)(\w+)\1[\s\S]*?\n\s*\2\b/g, ' ')
  const changes = []
  const unquote = (s) => s?.replace(/^(["'])(.*)\1$/, '$2')
  const depsOf = (dirs) => {
    for (const d of dirs) {
      try { const p = JSON.parse(read(join(d, 'package.json'))); if (p) return { ...p.devDependencies, ...p.dependencies } } catch { /* no readable package.json here */ }
    }
    return {}
  }
  for (const m of command.matchAll(/\b(npm|pnpm|yarn|bun)\s+(i|install|add|up|update|upgrade)\b([^|;&\n]*)/g)) {
    // `cd web && npm install three@latest` changes web/package.json, so that file is read first.
    // shortcut: `npm --prefix web`, `npm -C web` and `yarn --cwd web` are not read, add them if a project uses that form.
    const cd = unquote([...command.slice(0, m.index).matchAll(/(?:^|&&|[;(\n])\s*cd\s+("[^"]+"|'[^']+'|[^\s;&|)]+)/g)].at(-1)?.[1])
    const base = input.cwd ?? root
    const deps = depsOf([...(cd ? [resolve(base, cd)] : []), base, root])
    const upgrading = ['up', 'update', 'upgrade'].includes(m[2])
    // A quoted package ("three@0.188.0") is unwrapped. A lone closing quote ends a message such as
    // `git commit -m "npm update three"` and stays, so the word before it is not read as a package.
    // Redirections (`2>&1`, `> log.txt`) are not package names either.
    const args = m[3].replace(/(["'])([^\s"']+)\1/g, '$2').replace(/(^|\s)\d*[<>]+\s*\S*/g, ' ')
    // `npm update` or `pnpm up --latest` with no package named moves every dependency of the project.
    const everything = upgrading && !/(?:^|\s)([^-\s]|-g\b|--global\b)/.test(args)
    const target = /(?:^|\s)(--latest|-L)(\s|$)/.test(args) ? 'latest' : 'newer'
    for (const lib of WEB_LIBS) {
      const token = args.match(new RegExp(`(?:^|\\s)${esc(lib)}(@[^\\s]+)?(?=\\s|$)`))
      if (deps[lib] && (everything || (token && (upgrading || token[1])))) changes.push(`${lib}: ${version(deps[lib])} -> ${token?.[1] ? version(token[1].slice(1)) : target} (${m[1]} ${m[2]})`)
    }
  }
  if (/\bcargo\s+update\b[^|;&\n]*\bbevy(?![\w-])/.test(command)) changes.push('bevy: cargo update')
  return changes
}

run((input) => {
  const mode = String(option('version_guard', 'ask')).toLowerCase()
  if (isOff(mode)) return
  const root = projectDir(input)
  const changes = input.tool_name === 'Bash' ? commandChanges(input, root) : fileChanges(input, root)
  if (!changes.length) return
  const reason = `Engine version change: ${changes.join('; ').replace(/\s+/g, ' ').slice(0, 600)}. The installed version is this project's baseline, and a newer version named in a skill or README is not a reason to upgrade. Approve only if an upgrade was asked for.`
  if (mode === 'warn') addContext('PreToolUse', `claude-game-workshop: ${reason}`)
  else decidePreToolUse(mode === 'deny' ? 'deny' : 'ask', reason)
})
