import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rmSync, readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { hasGit, runHook, tempProject, threads } from '../helpers/run-hook.mjs'

const HOOK = 'plugins/render-pipeline/hooks/one-layer-guard.mjs'
const SHADOWS = 'renderer.shadowMap.enabled = true\nsun.castShadow = true'
const FOG = 'scene.fog = new THREE.FogExp2(0x9fb4c8, 0.004)'
const BLOOM = 'composer.addPass(new UnrealBloomPass(size, 1.2, 0.4, 0.85))'
const THREE_LAYERS = [SHADOWS, FOG, BLOOM].join('\n')
const GAME = { 'package.json': { dependencies: { three: '^0.188.0' } } }
const NAMES_3 = /names 3 visual layers that were not in the text it replaced/

// Each scenario gets its own project folder and session-state folder, so "once per session" starts fresh.
function scenario(files = GAME) {
  const cwd = tempProject(files)
  const pad = tempProject()
  const base = { session_id: 's1', cwd, scratchpad_dir: pad, hook_event_name: 'PostToolUse' }
  const hook = (tool_name, tool_input, extra = {}, options = {}) => runHook(HOOK, { ...base, tool_name, tool_input, ...extra }, { cwd, options })
  const edit = (file_path, old_string, new_string, options) => hook('Edit', { file_path, old_string, new_string }, {}, options)
  const create = (file_path, content) => hook('Write', { file_path, content }, { tool_response: { type: 'create', filePath: file_path, originalFile: null } })
  return { cwd, hook, edit, create, done: () => { rmSync(cwd, { recursive: true, force: true }); rmSync(pad, { recursive: true, force: true }) } }
}

test('three layers named by one edit get the split reminder, listing the layers', () => {
  const s = scenario()
  try {
    const r = s.edit('src/scene.js', '// lights', `// lights\n${THREE_LAYERS}`)
    assert.equal(r.status, 0)
    assert.equal(r.json.hookSpecificOutput.hookEventName, 'PostToolUse')
    assert.match(r.context, /scene\.js names 3 visual layers that were not in the text it replaced \(bloom, fog, shadow mapping\)/)
    assert.match(r.context, /no single one of them can be judged/)
    assert.match(r.context, /render-pipeline:staged-scene-build/)
    assert.match(r.context, /The user can run \/render-pipeline:add-layer/)
  } finally { s.done() }
})

test('the reminder is given once per file per session', () => {
  const s = scenario()
  try {
    assert.notEqual(s.edit('src/scene.js', '', THREE_LAYERS).stdout, '')
    assert.equal(s.edit('src/scene.js', '', THREE_LAYERS).stdout, '', 'same file again')
    assert.notEqual(s.edit('src/water.js', '', THREE_LAYERS).stdout, '', 'another file')
  } finally { s.done() }
})

test('one or two layers, and layers already in the replaced text, are not flagged', () => {
  const s = scenario()
  try {
    assert.equal(s.edit('a.js', '', SHADOWS).stdout, '', 'one layer')
    assert.equal(s.edit('b.js', '', `${SHADOWS}\n${FOG}`).stdout, '', 'two layers')
    assert.equal(s.edit('c.js', THREE_LAYERS, THREE_LAYERS.replace('0.004', '0.002')).stdout, '', 'tuning what was already there')
    assert.equal(s.edit('d.js', `${SHADOWS}\n${FOG}`, THREE_LAYERS).stdout, '', 'two were there, one is new')
    assert.equal(s.edit('e.js', 'const speed = 4', 'const speed = 6').stdout, '', 'unrelated edit')
    assert.equal(s.edit('f.js', 'sun.castShadow = false\nscene.fog = null\n// UnrealBloomPass', THREE_LAYERS).stdout, '', 'named in the replaced text, even switched off')
  } finally { s.done() }
})

