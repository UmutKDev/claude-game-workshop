// shared/hook-io.mjs: which folder a hook looks at when the session started somewhere else than Claude works.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gameDir, gameDirs, place, projectDir } from '../../shared/hook-io.mjs'
import { tempProject } from '../helpers/run-hook.mjs'

const skip = spawnSync('git', ['--version']).status !== 0
const git = (cwd, ...args) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'protocol.file.allow=always', ...args], { cwd, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr) }
const repo = (dir, files = { 'a.txt': 'a' }) => {
  mkdirSync(dir, { recursive: true })
  for (const [name, text] of Object.entries(files)) { mkdirSync(join(dir, name, '..'), { recursive: true }); writeFileSync(join(dir, name), text) }
  git(dir, 'init', '-q'); git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'start')
  return dir
}
// Runs `check` with CLAUDE_PROJECT_DIR set to `started`, and puts the variable back.
function startedIn(started, check) {
  const before = process.env.CLAUDE_PROJECT_DIR
  if (started === null) delete process.env.CLAUDE_PROJECT_DIR
  else process.env.CLAUDE_PROJECT_DIR = started
  try { return check() } finally { if (before === undefined) delete process.env.CLAUDE_PROJECT_DIR; else process.env.CLAUDE_PROJECT_DIR = before }
}
const folder = (t) => { const root = realpathSync(tempProject()); t.after(() => rmSync(root, { recursive: true, force: true })); return root }

test('place: the cloud, the computer steered from claude.ai, and the computer', () => {
  assert.equal(place({ CLAUDE_CODE_REMOTE: 'true' }), 'cloud')
  assert.equal(place({ CLAUDE_CODE_REMOTE: 'true', CLAUDE_CODE_BRIDGE_SESSION_ID: 'session_1' }), 'cloud')
  assert.equal(place({ CLAUDE_CODE_BRIDGE_SESSION_ID: 'session_1' }), 'remote-control')
  assert.equal(place({ CLAUDE_CODE_REMOTE: 'false' }), 'computer')
  assert.equal(place({}), 'computer')
})

test('an ordinary session: the folder it started in, also from a subfolder, and the cwd when nothing names one', { skip }, (t) => {
  const main = repo(join(folder(t), 'game'))
  mkdirSync(join(main, 'src'))
  startedIn(main, () => {
    assert.equal(projectDir({ cwd: main }), main)
    assert.equal(projectDir({ cwd: join(main, 'src') }), main)
    assert.equal(projectDir({}), main)
  })
  startedIn(null, () => assert.equal(projectDir({ cwd: join(main, 'src') }), join(main, 'src')))
})

test('a worktree of the same repository is the project, wherever it lies', { skip }, (t) => {
  const root = folder(t)
  const main = repo(join(root, 'game'))
  for (const [i, tree] of [join(main, '.claude/worktrees/a'), join(root, 'beside')].entries()) {
    git(main, 'worktree', 'add', '-q', tree, '-b', `b${i}`)
    startedIn(main, () => assert.equal(projectDir({ cwd: tree }), tree))
    startedIn(tree, () => assert.equal(projectDir({ cwd: tree }), tree, 'a session that started in it'))
    startedIn(tree, () => assert.equal(projectDir({ cwd: main }), main, 'and went back to the main checkout'))
  }
})

test('a project that is a subfolder of its repository stays that subfolder in a worktree', { skip }, (t) => {
  const root = folder(t)
  const main = repo(join(root, 'mono'), { 'games/one/project.godot': 'x', 'readme.md': 'x' })
  const tree = join(root, 'tree')
  git(main, 'worktree', 'add', '-q', tree, '-b', 'b')
  startedIn(join(main, 'games/one'), () => assert.equal(projectDir({ cwd: tree }), join(tree, 'games/one')))
})

test('another repository is not the project: a neighbour, its worktree, a submodule and a copy inside', { skip }, (t) => {
  const root = folder(t)
  const main = repo(join(root, 'game'))
  const other = repo(join(root, 'other'))
  const tree = join(root, 'other-tree')
  git(other, 'worktree', 'add', '-q', tree, '-b', 'b')
  repo(join(main, 'vendor/lib'))
  git(main, 'submodule', '--quiet', 'add', other, 'sub')
  for (const cwd of [other, tree, join(main, 'vendor/lib'), join(main, 'sub')]) startedIn(main, () => assert.equal(projectDir({ cwd }), main, cwd))
})

test('in the cloud a repository beside the first one belongs to the work, and one inside it does not', { skip }, (t) => {
  const root = folder(t)
  const [site, game] = [repo(join(root, 'site')), repo(join(root, 'game'))]
  repo(join(site, 'vendor/lib'))
  const before = process.env.CLAUDE_CODE_REMOTE
  process.env.CLAUDE_CODE_REMOTE = 'true'
  try {
    startedIn(site, () => {
      assert.equal(projectDir({ cwd: game }), game)
      assert.equal(projectDir({ cwd: join(site, 'vendor/lib') }), site)
    })
  } finally { if (before === undefined) delete process.env.CLAUDE_CODE_REMOTE; else process.env.CLAUDE_CODE_REMOTE = before }
})

