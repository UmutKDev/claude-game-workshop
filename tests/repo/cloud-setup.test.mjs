// The script that builds a cloud environment, run with stand-ins for claude, npm, curl and apt-get.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tempProject } from '../helpers/run-hook.mjs'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const TEMPLATE = readFileSync(join(repo, 'plugins/studio-core/skills/project-setup/template/scripts/cloud/setup.mjs'), 'utf8')
const SETTINGS = /\/\/ --- settings of this game ---\n([\s\S]*?)\/\/ --- end of settings ---/

// A clone with the script in it and a folder of stand-ins, each a line of sh; every call is written to `calls`.
function clone(t, { settings = {}, files = {}, tools = {}, remote = 'true', deadline } = {}) {
  const root = tempProject({ 'game/scripts/cloud/setup.mjs': Object.entries(settings).reduce((text, [name, value]) => text.replace(new RegExp(`const ${name} = .*`), `const ${name} = ${JSON.stringify(value)}`), deadline ? TEMPLATE.replace('270_000', deadline) : TEMPLATE) })
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const [path, text] of Object.entries(files)) { mkdirSync(dirname(join(root, 'game', path)), { recursive: true }); writeFileSync(join(root, 'game', path), text) }
  const log = join(root, 'calls')
  mkdirSync(join(root, 'bin'))
  for (const name of ['claude', 'npm', 'pnpm', 'curl', 'apt-get', 'python3', 'chmod', 'ln', 'dpkg', 'godot']) {
    writeFileSync(join(root, 'bin', name), `#!/bin/sh\necho "${name} $*" >> "${log}"\n${tools[name] ?? 'exit 0'}\n`)
    chmodSync(join(root, 'bin', name), 0o755)
  }
  const run = (...args) => {
    rmSync(log, { force: true })
    const r = spawnSync(process.execPath, [join(root, 'game/scripts/cloud/setup.mjs'), ...args], { cwd: root, encoding: 'utf8', env: { PATH: `${join(root, 'bin')}:/bin:/usr/bin`, HOME: root, CLAUDE_CODE_REMOTE: remote } })
    return { ...r, calls: existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [] }
  }
  return { run }
}
const skip = process.platform === 'win32'

test('this repository uses the template with settings of its own', () => {
  const own = readFileSync(join(repo, 'scripts/cloud/setup.mjs'), 'utf8')
  assert.equal(own.replace(SETTINGS, ''), TEMPLATE.replace(SETTINGS, ''))
  for (const text of [own, TEMPLATE]) assert.doesNotMatch(SETTINGS.exec(text)[1], /studio-coordinator|workshop-(?!full)[a-z]+@/, 'neither the coordinator nor an engine bundle')
})

test('setup: marketplaces before plugins, the packages of the lockfile, Ubuntu packages and Godot', { skip }, (t) => {
  const { run } = clone(t, { settings: { PLUGINS: ['a@m', 'b@m'], APT: ['ffmpeg'], GODOT: '4.5.1-stable' }, files: { 'package-lock.json': '{}' } })
  const r = run()
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^setup\.mjs finished after \d+ seconds\n$/)
  assert.deepEqual(r.calls.filter((c) => c.startsWith('claude')), ['claude plugin marketplace add UmutKDev/claude-game-workshop', 'claude plugin install a@m --scope user', 'claude plugin install b@m --scope user'])
  assert.ok(r.calls.includes('npm ci'))
  assert.deepEqual(r.calls.filter((c) => c.startsWith('apt-get')), ['apt-get update', 'apt-get install -y ffmpeg'])
  assert.ok(r.calls.some((c) => c.endsWith('https://github.com/godotengine/godot/releases/download/4.5.1-stable/Godot_v4.5.1-stable_linux.x86_64.zip')))
  assert.ok(r.calls.some((c) => c === 'ln -sf /opt/godot/Godot_v4.5.1-stable_linux.x86_64 /usr/local/bin/godot'))
})

