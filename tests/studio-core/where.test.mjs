// plugins/studio-core/scripts/where.mjs: the place, the programs and what a hand-over would leave behind.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { delimiter } from 'node:path'
import { fileURLToPath } from 'node:url'
import { rmSync } from 'node:fs'
import { handOver, programs, report } from '../../plugins/studio-core/scripts/where.mjs'
import { hasGit, tempProject, threads } from '../helpers/run-hook.mjs'

const SCRIPT = fileURLToPath(new URL('../../plugins/studio-core/scripts/where.mjs', import.meta.url))

test('handOver: compared with the remote branch of the same name, whatever the branch tracks', { skip: !hasGit }, (t) => {
  const f = threads(t, { 'project.godot': 'config_version=5\n' })
  assert.deepEqual([handOver(f.main).remote, handOver(f.main).ahead, handOver(f.main).main], [null, undefined, null])
  f.git(f.above, 'init', '-q', '--bare', 'hub.git')
  f.git(f.main, 'remote', 'add', 'origin', join(f.above, 'hub.git'))
  f.git(f.tree, 'push', '-q', 'origin', 'HEAD:main')
  f.git(f.tree, 'branch', '-q', '--set-upstream-to=origin/main')
  f.write(f.tree, { 'new folder/a.gd': 'x', 'new folder/ş.gd': 'x' })
  const before = handOver(f.tree)
  assert.deepEqual([before.branch, before.ahead, before.main, before.files], ['thread-a', undefined, f.main, ['new folder/a.gd', 'new folder/ş.gd']], 'it tracks main and is not on the remote')
  assert.equal(before.holds, 'origin/main', 'its commit is')
  f.git(f.tree, 'add', '-A'); f.git(f.tree, 'commit', '-qm', 'one'); f.git(f.tree, 'push', '-q', 'origin', 'thread-a')
  assert.deepEqual([handOver(f.tree).ahead, handOver(f.tree).behind, handOver(f.tree).files], [0, 0, []], 'pushed without -u')
  f.write(f.tree, { 'b.gd': 'x' }); f.git(f.tree, 'add', '-A'); f.git(f.tree, 'commit', '-qm', 'two')
  assert.equal(handOver(f.tree).ahead, 1)
  f.git(f.tree, 'push', '-q', 'origin', 'thread-a'); f.git(f.tree, 'reset', '-q', '--hard', 'HEAD~1')
  assert.equal(handOver(f.tree).behind, 1, 'the other place pushed more')
  f.git(f.tree, 'checkout', '-q', '--detach')
  assert.deepEqual([handOver(f.tree).branch, handOver(f.tree).ahead, handOver(f.tree).holds], [null, undefined, 'origin/thread-a'])
  f.git(f.above, 'clone', '-q', '--depth', '1', '--branch', 'main', `file://${join(f.above, 'hub.git')}`, 'shallow')
  const shallow = join(f.above, 'shallow')
  f.git(shallow, 'switch', '-qc', 'work'); f.write(shallow, { 'c.gd': 'x' }); f.git(shallow, 'add', '-A'); f.git(shallow, 'commit', '-qm', 'c')
  assert.deepEqual([handOver(shallow).ahead, handOver(shallow).holds], [undefined, null], 'a clone of one branch cannot tell')
  f.git(f.main, 'remote', 'set-url', 'origin', 'https://someone:se@cret@example.com/o/r.git')
  assert.equal(handOver(f.main).remote, 'https://example.com/o/r.git')
})

