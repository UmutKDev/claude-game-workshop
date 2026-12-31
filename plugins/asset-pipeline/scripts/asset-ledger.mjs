#!/usr/bin/env node
// Checks that every model, texture, sound and font in a project has a recorded source and licence,
// and writes the credits file that attribution licences require.
// Licences differ per item: Poly Haven is CC0, Freesound and itch.io set terms per sound or pack.
// This tool checks that the record exists and is complete. It cannot tell whether the record is true.
import { readFileSync, readdirSync, existsSync, statSync, realpathSync } from 'node:fs'
import { join, resolve, relative, extname, sep } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const DEFAULT_LEDGER = 'game-records/asset-ledger.json'
// The project's records folder: the ledger, the baseline, the logs and the before/after captures in game-records/frames/.
const RECORDS_DIR = 'game-records'

const ASSET_EXTENSIONS = new Set([
  '.glb', '.gltf', '.fbx', '.obj', '.blend', '.dae', '.usdz', '.vox', '.bvh',
  '.png', '.jpg', '.jpeg', '.webp', '.tga', '.bmp', '.exr', '.hdr', '.ktx2', '.dds', '.psd', '.aseprite',
  '.wav', '.ogg', '.mp3', '.flac', '.aif', '.aiff', '.m4a',
  '.ttf', '.otf', '.woff', '.woff2',
  '.mp4', '.webm',
])
// Dependency folders are never project content, wherever they sit. A folder whose name starts with a dot is skipped too (.git, .godot, .import, .venv).
const SKIP_DIRS = new Set(['node_modules', 'venv'])
// Engine and build output. The same names are ordinary asset folders elsewhere (assets/obj/rock.obj, art/build/wall.png),
// so they are skipped only in the project root or beside a project file.
const PROJECT_OUTPUT = new Set(['Library', 'Temp', 'Logs', 'obj', 'Intermediate', 'Binaries', 'Saved', 'DerivedDataCache', 'dist', 'build', 'target'])
const PROJECT_MARK = /^(package\.json|project\.godot|Cargo\.toml|ProjectSettings|Assets|CMakeLists\.txt|pyproject\.toml|(build|settings)\.gradle(\.kts)?|.*\.(uproject|uplugin|csproj|sln|mgcb))$/
// shortcut: stops at 20,000 asset files so a huge project or a wrong root cannot stall a hook or a check. `check` reports the cut as an error, so a project with more asset files than this cannot pass a whole-project check; raise the number or scan in parts when a real project gets there.
export const MAX_FILES = 20000
// Node stops a child at 1 MiB of output by default. The staged names of a first commit without .gitignore are longer than that.
export const GIT_OUTPUT_LIMIT = 1 << 30

const posix = (p) => p.split(sep).join('/')
// A record is never an asset. Only the root folder counts: assets/game-records/rock.glb is still an asset.
const isRecord = (path) => posix(path).replace(/^\.\//, '').startsWith(`${RECORDS_DIR}/`)
export const isAsset = (path) => !isRecord(path) && ASSET_EXTENSIONS.has(extname(path).toLowerCase())

export function scanAssets(root, max = MAX_FILES) {
  const found = []
  const walk = (dir) => {
    let entries
    try { entries = readdirSync(dir, { withFileTypes: true }) } catch { return }
    const project = dir === root || entries.some((e) => PROJECT_MARK.test(e.name))
    for (const e of entries) {
      if (found.length >= max) return
      if (e.isDirectory()) {
        const skip = SKIP_DIRS.has(e.name) || e.name.startsWith('.') || (project && PROJECT_OUTPUT.has(e.name)) || (dir === root && e.name === RECORDS_DIR)
        if (!skip) walk(join(dir, e.name))
      } else if (e.isFile() && isAsset(e.name)) found.push(posix(relative(root, join(dir, e.name))))
    }
  }
  walk(root)
  return found
}

// Throws when git cannot list the staged files: an empty list would read as "nothing to check" and pass.
export function stagedAssets(root) {
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: GIT_OUTPUT_LIMIT }).toString()
  let names
  // --relative: a project that is a subfolder of the repository gets paths from its own root, as the ledger writes them.
  try { names = git('diff', '--cached', '--name-only', '--relative', '--diff-filter=AR', '-z') } catch (e) {
    // Outside a repository git answers with the usage text of another command, so the reason is asked for separately.
    if (!e.code) try { git('rev-parse', '--git-dir') } catch { throw new Error(`git found no repository at ${root}, so no staged files could be read`) }
    throw new Error(`git could not list the staged files at ${root}: ${e.code ?? (String(e.stderr ?? '').trim().split('\n')[0] || `exit ${e.status}`)}`)
  }
  return names.split('\0').filter((p) => p && isAsset(p))
}