test('engine names from Godot, Unity and Unreal are recognised', () => {
  const s = scenario()
  try {
    const godot = 'glow_enabled = true\nssao_enabled = true\nvolumetric_fog_enabled = true\nssr_enabled = true'
    assert.match(s.edit('world.tres', '', godot).context, /names 4 visual layers .*bloom, screen-space reflections, ambient occlusion, fog/)
    const unity = 'volume.Add<DepthOfField>();\nvolume.Add<ChromaticAberration>();\nvolume.Add<Tonemapping>();'
    assert.match(s.edit('Look.cs', '', unity).context, /colour grading, depth of field or blur, lens effects/)
    const unreal = 'Light->bEnableLightShaftOcclusion = true;\nUNiagaraFunctionLibrary::SpawnSystemAtLocation(W, Dust, P);\nMesh->SetCastShadow(true);'
    assert.match(s.edit('Car.cpp', '', unreal).context, /god rays, shadow mapping, particles/)
  } finally { s.done() }
})

test('MultiEdit counts its pairs together, and moved code is not new code', () => {
  const s = scenario()
  try {
    const pairs = (edits) => s.hook('MultiEdit', { file_path: `m${edits.length}${edits[0].old_string.length}.js`, edits })
    const added = pairs([{ old_string: '// a', new_string: SHADOWS }, { old_string: '// b', new_string: FOG }, { old_string: '// c', new_string: BLOOM }])
    assert.match(added.context, NAMES_3)
    const moved = pairs([{ old_string: THREE_LAYERS, new_string: '' }, { old_string: '// here', new_string: THREE_LAYERS }])
    assert.equal(moved.stdout, '')
  } finally { s.done() }
})

test('Write is compared with the text it replaced, taken from the tool result', () => {
  const s = scenario()
  try {
    const write = (file_path, tool_response) => s.hook('Write', { file_path, content: THREE_LAYERS }, { tool_response })
    assert.match(write('new.js', { type: 'create', filePath: 'new.js', originalFile: null }).context, NAMES_3)
    assert.equal(write('kept.js', { type: 'update', originalFile: THREE_LAYERS }).stdout, '', 'the layers were already in the file')
    assert.match(write('grown.js', { type: 'update', originalFile: 'const scene = new THREE.Scene()' }).context, NAMES_3)
    assert.equal(write('unknown.js', undefined).stdout, '', 'without the replaced text nothing is claimed')
  } finally { s.done() }
})

test('plain words that are not engine identifiers stay silent, also inside a game project', () => {
  const s = scenario()
  try {
    const web = 'export default { ssr: true }\n.card { box-shadow: 0 2px 8px #0003; text-shadow: none; backdrop-filter: blur(4px) }\nconst seen = new BloomFilter(1024)'
    assert.equal(s.edit('src/app.config.js', '', web).stdout, '', 'web config and style sheet')
    assert.equal(s.create('sim/weather.py', 'class Particle:\n    pass\nfog_density = 0.2\nalgal_bloom_rate = 3\n').stdout, '', 'a weather simulation')
    assert.equal(s.create('photo/filters.py', 'def tone_mapping(img): ...\ndef motion_blur(img): ...\ndef lens_flare(img): ...\n').stdout, '', 'photo filters')
    assert.equal(s.create('charts/series.js', 'const bloom = d3.scaleLinear()\nconst fog = 0.4 // opacity of the area fill\nconst particle = points.map(toDot)\n').stdout, '', 'a charting file')
    assert.equal(s.create('src/menu.js', "export const LABELS = { bloom: 'Bloom', fog: 'Fog', shadows: 'Shadow map', particles: 'Particles' }\n").stdout, '', 'settings-menu labels')
    assert.equal(s.create('locales/en.json', '{ "bloom": "Bloom", "fog": "Fog", "particles": "Particles", "shadow_map": "Shadow map" }\n').stdout, '', 'a locale file')
  } finally { s.done() }
})

