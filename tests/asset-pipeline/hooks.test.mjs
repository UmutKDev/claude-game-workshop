import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { rmSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { runHook, tempProject, threads } from '../helpers/run-hook.mjs'
import { check } from '../../plugins/asset-pipeline/scripts/asset-ledger.mjs'
import { isGameProject } from '../../plugins/asset-pipeline/hooks/lib/project.mjs'

const H = (name) => `plugins/asset-pipeline/hooks/${name}.mjs`
const GODOT = { 'project.godot': 'config_version=5\n' }
// The shape engine-web's new-slice creates: three.js pinned in an import map, a package.json with no dependencies.
const THREE_IMPORT_MAP = { 'index.html': '<script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js" } }</script>', 'package.json': { name: 'slice', private: true } }
const LEDGER = 'game-records/asset-ledger.json'
const recorded = (...paths) => ({ assets: paths.map((path) => ({ path, source: 'https://polyhaven.com/a/x', license: 'CC0-1.0', retrieved: '2026-12-28' })) })
const hasGit = spawnSync('git', ['--version']).status === 0

// Each scenario gets its own project folder and its own session-state folder. `sub` puts the project in a
// subfolder of the git repository.
function scenario(files, { git = false, sub = '' } = {}) {
  const top = tempProject(sub ? Object.fromEntries(Object.entries(files).map(([p, c]) => [join(sub, p), c])) : files)
  const cwd = join(top, sub)
  const pad = tempProject()
  const sh = (...args) => spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (git) spawnSync('git', ['init', '-q'], { cwd: top })
  const base = { session_id: 's1', cwd, scratchpad_dir: pad }
  const bash = (name, command, options = {}) => runHook(H(name), { ...base, tool_name: 'Bash', tool_input: { command } }, { cwd, options })
  const write = (path, content) => { mkdirSync(dirname(join(cwd, path)), { recursive: true }); writeFileSync(join(cwd, path), typeof content === 'string' ? content : JSON.stringify(content)) }
  return { cwd, sh, write, commit: (command = 'git commit -m "add assets"', options) => bash('commit-gate', command, options), after: (command, options) => bash('download-watch', command, options), done: () => { rmSync(top, { recursive: true, force: true }); rmSync(pad, { recursive: true, force: true }) } }
}
const decision = (r) => r.json?.hookSpecificOutput ?? {}

test('commit gate asks when a staged asset has no record, and names the file', { skip: !hasGit }, () => {
  const s = scenario({ ...GODOT, 'assets/car.glb': 'x', 'player.gd': 'x' }, { git: true })
  try {
    s.sh('add', '.')
    const r = s.commit()
    assert.equal(r.status, 0)
    assert.equal(decision(r).hookEventName, 'PreToolUse')
    assert.equal(decision(r).permissionDecision, 'ask')
    assert.match(decision(r).permissionDecisionReason, /^1 asset file\(s\) in this commit have no source and licence record in game-records\/asset-ledger\.json: assets\/car\.glb\./)
    assert.match(decision(r).permissionDecisionReason, /Never guess a licence/)
  } finally { s.done() }
})

test('commit gate is silent with no staged assets, with every staged asset recorded, and for other commands', { skip: !hasGit }, () => {
  const s = scenario({ ...GODOT, 'assets/car.glb': 'x', 'assets/pack/a.png': 'x', 'player.gd': 'x' }, { git: true })
  try {
    s.sh('add', 'player.gd', 'project.godot')
    assert.equal(s.commit().stdout, '', 'only code is staged; the unstaged assets are not this commit')
    s.sh('add', '.')
    s.write(LEDGER, recorded('assets/car.glb', './assets/pack/'))
    assert.equal(s.commit().stdout, '', 'a file entry and a folder entry cover both assets')
    s.write(LEDGER, recorded('assets/pack'))
    for (const command of ['git status', 'git log --grep commit', 'npm test', 'git commit-graph write']) assert.equal(s.commit(command).stdout, '', command)
    assert.equal(decision(s.commit('cd . && git commit -m x')).permissionDecision, 'ask')
  } finally { s.done() }
})

test('license_gate decides the answer: deny, warn as context only, off as nothing', { skip: !hasGit }, () => {
  const s = scenario({ ...GODOT, 'sfx/hit.wav': 'x' }, { git: true })
  try {
    s.sh('add', '.')
    assert.equal(decision(s.commit(undefined, { license_gate: 'deny' })).permissionDecision, 'deny')
    const warned = decision(s.commit(undefined, { license_gate: 'warn' }))
    assert.equal(warned.permissionDecision, undefined)
    assert.match(warned.additionalContext, /^claude-game-workshop: 1 asset file\(s\) in this commit .*sfx\/hit\.wav/)
    assert.equal(s.commit(undefined, { license_gate: 'off' }).stdout, '')
  } finally { s.done() }
})

test('commit gate sees assets that the same command stages with git add', { skip: !hasGit }, () => {
  const s = scenario({ ...GODOT, 'assets/rock.png': 'x', 'assets/my pack/tree.glb': 'x', 'src/main.gd': 'x' }, { git: true })
  try {
    for (const command of ['git add -A && git commit -m "all"', 'git add . && git commit -m x', 'git add "assets/my pack" assets/rock.png && git commit -m x']) {
      const reason = decision(s.commit(command)).permissionDecisionReason ?? ''
      assert.match(reason, /^2 asset file\(s\)/, command)
      assert.match(reason, /assets\/my pack\/tree\.glb/, command)
    }
    assert.match(decision(s.commit("git add 'assets/rock.png' && git commit -m x")).permissionDecisionReason, /^1 asset file\(s\).*: assets\/rock\.png\./)
    for (const command of ['git add src && git commit -m code', 'git add -u && git commit -m tracked', 'git add missing-folder && git commit -m x']) assert.equal(s.commit(command).stdout, '', command)
  } finally { s.done() }
})

test('the words "git add" in a commit message stage nothing; a git add before a later commit does', { skip: !hasGit }, () => {
  const s = scenario({ ...GODOT, 'assets/rock.png': 'x', 'src/main.gd': 'x' }, { git: true })
  try {
    s.sh('add', 'src', 'project.godot')
    for (const command of ['git commit -m "document git add . usage"', 'git add src && git commit -m "git add assets later"', 'git add src && git commit -m "explain git commit and git add ."', 'git commit -m code && git add assets']) {
      assert.equal(s.commit(command).stdout, '', command)
    }
    assert.match(decision(s.commit('git commit -m "code" && git add assets && git commit -m "rocks"')).permissionDecisionReason, /^1 asset file\(s\).*: assets\/rock\.png\./)
  } finally { s.done() }
})

test('an entry that fails its own checks is not a record: the gate asks and says what the entry lacks', { skip: !hasGit }, () => {
  const s = scenario({ ...GODOT, 'a.png': 'x', 'sfx/hit.wav': 'x' }, { git: true })
  const byOnly = { path: 'sfx', title: 'Hit', author: 'someone', source: 'https://freesound.org/s/1/', license: 'CC-BY-4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', retrieved: '2026-12-28' }
  try {
    s.sh('add', 'a.png')
    for (const [entry, lacking] of [[{ path: 'a.png' }, /missing "license"/], [{ path: 'a.png', license: 'CC-BY-4.0' }, /CC-BY-4\.0 needs "title", "author", "source"/], [{ path: 'a.png', license: 'free', source: 'x', author: 'A' }, /"free" is not an SPDX licence id/]]) {
      s.write(LEDGER, { assets: [entry] })
      const r = decision(s.commit())
      assert.equal(r.permissionDecision, 'ask', JSON.stringify(entry))
      assert.match(r.permissionDecisionReason, /^1 asset file\(s\) in this commit have a ledger entry that is not complete, so it is not a record yet: a\.png\. Missing: ledger entry 1 /)
      assert.match(r.permissionDecisionReason, lacking)
      assert.ok(!r.permissionDecisionReason.includes('have no source and licence record'), 'a file with an entry is not reported as having none')
    }

    s.sh('add', 'sfx')
    s.write(LEDGER, { assets: [{ path: 'a.png' }, byOnly] })
    const both = decision(s.commit()).permissionDecisionReason
    assert.match(both, /^2 asset file\(s\) in this commit have a ledger entry that is not complete.*: a\.png, sfx\/hit\.wav\. Missing: ledger entry 1 \(a\.png\): missing "license"; ledger entry 2 \(sfx\): CC-BY-4\.0 needs "changes"/)

    s.write(LEDGER, { assets: [{ path: 'a.png', license: 'own', author: 'Me' }, { path: 'a.png' }, { ...byOnly, changes: 'none' }] })
    assert.equal(s.commit().stdout, '', 'one complete entry is a record, whatever a second entry for the same path lacks')
    s.write(LEDGER, { assets: [{ ...byOnly, changes: 'none' }] })
    assert.match(decision(s.commit()).permissionDecisionReason, /^1 asset file\(s\) in this commit have no source and licence record in game-records\/asset-ledger\.json: a\.png\. Licences differ/)
  } finally { s.done() }
})

test('commit gate lists the first ten files and counts the rest', { skip: !hasGit }, () => {
  const s = scenario({ ...GODOT, ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`tex/t${String(i).padStart(2, '0')}.png`, 'x'])) }, { git: true })
  try {
    s.sh('add', '.')
    const reason = decision(s.commit()).permissionDecisionReason
    assert.match(reason, /^12 asset file\(s\)/)
    assert.match(reason, /tex\/t09\.png, and 2 more\./)
    assert.ok(!reason.includes('t10.png'))
  } finally { s.done() }
})