export function readLedger(file) {
  if (!existsSync(file)) return { assets: [] }
  let data
  try { data = JSON.parse(readFileSync(file, 'utf8')) } catch (e) { throw new Error(`${file} is not valid JSON: ${e.message}`) }
  if (!Array.isArray(data?.assets)) throw new Error(`${file} must contain an "assets" array`)
  const bad = data.assets.findIndex((e) => !e || typeof e !== 'object')
  if (bad >= 0) throw new Error(`${file}: ledger entry ${bad + 1} is not an object`)
  return data
}

const has = (entry, field) => typeof entry[field] === 'string' && entry[field].trim() !== ''
// NFC: a name unzipped from a Mac-made archive is stored decomposed and looks the same as the composed name typed into the ledger.
const normalizePath = (p) => posix(String(p)).normalize('NFC').replace(/^\.\//, '').replace(/\/+$/, '')

const NON_COMMERCIAL = 'non-commercial licence: this asset cannot ship in a game that is sold or monetised'

// A price, a claim with no terms or a placeholder is not a licence. These words have the shape of an id, so they are named here.
const NOT_A_LICENCE = /^((ROYALTY-?)?FREE|FREEWARE|PAID|PURCHASED|COMMERCIAL|PROPRIETARY|COPYRIGHT(ED)?|(UN)?LICENSED|UNKNOWN|NONE|NOASSERTION|NA|TBD|TODO|PLACEHOLDER)$/

// What a licence obliges the project to record. Keys are matched against the upper-cased licence id.
function requirements(license) {
  const id = license.toUpperCase()
  if (id === 'OWN') return { required: ['author'] }
  if (id === 'GENERATED') return { required: ['source', 'notes'], hint: 'name the tool and model in "source" and the terms that apply to its output in "notes"' }
  if (id === 'CUSTOM' || id.startsWith('LICENSEREF-')) return { required: ['source', 'author', 'notes'], hint: 'copy the terms that matter into "notes": commercial use, redistribution, attribution' }
  if (id === 'CC0-1.0') return { required: ['source'] }
  if (/^CC-BY(-|$)/.test(id)) {
    return {
      required: ['title', 'author', 'source', 'licenseUrl', 'changes'],
      hint: 'attribution needs title, author, source and licence link, and "changes" must say what was modified ("none" if nothing)',
      warnings: [
        /-NC(-|$)/.test(id) && NON_COMMERCIAL,
        /-ND(-|$)/.test(id) && 'no-derivatives licence: trimming, converting or editing this asset is not allowed',
        /-SA(-|$)/.test(id) && 'share-alike licence: adaptations of this asset must carry the same licence',
      ].filter(Boolean),
    }
  }
  if (NOT_A_LICENCE.test(id)) return null
  if (/^[A-Z0-9][A-Z0-9.+-]*$/.test(id)) return { required: ['source', 'author'] }
  return null
}

export function check(ledger, assetPaths, { existing, commercial, cutAt } = {}) {
  const errors = []
  const warnings = []
  const entries = ledger.assets.map((e, i) => ({ ...e, _index: i, _path: has(e, 'path') ? normalizePath(e.path) : null }))

  const inspect = (e) => {
    const where = `ledger entry ${e._index + 1}${e._path ? ` (${e._path})` : ''}`
    if (!e._path) return errors.push(`${where}: missing "path"`)
    if (!has(e, 'license')) return errors.push(`${where}: missing "license"`)
    const req = requirements(e.license.trim())
    if (!req) return errors.push(`${where}: "${e.license}" is not an SPDX licence id. Use an id such as CC0-1.0 or CC-BY-4.0, or one of: own, generated, custom, LicenseRef-<name>`)
    const missing = req.required.filter((f) => !has(e, f))
    if (missing.length) errors.push(`${where}: ${e.license} needs ${missing.map((f) => `"${f}"`).join(', ')}${req.hint ? ` (${req.hint})` : ''}`)
    for (const w of req.warnings ?? []) (commercial && w === NON_COMMERCIAL ? errors : warnings).push(`${where}: ${w}`)
    if (e.license.trim().toUpperCase() !== 'OWN' && !/^\d{4}-\d{2}-\d{2}$/.test(e.retrieved ?? '')) warnings.push(`${where}: no "retrieved" date (YYYY-MM-DD). Record the day the terms were read, because terms change`)
    if (existing && !existing(e._path)) warnings.push(`${where}: nothing exists at this path any more`)
  }
  for (const e of entries) { const from = errors.length; inspect(e); e._errors = errors.slice(from) }

  // An entry with an error is not a record yet: a file that only such entries cover is listed with what they lack.
  const unrecorded = []
  const incomplete = []
  // Looked up by the file's own path and each folder above it: comparing every file with every entry took seconds on a large project, inside a hook.
  const byPath = new Map()
  for (const e of entries) if (e._path) byPath.set(e._path, [...(byPath.get(e._path) ?? []), e])
  for (const asset of assetPaths.map(normalizePath)) {
    const covering = []
    for (let p = asset; p; p = p.slice(0, Math.max(0, p.lastIndexOf('/')))) covering.push(...(byPath.get(p) ?? []))
    covering.sort((a, b) => a._index - b._index)
    if (!covering.length) unrecorded.push(asset)
    else if (covering.every((e) => e._errors.length)) incomplete.push({ path: asset, errors: covering.flatMap((e) => e._errors) })
  }
  if (cutAt && assetPaths.length >= cutAt) errors.push(`the scan stopped at ${cutAt} asset files and any beyond that were not checked. If this folder holds more than the game project, pass the project's folder as --root. --staged checks only what a commit adds`)
  return { ok: errors.length === 0 && unrecorded.length === 0, unrecorded, incomplete, errors, warnings, checked: assetPaths.length }
}

export function credits(ledger) {
  const lines = ['# Credits', '', 'Third-party and generated assets used in this project.', '']
  const third = ledger.assets.filter((e) => has(e, 'license') && e.license.trim().toUpperCase() !== 'OWN')
  for (const e of third) {
    const title = has(e, 'title') ? e.title : normalizePath(e.path ?? 'untitled')
    const license = has(e, 'licenseUrl') ? `[${e.license}](${e.licenseUrl})` : e.license
    const parts = [`**${title}**`, has(e, 'author') && `by ${e.author}`, has(e, 'source') && `source: ${e.source}`, `licence: ${license}`]
    if (has(e, 'changes') && e.changes.trim().toLowerCase() !== 'none') parts.push(`changes: ${e.changes}`)
    lines.push(`- ${parts.filter(Boolean).join(', ')}`)
  }
  if (!third.length) lines.push('No third-party assets recorded.')
  return lines.join('\n') + '\n'
}

export function formatReport(r, limit = 20) {
  const out = []
  if (r.unrecorded.length) {
    out.push(`${r.unrecorded.length} asset file(s) have no source and licence record:`)
    out.push(...r.unrecorded.slice(0, limit).map((p) => `  ${p}`))
    if (r.unrecorded.length > limit) out.push(`  ... and ${r.unrecorded.length - limit} more`)
  }
  out.push(...r.errors.map((e) => `error: ${e}`), ...r.warnings.map((w) => `warning: ${w}`))
  if (r.ok) out.push(`${r.checked} asset file(s) checked, all recorded.${r.warnings.length ? '' : ' No problems.'}`)
  return out.join('\n')
}

const USAGE = `Usage:
  asset-ledger.mjs check   [--staged] [--commercial] [--json] [--root <dir>] [--ledger ${DEFAULT_LEDGER}]
  asset-ledger.mjs credits [--root <dir>] [--ledger ${DEFAULT_LEDGER}]`
const FLAGS = { check: ['--staged', '--commercial', '--json'], credits: [] }

function main(argv) {
  // A mistyped flag must not pass as a looser check: --commerical would drop the commercial test without a word.
  const usage = (why) => { console.error(why ? `${why}\n${USAGE}` : USAGE); process.exitCode = 2 }
  const flags = []
  const values = {}
  const words = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--root' || a === '--ledger') {
      if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) return usage(`${a} needs a value`)
      values[a] = argv[++i]
    } else (a.startsWith('-') ? flags : words).push(a)
  }
  const [command, stray] = words
  if (!Object.hasOwn(FLAGS, command ?? '')) return usage(command && `unknown command "${command}"`)
  const unknown = flags.find((f) => !FLAGS[command].includes(f))
  if (unknown) return usage(`unknown flag ${unknown} for ${command}`)
  if (stray !== undefined) return usage(`unexpected argument "${stray}"`)

  const root = resolve(values['--root'] ?? process.cwd())
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`--root ${root} does not exist or is not a folder`)
  // Only the default ledger may be absent (an empty ledger). A ledger the user named must be there.
  const ledgerFile = resolve(root, values['--ledger'] ?? DEFAULT_LEDGER)
  if (values['--ledger'] && !existsSync(ledgerFile)) throw new Error(`--ledger ${ledgerFile} does not exist`)
  const ledger = readLedger(ledgerFile)
  if (command === 'credits') return process.stdout.write(credits(ledger))

  const staged = flags.includes('--staged')
  const assets = staged ? stagedAssets(root) : scanAssets(root)
  // The NFD form: on a file system that compares names byte for byte, a decomposed name is not found under its composed spelling.
  const existing = (p) => existsSync(join(root, p)) || existsSync(join(root, p.normalize('NFD')))
  const result = check(ledger, assets, { commercial: flags.includes('--commercial'), existing: staged ? undefined : existing, cutAt: staged ? undefined : MAX_FILES })
  console.log(flags.includes('--json') ? JSON.stringify(result, null, 2) : formatReport(result))
  if (!result.ok) process.exitCode = 1
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  try { main(process.argv.slice(2)) } catch (e) { console.error(e.message); process.exitCode = 1 }
}
