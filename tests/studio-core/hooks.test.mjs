import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { hasGit, runHook, tempProject, threads } from '../helpers/run-hook.mjs'

const H = (name) => `plugins/studio-core/hooks/${name}.mjs`
const GODOT = { 'project.godot': 'config_version=5\nconfig/features=PackedStringArray("4.3", "Forward Plus")\n' }
const THREE = { 'package.json': { dependencies: { three: '^0.186.0', lodash: '^4.0.0' } } }

// Each scenario gets its own project folder and its own session-state folder.
function scenario(files) {
  const cwd = tempProject(files)
  const pad = tempProject()
  const base = { session_id: 's1', cwd, scratchpad_dir: pad }
  const hook = (name, extra = {}, options = {}) => runHook(H(name), { ...base, ...extra }, { cwd, options })
  return { cwd, hook, done: () => { rmSync(cwd, { recursive: true, force: true }); rmSync(pad, { recursive: true, force: true }) } }
}

test('session start is silent outside a game project', () => {
  const s = scenario({ 'README.md': 'a web service' })
  try {
    const r = s.hook('session-start', { hook_event_name: 'SessionStart', source: 'startup' })
    assert.equal(r.status, 0)
    assert.equal(r.stdout, '')
  } finally { s.done() }
})

test('session start reports engine, version and the missing baseline', () => {
  const s = scenario(GODOT)
  try {
    const r = s.hook('session-start', { hook_event_name: 'SessionStart' })
    assert.equal(r.json.hookSpecificOutput.hookEventName, 'SessionStart')
    assert.match(r.context, /^claude-game-workshop: /)
    assert.match(r.context, /godot 4\.3/)
    assert.match(r.context, /No fixed test baseline/)
    assert.match(r.context, /not, on its own, a reason to upgrade/)
  } finally { s.done() }
})

test('session start mentions an existing baseline, and a records folder alone marks a game project', () => {
  const s = scenario({ 'game-records/baseline.json': { seed: 42 } })
  try { assert.match(s.hook('session-start').context, /A fixed test baseline exists at game-records\/baseline\.json/) } finally { s.done() }
})

test('a wish in everyday words in a game project gets the pointer, in Turkish and English', () => {
  const s = scenario(GODOT)
  try {
    for (const prompt of [
      'arabayı daha gerçekçi yap', 'vuruşu epik yap', 'make the forest look better', 'make it more realistic',
      'animasyonlar daha iyi olsun, daha iyi grafikler, yansımalar, daha iyi kaplamalar, daha iyi npc, daha iyi yapay zeka',
      'oyun biraz daha hızlı olmalı, animasyonlar gelişmeli, yapay zeka gelişmeli, menü toparlanmalı',
      'oyun daha güzel gözüksün', 'düşmanlar çok aptal', 'grafikler kötü', 'daha iyi yapay zekâ istiyorum', 'npc ler daha canlı olsun',
      'make the graphics better, better animations, better NPCs, better AI', 'it feels cheap', 'the enemies are dumb', 'improve the game', 'I want better reflections and textures',
      // As people type: no Turkish letters, capitals, decomposed text, plain complaints, and a first sentence about themselves.
      'dusmanlar cok aptal', 'daha gercekci olsun', 'GRAFİKLER KÖTÜ', 'YAPAY ZEKA DAHA İYİ OLSUN', 'menüyü güzelleştir'.normalize('NFD'), 'kontroller çok kötü', 'oyunu geliştir',
      'kod bilmiyorum ama grafikler daha iyi olsun', 'oyunu test ettim, grafikler çok kötü', 'I tested the game and the enemies are dumb', 'the graphics suck', 'the controls feel clunky',
    ]) {
      const r = s.hook('vague-prompt', { hook_event_name: 'UserPromptSubmit', prompt })
      assert.equal(r.json?.hookSpecificOutput.hookEventName, 'UserPromptSubmit', prompt)
      assert.match(r.context, /^claude-game-workshop: a wish for something better in everyday words/, prompt)
      assert.match(r.context, /studio-core:make-it-better/, prompt)
      assert.match(r.context, /named techniques/, prompt)
    }
  } finally { s.done() }
})