test('a ledger that cannot be read counts as no record, and the gate says why', { skip: !hasGit }, () => {
  const s = scenario({ ...GODOT, 'a.png': 'x', [LEDGER]: '{ broken' }, { git: true })
  try {
    s.sh('add', 'a.png')
    const r = decision(s.commit())
    assert.equal(r.permissionDecision, 'ask')
    assert.match(r.permissionDecisionReason, /The ledger could not be read: .*is not valid JSON/)
    for (const [content, why] of [['null', /must contain an "assets" array/], [{ assets: [null] }, /ledger entry 1 is not an object/], [{ assets: [{ path: 'a.png', license: 'own', author: 'Me' }, null] }, /ledger entry 2 is not an object/]]) {
      s.write(LEDGER, content)
      const reason = decision(s.commit()).permissionDecisionReason ?? ''
      assert.match(reason, /^1 asset file\(s\) in this commit have no source and licence record .*: a\.png\. The ledger could not be read: /, JSON.stringify(content))
      assert.match(reason, why)
    }
  } finally { s.done() }
})

test('a first commit with more than 1 MiB of staged file names is still read', { skip: !hasGit }, () => {
  // Three long folder names keep the file count low: about 1,600 paths of 740 bytes each.
  const deep = ['a', 'b', 'c'].map((c) => c.repeat(240)).join('/')
  const s = scenario({ ...GODOT, 'assets/hero.glb': 'x', ...Object.fromEntries(Array.from({ length: 1600 }, (_, i) => [`${deep}/f${i}.txt`, ''])) }, { git: true })
  try {
    s.sh('add', '.')
    assert.ok(s.sh('diff', '--cached', '--name-only', '-z').stdout.length > 1024 * 1024, 'the fixture is past the default output limit')
    assert.match(decision(s.commit()).permissionDecisionReason, /^1 asset file\(s\) in this commit have no source and licence record .*: assets\/hero\.glb\./)
    const cli = spawnSync(process.execPath, ['plugins/asset-pipeline/scripts/asset-ledger.mjs', 'check', '--staged', '--root', s.cwd], { encoding: 'utf8' })
    assert.equal(cli.status, 1)
    assert.match(cli.stdout, /^1 asset file\(s\) have no source and licence record:\n {2}assets\/hero\.glb$/m)
  } finally { s.done() }
})