test('programs: on the PATH first, then in the folders their installers use', () => {
  const dir = tempProject({ 'bin/ffmpeg': '', 'bin/godot4': '', 'win/blender.exe': '', 'hub/6000.3.1f1/x': '', 'hub/readme.txt': '', 'epic/UE_5.9/x': '', 'epic/Launcher/x': '', 'apps/Godot_mono.app/x': '' })
  try {
    const folders = [['Godot', join(dir, 'apps'), /^Godot.*\.app$/], ['Unity', join(dir, 'hub'), /^\d/], ['Unreal', join(dir, 'epic'), /^UE_/], ['Blender', join(dir, 'missing'), /./]]
    const found = programs({ platform: 'linux', path: ['', join(dir, 'nowhere'), join(dir, 'bin')].join(delimiter), folders })
    assert.deepEqual(found, { Git: null, FFmpeg: join(dir, 'bin', 'ffmpeg'), Chrome: null, Godot: join(dir, 'bin', 'godot4'), Unity: `${join(dir, 'hub')} (6000.3.1f1)`, Unreal: `${join(dir, 'epic')} (UE_5.9)`, Blender: null })
    assert.equal(programs({ platform: 'win32', path: join(dir, 'win'), folders: [] }).Blender, join(dir, 'win', 'blender.exe'))
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('report: the place, what is there, what is not, and the state of each repository', () => {
  const found = { Git: '/usr/bin/git', Blender: null, Unity: null }
  const lines = (repo, where = 'cloud') => report({ where, found, repos: repo ? [{ top: '/g', branch: 'a', commit: 'abc1234', remote: 'https://example.com/r', remoteName: 'origin', files: [], ahead: 0, behind: 0, holds: null, worktree: false, main: null, ...repo }] : [] }).split('\n')
  assert.deepEqual(lines({ files: ['x.gd'], ahead: 2, behind: 1, worktree: true, main: '/m' }), ['This session runs on: the cloud (a cloud session, or a cloud thread of a project)', '- Git: /usr/bin/git', '- not found on the PATH or in the usual folders: Blender, Unity', 'Repository /g (a worktree; the main checkout is /m)', '- remote: https://example.com/r', '- branch a at abc1234', '- 1 file(s) not committed: x.gd', '- 2 commit(s) not pushed', '- 1 commit(s) on the remote are not here, as of the last fetch'])
  assert.match(lines({ ahead: undefined }).at(-1), /^- not pushed, as far as this clone knows\. Ask the remote: git ls-remote --heads origin a$/)
  assert.match(lines({ ahead: undefined, holds: 'origin/main' }).at(-1), /^- this commit is on the remote in origin\/main; no branch a is known there$/)
  assert.match(lines({ files: null }).join('\n'), /git status failed, so the files not committed are unknown/)
  assert.match(lines({ worktree: true })[3], /a worktree; there is no main checkout/)
  assert.equal(lines({ error: 'fatal: dubious ownership' }).at(-1), 'Repository /g: git could not read it: fatal: dubious ownership')
  assert.match(lines({ remote: null, ahead: undefined }).join('\n'), /remote: none.*\n- branch a at abc1234\n- 0 file\(s\) not committed$/)
  assert.match(lines({ files: Array.from({ length: 12 }, (_, i) => `f${i}`) }).join('\n'), /f9, and 2 more/)
  assert.match(lines(null, 'computer').join('\n'), /^This session runs on: the user's computer\n[\s\S]*Repository: none here$/)
  assert.match(lines(null, 'remote-control')[0], /with Remote Control on$/)
})

test('the command reads the folder it is run in, or the clones below it, and changes nothing', { skip: !hasGit }, (t) => {
  const f = threads(t, { 'project.godot': 'config_version=5\n' })
  f.write(f.tree, { 'new.gd': 'x' })
  const { CLAUDE_CODE_BRIDGE_SESSION_ID, ...env } = process.env
  const run = (cwd, ...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8', env: { ...env, CLAUDE_CODE_REMOTE: 'true' } })
  const r = run(f.tree)
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^This session runs on: the cloud[\s\S]*\n- branch thread-a at [0-9a-f]+\n- 1 file\(s\) not committed: new\.gd\n$/)
  assert.match(run(f.above).stdout, /Repository \S+above\/game\n[\s\S]*Repository \S+above\/site\n/)
  assert.match(run(f.pad).stdout + run(join(f.above, '..')).stdout, /Repository \S+main\n/)
  assert.equal(run(f.tree, '--json').status, 2)
})