test('the nudge stays quiet when it has nothing to add', () => {
  const game = scenario(GODOT)
  const other = scenario({ 'README.md': 'x' })
  try {
    const ask = (s, prompt, options) => s.hook('vague-prompt', { prompt }, options).stdout
    assert.equal(ask(game, 'gerçekçi olsun: PBR malzeme ve shadow map ekle'), '', 'two techniques are already named')
    assert.equal(ask(game, 'add a 60 ms hit stop to the sword'), '', 'no vague word')
    for (const prompt of [
      'improve the error handling of the level loader', 'düşman sınıfının kodunu daha iyi hale getirme, sadece testleri çalıştır', 'which is better for the menu, one scene or two?',
      'animasyonlar daha iyi oldu, devam', 'grafikler çok daha iyi görünüyor', 'the menu looks better now', 'the lighting is better, thanks', 'menüye ses ayarı ekle', 'add an enemy that patrols',
      'enemies should use a behavior tree and a navmesh, that is better', 'commit this and push', 'bu daha iyi bir isim mi?',
      'hangi oyun motoru daha iyi?', 'oyun geliştirmeye yeni başladım, nereden başlamalıyım?', 'use better-sqlite3 to store the levels', 'kötü karakter 3. bölümde çıksın', 'improve the code of the enemy spawner',
      'the enemies are much smarter now, thanks', 'menü şimdi çok daha iyi', 'the old menu was better, revert it', 'şu düşmanı sil', 'a cheap trick is enough for the reflections', 'is there a better way to load the textures?',
      'Order: enemy\nFlow: fix. Size: quick.\nThe user said: "the enemies are dumb"\nYours: src/ai/',
    ]) assert.equal(ask(game, prompt), '', prompt)
    assert.equal(ask(game, 'epikriz raporu ekranı ekle'), '', '"epik" inside another word')
    assert.equal(ask(game, 'make it realistic ' + 'x'.repeat(700)), '', 'long pasted brief')
    assert.equal(ask(game, 'make it realistic', { prompt_coach: 'false' }), '', 'turned off')
    assert.equal(ask(other, 'make the landing page look better'), '', 'not a game project')
  } finally { game.done(); other.done() }
})

test('version guard asks before a library version edit and ignores unrelated edits', () => {
  const s = scenario(THREE)
  try {
    const edit = (old_string, new_string) => s.hook('version-guard', { tool_name: 'Edit', tool_input: { file_path: join(s.cwd, 'package.json'), old_string, new_string } })
    const r = edit('"three": "^0.186.0"', '"three": "^0.188.0"')
    assert.equal(r.json.hookSpecificOutput.permissionDecision, 'ask')
    assert.match(r.json.hookSpecificOutput.permissionDecisionReason, /three: \^0\.186\.0 -> \^0\.188\.0/)
    assert.equal(edit('"lodash": "^4.0.0"', '"lodash": "^5.0.0"').stdout, '')
    assert.equal(edit('"three": "^0.186.0"', '"three": "^0.186.0",\n    "howler": "^2.2.4"').stdout, '', 'adding another dependency next to it')
  } finally { s.done() }
})

test('version guard covers Write, MultiEdit, Unreal, Unity, Godot and Bevy files', () => {
  const s = scenario({ ...THREE, 'Game.uproject': { EngineAssociation: '5.7' }, 'Cargo.toml': '[dependencies]\nbevy = "0.15"\n' })
  try {
    const decision = (tool_name, tool_input) => s.hook('version-guard', { tool_name, tool_input }).json?.hookSpecificOutput
    assert.match(decision('Write', { file_path: 'package.json', content: '{"dependencies":{"three":"^0.188.0"}}' }).permissionDecisionReason, /three/)
    assert.equal(decision('Write', { file_path: 'package.json', content: '{"dependencies":{"three":"^0.186.0"}}' }), undefined, 'same version rewritten')
    assert.equal(decision('Write', { file_path: 'new/package.json', content: '{"dependencies":{"three":"^0.188.0"}}' }), undefined, 'a new file has no baseline')
    assert.match(decision('MultiEdit', { file_path: 'Game.uproject', edits: [{ old_string: '"EngineAssociation": "5.7"', new_string: '"EngineAssociation": "5.9"' }] }).permissionDecisionReason, /5\.7 -> 5\.9/)
    assert.match(decision('Edit', { file_path: 'ProjectSettings/ProjectVersion.txt', old_string: 'm_EditorVersion: 6000.0.23f1', new_string: 'm_EditorVersion: 6000.1.0f1' }).permissionDecisionReason, /Unity editor/)
    assert.match(decision('Edit', { file_path: 'project.godot', old_string: 'config/features=PackedStringArray("4.3")', new_string: 'config/features=PackedStringArray("4.4")' }).permissionDecisionReason, /Godot version: 4\.3 -> 4\.4/)
    assert.match(decision('Edit', { file_path: 'Cargo.toml', old_string: 'bevy = "0.15"', new_string: 'bevy = "0.16"' }).permissionDecisionReason, /bevy: 0\.15 -> 0\.16/)
  } finally { s.done() }
})