test('when git cannot list the staged files the gate asks and says the commit was not checked', { skip: !hasGit }, () => {
  const broken = scenario({ ...GODOT, 'assets/hero.glb': 'x' }, { git: true })
  const noRepo = scenario({ ...GODOT, 'assets/hero.glb': 'x' })
  try {
    broken.sh('add', '.')
    broken.write('.git/index', 'not an index')
    const r = decision(broken.commit())
    assert.equal(r.permissionDecision, 'ask')
    assert.match(r.permissionDecisionReason, /^This commit was not checked for asset files without a source and licence record: git could not list the staged files at .*Approve only if no model, texture, sound or font goes in unrecorded\.$/)
    assert.equal(decision(broken.commit(undefined, { license_gate: 'deny' })).permissionDecision, 'ask', 'nothing is known to be unrecorded, so there is nothing to refuse: the user decides')
    const warned = decision(broken.commit(undefined, { license_gate: 'warn' }))
    assert.equal(warned.permissionDecision, undefined)
    assert.match(warned.additionalContext, /^claude-game-workshop: This commit was not checked/)
    assert.equal(broken.commit(undefined, { license_gate: 'off' }).stdout, '')
    assert.equal(broken.commit('git status').stdout, '', 'only a commit is asked about')

    assert.match(decision(noRepo.commit('cd game && git commit -m x')).permissionDecisionReason, /^This commit was not checked .*: git found no repository at .*, so no staged files could be read\. If the repository is in another folder/)
  } finally { broken.done(); noRepo.done() }
})

