#!/usr/bin/env node
// Where this session runs and what is there: the cloud or the user's computer, the programs game work
// asks for, and what a hand-over through the repository would leave behind. Reads and prints, writes nothing.
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gitTop, place } from '../hooks/lib/hook-io.mjs'

const PLACES = {
  cloud: 'the cloud (a cloud session, or a cloud thread of a project)',
  'remote-control': "the user's computer, with Remote Control on",
  computer: "the user's computer",
}
const ON_PATH = { Git: ['git'], FFmpeg: ['ffmpeg'], Godot: ['godot', 'godot4'], Blender: ['blender'], Chrome: ['google-chrome', 'chromium', 'chrome'] }
// Programs that are installed in a folder of their own and are seldom on the PATH: [name, folder, entry].
// shortcut: the default folders of macOS and Windows and the Unity Hub folder of Linux, read from the vendors' documentation and seen on macOS only; a program in another folder counts as not found.
const FOLDERS = {
  darwin: [['Godot', '/Applications', /^Godot.*\.app$/], ['Blender', '/Applications', /^Blender.*\.app$/], ['Chrome', '/Applications', /^Google Chrome\.app$/], ['Unity', '/Applications/Unity/Hub/Editor', /^\d/], ['Unreal', '/Users/Shared/Epic Games', /^UE_/]],
  win32: [['Blender', 'C:\\Program Files\\Blender Foundation', /^Blender/], ['Chrome', 'C:\\Program Files\\Google', /^Chrome$/], ['Unity', 'C:\\Program Files\\Unity\\Hub\\Editor', /^\d/], ['Unreal', 'C:\\Program Files\\Epic Games', /^UE_/]],
  linux: [['Unity', join(homedir(), 'Unity', 'Hub', 'Editor'), /^\d/]],
}
const list = (dir) => { try { return readdirSync(dir) } catch { return [] } }

// { name: where it was found, or null }
export function programs({ platform = process.platform, path = process.env.PATH ?? '', folders = FOLDERS[platform] ?? [] } = {}) {
  const found = { Git: null, FFmpeg: null, Chrome: null, Godot: null, Unity: null, Unreal: null, Blender: null }
  const ends = platform === 'win32' ? ['.exe', '.cmd', '.bat'] : ['']
  for (const [name, commands] of Object.entries(ON_PATH)) {
    found[name] = path.split(delimiter).filter(Boolean).flatMap((dir) => commands.flatMap((c) => ends.map((end) => join(dir, c + end)))).find((file) => existsSync(file)) ?? null
  }
  for (const [name, dir, entry] of folders) {
    const here = list(dir).filter((e) => entry.test(e))
    if (here.length) found[name] ??= `${dir} (${here.join(', ')})`
  }
  return found
}

// What another checkout of this repository would not get. The remote is known only as the last fetch or push left it,
// and compared by a branch of the same name: a new branch often tracks main, and that says nothing about it.
export function handOver(root) {
  const run = (...args) => spawnSync('git', ['-c', 'core.quotePath=false', ...args], { cwd: root, encoding: 'utf8', maxBuffer: 64e6 })
  const git = (...args) => { const r = run(...args); return r.status === 0 ? r.stdout.trimEnd() : null }
  const top = git('rev-parse', '--show-toplevel')
  if (!top) return { top: root, error: (run('rev-parse', '--show-toplevel').stderr ?? '').split('\n')[0] }
  const branch = git('branch', '--show-current') || null
  const remotes = (git('remote') ?? '').split('\n').filter(Boolean).sort((a, b) => (b === 'origin') - (a === 'origin'))
  const there = branch && remotes.map((r) => `${r}/${branch}`).find((ref) => git('rev-parse', '--verify', '--quiet', `refs/remotes/${ref}`))
  const [behind, ahead] = there ? git('rev-list', '--left-right', '--count', `refs/remotes/${there}...HEAD`).split('\t').map(Number) : []
  const [own, shared] = (git('rev-parse', '--git-dir', '--git-common-dir') ?? '').split('\n').map((dir) => resolve(root, dir))
  const main = own === shared ? null : /^worktree (.+)$/m.exec(git('worktree', 'list', '--porcelain') ?? '')?.[1]
  return {
    top,
    branch,
    commit: git('rev-parse', '--short', 'HEAD'),
    remoteName: remotes[0] ?? null,
    remote: remotes.length ? (git('remote', 'get-url', remotes[0]) ?? '').replace(/\/\/[^/]*@/, '//') : null, // never print a token
    files: git('status', '--porcelain=v1', '--untracked-files=all')?.split('\n').filter(Boolean).map((line) => line.slice(3).replace(/^"(.*)"$/, '$1')) ?? null, // null: git could not say
    ahead, // undefined: no branch of this name is known on a remote
    behind,
    holds: there ? null : git('branch', '-r', '--contains', 'HEAD', '--format=%(refname:short)')?.split('\n').filter(Boolean)[0] ?? null, // a remote branch that has this commit
    worktree: own !== shared,
    main: main && existsSync(join(main, '.git')) ? main : null, // a bare repository has no checkout of its own
  }
}

const describe = (repo) => (repo.error !== undefined ? [`Repository ${repo.top}: git could not read it: ${repo.error}`] : [
  `Repository ${repo.top}${repo.worktree ? ` (a worktree; ${repo.main ? `the main checkout is ${repo.main}` : 'there is no main checkout'})` : ''}`,
  `- remote: ${repo.remote || 'none, so no other machine can get this work'}`,
  `- ${repo.branch ? `branch ${repo.branch}` : 'no branch (detached)'} at ${repo.commit ?? 'no commit yet'}`,
  !repo.files ? '- git status failed, so the files not committed are unknown'
    : `- ${repo.files.length} file(s) not committed${repo.files.length ? `: ${repo.files.slice(0, 10).join(', ')}${repo.files.length > 10 ? `, and ${repo.files.length - 10} more` : ''}` : ''}`,
  ...(!repo.remote ? [] : [
    repo.ahead !== undefined ? `- ${repo.ahead} commit(s) not pushed`
      : repo.holds ? `- this commit is on the remote in ${repo.holds}${repo.branch ? `; no branch ${repo.branch} is known there` : ''}`
        : `- not pushed, as far as this clone knows. Ask the remote: git ls-remote --heads ${repo.remoteName}${repo.branch ? ` ${repo.branch}` : ''}`,
  ]),
  ...(repo.behind ? [`- ${repo.behind} commit(s) on the remote are not here, as of the last fetch`] : []),
])

// The repository `dir` lies in, or the first 20 in the folders right below it.
const repositories = (dir) => (gitTop(dir) ? [handOver(dir)] : list(dir).map((name) => join(dir, name)).filter((path) => existsSync(join(path, '.git'))).slice(0, 20).map(handOver))

export function report({ where = place(), found = programs(), repos = repositories(process.cwd()) } = {}) {
  const missing = Object.keys(found).filter((name) => !found[name])
  return [
    `This session runs on: ${PLACES[where]}`,
    ...Object.entries(found).filter(([, at]) => at).map(([name, at]) => `- ${name}: ${at}`),
    ...(missing.length ? [`- not found on the PATH or in the usual folders: ${missing.join(', ')}`] : []),
    ...(repos.length ? repos.flatMap(describe) : ['Repository: none here']),
  ].join('\n')
}

const startedDirectly = () => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)) } catch { return false } }
if (startedDirectly()) {
  if (process.argv.length > 2) { console.error('Usage: where.mjs (run it in the repository, or in the folder that holds several)'); process.exitCode = 2 }
  else console.log(report())
}