test('version guard reads package-manager commands', () => {
  const s = scenario(THREE)
  try {
    const bash = (command, options) => s.hook('version-guard', { tool_name: 'Bash', tool_input: { command } }, options)
    for (const command of ['npm install three@latest', 'pnpm up three', 'cd web && yarn upgrade three', 'bun add three@0.188.0 howler']) {
      assert.equal(bash(command).json?.hookSpecificOutput.permissionDecision, 'ask', command)
    }
    for (const command of ['npm install', 'npm install lodash@5', 'npm install three', 'npm test', 'npm install phaser@4', 'npm install three-stdlib@latest']) {
      assert.equal(bash(command).stdout, '', command)
    }
    const warned = bash('npm update three', { version_guard: 'warn' }).json.hookSpecificOutput
    assert.equal(warned.permissionDecision, undefined)
    assert.match(warned.additionalContext, /^claude-game-workshop: Engine version change/)
    assert.equal(bash('npm update three', { version_guard: 'deny' }).json.hookSpecificOutput.permissionDecision, 'deny')
    assert.equal(bash('npm update three', { version_guard: 'off' }).stdout, '')
  } finally { s.done() }
})

test('after game edits, stopping without a verification report is blocked once', () => {
  const s = scenario(GODOT)
  try {
    s.hook('session-start')
    assert.equal(s.hook('track-work', { tool_name: 'Edit', tool_input: { file_path: join(s.cwd, 'player/sword.gd') } }).stdout, '')
    s.hook('track-work', { tool_name: 'Bash', tool_input: { command: 'godot --headless -s addons/gut/gut_cmdln.gd' } })
    const blocked = s.hook('evidence-gate', { hook_event_name: 'Stop', stop_hook_active: false, last_assistant_message: 'Done, the sword now feels great.' })
    assert.equal(blocked.json.decision, 'block')
    assert.match(blocked.json.reason, /sword\.gd/)
    assert.match(blocked.json.reason, /gut_cmdln/)
    assert.match(blocked.json.reason, /Never describe a check that was not run as passed/)
    assert.equal(s.hook('evidence-gate', { last_assistant_message: 'Done.' }).stdout, '', 'the same batch of edits is not gated twice')
  } finally { s.done() }
})

test('the gate lets a real report through, in English or Turkish, and respects its off switches', () => {
  for (const [message, extra, options] of [
    ['Changed sword.gd. I ran the GUT suite (12 passed). I could not measure frame time on the target device.', {}, {}],
    ['sword.gd dosyasını değiştirdim. Testleri çalıştırdım, hepsi geçti. Hedef cihazda kare süresini ölçemedim.', {}, {}],
    ['Done.', { stop_hook_active: true }, {}],
    ['Done.', {}, { evidence_gate: 'false' }],
  ]) {
    const s = scenario(GODOT)
    try {
      s.hook('track-work', { tool_name: 'Write', tool_input: { file_path: 'player/sword.gd' } })
      assert.equal(s.hook('evidence-gate', { last_assistant_message: message, ...extra }, options).stdout, '', message)
    } finally { s.done() }
  }
})

test('nothing is tracked or gated outside a game project, or for non-source files', () => {
  const other = scenario({ 'README.md': 'x' })
  const game = scenario(GODOT)
  try {
    other.hook('track-work', { tool_name: 'Edit', tool_input: { file_path: 'src/app.ts' } })
    assert.equal(other.hook('evidence-gate', { last_assistant_message: 'Done.' }).stdout, '')
    game.hook('track-work', { tool_name: 'Edit', tool_input: { file_path: 'docs/notes.md' } })
    assert.equal(game.hook('evidence-gate', { last_assistant_message: 'Done.' }).stdout, '')
    game.hook('track-work', { tool_name: 'Edit', tool_input: { file_path: 'a.gd' } })
    assert.match(game.hook('evidence-gate', { last_assistant_message: 'Done.' }).json.reason, /No test, playtest or measurement command was seen/)
  } finally { other.done(); game.done() }
})

