// Is this folder a game project? The records folder, or an engine's own project file in the root or one
// folder below it. A deeper hit is usually an old demo inside an unrelated repository.
// A smaller copy of studio-core's engine detection, which an installed plugin cannot import.
// It runs only after an edit already added a time-scale write or damage beside an overlap check, so it is rarely reached.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const RECORDS_DIR = 'game-records'
const SKIP_DIRS = new Set(['node_modules', 'Library', 'Temp', 'Logs', 'obj', 'Intermediate', 'Binaries', 'Saved', 'DerivedDataCache', 'dist', 'build', 'target', 'venv', '__pycache__', 'Pods'])
const WEB_LIBS = ['three', '@react-three/fiber', 'phaser', '@babylonjs/core', 'babylonjs', 'pixi.js', 'playcanvas', 'excalibur', 'kaplay']
// three.js pinned in an import map or a CDN URL, with no package.json: what engine-web's slice template creates.
const THREE_URL = /three(?:@v?|\/)0\.\d+\.\d+/

const read = (p) => { try { return readFileSync(p, 'utf8') } catch { return '' } }
const list = (d) => { try { return readdirSync(d, { withFileTypes: true }) } catch { return [] } }

function hasEngineFile(dir) {
  const names = list(dir).filter((e) => e.isFile()).map((e) => e.name)
  const text = (...files) => files.filter((f) => names.includes(f)).map((f) => read(join(dir, f))).join('\n')
  let deps = {}
  try { const pkg = JSON.parse(text('package.json')); deps = { ...pkg.peerDependencies, ...pkg.devDependencies, ...pkg.dependencies } } catch { /* no package.json, or not JSON */ }
  return names.some((n) => ['project.godot', 'game.project', 'default.project.json'].includes(n) || /\.(uproject|yyp)$/.test(n))
    || existsSync(join(dir, 'ProjectSettings', 'ProjectVersion.txt'))
    || WEB_LIBS.some((lib) => deps[lib])
    || names.filter((n) => n.endsWith('.html')).slice(0, 5).some((n) => THREE_URL.test(read(join(dir, n))))
    || /^\s*bevy\s*=/m.test(text('Cargo.toml'))
    || /\blove\./.test(text('conf.lua', 'main.lua'))
    || /\bpygame\b/i.test(text('requirements.txt', 'pyproject.toml'))
    || names.some((n) => n.endsWith('.csproj') && /MonoGame\.Framework/.test(read(join(dir, n))))
}

// shortcut: only the first 40 folders of the root are read; a project kept in a later folder is not recognised until game-records/ exists.
// depth 0 asks about the folder alone, 1 also about the folders in it.
export function isGameProject(root, depth = 1) {
  if (existsSync(join(root, RECORDS_DIR)) || hasEngineFile(root)) return true
  if (depth < 1) return false
  return list(root)
    .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !SKIP_DIRS.has(e.name))
    .slice(0, 40)
    .some((e) => hasEngineFile(join(root, e.name)))
}
