import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { check, credits, scanAssets, isAsset, formatReport, MAX_FILES } from '../../plugins/asset-pipeline/scripts/asset-ledger.mjs'

const cli = fileURLToPath(new URL('../../plugins/asset-pipeline/scripts/asset-ledger.mjs', import.meta.url))
const polyHaven = { path: 'assets/hdri/sunset.hdr', source: 'https://polyhaven.com/a/sunset', license: 'CC0-1.0', retrieved: '2026-12-28' }
const freesound = {
  path: 'assets/audio/sword_hit.wav', title: 'Sword Hit 03', author: 'someone', source: 'https://freesound.org/s/1/',
  license: 'CC-BY-4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', changes: 'Trimmed to 0.4 s', retrieved: '2026-12-28',
}

function project(files) {
  const root = mkdtempSync(join(tmpdir(), 'asset-ledger-'))
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), typeof content === 'string' ? content : JSON.stringify(content))
  }
  return root
}

test('asset files are recognised by extension, code and docs are not', () => {
  for (const p of ['a.GLB', 'tex/rock_nor.png', 'sfx/step.ogg', 'font.woff2', 'motion/walk.bvh']) assert.ok(isAsset(p), p)
  for (const p of ['main.js', 'README.md', 'scene.tscn', 'data.json']) assert.ok(!isAsset(p), p)
})

