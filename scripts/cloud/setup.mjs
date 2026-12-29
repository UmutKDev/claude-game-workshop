#!/usr/bin/env node
// Builds the cloud environment for the threads of this game. With --check it says what a thread really got.
//
// The setup script of the environment on claude.ai only calls this file, so a change here is reviewed like code.
// It reaches new threads when the environment is built again: after an edit of that text, or when its cache runs out.
//
// - It runs as root before Claude Code starts. Nothing in here may need a secret: whoever uses the environment can read it.
// - It has to end with exit code 0 within five minutes, or threads fail to start or build everything again each time.
//   So a step that fails prints one WARNING line, the others go on, and nothing runs past the deadline.
// - Plugins are installed for the user, because a thread opens above the clones and reads no project settings.
// - A plugin may reach a thread by one way only: two copies hide each other's skills. What is listed here is not turned
//   on for the claude.ai account, and studio-coordinator, which the account brings, is not listed here.
import { execFile, execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// --- settings of this game ---
const MARKETPLACES = ['UmutKDev/claude-game-workshop']
const PLUGINS = ['game-workshop@claude-game-workshop', 'engine-web@claude-game-workshop', 'gamedev@claude-game-workshop', 'threejs-skills@claude-game-workshop']
const APT = ['ffmpeg'] // Ubuntu packages, for example 'ffmpeg'
const GODOT = '' // a release tag of github.com/godotengine/godot, for example '4.5.1-stable'
// --- end of settings ---

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const INSTALL = { 'pnpm-lock.yaml': ['pnpm', 'install', '--frozen-lockfile'], 'yarn.lock': ['yarn', 'install', '--frozen-lockfile'], 'package-lock.json': ['npm', 'ci'], 'bun.lock': ['bun', 'install', '--frozen-lockfile'] }
const lockfile = Object.keys(INSTALL).find((name) => existsSync(join(ROOT, name)))

async function setup() {
  const started = Date.now()
  // Runs one command with the time that is left. True when it worked.
  const run = (command, ...args) => new Promise((done) => {
    const end = (error, stdout = '', stderr = '') => {
      if (error) console.log(`WARNING: ${command} ${args.join(' ')}: ${error.killed ? 'stopped at the deadline' : (String(stderr).trim() || String(stdout).trim() || error.message).split('\n').slice(-3).join(' | ')}`)
      done(!error)
    }
    const left = started + 270_000 - Date.now()
    if (left <= 0) return end(new Error('no time left'))
    try { execFile(command, args, { cwd: ROOT, timeout: left, killSignal: 'SIGKILL', maxBuffer: 64e6, env: { ...process.env, DEBIAN_FRONTEND: 'noninteractive' } }, end).stdin?.end() } catch (e) { end(e) }
  })
  if (!lockfile && existsSync(join(ROOT, 'package.json'))) console.log(`WARNING: no lockfile of ${Object.values(INSTALL).map(([tool]) => tool).join(', ')} beside package.json, so no packages were installed`)
  await Promise.all([
    (async () => { if (lockfile) await run(...INSTALL[lockfile]) })(),
    (async () => { if (APT.length && await run('apt-get', 'update')) await run('apt-get', 'install', '-y', ...APT) })(),
    (async () => {
      if (!GODOT) return
      const file = `Godot_v${GODOT}_linux.x86_64`
      await run('curl', '-fsSL', '--create-dirs', '-o', '/opt/godot/godot.zip', `https://github.com/godotengine/godot/releases/download/${GODOT}/${file}.zip`)
        && await run('python3', '-m', 'zipfile', '-e', '/opt/godot/godot.zip', '/opt/godot')
        && await run('chmod', '+x', `/opt/godot/${file}`)
        && await run('ln', '-sf', `/opt/godot/${file}`, '/usr/local/bin/godot')
    })(),
    (async () => { // one after the other: they write the same files
      for (const source of MARKETPLACES) await run('claude', 'plugin', 'marketplace', 'add', source)
      for (const plugin of PLUGINS) await run('claude', 'plugin', 'install', plugin, '--scope', 'user')
    })(),
  ])
  console.log(`setup.mjs finished after ${Math.round((Date.now() - started) / 1000)} seconds`)
}

function check() {
  if (process.env.CLAUDE_CODE_REMOTE !== 'true') return console.log('This is no cloud session. The list is about what a cloud thread gets, so nothing was checked.')
  const out = (command, ...args) => { try { return execFileSync(command, args, { cwd: ROOT, encoding: 'utf8', timeout: 60_000, stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return null } }
  const say = (good, name, wrong, word = 'MISSING') => { console.log(good ? `ok       ${name}` : `${word.padEnd(8)} ${name}: ${wrong}`); if (!good) process.exitCode = 1 }

  let plugins = null
  try { plugins = JSON.parse(out('claude', 'plugin', 'list', '--json')).filter((p) => p.enabled) } catch { /* no answer */ }
  if (!plugins) say(false, 'plugins', '`claude plugin list` gave no answer')
  else {
    const name = (p) => p.id.split('@')[0]
    const failed = plugins.filter((p) => p.errors?.length)
    for (const p of failed) say(false, p.id, p.errors.join('; '), 'BROKEN')
    for (const wanted of PLUGINS) if (!failed.some((p) => p.id === wanted)) say(plugins.some((p) => p.id === wanted), wanted, 'the setup did not install it; read its log for a WARNING line')
    for (const twice of new Set(plugins.map(name).filter((n, i, all) => all.indexOf(n) !== i))) say(false, twice, 'two copies hide each other\'s skills: turn it off for the claude.ai account', 'TWICE')
    console.log(`${plugins.some((p) => name(p) === 'studio-coordinator') ? 'ok      ' : 'note    '} studio-coordinator${plugins.some((p) => name(p) === 'studio-coordinator') ? '' : ': not on this account; only the project conversation needs it'}`)
  }
  for (const pack of APT) say(out('dpkg', '-s', pack) !== null, pack, 'apt-get did not install it')
  if (GODOT) say(out('godot', '--version')?.startsWith(GODOT.replace('-', '.')), `godot ${GODOT}`, `godot --version says ${out('godot', '--version') ?? 'nothing'}`)
  if (lockfile) say(existsSync(join(ROOT, 'node_modules')) || existsSync(join(ROOT, '.pnp.cjs')), 'packages', `run ${INSTALL[lockfile].join(' ')} in ${ROOT}`)
}

if (process.argv[2] === '--check') check()
else await setup()