test('setup: a step that fails is one warning, the others go on, and the exit code stays 0', { skip }, (t) => {
  const { run } = clone(t, { settings: { PLUGINS: ['a@m', 'b@m'], APT: ['ffmpeg'], GODOT: '4.5.1-stable' }, files: { 'pnpm-lock.yaml': '' }, tools: { pnpm: 'echo "no such package" >&2; exit 1', 'apt-get': 'exit 100', curl: 'exit 22', claude: 'case "$*" in *a@m*) echo broken; exit 1;; esac' } })
  const r = run()
  assert.equal(r.status, 0)
  const warnings = r.stdout.split('\n').filter((line) => line.startsWith('WARNING: '))
  assert.equal(warnings.length, 4, r.stdout)
  assert.match(r.stdout, /pnpm install --frozen-lockfile: no such package/)
  assert.match(r.stdout, /claude plugin install a@m --scope user: broken/)
  assert.ok(r.calls.includes('claude plugin install b@m --scope user'))
  assert.ok(!r.calls.some((c) => c.startsWith('python3') || c === 'apt-get install -y ffmpeg'), 'what needs the failed step is left out')
})

test('check: names what is missing, what does not load and what arrived twice', { skip }, (t) => {
  const list = (plugins) => ({ claude: `cat <<'E'\n${JSON.stringify(plugins)}\nE` })
  const on = (id, more) => ({ id, enabled: true, ...more })
  const good = clone(t, { settings: { PLUGINS: ['a@m'], GODOT: '4.5.1-stable' }, files: { 'package-lock.json': '{}', 'node_modules/x/index.js': '' }, tools: { ...list([on('a@m'), on('studio-coordinator@synced')]), godot: 'echo 4.5.1.stable.official.abc' } }).run('--check')
  assert.equal(good.status, 0, good.stdout)
  assert.match(good.stdout, /^ok {7}a@m\nok {6} studio-coordinator\nok {7}godot 4\.5\.1-stable\nok {7}packages\n$/)
  const bad = clone(t, { settings: { PLUGINS: ['a@m', 'b@m', 'c@m'], APT: ['ffmpeg'], GODOT: '4.5.1-stable' }, files: { 'package-lock.json': '{}' }, tools: { ...list([on('a@m'), on('a@synced'), on('b@m', { errors: ['no such file'] }), { id: 'c@m', enabled: false }]), dpkg: 'exit 1', godot: 'echo 4.4.stable' } }).run('--check')
  assert.equal(bad.status, 1)
  for (const line of [/MISSING {2}c@m: the setup did not install it/, /BROKEN {3}b@m: no such file/, /TWICE {4}a: two copies hide/, /note {5}studio-coordinator: not on this account/, /MISSING {2}ffmpeg/, /MISSING {2}godot 4\.5\.1-stable: godot --version says 4\.4\.stable/, /MISSING {2}packages: run npm ci/]) assert.match(bad.stdout, line)
  assert.match(clone(t, { tools: { claude: 'exit 1' } }).run('--check').stdout, /MISSING {2}plugins: `claude plugin list` gave no answer/)
})

test('setup: a step that hangs and ignores a polite stop ends at the deadline, and package.json without a lockfile is named', { skip }, (t) => {
  const { run } = clone(t, { settings: { PLUGINS: ['a@m'] }, files: { 'package.json': '{}' }, tools: { claude: "trap '' TERM\nwhile :; do sleep 1; done" }, deadline: '1_500' })
  const started = Date.now()
  const r = run()
  assert.equal(r.status, 0, r.stderr)
  assert.ok(Date.now() - started < 10_000)
  assert.match(r.stdout, /WARNING: no lockfile of pnpm, yarn, npm, bun beside package\.json/)
  assert.match(r.stdout, /marketplace add \S+: stopped at the deadline\nWARNING: claude plugin install a@m --scope user: no time left/)
})

test('check: says nothing about a computer that is no cloud session', { skip }, (t) => {
  const r = clone(t, { settings: { APT: ['ffmpeg'] }, remote: '' }).run('--check')
  assert.equal(r.status, 0)
  assert.match(r.stdout, /^This is no cloud session\./)
  assert.deepEqual(r.calls, [])
})