test('a worktree is found when .git of the main checkout is a file: a submodule, a separate git folder, a bare repository', { skip }, (t) => {
  const root = folder(t)
  const source = repo(join(root, 'source'))
  const whole = repo(join(root, 'whole'))
  git(whole, 'submodule', '--quiet', 'add', source, 'game')
  git(root, 'clone', '-q', '--separate-git-dir', join(root, 'elsewhere.git'), source, 'apart')
  const bare = join(root, 'bare')
  mkdirSync(bare)
  git(root, 'clone', '-q', '--bare', source, join(bare, '.bare'))
  writeFileSync(join(bare, '.git'), 'gitdir: ./.bare\n')
  for (const [i, main] of [join(whole, 'game'), join(root, 'apart'), bare].entries()) {
    const tree = join(root, `tree${i}`)
    git(main, 'worktree', 'add', '-q', tree, '-b', `t${i}`)
    startedIn(main, () => assert.equal(projectDir({ cwd: tree }), tree, main))
  }
})

test('a session above several clones: the clone Claude is in, and all of them from above', { skip }, (t) => {
  const root = folder(t)
  const [game, site] = [repo(join(root, 'game')), repo(join(root, 'site'))]
  mkdirSync(join(root, 'notes'))
  startedIn(root, () => {
    assert.equal(projectDir({ cwd: join(game) }), game)
    assert.equal(projectDir({ cwd: root }), root)
    assert.equal(projectDir({ cwd: root }, site), site, 'the folder the work is in can be named')
    assert.equal(projectDir({ cwd: join(root, 'gone') }), root)
  })
})

test('a path through a link is the same folder', { skip }, (t) => {
  const root = folder(t)
  const main = repo(join(root, 'game'))
  symlinkSync(root, join(root, 'link'), 'dir')
  const tree = join(root, 'tree')
  git(main, 'worktree', 'add', '-q', tree, '-b', 'b')
  startedIn(join(root, 'link', 'game'), () => {
    assert.equal(realpathSync(projectDir({ cwd: main })), main)
    assert.equal(realpathSync(projectDir({ cwd: tree })), tree)
  })
})

test('gameDirs: the project, or what lies in a start folder that holds clones', { skip }, (t) => {
  const root = folder(t)
  // The test of a plugin in small: a marker in the folder itself, or at depth 1 in a folder of it.
  const isGame = (dir, depth) => existsSync(join(dir, 'engine')) || (depth > 0 && existsSync(join(dir, 'app', 'engine')))
  const put = (...dirs) => { for (const dir of dirs) { mkdirSync(join(root, dir), { recursive: true }); writeFileSync(join(root, dir, 'engine'), '') } }
  const games = (started, cwd = started) => startedIn(join(root, started), () => gameDirs({ cwd: join(root, cwd) }, isGame).map(({ dir, name }) => [dir.slice(root.length + 1), name]))

  put('plain/app')
  assert.deepEqual(games('plain'), [['plain', '']], 'no repository, no clones: the folder is the project')
  repo(join(root, 'above/one')); repo(join(root, 'above/site')); put('above/one/app')
  assert.deepEqual(games('above'), [['above/one', 'one']])
  assert.deepEqual(games('above', 'above/one'), [['above/one', '']], 'Claude works in it')
  put('above/new')
  assert.deepEqual(games('above').sort(), [['above/new', 'new'], ['above/one', 'one']], 'a game that is not under git yet, beside clones')
  put('young'); repo(join(root, 'young/addon')); put('young/addon')
  assert.deepEqual(games('young'), [['young', '']], 'a game that is not under git yet, with a cloned addon in it')
  repo(join(root, 'none/site'))
  assert.deepEqual(games('none'), [])
})

test('a session that starts in a subfolder of the game, or in a repository that holds the game as a clone', { skip }, (t) => {
  const root = folder(t)
  const isGame = (dir, depth) => existsSync(join(dir, 'engine')) || (depth > 0 && existsSync(join(dir, 'app', 'engine')))
  const main = repo(join(root, 'game'), { engine: '', 'scripts/deep/a.gd': 'x' })
  startedIn(join(main, 'scripts/deep'), () => {
    assert.deepEqual(gameDirs({ cwd: join(main, 'scripts/deep') }, isGame), [{ dir: main, name: '' }])
    assert.equal(gameDir({ cwd: main }, main, isGame), main)
  })
  const docs = repo(join(root, 'mono'), { 'app/engine': '', 'docs/a.md': 'x' })
  startedIn(join(docs, 'docs'), () => assert.deepEqual(gameDirs({ cwd: join(docs, 'docs') }, isGame), [], 'a game deeper in the repository is not what this folder is about'))
  startedIn(docs, () => assert.deepEqual(gameDirs({ cwd: docs }, isGame), [{ dir: docs, name: '' }]))
  const home = repo(join(root, 'home'))
  repo(join(home, 'game'), { engine: '' })
  for (let i = 0; i < 120; i++) writeFileSync(join(home, `a${i}.txt`), '')
  startedIn(home, () => assert.deepEqual(gameDirs({ cwd: home }, isGame).map((g) => g.name), ['game'], 'a folder of dotfiles under git, with loose files before the clone'))
})