test('lines that switch a layer off are not counted', () => {
  const s = scenario()
  try {
    assert.equal(s.edit('baseline.js', '', 'bloomPass.enabled = false\nscene.fog = null\nsun.castShadow = false').stdout, '', 'three.js, off for the baseline')
    assert.equal(s.edit('off.js', '', 'renderer.shadowMap.enabled = false // baseline\nrenderer.toneMapping = 0;\nmaterial.aoMap = null,').stdout, '', 'trailing comment, zero, comma')
    assert.equal(s.edit('world.tres', '', 'glow_enabled = false\nssao_enabled = false\nvolumetric_fog_enabled = false\nssr_enabled = false').stdout, '', 'Godot')
    assert.equal(s.edit('Look.cs', '', 'GetComponent<ParticleSystem>().gameObject.SetActive(false);\nRenderSettings.fog = false;\nsun.shadows = LightShadows.None;').stdout, '', 'Unity')
    assert.equal(s.edit('Car.cpp', '', 'Mesh->SetCastShadow(false);\nSettings.bOverride_BloomIntensity = false;\nFog->SetVolumetricFog(false);').stdout, '', 'Unreal')
    assert.equal(s.edit('look.py', '', 'cast_shadow = False\nglow_enabled = None\nfog_enabled = "off"').stdout, '', 'Python-style literals')
    assert.match(s.edit('mixed.js', '', `scene.fog = null\n${THREE_LAYERS}`).context, NAMES_3, 'a switch-off line does not hide the lines that switch on')
  } finally { s.done() }
})

test('layers that are only mentioned in a comment are not counted', () => {
  const s = scenario()
  try {
    assert.equal(s.edit('a.js', '', '// layer order: 1 shadow map, 2 fog, 3 bloom').stdout, '')
    assert.equal(s.edit('b.js', '', '// removed particles, fog and bloom for the baseline frame').stdout, '')
    assert.equal(s.edit('c.js', '', '// later: new UnrealBloomPass(), scene.fog = new THREE.Fog(), sun.castShadow = true').stdout, '', 'line comment with identifiers')
    assert.equal(s.edit('d.js', '', '/**\n * castShadow, UnrealBloomPass and FogExp2 are added in main.js\n */').stdout, '', 'block comment')
    assert.equal(s.edit('env.gd', '', '# glow_enabled, ssao_enabled and ssr_enabled stay off until the baseline exists').stdout, '', 'hash comment')
    assert.equal(s.edit('env.tres', '', '; glow_enabled ssao_enabled ssr_enabled\n-- glow_enabled ssao_enabled ssr_enabled').stdout, '', 'semicolon and double-dash comments')
    assert.equal(s.edit('e.js', '', `const speed = 4 // tune after UnrealBloomPass, FogExp2 and castShadow are in\n${SHADOWS}`).stdout, '', 'trailing comment on a code line')
    assert.match(s.edit('f.js', '', `// three layers follow\n${THREE_LAYERS}`).context, NAMES_3, 'a comment does not hide live lines')
  } finally { s.done() }
})

test('technique lists in documents stay silent', () => {
  const s = scenario()
  try {
    assert.equal(s.edit('docs/plan.md', '', THREE_LAYERS).stdout, '')
    assert.equal(s.edit('game-records/iterations.md', '', THREE_LAYERS).stdout, '')
    assert.equal(s.edit('NOTES.TXT', '', THREE_LAYERS).stdout, '')
  } finally { s.done() }
})

test('outside a game project the hook is silent, even for real engine identifiers', () => {
  const s = scenario({})
  try {
    assert.equal(s.edit('viewer/scene.js', '', THREE_LAYERS).stdout, '', 'no engine and no game-records/ folder')
    assert.equal(s.create('sim/weather.py', 'class Particle:\n    pass\nfog_density = 0.2\nalgal_bloom_rate = 3\n').stdout, '')
    assert.equal(s.create('photo/filters.py', 'tone_mapping = 1\nmotion_blur = 1\nlens_flare = 1\n').stdout, '')
  } finally { s.done() }
  const deep = scenario({ 'tools/old/demo/project.godot': 'config_version=5\n', 'notes/package.json': { scripts: { three: 'echo' } } })
  try {
    assert.equal(deep.edit('src/scene.js', '', THREE_LAYERS).stdout, '', 'an engine two folders down, and "three" that is not a dependency')
  } finally { deep.done() }
})