test('everything under the root game-records/ folder is a record, never an asset', () => {
  for (const p of ['game-records/frames/07-shadow-before.png', './game-records/frames/grounding-car-sun.png', 'game-records/clip.webm']) assert.ok(!isAsset(p), p)
  for (const p of ['assets/game-records/x.glb', 'game-records.png', 'game-recordings/a.png']) assert.ok(isAsset(p), p)
  const root = project({ 'game-records/frames/07-shadow-before.png': 'x', 'game-records/asset-ledger.json': { assets: [] }, 'assets/game-records/x.glb': 'x' })
  try {
    assert.deepEqual(scanAssets(root), ['assets/game-records/x.glb'], 'only the folder in the project root is the records folder')
    const r = spawnSync(process.execPath, [cli, 'check', '--root', root], { encoding: 'utf8' })
    assert.equal(r.status, 1)
    assert.match(r.stdout, /^1 asset file\(s\) have no source and licence record:\n {2}assets\/game-records\/x\.glb$/m)
    assert.ok(!r.stdout.includes('frames'))
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a recorded CC0 and a complete CC BY entry pass', () => {
  const r = check({ assets: [polyHaven, freesound] }, [polyHaven.path, freesound.path])
  assert.equal(r.ok, true)
  assert.deepEqual(r.errors, [])
})

test('an asset with no entry is reported, and one entry for a folder covers the files inside it', () => {
  const r = check({ assets: [polyHaven] }, [polyHaven.path, 'assets/models/car.glb'])
  assert.equal(r.ok, false)
  assert.deepEqual(r.unrecorded, ['assets/models/car.glb'])
  const pack = check({ assets: [{ path: './assets/kenney-pack/', source: 'https://itch.io/x', license: 'CC0-1.0' }] }, ['assets/kenney-pack/ui/button.png', 'assets/kenney-pack-2/a.png'])
  assert.deepEqual(pack.unrecorded, ['assets/kenney-pack-2/a.png'], 'a folder entry must not cover a sibling whose name merely starts the same')
})

test('a file covered only by an entry with an error is listed as incomplete, with what the entry lacks', () => {
  const r = check({ assets: [{ path: 'a.png' }, { ...freesound, changes: '' }, polyHaven, { path: 'assets/hdri', license: 'free' }] }, ['a.png', freesound.path, polyHaven.path, 'b.png'])
  assert.deepEqual(r.unrecorded, ['b.png'])
  assert.deepEqual(r.incomplete.map((i) => i.path), ['a.png', freesound.path], 'the hdr has one complete entry, so the broken folder entry that also covers it does not matter')
  assert.match(r.incomplete[0].errors[0], /^ledger entry 1 \(a\.png\): missing "license"$/)
  assert.match(r.incomplete[1].errors[0], /^ledger entry 2 .*CC-BY-4\.0 needs "changes"/)
  assert.equal(r.ok, false)
  assert.deepEqual(check({ assets: [polyHaven] }, [polyHaven.path]).incomplete, [])
})

test('CC BY needs title, author, source, licence link and a statement of changes', () => {
  const { changes, author, ...partial } = freesound
  const r = check({ assets: [partial] }, [freesound.path])
  assert.equal(r.ok, false)
  assert.match(r.errors[0], /CC-BY-4\.0 needs "author", "changes"/)
  assert.equal(check({ assets: [{ ...freesound, changes: 'none' }] }, [freesound.path]).ok, true)
})

test('non-commercial, no-derivatives and share-alike licences produce warnings', () => {
  const r = check({ assets: [{ ...freesound, license: 'CC-BY-NC-ND-4.0' }, { ...freesound, path: 'b.wav', license: 'CC-BY-SA-4.0' }] }, [])
  assert.equal(r.warnings.length, 3)
  assert.match(r.warnings.join('\n'), /non-commercial/)
  assert.match(r.warnings.join('\n'), /no-derivatives/)
  assert.match(r.warnings.join('\n'), /share-alike/)
})

test('own, generated and custom entries each need their own facts', () => {
  assert.equal(check({ assets: [{ path: 'art', license: 'own', author: 'Me' }] }, ['art/hero.png']).ok, true)
  assert.match(check({ assets: [{ path: 'art', license: 'own' }] }, []).errors[0], /needs "author"/)
  assert.match(check({ assets: [{ path: 'music/theme.ogg', license: 'generated', source: 'ACE-Step 1.5' }] }, []).errors[0], /needs "notes"/)
  assert.match(check({ assets: [{ path: 'pack', license: 'custom', source: 'https://itch.io/x', author: 'A' }] }, []).errors[0], /commercial use/)
})

test('a LicenseRef- id is treated like custom: it needs source, author and notes', () => {
  const sampling = { path: 'sfx/old.wav', license: 'LicenseRef-CC-Sampling-Plus-1.0', source: 'https://freesound.org/s/2/', author: 'someone', retrieved: '2026-12-28' }
  assert.match(check({ assets: [sampling] }, []).errors[0], /LicenseRef-CC-Sampling-Plus-1\.0 needs "notes" \(copy the terms that matter/)
  assert.match(check({ assets: [{ path: 'a.wav', license: 'licenseref-x' }] }, []).errors[0], /needs "source", "author", "notes"/)
  const r = check({ assets: [{ ...sampling, notes: 'No commercial use, no advertising.' }] }, [sampling.path])
  assert.equal(r.ok, true)
  assert.deepEqual(r.warnings, [])
})

test('commercial mode turns a non-commercial warning into an error and leaves other warnings alone', () => {
  const nc = { ...freesound, license: 'CC-BY-NC-SA-4.0' }
  assert.equal(check({ assets: [nc] }, [nc.path]).ok, true)
  const r = check({ assets: [nc] }, [nc.path], { commercial: true })
  assert.equal(r.ok, false)
  assert.equal(r.errors.length, 1)
  assert.match(r.errors[0], /entry 1 \(assets\/audio\/sword_hit\.wav\): non-commercial licence/)
  assert.equal(r.warnings.length, 1)
  assert.match(r.warnings[0], /share-alike/)
  assert.equal(check({ assets: [polyHaven, freesound] }, [polyHaven.path, freesound.path], { commercial: true }).ok, true)
})

test('a third-party entry without a "retrieved" date in YYYY-MM-DD is a warning, own work needs none', () => {
  const { retrieved, ...undated } = polyHaven
  const r = check({ assets: [
    undated,
    { ...polyHaven, path: 'b.hdr', retrieved: 'last week' },
    { path: 'music/theme.ogg', license: 'generated', source: 'ACE-Step 1.5', notes: 'MIT' },
    { path: 'art', license: 'own', author: 'Me' },
  ] }, [])
  assert.equal(r.ok, true, 'a missing date never fails the check')
  assert.equal(r.warnings.length, 3)
  assert.match(r.warnings[0], /entry 1 \(assets\/hdri\/sunset\.hdr\): no "retrieved" date \(YYYY-MM-DD\)/)
  assert.match(r.warnings[2], /entry 3 /)
  assert.deepEqual(check({ assets: [polyHaven, freesound] }, []).warnings, [])
})

test('a missing or free-text licence is an error', () => {
  assert.match(check({ assets: [{ path: 'a.png', source: 'x' }] }, []).errors[0], /missing "license"/)
  assert.match(check({ assets: [{ path: 'a.png', source: 'x', license: 'free to use' }] }, []).errors[0], /not an SPDX/)
  assert.match(check({ assets: [{ source: 'x', license: 'MIT' }] }, []).errors[0], /missing "path"/)
  for (const license of ['free', 'Royalty-Free', 'royaltyfree', 'royalty free']) {
    assert.match(check({ assets: [{ path: 'a.png', source: 'x', author: 'A', license }] }, []).errors[0], /not an SPDX/, `a price is not a licence: ${license}`)
  }
  for (const license of ['unknown', 'none', 'TBD', 'todo', 'paid', 'commercial', 'proprietary', 'copyrighted', 'Copyright', 'licensed', 'UNLICENSED', 'NOASSERTION', 'n/a', 'NA', 'freeware', 'purchased', 'placeholder']) {
    const r = check({ assets: [{ path: 'a.png', source: 'x', author: 'A', license, retrieved: '2026-12-28' }] }, ['a.png'])
    assert.match(r.errors[0] ?? '', /not an SPDX/, `a placeholder is not a licence: ${license}`)
    assert.equal(r.ok, false, license)
    assert.deepEqual(r.incomplete.map((i) => i.path), ['a.png'], `the file is not recorded: ${license}`)
  }
  for (const license of ['FreeImage', 'Unlicense', 'MIT', 'Apache-2.0']) {
    assert.deepEqual(check({ assets: [{ path: 'a.png', source: 'x', author: 'A', license, retrieved: '2026-12-28' }] }, []).errors, [], `a real SPDX id that looks like one of the words still passes: ${license}`)
  }
})

test('a file name stored decomposed matches the same name typed composed in the ledger', () => {
  const composed = 'sfx/déjà-vu.ogg'
  const decomposed = composed.normalize('NFD')
  assert.notEqual(composed, decomposed)
  for (const [entry, file] of [[composed, decomposed], [decomposed, composed]]) {
    const r = check({ assets: [{ path: entry, license: 'own', author: 'Me' }] }, [file])
    assert.equal(r.ok, true)
    assert.deepEqual(r.unrecorded, [])
  }
})

test('a folder entry covers files at any depth, and a large ledger is looked up without comparing every file with every entry', () => {
  const deep = check({ assets: [{ path: 'a/b', license: 'own', author: 'Me' }, { path: 'a/b/c/d.png' }, { path: '/a' , license: 'own', author: 'Me' }] }, ['a/b/c/d.png', 'a/b/e.png', 'a/bc/f.png', 'a/g.png'])
  assert.deepEqual(deep.unrecorded, ['a/bc/f.png', 'a/g.png'])
  assert.deepEqual(deep.incomplete, [], 'the folder entry is complete, whatever the file entry lacks')
  const n = 20000
  const ledger = { assets: Array.from({ length: n }, (_, i) => ({ path: `assets/pack${i}/item.png`, license: 'own', author: 'Me' })) }
  const started = Date.now()
  const r = check(ledger, [...ledger.assets.map((e) => e.path), 'assets/extra.png'])
  assert.deepEqual(r.unrecorded, ['assets/extra.png'])
  assert.ok(Date.now() - started < 2000, `20,000 files against 20,000 entries took ${Date.now() - started} ms`)
})

test('an entry whose file is gone is a warning, not an error', () => {
  const r = check({ assets: [polyHaven] }, [], { existing: () => false })
  assert.equal(r.ok, true)
  assert.match(r.warnings[0], /nothing exists/)
})

test('credits lists third-party assets with attribution and leaves out own work', () => {
  const text = credits({ assets: [polyHaven, freesound, { path: 'art', license: 'own', author: 'Me' }] })
  assert.match(text, /\*\*Sword Hit 03\*\*, by someone, source: https:\/\/freesound\.org\/s\/1\/, licence: \[CC-BY-4\.0\]\(https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/\), changes: Trimmed to 0\.4 s/)
  assert.match(text, /\*\*assets\/hdri\/sunset\.hdr\*\*/)
  assert.ok(!text.includes('Me'))
  assert.match(credits({ assets: [] }), /No third-party assets recorded/)
  assert.match(credits({ assets: [{ path: 'art', license: ' own ', author: 'Me' }] }), /No third-party assets recorded/, 'spaces around "own" do not turn own work into a credit line')
})

test('scan skips dependency and engine cache folders', () => {
  const root = project({ 'assets/a.png': 'x', 'node_modules/pkg/logo.png': 'x', 'Library/cache.png': 'x', '.godot/imported/b.png': 'x', 'src/main.js': 'x' })
  try { assert.deepEqual(scanAssets(root), ['assets/a.png']) } finally { rmSync(root, { recursive: true, force: true }) }
})

test('build and cache folder names are skipped only in the project root or beside a project file; elsewhere they are asset folders', () => {
  const root = project({
    'assets/obj/rock.obj': 'x', 'assets/target/target.glb': 'x', 'art/build/wall.png': 'x', 'sounds/Library/hit.wav': 'x', 'models/tree.glb': 'x',
    'build/out.png': 'x', 'dist/logo.png': 'x', 'obj/tmp.png': 'x',
    'android/app/build.gradle': '', 'android/app/build/intermediates/assets/copy.png': 'x',
    'Content/Content.mgcb': '', 'Content/obj/tmp.png': 'x', 'Content/hero.png': 'x',
    'game/ProjectSettings/ProjectVersion.txt': '', 'game/Library/cache.png': 'x', 'game/Assets/hero.png': 'x',
    'web/package.json': '{}', 'web/dist/logo.png': 'x', 'web/public/node_modules/pkg/icon.png': 'x',
    'rust/Cargo.toml': '', 'rust/target/debug/splash.png': 'x',
    'ue/Plugins/Fx/Fx.uplugin': '{}', 'ue/Plugins/Fx/Intermediate/thumb.png': 'x', 'ue/Plugins/Fx/Content/spark.png': 'x',
    'game-records/asset-ledger.json': { assets: [{ path: 'models', license: 'own', author: 'Me' }] },
  })
  try {
    assert.deepEqual(scanAssets(root).sort(), ['Content/hero.png', 'art/build/wall.png', 'assets/obj/rock.obj', 'assets/target/target.glb', 'game/Assets/hero.png', 'models/tree.glb', 'sounds/Library/hit.wav', 'ue/Plugins/Fx/Content/spark.png'])
    const r = spawnSync(process.execPath, [cli, 'check', '--root', root], { encoding: 'utf8' })
    assert.equal(r.status, 1, 'an unrecorded assets/obj/rock.obj is not a pass')
    assert.match(r.stdout, /^7 asset file\(s\) have no source and licence record:$/m)
    assert.match(r.stdout, /^ {2}assets\/obj\/rock\.obj$/m)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a scan that hit the file cap is reported as an error, never as a pass', () => {
  const root = project({ 'a/1.png': 'x', 'a/2.png': 'x', 'z/3.png': 'x' })
  try {
    const two = scanAssets(root, 2)
    assert.equal(two.length, 2)
    const cut = check({ assets: [{ path: 'a', license: 'own', author: 'Me' }] }, two, { cutAt: 2 })
    assert.deepEqual(cut.unrecorded, [], 'everything that was scanned is recorded')
    assert.equal(cut.ok, false)
    assert.match(cut.errors[0], /^the scan stopped at 2 asset files and any beyond that were not checked/)
    assert.match(formatReport(cut), /^error: the scan stopped at 2 asset files/)
    assert.ok(!formatReport(cut).includes('all recorded'))
    assert.equal(check({ assets: [{ path: 'a', license: 'own', author: 'Me' }] }, two, { cutAt: MAX_FILES }).ok, true)
    assert.equal(MAX_FILES, 20000)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('CLI: a root or a named ledger that does not exist, and a ledger of the wrong shape, give one clear line', () => {
  const root = project({ 'a.png': 'x', 'elsewhere/ledger.json': { assets: [{ path: 'a.png', license: 'own', author: 'Me' }] } })
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })
  const oneLine = (r, pattern) => { assert.equal(r.status, 1, r.stdout); assert.equal(r.stdout, ''); assert.match(r.stderr, pattern); assert.equal(r.stderr.trim().split('\n').length, 1, r.stderr) }
  try {
    oneLine(run('check', '--root', join(root, 'no-such-folder')), /^--root .*no-such-folder does not exist or is not a folder$/m)
    oneLine(run('check', '--root', join(root, 'a.png')), /^--root .*a\.png does not exist or is not a folder$/m)
    oneLine(run('check', '--staged', '--root', root), /^git found no repository at .*, so no staged files could be read$/m)
    oneLine(run('check', '--root', root, '--ledger', 'game-records/typo.json'), /^--ledger .*typo\.json does not exist$/m)
    assert.equal(run('check', '--root', root, '--ledger', 'elsewhere/ledger.json').status, 0, 'a ledger path relative to the root')
    assert.equal(run('check', '--root', root, '--ledger', join(root, 'elsewhere/ledger.json')).status, 0, 'an absolute ledger path is used as given')

    mkdirSync(join(root, 'game-records'))
    const ledger = join(root, 'game-records/asset-ledger.json')
    for (const [content, pattern] of [['null', /must contain an "assets" array$/m], ['{"assets":{}}', /must contain an "assets" array$/m], ['{"assets":[null]}', /ledger entry 1 is not an object$/m], ['{"assets":[{"path":"a.png","license":"own","author":"Me"},"x"]}', /ledger entry 2 is not an object$/m]]) {
      writeFileSync(ledger, content)
      oneLine(run('check', '--root', root), pattern)
      oneLine(run('credits', '--root', root), pattern)
    }
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('CLI: check fails without a ledger, passes with one, and --staged looks only at newly staged assets', () => {
  const root = project({ 'assets/car.glb': 'x', 'old/tree.png': 'x' })
  const run = (...args) => spawnSync(process.execPath, [cli, ...args, '--root', root], { encoding: 'utf8' })
  const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' })
  try {
    const none = run('check')
    assert.equal(none.status, 1)
    assert.match(none.stdout, /2 asset file\(s\) have no source and licence record/)

    mkdirSync(join(root, 'game-records'))
    writeFileSync(join(root, 'game-records/asset-ledger.json'), JSON.stringify({ assets: [{ path: 'assets', source: 'https://polyhaven.com/a/car', license: 'CC0-1.0' }, { path: 'old', license: 'own', author: 'Me' }] }))
    const ok = run('check')
    assert.equal(ok.status, 0, ok.stdout)
    assert.match(run('credits').stdout, /licence: CC0-1\.0/)

    if (git('init', '-q').status === 0) {
      writeFileSync(join(root, 'new-sound.wav'), 'x')
      git('add', 'new-sound.wav', 'assets/car.glb')
      const staged = JSON.parse(run('check', '--staged', '--json').stdout)
      assert.deepEqual(staged.unrecorded, ['new-sound.wav'])
      assert.equal(staged.checked, 2)
    }

    writeFileSync(join(root, 'game-records/asset-ledger.json'), JSON.stringify({ assets: [{ ...freesound, path: 'assets', license: 'CC-BY-NC-4.0' }, { path: 'old', license: 'own', author: 'Me' }, { path: 'new-sound.wav', license: 'own', author: 'Me' }] }))
    assert.equal(run('check').status, 0, 'non-commercial is a warning by default')
    const sold = run('check', '--commercial')
    assert.equal(sold.status, 1)
    assert.match(sold.stdout, /^error: ledger entry 1 \(assets\): non-commercial licence/m)

    writeFileSync(join(root, 'game-records/asset-ledger.json'), '{ broken')
    assert.equal(run('check').status, 1)
    assert.equal(run().status, 2)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('CLI: an unknown flag, a stray word and a flag without its value are usage errors, so a mistyped --commercial cannot pass', () => {
  const root = project({ 'assets/car.glb': 'x', 'game-records/asset-ledger.json': { assets: [{ ...freesound, path: 'assets', license: 'CC-BY-NC-4.0' }] } })
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', cwd: root })
  try {
    assert.equal(run('check').status, 0, 'non-commercial is a warning without --commercial')
    assert.equal(run('check', '--commercial').status, 1)
    assert.equal(run('--root', root, 'check', '--json').status, 0, 'the command may follow its options')
    for (const [args, why] of [
      [['check', '--commerical'], /^unknown flag --commerical for check$/m], [['check', 'commercial'], /^unexpected argument "commercial"$/m],
      [['check', '--root'], /^--root needs a value$/m], [['check', '--ledger', '--staged'], /^--ledger needs a value$/m],
      [['check', '--staged=1'], /^unknown flag --staged=1 for check$/m], [['check', '-c'], /^unknown flag -c for check$/m],
      [['credits', 'extra'], /^unexpected argument "extra"$/m], [['credits', '--commercial'], /^unknown flag --commercial for credits$/m],
      [['verify'], /^unknown command "verify"$/m], [['constructor'], /^unknown command "constructor"$/m], [['--help'], /^Usage:/], [[], /^Usage:/],
    ]) {
      const r = run(...args)
      assert.equal(r.status, 2, args.join(' '))
      assert.equal(r.stdout, '', `nothing was checked: ${args.join(' ')}`)
      assert.match(r.stderr, why)
      assert.match(r.stderr, /^Usage:$/m, args.join(' '))
    }
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('CLI: --staged fails with one line when git cannot list the staged files, instead of checking nothing', () => {
  const root = project({ 'a.png': 'x' })
  const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' })
  try {
    if (git('init', '-q').status !== 0) return
    git('add', 'a.png')
    writeFileSync(join(root, '.git/index'), 'not an index')
    const r = spawnSync(process.execPath, [cli, 'check', '--staged', '--root', root], { encoding: 'utf8' })
    assert.equal(r.status, 1)
    assert.equal(r.stdout, '')
    assert.match(r.stderr, /^git could not list the staged files at .*: \S/)
    assert.equal(r.stderr.trim().split('\n').length, 1, r.stderr)
  } finally { rmSync(root, { recursive: true, force: true }) }
})