test('captures under game-records/frames/ are records: neither hook asks for a licence entry', { skip: !hasGit }, () => {
  const s = scenario({ ...GODOT, 'game-records/frames/07-shadow-before.png': 'x', 'game-records/frames/07-shadow-after.png': 'x', 'src/main.gd': 'x' }, { git: true })
  try {
    s.sh('add', '.')
    assert.equal(s.commit().stdout, '')
    assert.equal(s.commit('git add game-records && git commit -m frames').stdout, '')
    assert.equal(s.after('cp /tmp/shot.png game-records/frames/08-fog-before.png').stdout, '')
    s.write('assets/game-records/bench.glb', 'x')
    s.sh('add', '.')
    assert.match(decision(s.commit()).permissionDecisionReason, /^1 asset file\(s\).*: assets\/game-records\/bench\.glb\./, 'only the root folder is the records folder')
    assert.match(s.after('cp /tmp/bench.glb assets/game-records/').context, /^claude-game-workshop: 1 asset file\(s\).*\n {2}assets\/game-records\/bench\.glb\n/)
  } finally { s.done() }
})

test('a three.js project pinned in an import map is a game project for both hooks', { skip: !hasGit }, () => {
  const s = scenario({ ...THREE_IMPORT_MAP, 'assets/hit.ogg': 'x', 'src/main.js': 'x' }, { git: true })
  try {
    s.sh('add', '.')
    assert.match(decision(s.commit()).permissionDecisionReason, /^1 asset file\(s\).*: assets\/hit\.ogg\./)
    assert.match(s.after('curl -L -o assets/hit.ogg https://example.com/hit.ogg').context, /assets\/hit\.ogg/)
  } finally { s.done() }
})

test('a project in a subfolder of the repository is checked with its own paths', { skip: !hasGit }, () => {
  const s = scenario({ ...GODOT, 'assets/car.glb': 'x', [LEDGER]: recorded('assets') }, { git: true, sub: 'game' })
  try {
    writeFileSync(join(s.cwd, '..', 'logo.png'), 'x')
    s.sh('add', '-A', '..')
    assert.equal(s.commit().stdout, '', 'assets/car.glb is recorded, and ../logo.png is outside this project')
    s.write(LEDGER, recorded('other'))
    assert.match(decision(s.commit()).permissionDecisionReason, /^1 asset file\(s\).*: assets\/car\.glb\./)
  } finally { s.done() }
})

test('both hooks stay silent outside a game project', { skip: !hasGit }, () => {
  const s = scenario({ 'README.md': 'a web service', 'public/logo.png': 'x' }, { git: true })
  try {
    s.sh('add', '.')
    assert.equal(s.commit().stdout, '')
    assert.equal(s.after('curl -L -o public/logo.png https://example.com/logo.png').stdout, '')
  } finally { s.done() }
})

test('a game project is the records folder or an engine project file, in the root or one folder down', () => {
  for (const files of [
    { 'game-records/baseline.json': '{}' }, GODOT, { 'Game.uproject': '{}' }, { 'ProjectSettings/ProjectVersion.txt': 'm_EditorVersion: 6000.0.23f1' },
    { 'package.json': { dependencies: { three: '^0.186.0' } } }, { 'web/package.json': { devDependencies: { phaser: '^3.90.0' } } },
    { 'Cargo.toml': '[dependencies]\nbevy = "0.15"\n' }, { 'main.lua': 'function love.draw() end' }, { 'requirements.txt': 'pygame-ce==2.5.0' },
    THREE_IMPORT_MAP, { 'web/play.html': '<script type="module" src="https://unpkg.com/three@0.160.0/build/three.module.js"></script>' },
    { 'Game.csproj': '<Project><ItemGroup><PackageReference Include="MonoGame.Framework.DesktopGL" Version="3.8.1.303" /></ItemGroup></Project>' },
  ]) {
    const root = tempProject(files)
    try { assert.equal(isGameProject(root), true, Object.keys(files)[0]) } finally { rmSync(root, { recursive: true, force: true }) }
  }
  for (const files of [{}, { 'package.json': { dependencies: { react: '^19.0.0', 'three-stdlib': '^2.0.0' } } }, { 'a/b/project.godot': '' }, { 'main.lua': 'print("hi")' }, { 'index.html': '<p>three reasons to visit, and three/quarters off</p>' }, { 'a/b/index.html': THREE_IMPORT_MAP['index.html'] }, { 'Api.csproj': '<Project><ItemGroup><PackageReference Include="Newtonsoft.Json" Version="13.0.3" /></ItemGroup></Project>' }]) {
    const root = tempProject(files)
    try { assert.equal(isGameProject(root), false, JSON.stringify(Object.keys(files))) } finally { rmSync(root, { recursive: true, force: true }) }
  }
})

