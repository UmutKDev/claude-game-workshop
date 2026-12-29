// Is this folder a game project? The records folder, or an engine's own project file in the root or one
// folder below it. A smaller test than studio-core's engine detection, which an installed plugin cannot import.
// Asked again on every call and never remembered: this may be the session that creates the game, and the
// test runs only after a command already looked like a commit or a download.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export const RECORDS_DIR = 'game-records'

const WEB_LIBS = /"(three|@react-three\/fiber|phaser|@babylonjs\/core|babylonjs|pixi\.js|playcanvas|excalibur|kaplay)"\s*:/
const read = (p) => { try { return readFileSync(p, 'utf8') } catch { return '' } }
const list = (d) => { try { return readdirSync(d, { withFileTypes: true }) } catch { return [] } }

// shortcut: projects nested deeper than one folder are not recognised until game-records/ exists; copy more of studio-core's engine-detect.mjs if that proves too narrow.
function hasEngineFile(dir) {
  const names = list(dir).filter((e) => e.isFile()).map((e) => e.name)
  const text = (...files) => files.filter((f) => names.includes(f)).map((f) => read(join(dir, f))).join('\n')
  return names.some((n) => ['project.godot', 'game.project', 'default.project.json'].includes(n) || /\.(uproject|yyp)$/.test(n))
    || existsSync(join(dir, 'ProjectSettings', 'ProjectVersion.txt'))
    || WEB_LIBS.test(text('package.json'))
    // three.js pinned in an import map or a CDN URL, with no package.json entry: what engine-web's new-slice creates.
    || names.filter((n) => n.endsWith('.html')).slice(0, 5).some((n) => /three(?:@v?|\/)0\.\d+\.\d+/.test(read(join(dir, n))))
    || /^\s*bevy\s*=/m.test(text('Cargo.toml'))
    || /\blove\./.test(text('conf.lua', 'main.lua'))
    || /\bpygame\b/i.test(text('requirements.txt', 'pyproject.toml'))
    || names.some((n) => n.endsWith('.csproj') && /MonoGame\.Framework/.test(read(join(dir, n))))
}

// depth 0 asks about the folder alone, 1 also about the folders in it.
export function isGameProject(root, depth = 1) {
  if (existsSync(join(root, RECORDS_DIR)) || hasEngineFile(root)) return true
  if (depth < 1) return false
  return list(root)
    .filter((e) => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules')
    .slice(0, 40)
    .some((e) => hasEngineFile(join(root, e.name)))
}
