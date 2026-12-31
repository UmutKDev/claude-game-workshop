#!/usr/bin/env node
// PostToolUse: remember which game files were edited and which checks were run,
// so the Stop hook can ask for an honest verification report.
import { dirname, extname, isAbsolute, join, relative } from 'node:path'
import { run, gameDir, real, sessionState } from './lib/hook-io.mjs'
import { gameProject, isGame } from './lib/project.mjs'

const SOURCE = new Set(['.js', '.mjs', '.ts', '.jsx', '.tsx', '.gd', '.gdshader', '.tscn', '.tres', '.cs', '.shader', '.hlsl', '.shadergraph', '.unity', '.prefab', '.cpp', '.h', '.hpp', '.usf', '.rs', '.lua', '.luau', '.py', '.glsl', '.vert', '.frag', '.wgsl', '.html', '.css', '.gml'])
const CHECK = /(?:^|\s)--(?:headless|check)\b|\b(test|tests|playtest|playwright|vitest|jest|pytest|gut|lint|tsc|perf-log|audio-measure|audio-check|asset-ledger|benchmark)\b/i
// `cat tests/a.js` or `git add test/` names a test without running one.
const PLAIN = /^\s*(ls|cat|mkdir|cd|git|rm|mv|cp|echo|grep|rg|find|head|tail|touch|sed|wc)\b/
// `npm install --save-dev vitest` names a test runner without running a test.
const INSTALL = /\b(npm|pnpm|yarn|bun|pip3?|pipx|uv|brew|apt|apt-get|cargo|gem|go|dotnet)\s+(-\S+\s+)*(install|add|i|uninstall|remove)\b/
const isCheckCommand = (command) => command.split(/&&|\|\||[;\n]/).some((part) => !PLAIN.test(part) && !INSTALL.test(part) && CHECK.test(part))

// A scratch script or a file in another repository is not this game. realpath covers /tmp against /private/tmp.
const inside = (file, root) => [root, real(root)].some((r) => {
  const rel = relative(r, isAbsolute(file) ? file : join(r, file))
  return !rel.startsWith('..') && !isAbsolute(rel)
})

// The folder of the file is asked, not the session: a session above a game and a web service edits both.
const isGameFile = (file, input) => { const root = gameDir(input, isAbsolute(file) ? dirname(file) : input.cwd, isGame); return root !== null && inside(file, root) }

run((input) => {
  const t = input.tool_input ?? {}
  const edited = t.file_path ?? t.notebook_path
  const isCheck = input.tool_name === 'Bash' && isCheckCommand(String(t.command ?? ''))
  if (!isCheck && !(typeof edited === 'string' && SOURCE.has(extname(edited).toLowerCase()))) return
  if (isCheck ? !gameProject(input).isGame : !isGameFile(edited, input)) return
  const state = sessionState(input, 'studio-core')
  state.data.isGameProject = true
  if (isCheck) state.data.checks = [...(state.data.checks ?? []), String(t.command).replace(/\s+/g, ' ').slice(0, 120)].slice(-5)
  else state.data.edited = [...new Set([...(state.data.edited ?? []), edited])].slice(-50)
  state.save()
})