test('after a download the watcher names the unrecorded assets once, then only new ones', () => {
  const s = scenario({ ...GODOT, 'assets/rock.glb': 'x', 'assets/known/a.png': 'x', 'src/main.gd': 'x', [LEDGER]: recorded('assets/known') })
  try {
    const first = s.after('curl -L -o assets/rock.glb https://example.com/rock.glb')
    assert.equal(first.status, 0)
    assert.deepEqual(Object.keys(first.json), ['hookSpecificOutput'], 'context only: no decision, never a block')
    assert.deepEqual(Object.keys(first.json.hookSpecificOutput), ['hookEventName', 'additionalContext'])
    assert.equal(first.json.hookSpecificOutput.hookEventName, 'PostToolUse')
    assert.match(first.context, /^claude-game-workshop: 1 asset file\(s\) have no source and licence record in game-records\/asset-ledger\.json:\n {2}assets\/rock\.glb\n/)
    assert.match(first.context, /record source and licence now/)
    assert.match(first.context, /never guess a licence/)
    assert.equal(s.after('unzip pack.zip -d assets').stdout, '', 'the same file is not named twice in a session')

    s.write('assets/sfx/door.ogg', 'x')
    const second = s.after('unzip pack.zip -d assets')
    assert.match(second.context, /1 asset file\(s\)/)
    assert.match(second.context, /assets\/sfx\/door\.ogg/)
    assert.ok(!second.context.includes('rock.glb'))

    s.write(LEDGER, recorded('assets'))
    s.write('assets/sfx/step.ogg', 'x')
    assert.equal(s.after('cp ~/Downloads/step.ogg assets/sfx/').stdout, '', 'covered by a folder entry')
  } finally { s.done() }
})

test('the watcher reacts only to commands that bring files in', () => {
  const s = scenario({ ...GODOT, 'assets/rock.glb': 'x' })
  try {
    for (const command of [
      'ls assets', 'npm test', 'curl -s https://api.polyhaven.com/types', 'curl -H "Accept: application/json" https://example.com/x', 'tar czf textures.tgz assets', 'git lfs ls-files', 'echo cpu', 'git commit -m "mv done"',
      'brew install wget', 'which unzip', 'apt-get install -y unzip', 'man cp', 'tar --exclude=node_modules -czf out.tgz .', 'ls pack.tar -x',
      'curl -s https://api.polyhaven.com/types 2>/dev/null', 'curl -s https://example.com/x 2> /dev/null | jq .', 'curl -s https://example.com/x >/dev/null', 'curl -s https://example.com/x > /dev/null 2>&1', 'curl -s https://example.com/x >> log.txt', 'curl -s https://example.com/x 2>&1 | jq .', 'curl -H "X-Filter: size>2 -o" https://example.com/x',
      'curl -s -A "claude-game-workshop-asset-librarian/0.1 (asset lookup for a game project)" "https://api.polyhaven.com/assets?type=models"',
      'curl -s -o /dev/null -w "%{http_code}" http://localhost:5173', 'curl -sI http://localhost:8080 -o /dev/null', 'curl -o- http://localhost:5173', 'curl -s -o - http://localhost:5173 | head', 'curl -o/dev/null http://localhost:5173',
      'curl --output /dev/null http://localhost:5173', 'curl --output=/dev/null http://localhost:5173', 'curl -so /dev/null http://localhost:5173 && echo up', 'curl -s http://localhost:5173 -o /dev/null; echo done', 'up=$(curl -s http://localhost:5173 -o /dev/null)',
    ]) {
      assert.equal(s.after(command).stdout, '', command)
    }
    assert.equal(s.after('wget https://example.com/rock.glb', { license_gate: 'off' }).stdout, '', 'turned off')
  } finally { s.done() }
  for (const command of [
    'curl -sLo assets/rock.glb https://example.com/r', 'curl -LO https://example.com/rock.glb', 'curl https://example.com/r --output assets/rock.glb', 'wget -P assets https://example.com/rock.glb', 'unzip -q pack.zip', 'tar xzf pack.tgz', 'tar -xf pack.tar -C assets', 'cd assets && tar --extract -f p.tar', 'cp -r ~/Downloads/pack assets/', 'mv ~/Downloads/rock.glb assets/', 'git lfs pull',
    'curl -s https://example.com/rock.glb > assets/rock.glb', 'curl -sS https://example.com/rock.glb 2>/dev/null >assets/rock.glb', 'curl -L "https://example.com/dl?id=1&fmt=glb" -o assets/rock.glb', "curl -s 'https://example.com/dl?id=1;fmt=glb' > assets/rock.glb",
    'curl --output=assets/rock.glb https://example.com/r', 'curl -o /dev/nullx https://example.com/r', 'curl -s -o /dev/null https://example.com/a; curl -sO https://example.com/rock.glb',
    'tar -C assets -xzf pack.tgz', 'tar -v --extract -f pack.tar', 'sudo wget https://example.com/rock.glb', 'cd assets; unzip pack.zip', 'mkdir -p assets && wget -q https://example.com/rock.glb',
  ]) {
    const one = scenario({ ...GODOT, 'assets/rock.glb': 'x' })
    try { assert.match(one.after(command).context, /assets\/rock\.glb/, command) } finally { one.done() }
  }
})