test('a game project is recognised by game-records/, an engine file one folder down, or three.js pinned in an HTML file', () => {
  for (const files of [
    { 'game-records/baseline.json': {} },
    { 'game/project.godot': 'config_version=5\n' },
    { 'index.html': '<script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js" } }</script>' },
    { 'web/index.html': '<script type="module" src="https://unpkg.com/three@0.160.0/build/three.module.js"></script>' },
  ]) {
    const s = scenario(files)
    try { assert.match(s.edit('src/scene.js', '', THREE_LAYERS).context, NAMES_3, Object.keys(files)[0]) } finally { s.done() }
  }
})

test('a "no" is asked again in the same session', () => {
  const s = scenario({})
  try {
    assert.equal(s.edit('src/scene.js', '', THREE_LAYERS).stdout, '', 'not a game project yet')
    mkdirSync(join(s.cwd, 'game-records'))
    assert.match(s.edit('src/scene.js', '', THREE_LAYERS).context, NAMES_3, 'the session created the game; the earlier silence did not use up the reminder')
  } finally { s.done() }
})

test('the layer_guard option turns the reminder off', () => {
  const s = scenario()
  try {
    assert.equal(s.edit('src/scene.js', '', THREE_LAYERS, { layer_guard: 'false' }).stdout, '')
    assert.notEqual(s.edit('src/scene.js', '', THREE_LAYERS, { layer_guard: 'true' }).stdout, '')
  } finally { s.done() }
})

test('the hook survives empty or malformed input without output or failure', () => {
  const cwd = tempProject(GAME)
  try {
    for (const input of [{}, { tool_name: 'Edit' }, { tool_name: 'Write', tool_input: { file_path: 'a.js' } }, { tool_name: 'MultiEdit', tool_input: { file_path: 'a.js', edits: 'x' } }, { tool_name: 'Edit', tool_input: { file_path: 42, new_string: THREE_LAYERS } }]) {
      const r = runHook(HOOK, input, { cwd })
      assert.equal(r.status, 0, JSON.stringify(input))
      assert.equal(r.stdout, '', JSON.stringify(input))
    }
  } finally { rmSync(cwd, { recursive: true, force: true }) }
})

test('hooks.json points only at scripts that exist, and the hook library matches shared/', () => {
  const plugin = new URL('../../plugins/render-pipeline/', import.meta.url)
  const config = JSON.parse(readFileSync(new URL('hooks/hooks.json', plugin), 'utf8'))
  for (const groups of Object.values(config.hooks)) for (const g of groups) for (const h of g.hooks) {
    assert.ok(readFileSync(new URL(h.args[0].replace('${CLAUDE_PLUGIN_ROOT}/', ''), plugin), 'utf8').length > 0, h.args[0])
  }
  assert.equal(readFileSync(new URL('hooks/lib/hook-io.mjs', plugin), 'utf8'), readFileSync(new URL('../../shared/hook-io.mjs', import.meta.url), 'utf8'))
})

test('three layers are noticed in a worktree and in a clone below the start folder', { skip: !hasGit }, (t) => {
  const f = threads(t, GAME)
  const speaks = (id, started, cwd, file) => runHook(HOOK, { session_id: id, cwd, scratchpad_dir: f.pad, hook_event_name: 'PostToolUse', tool_name: 'Edit', tool_input: { file_path: file, old_string: '', new_string: THREE_LAYERS } }, { cwd: started }).stdout !== ''
  assert.equal(speaks('tree', f.main, f.tree, join(f.tree, 'src/game.js')), true)
  assert.equal(speaks('clone', f.above, f.above, join(f.game, 'src/game.js')), true)
  assert.equal(speaks('site', f.above, f.above, join(f.site, 'src/game.js')), false)
  assert.equal(speaks('clone', f.above, f.above, join(f.site, 'src/game.js')), false, 'also after an edit to the game in the same session')
})