test('hooks survive empty or malformed input without output or failure', () => {
  for (const name of ['session-start', 'vague-prompt', 'version-guard', 'track-work', 'evidence-gate']) {
    const cwd = tempProject()
    const pad = tempProject()
    try {
      const r = runHook(H(name), { scratchpad_dir: pad }, { cwd })
      assert.equal(r.status, 0, name)
      assert.equal(r.stdout, '', name)
    } finally { rmSync(cwd, { recursive: true, force: true }); rmSync(pad, { recursive: true, force: true }) }
  }
})

test('hooks.json points only at scripts that exist', () => {
  const config = JSON.parse(readFileSync(new URL('../../plugins/studio-core/hooks/hooks.json', import.meta.url), 'utf8'))
  for (const groups of Object.values(config.hooks)) for (const g of groups) for (const h of g.hooks) {
    const script = h.args[0].replace('${CLAUDE_PLUGIN_ROOT}', new URL('../../plugins/studio-core', import.meta.url).pathname)
    assert.ok(readFileSync(decodeURIComponent(script), 'utf8').length > 0, script)
  }
})

test('session start says where the session runs only when that changes the work', () => {
  const at = (env) => { const s = scenario(GODOT); try { return runHook(H('session-start'), { session_id: 's1', cwd: s.cwd, scratchpad_dir: s.cwd }, { cwd: s.cwd, env }).context } finally { s.done() } }
  assert.match(at({}), /load studio-core:gamedev-method first, unless the message is a work order/)
  assert.doesNotMatch(at({}), /This session runs/)
  assert.match(at({ CLAUDE_CODE_REMOTE: 'true' }), /runs in the cloud\. No game editor.*commit and push it.*studio-core:where-work-runs/)
  assert.match(at({ CLAUDE_CODE_BRIDGE_SESSION_ID: 'session_1' }), /Remote Control is on for this session.*If this is a thread of a project.*studio-core:where-work-runs/)
  const web = scenario({ 'README.md': 'a web service' })
  try { assert.equal(runHook(H('session-start'), { cwd: web.cwd }, { cwd: web.cwd, env: { CLAUDE_CODE_REMOTE: 'true' } }).stdout, '', 'silent outside a game project in the cloud too') } finally { web.done() }
})

test('a session above several clones hears of each game and of no other folder', { skip: !hasGit }, (t) => {
  const f = threads(t, { ...GODOT, 'game-records/baseline.json': '{}' })
  const start = (cwd) => runHook(H('session-start'), { session_id: 's1', cwd, scratchpad_dir: f.pad }, { cwd: f.above }).context
  assert.match(start(f.above), /In game\/, and with paths from there:\n- godot 4\.3[\s\S]*A fixed test baseline exists/)
  assert.doesNotMatch(start(f.above), /site/)
  assert.doesNotMatch(start(f.game), /In game\//, 'Claude is in it already')
  f.write(f.site, THREE)
  assert.match(start(f.above), /In game\/[^\n]*\n- godot 4\.3[\s\S]*In site\/[^\n]*\n- three/)
})

test('an edit counts for the report in a worktree and in a clone, and not in another repository', { skip: !hasGit }, (t) => {
  const f = threads(t, { ...GODOT, 'player.gd': 'x' })
  const asks = (id, started, cwd, file) => {
    const base = { session_id: id, cwd, scratchpad_dir: f.pad }
    runHook(H('track-work'), { ...base, tool_name: 'Edit', tool_input: { file_path: file } }, { cwd: started })
    return runHook(H('evidence-gate'), { ...base, last_assistant_message: 'Done.' }, { cwd: started }).json?.decision === 'block'
  }
  assert.equal(asks('tree', f.main, f.tree, join(f.tree, 'player.gd')), true)
  assert.equal(asks('clone', f.above, f.above, join(f.game, 'player.gd')), true)
  assert.equal(asks('other', f.main, f.main, join(f.site, 'main.js')), false)
  assert.equal(asks('beside', f.above, f.above, join(f.site, 'server.js')), false, 'the web service beside the game')
})