test('the watcher marks as told only the files it named: the ones past the tenth are named after a later command', () => {
  const names = Array.from({ length: 12 }, (_, i) => `tex/f${String(i + 1).padStart(2, '0')}.png`)
  const s = scenario({ ...GODOT, ...Object.fromEntries(names.map((n) => [n, 'x'])) })
  try {
    const first = s.after('unzip pack.zip').context
    assert.match(first, /^claude-game-workshop: 12 asset file\(s\)/)
    assert.match(first, /tex\/f10\.png\n {2}\.\.\. and 2 more\n/)
    assert.ok(!first.includes('f11.png'))
    s.write(LEDGER, recorded(...names.slice(0, 10)))
    const second = s.after('unzip pack.zip').context
    assert.match(second, /^claude-game-workshop: 2 asset file\(s\) have no source and licence record in game-records\/asset-ledger\.json:\n {2}tex\/f11\.png\n {2}tex\/f12\.png\n/)
    assert.equal(s.after('unzip pack.zip').stdout, '', 'every file was named once')
  } finally { s.done() }
})

test('the watcher sees an asset in a folder named like build output', () => {
  const s = scenario({ ...GODOT, 'assets/obj/rock.obj': 'x', 'build/out.png': 'x' })
  try {
    assert.match(s.after('curl -L -o assets/obj/rock.obj https://example.com/rock.obj').context, /^claude-game-workshop: 1 asset file\(s\).*\n {2}assets\/obj\/rock\.obj\n/)
  } finally { s.done() }
})

test('the watcher lists ten files and counts the rest, and is quiet when the ledger cannot be read', () => {
  const many = scenario({ ...GODOT, ...Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`tex/t${String(i).padStart(2, '0')}.png`, 'x'])) })
  const broken = scenario({ ...GODOT, 'a.png': 'x', [LEDGER]: '{ broken' })
  try {
    const context = many.after('unzip pack.zip').context
    assert.match(context, /^claude-game-workshop: 13 asset file\(s\)/)
    assert.match(context, /\n {2}\.\.\. and 3 more\n/)
    assert.equal(context.match(/\n {2}tex\//g).length, 10)
    assert.equal(broken.after('unzip pack.zip').stdout, '')
  } finally { many.done(); broken.done() }
})

test('hooks survive empty or malformed input without output or failure', () => {
  for (const name of ['commit-gate', 'download-watch']) {
    for (const input of [{}, { tool_name: 'Bash' }, { tool_name: 'Bash', tool_input: { command: 42 } }]) {
      const cwd = tempProject()
      try {
        const r = runHook(H(name), input, { cwd })
        assert.equal(r.status, 0, name)
        assert.equal(r.stdout, '', name)
      } finally { rmSync(cwd, { recursive: true, force: true }) }
    }
  }
})

test('hooks.json points only at scripts that exist, and the shared hook helper is an exact copy', () => {
  const plugin = new URL('../../plugins/asset-pipeline/', import.meta.url)
  const config = JSON.parse(readFileSync(new URL('hooks/hooks.json', plugin), 'utf8'))
  for (const groups of Object.values(config.hooks)) for (const g of groups) for (const h of g.hooks) {
    assert.equal(h.command, 'node')
    assert.ok(readFileSync(new URL(h.args[0].replace('${CLAUDE_PLUGIN_ROOT}/', ''), plugin), 'utf8').length > 0, h.args[0])
  }
  assert.equal(config.hooks.PreToolUse[0].hooks[0].if, 'Bash(git *commit*)')
  assert.equal(readFileSync(new URL('hooks/lib/hook-io.mjs', plugin), 'utf8'), readFileSync(new URL('../../shared/hook-io.mjs', import.meta.url), 'utf8'))
  const gate = JSON.parse(readFileSync(new URL('.claude-plugin/plugin.json', plugin), 'utf8')).userConfig.license_gate
  assert.deepEqual(gate.options, ['ask', 'warn', 'deny', 'off'])
  assert.equal(gate.default, 'ask')
})

