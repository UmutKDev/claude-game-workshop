#!/usr/bin/env node
// Reads which game engine a project uses and at which version, from the project's own files.
// Read-only. It reports what is installed; it never recommends an upgrade.
import { readFileSync, readdirSync, statSync, realpathSync } from 'node:fs'
import { join, relative, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SKIP_DIRS = new Set([
  'node_modules', '.git', '.godot', '.import', 'Library', 'Temp', 'Logs', 'obj',
  'Intermediate', 'Binaries', 'Saved', 'DerivedDataCache', 'dist', 'build', 'target',
  '.venv', 'venv', '__pycache__', '.next', '.cache', 'Pods',
])
// shortcut: depth 3 and 300 directories cover normal repos and small monorepos; raise both if a real project nests deeper.
const MAX_DEPTH = 3
const MAX_DIRS = 300

const WEB_LIBS = {
  three: 'three.js',
  '@react-three/fiber': 'react-three-fiber',
  phaser: 'phaser',
  '@babylonjs/core': 'babylon.js',
  babylonjs: 'babylon.js',
  'pixi.js': 'pixijs',
  playcanvas: 'playcanvas',
  excalibur: 'excalibur',
  kaplay: 'kaplay',
}

const read = (p) => { try { return readFileSync(p, 'utf8') } catch { return null } }
// A workspace asks about the same root lockfile once per library per package; read each file once per run.
const lockfiles = new Map()
const once = (file, load) => { if (!lockfiles.has(file)) lockfiles.set(file, load(file)); return lockfiles.get(file) }
const list = (d) => { try { return readdirSync(d, { withFileTypes: true }) } catch { return [] } }
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const parseJson = (t) => { try { return JSON.parse(t) } catch { return null } }

function walk(root, depthLimit) {
  const dirs = []
  const queue = [[root, 0]]
  while (queue.length && dirs.length < MAX_DIRS) {
    const [dir, depth] = queue.shift()
    dirs.push(dir)
    if (depth >= depthLimit) continue
    for (const e of list(dir)) {
      if (e.isDirectory() && !SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) queue.push([join(dir, e.name), depth + 1])
    }
  }
  return dirs
}

// Resolved version of an npm package from the nearest lockfile between dir and root.
export function resolveFromLockfiles(dir, root, name) {
  for (let d = dir; ; d = dirname(d)) {
    const npm = once(join(d, 'package-lock.json'), (f) => parseJson(read(f) ?? ''))
    const v = npm?.packages?.[`node_modules/${name}`]?.version ?? npm?.dependencies?.[name]?.version
    if (v) return { version: v, evidence: 'package-lock.json' }

    const pnpm = once(join(d, 'pnpm-lock.yaml'), read)
    // Anchored at the start of a lock key, so '@types/three@0.169.0' is not read as three.
    const pm = pnpm?.match(new RegExp(`^\\s*['"]?/?${esc(name)}[@/](\\d+\\.\\d+\\.\\d+[\\w.-]*)`, 'm'))
    if (pm) return { version: pm[1], evidence: 'pnpm-lock.yaml' }

    const yarn = once(join(d, 'yarn.lock'), read)
    const ym = yarn?.match(new RegExp(`^"?${esc(name)}@[^\\n]*:\\r?\\n\\s+version:? "?([^"\\r\\n]+)"?`, 'm'))
    if (ym) return { version: ym[1], evidence: 'yarn.lock' }

    const bun = once(join(d, 'bun.lock'), read)
    const bm = bun?.match(new RegExp(`"${esc(name)}@(\\d+\\.\\d+\\.\\d+[\\w.-]*)"`))
    if (bm) return { version: bm[1], evidence: 'bun.lock' }

    if (resolve(d) === resolve(root) || dirname(d) === d) return null
  }
}

const threeRevision = (v) => { const m = v?.match(/^0\.(\d+)\./); return m ? `r${m[1]}` : undefined }

function detectIn(dir, root) {
  const found = []
  const rel = relative(root, dir) || '.'
  const names = list(dir).filter((e) => e.isFile()).map((e) => e.name)
  const add = (engine, fields) => found.push({ engine, path: rel, ...fields })

  if (names.includes('project.godot')) {
    const t = read(join(dir, 'project.godot')) ?? ''
    const feat = t.match(/config\/features\s*=\s*PackedStringArray\(([^)]*)\)/)
    const ver = feat?.[1].match(/"(\d+\.\d+(?:\.\d+)?)"/)?.[1]
    const cfg = t.match(/^config_version\s*=\s*(\d+)/m)?.[1]
    add('godot', {
      resolved: ver ?? (cfg === '5' ? '4.x' : cfg === '4' ? '3.x' : undefined),
      evidence: [ver ? 'project.godot config/features' : `project.godot config_version=${cfg ?? '?'}`],
      notes: names.some((n) => n.endsWith('.csproj')) ? ['C# project files present'] : undefined,
    })
  }

  const unityVer = read(join(dir, 'ProjectSettings', 'ProjectVersion.txt'))?.match(/m_EditorVersion:\s*(\S+)/)?.[1]
  if (unityVer) add('unity', { resolved: unityVer, evidence: ['ProjectSettings/ProjectVersion.txt m_EditorVersion'] })

  for (const n of names.filter((x) => x.endsWith('.uproject'))) {
    const assoc = parseJson(read(join(dir, n)) ?? '')?.EngineAssociation
    const numbered = typeof assoc === 'string' && /^\d+\.\d+/.test(assoc)
    add('unreal', {
      resolved: numbered ? assoc : undefined,
      evidence: [`${n} EngineAssociation`],
      notes: numbered ? undefined : ['EngineAssociation is not a version number (source or custom engine build); read the version from the engine install'],
    })
  }

  if (names.includes('package.json')) {
    const pkg = parseJson(read(join(dir, 'package.json')) ?? '') ?? {}
    const deps = { ...pkg.peerDependencies, ...pkg.devDependencies, ...pkg.dependencies }
    for (const [name, engine] of Object.entries(WEB_LIBS)) {
      if (!deps[name]) continue
      const lock = resolveFromLockfiles(dir, root, name)
      add(engine, {
        package: name,
        declared: deps[name],
        resolved: lock?.version,
        revision: name === 'three' ? threeRevision(lock?.version) : undefined,
        evidence: [`package.json ${name}`, ...(lock ? [lock.evidence] : [])],
        notes: lock ? undefined : ['no lockfile entry found; the declared range is not the installed version'],
      })
    }
  }

  // three.js loaded straight from a CDN or import map, with no package.json entry.
  if (!found.some((f) => f.engine === 'three.js')) {
    for (const n of names.filter((x) => x.endsWith('.html')).slice(0, 5)) {
      const v = read(join(dir, n))?.match(/three(?:@v?|\/)(0\.\d+\.\d+)/)?.[1]
      if (v) { add('three.js', { resolved: v, revision: threeRevision(v), evidence: [`${n} CDN or import-map URL`] }); break }
    }
  }

  if (names.includes('Cargo.toml')) {
    const t = read(join(dir, 'Cargo.toml')) ?? ''
    const m = t.match(/^\s*bevy\s*=\s*(?:"([^"]+)"|\{[^}]*?version\s*=\s*"([^"]+)")/m)
    if (m) {
      const locked = read(join(dir, 'Cargo.lock'))?.match(/name = "bevy"\s*\nversion = "([^"]+)"/)?.[1]
      add('bevy', { declared: m[1] ?? m[2], resolved: locked, evidence: ['Cargo.toml bevy', ...(locked ? ['Cargo.lock'] : [])] })
    }
  }

  if (names.includes('conf.lua') || names.includes('main.lua')) {
    const conf = read(join(dir, 'conf.lua')) ?? ''
    const main = read(join(dir, 'main.lua')) ?? ''
    if (/\blove\./.test(conf + main)) add('love2d', { resolved: conf.match(/\.version\s*=\s*"([^"]+)"/)?.[1], evidence: ['conf.lua / main.lua'] })
  }

  for (const n of ['requirements.txt', 'pyproject.toml']) {
    const m = names.includes(n) && read(join(dir, n))?.match(/\bpygame(-ce)?\b\s*(?:[=~><!]=?\s*([\d.]+))?/i)
    if (m) { add('pygame', { package: `pygame${m[1] ?? ''}`, declared: m[2], evidence: [n] }); break }
  }

  if (names.includes('game.project')) add('defold', { evidence: ['game.project'], notes: ['Defold does not record the editor version in the project file'] })

  for (const n of names.filter((x) => x.endsWith('.yyp'))) {
    add('gamemaker', { resolved: read(join(dir, n))?.match(/"IDEVersion"\s*:\s*"([^"]+)"/)?.[1], evidence: [`${n} IDEVersion`] })
  }

  if (names.includes('default.project.json')) add('roblox', { evidence: ['default.project.json (Rojo)'], notes: ['Roblox is updated by the platform; there is no project-pinned engine version'] })

  for (const n of names.filter((x) => x.endsWith('.csproj'))) {
    const v = read(join(dir, n))?.match(/MonoGame\.Framework\.[\w.]+"\s+Version="([^"]+)"/)?.[1]
    if (v) add('monogame', { resolved: v, evidence: [`${n} PackageReference`] })
  }

  return found
}

export function detect(rootDir, depthLimit = MAX_DEPTH) {
  lockfiles.clear()
  const root = resolve(rootDir)
  const detections = walk(root, depthLimit).flatMap((d) => detectIn(d, root))
  // react-three-fiber is a layer over three.js, not a second engine.
  const engines = [...new Set(detections.map((d) => d.engine).filter((e) => e !== 'react-three-fiber'))]
  const primary = engines.length === 1 ? detections.find((d) => d.engine === engines[0]) : null
  return { root, detections, engines, primary, ambiguous: engines.length > 1 }
}

// Version strings and folder names come from project files and end up in Claude's context, so they
// are held to what a version or a path looks like. Anything else is shown as unreadable, never passed on.
// Every space-separated part must be an operator, a tag, or hold a digit or `*`. Plain words do not pass,
// so a sentence written into a version field is not relayed. A digit-bearing word still passes: this
// narrows what can be smuggled, it does not make the value trusted.
const PART = /^(?:-|\|\||[<>]=?|=|latest|next|(?:workspace|catalog):[\^~]?|(?=[^ ]*[\d*])[\w.+\-^~<>=*|:@/{}#]+)$/
export const version = (v) => { const s = String(v); return s.length <= 48 && s.split(' ').every((p) => PART.test(p)) ? s : 'unreadable value' }
const label = (v) => JSON.stringify(String(v).replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, 80))

export function brief(result) {
  if (!result.detections.length) return 'No game engine detected from project files.'
  const lines = result.detections.map((d) => {
    const ver = d.resolved ? `${version(d.resolved)}${d.revision ? ` (${version(d.revision)})` : ''}` : d.declared ? `declared ${version(d.declared)}, installed version unknown` : 'version unknown'
    return `- ${d.engine} ${ver} in ${label(d.path)} [${d.evidence.map((e) => e.replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, 80)).join(', ')}]${d.notes ? ` (${d.notes.join('; ')})` : ''}`
  })
  if (result.ambiguous) lines.push(`More than one engine found (${result.engines.join(', ')}). Ask which one the task is about.`)
  return lines.join('\n')
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  const args = process.argv.slice(2)
  const dir = args.find((a) => !a.startsWith('--')) ?? process.cwd()
  // A mistyped folder must not read as "a project with no engine".
  let isDir = false
  try { isDir = statSync(dir).isDirectory() } catch { /* missing or unreadable: not a directory */ }
  if (!isDir) { console.error(`${dir} is not a directory`); process.exit(2) }
  const result = detect(dir)
  console.log(args.includes('--json') ? JSON.stringify(result, null, 2) : brief(result))
}