test('the example ledger in the license-ledger reference passes the checker', () => {
  const text = readFileSync(new URL('../../plugins/asset-pipeline/skills/license-ledger/references/ledger-format.md', import.meta.url), 'utf8')
  const ledger = JSON.parse(text.match(/```json\n([\s\S]*?)\n```/)[1])
  const r = check(ledger, ledger.assets.map((e) => e.path))
  assert.deepEqual(r.errors, [])
  assert.equal(r.ok, true)
  assert.deepEqual(ledger.assets.map((e) => e.license), ['own', 'CC0-1.0', 'CC-BY-4.0', 'CC-BY-NC-4.0', 'MIT', 'custom', 'LicenseRef-CC-Sampling-Plus-1.0', 'generated'], 'one entry of each class')
  assert.deepEqual(r.warnings.map((w) => w.replace(/^ledger entry \d+ \([^)]*\): /, '').split(':')[0]), ['non-commercial licence'])
  assert.equal(check(ledger, [], { commercial: true }).errors.length, 1)
})

// What the threads of a Claude Code project do: the desktop app leaves CLAUDE_PROJECT_DIR at the main
// checkout while the thread works in a worktree, and a cloud thread with two repositories starts above them.
test('commit gate looks at the checkout the commit happens in: a worktree, or a clone below the start folder', { skip: !hasGit }, (t) => {
  const f = threads(t, { ...GODOT, 'my art/keep.txt': 'x' })
  for (const dir of [f.tree, f.game]) { f.write(dir, { 'assets/car.glb': 'x' }); f.git(dir, 'add', '-A') }
  const gate = (started, cwd, command) => decision(runHook(H('commit-gate'), { session_id: 's1', cwd, scratchpad_dir: f.pad, tool_name: 'Bash', tool_input: { command } }, { cwd: started }))
  const names = (d) => /in game-records\/asset-ledger\.json: (\S+)\. /.exec(d.permissionDecisionReason ?? '')?.[1]
  assert.equal(names(gate(f.main, f.tree, 'git commit -m "add a car"')), 'assets/car.glb')
  assert.deepEqual(gate(f.main, f.main, 'git commit -m "nothing staged here"'), {})
  for (const command of ['cd game && git commit -m x', 'git -C game commit -m x', 'cd "game"; git status && git commit -m x', `cd ${f.game} && git commit -m x`, 'git -C game add -A && git -C game commit -m x']) assert.equal(names(gate(f.above, f.above, command)), 'assets/car.glb', command)
  assert.deepEqual(gate(f.above, f.above, 'cd site && git commit -m x'), {}, 'the other repository is no game')
  f.write(f.game, { [LEDGER]: recorded('assets/car.glb') })
  assert.deepEqual(gate(f.above, f.above, 'cd game && git commit -m x'), {}, 'its ledger is read there')
  f.write(f.game, { 'assets/tree.glb': 'x' })
  assert.equal(names(gate(f.above, f.above, 'cd game && git add assets && git commit -m x')), 'assets/tree.glb', 'what the command itself stages')
})

test('commit gate reads each commit of a command where it happens, and quoted or piped text as text', { skip: !hasGit }, (t) => {
  const f = threads(t, { ...GODOT, 'my art/keep.txt': 'x' })
  f.write(f.game, { 'assets/car.glb': 'x' })
  f.git(f.game, 'add', '-A')
  const asks = (command, { started = f.above, cwd = f.above } = {}) => /assets\/car\.glb/.test(decision(runHook(H('commit-gate'), { session_id: 's1', cwd, scratchpad_dir: f.pad, tool_name: 'Bash', tool_input: { command } }, { cwd: started })).permissionDecisionReason ?? '')
  for (const command of [
    'cd game && git commit -m "add car" && cd ../site && git commit -am "link it"',
    'git -C game commit -m a && git -C site commit -m b',
    '(cd site && npm test) && cd game && git commit -m x',
    'cd game && (cd ../site && npm test) && git commit -m x',
    '{ cd game && git commit -m x; }',
    'if cd game; then git commit -m x; fi',
    'git -C game commit -m "Explain the git commit gate"',
    "cd game && git commit -m \"$(cat <<'EOF'\nExplain the release\n\ncd ../site && git commit -m x\nEOF\n)\"",
    "cd game && cat > run.sh <<'EOF'\n#!/bin/sh\ncd ..\nEOF\ngit commit -m x",
    'cat <<EOF > notes.txt && cd game\nnotes\nEOF\ngit commit -m x',
    'git -C game -c commit.gpgsign=false commit -m x',
    'cd game && git --no-pager commit -m x',
    'bash -lc "cd game && git commit -m x"',
    'cd game && \\\n  git commit -m x',
  ]) assert.equal(asks(command), true, command)
  for (const command of ['cd site && git commit -m "after git -C game commit"', 'echo "git -C game commit -m x"', 'cd game && git log --grep commit', 'cd game && git status']) assert.equal(asks(command), false, command)
  for (const command of [
    "# don't push yet\ncd game && git commit -m 'Add car'",
    'cd game # the "car\n git commit -m x',
    'cd site && ls && cd - && cd game && git commit -m x',
    'cd game && pushd ../site && ls && popd && git commit -m x',
    "cat > n.txt <<'END-NOTES'\ndon't\nEND-NOTES\ncd game && git commit -m \"it's\"",
    "echo $'It\\'s here' && cd game && git commit -m x",
    'cd game && git commit -F - <<< "Add car"',
    'cd game/assets && cd "$(git rev-parse --show-toplevel)" && git commit -m x',
    'FOO=1 bash -c "cd game && git commit -m x"',
  ]) assert.equal(asks(command), true, command)
  // What the command takes out of the commit is not asked about: that is the answer the gate wants.
  for (const command of [
    'cd game && git restore --staged assets/car.glb && git commit -m x',
    'cd game && git reset -q HEAD assets/car.glb && git commit -m x',
    'cd game && git reset -q && git commit -m x',
    'cd game && git rm --cached -q assets/car.glb && git commit -m x',
    'cd game && git commit -m "only the script" -- project.godot',
    'cd game && git commit -m "only the script" project.godot',
    '# git -C game commit comes later\ncd game && git status',
    'cd game && git commit --dry-run',
  ]) assert.equal(asks(command), false, command)
  assert.equal(asks('cd game && git restore --staged project.godot && git commit -m x'), true, 'another file was taken out')
  // Another repository than the one the session started in: a commit is judged by what is staged there.
  assert.equal(asks('cd ../game && git commit -m x', { started: f.site, cwd: f.site }), true)
  assert.equal(asks('cd ../site && git commit -m x', { started: f.game, cwd: f.game }), false)

  f.git(f.game, 'mv', '-k', 'my art', 'art')
  f.git(f.game, 'reset', '-q')
  assert.equal(asks('git -C site add -A && git -C game commit -m x'), false, 'an add in the other repository stages nothing here')
  assert.equal(asks('git -C game add -A && git -C game commit -m x'), true)
  assert.equal(asks('cd game/assets && git add car.glb > /dev/null && git commit -m x'), true, 'a path from a subfolder')
  for (const command of ['cd game && git add -A < /dev/null && git commit -m x', 'cd game && git add assets/{car,tree}.glb && git commit -m x', 'cd game && for f in assets/*.glb; do git add "$f"; done; git commit -m x', 'cd game && git stage assets && git commit -m x']) assert.equal(asks(command), true, command)
  assert.equal(asks('cd game && git add -A && git reset -q -- assets/car.glb && git commit -m x'), false)
  f.write(f.game, { '.gitignore': 'assets/\n' })
  assert.equal(asks('cd game && git add -A && git commit -m x'), false, 'git leaves an ignored file out')
  assert.equal(asks('cd game && git add -f assets/car.glb && git commit -m x'), true)
})

test('download watch names the clone a file arrived in', { skip: !hasGit }, (t) => {
  const f = threads(t, GODOT)
  f.write(f.game, { 'assets/car.glb': 'x' })
  f.write(f.site, { 'logo.png': 'x' })
  const r = runHook(H('download-watch'), { session_id: 's1', cwd: f.above, scratchpad_dir: f.pad, tool_name: 'Bash', tool_input: { command: 'cd game && curl -o assets/car.glb https://example.com/car.glb' } }, { cwd: f.above })
  assert.match(r.context, /1 asset file\(s\) have no source[\s\S]*  game\/assets\/car\.glb\n/)
  assert.doesNotMatch(r.context, /logo/)
  // The same path in a second clone is another file, and a file named once is not named again from another folder.
  f.write(f.site, { ...GODOT, 'assets/car.glb': 'x' })
  const again = (cwd) => runHook(H('download-watch'), { session_id: 's1', cwd, scratchpad_dir: f.pad, tool_name: 'Bash', tool_input: { command: 'cp /x/car.glb assets/' } }, { cwd: f.above }).context
  assert.equal(again(f.game), '')
  assert.match(again(f.site), /  assets\/car\.glb\n/)
})
