import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rmSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { hasGit, runHook, tempProject, threads } from '../helpers/run-hook.mjs'

const HOOK = 'plugins/hit-feel/hooks/feel-lint.mjs'
const THREE = { 'package.json': { dependencies: { three: '^0.186.0' } } }
const GODOT = { 'project.godot': 'config_version=5\n' }
const IMPORT_MAP = '<script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js" } }</script>'
const FREEZE_JS = 'export function freeze(game) {\n  game.timeScale = 0\n}\n'
const SWORD_JS = 'if (bladeBox.intersectsBox(targetBox)) target.stats.health -= 10\n'

// Each scenario gets its own project folder and its own session-state folder. The default is a game project.
// write() is a Write that creates the file; rewrite() is one that replaces the text given as before.
function scenario(files = GODOT) {
  const cwd = tempProject(files)
  const pad = tempProject()
  const call = (tool_name, tool_input, { options = {}, session_id = 's1', tool_response } = {}) =>
    runHook(HOOK, { session_id, cwd, scratchpad_dir: pad, hook_event_name: 'PostToolUse', tool_name, tool_input, tool_response }, { cwd, options })
  return {
    cwd,
    call,
    write: (file_path, content, more) => call('Write', { file_path, content }, { tool_response: { type: 'create', originalFile: null }, ...more }),
    rewrite: (file_path, before, content) => call('Write', { file_path, content }, { tool_response: { type: 'update', originalFile: before } }),
    edit: (file_path, old_string, new_string, more) => call('Edit', { file_path, old_string, new_string }, more),
    done: () => { rmSync(cwd, { recursive: true, force: true }); rmSync(pad, { recursive: true, force: true }) },
  }
}

test('a time-scale write gets the three leaks and the skill name, in every engine form', () => {
  const s = scenario()
  try {
    const cases = [
      s.edit('Assets/HitStop.cs', 'void Freeze() {}', 'void Freeze() { Time.timeScale = 0f; }'),
      s.write(join(s.cwd, 'fx/hit_stop.gd'), 'func freeze():\n\tEngine.time_scale = 0.0\n'),
      s.write('Scripts/HitStop.cs', 'Engine.TimeScale = 0.0;'),
      s.call('MultiEdit', { file_path: 'Source/Game/Finisher.cpp', edits: [{ old_string: '// slow', new_string: 'UGameplayStatics::SetGlobalTimeDilation(this, 0.25f);' }] }),
      s.edit('Source/Game/Enemy.cpp', 'Mesh->Stop();', 'CustomTimeDilation = 0.1f;'),
    ]
    for (const r of cases) {
      assert.equal(r.status, 0)
      assert.equal(r.json.hookSpecificOutput.hookEventName, 'PostToolUse')
      assert.match(r.context, /real \(unscaled\) time/)
      assert.match(r.context, /restart and scene change/)
      assert.match(r.context, /overlap/)
      assert.match(r.context, /hit-feel:hitstop-and-time/)
    }
    assert.match(cases[0].context, /\(Time\.timeScale =\) in HitStop\.cs/)
  } finally { s.done() }
})

test('both rules speak in a Godot project and in a three.js project pinned in an import map', () => {
  const godot = scenario(GODOT)
  const page = scenario({ 'index.html': IMPORT_MAP })
  try {
    assert.match(godot.write('fx/hit_stop.gd', 'func freeze():\n\tEngine.time_scale = 0.0\n').context, /Three leaks/)
    assert.match(godot.write('weapons/sword.gd', 'for body in get_overlapping_bodies():\n\tbody.take_damage(10)\n').context, /once per swing/)
    assert.match(page.write('time.js', FREEZE_JS).context, /\(game\.timeScale =\) in time\.js/)
    assert.match(page.write('combat.js', SWORD_JS).context, /once per swing/)
  } finally { for (const s of [godot, page]) s.done() }
})

test('both rules are silent outside a game project, for every file type', () => {
  const other = scenario({ 'package.json': { dependencies: { react: '^19.0.0' } } })
  const empty = scenario({})
  try {
    for (const s of [other, empty]) {
      assert.equal(s.write('src/time.js', FREEZE_JS).stdout, '', 'time scale, JavaScript')
      assert.equal(s.write('src/map.ts', 'if (view.intersectsBox(tile.bounds)) visible.push(tile)\nserviceHealth = await ping()\n').stdout, '', 'overlap, TypeScript')
      assert.equal(s.write('Assets/HitStop.cs', 'Time.timeScale = 0f;').stdout, '', 'time scale, C#')
      assert.equal(s.write('fx/hit_stop.gd', 'Engine.time_scale = 0.0\n').stdout, '', 'time scale, GDScript')
      assert.equal(s.write('Assets/Sword.cs', 'void OnTriggerStay(Collider o) { o.GetComponent<Enemy>().hp -= 10; }').stdout, '', 'overlap, C#')
      assert.equal(s.write('Source/Game/Enemy.cpp', 'CustomTimeDilation = 0.1f;').stdout, '', 'time scale, C++')
    }
  } finally { for (const s of [other, empty]) s.done() }
})

test('a game is found in the root or one folder below, and asked for each edit', () => {
  const three = scenario(THREE)
  const nested = scenario({ 'web/package.json': { devDependencies: { phaser: '^4.0.0' } } })
  const below = scenario({ 'game/index.html': IMPORT_MAP })
  const unity = scenario({ 'ProjectSettings/ProjectVersion.txt': 'm_EditorVersion: 6000.0.1f1\n' })
  const records = scenario({ 'game-records/baseline.json': { seed: 42 } })
  const deep = scenario({ 'old/demos/package.json': { dependencies: { three: '^0.150.0' } }, 'old/demos/web/index.html': IMPORT_MAP })
  const fresh = scenario({})
  try {
    assert.match(three.write('src/time.js', FREEZE_JS).context, /hit-feel:hitstop-and-time/)
    assert.match(nested.write('web/src/time.ts', FREEZE_JS).context, /Three leaks/, 'a game library one folder below the root')
    assert.match(below.write('game/main.js', FREEZE_JS).context, /Three leaks/, 'an import map one folder below the root')
    assert.match(unity.write('Assets/HitStop.cs', 'Time.timeScale = 0f;').context, /Three leaks/)
    assert.match(records.write('time.mjs', FREEZE_JS).context, /Three leaks/, 'the records folder')
    assert.equal(deep.write('old/demos/web/main.js', FREEZE_JS).stdout, '', 'two folders below is an old demo, not this project')

    assert.equal(fresh.write('main.js', FREEZE_JS).stdout, '', 'no game yet')
    writeFileSync(join(fresh.cwd, 'index.html'), IMPORT_MAP)
    assert.match(fresh.write('main.js', FREEZE_JS).context, /Three leaks/, 'the no was not remembered: the session created the game')
    assert.match(fresh.write('combat.js', SWORD_JS).context, /once per swing/)
  } finally { for (const s of [three, nested, below, unity, records, deep, fresh]) s.done() }
})

test('in JavaScript only the clock the game runs on counts, not the speed of one animation', () => {
  const s = scenario(THREE)
  try {
    const clocks = ['this.time.timeScale = 0.25', 'app.timeScale = 0', 'this.physics.world.timeScale *= 2', 'gameClock.timeScale = 0']
    clocks.forEach((line, i) => {
      const r = s.write(`src/clock${i}.ts`, `${line}\n`)
      assert.match(r.context, /Three leaks/, line)
      assert.match(r.context, /one animation, tween or sprite .* say so and leave it/, 'the note has a way out')
    })
    const speeds = ['walk.timeScale = speed / WALK_SPEED', 'this.actions.run.timeScale = 1.4', 'mixer.timeScale = 0.5', 'this.sprite.anims.timeScale = 2', 'tween.timeScale = 0.5']
    speeds.forEach((line, i) => assert.equal(s.write(`src/anim${i}.js`, `${line}\n`).stdout, '', line))
  } finally { s.done() }
})

test('damage next to a per-frame overlap check gets the once-per-swing rule', () => {
  const s = scenario()
  try {
    const cases = [
      s.write('Assets/Sword.cs', 'void OnTriggerStay(Collider other) {\n  other.GetComponent<Enemy>().hp -= 10;\n}\n'),
      s.write('Assets/Spikes.cs', 'void OnCollisionStay2D(Collision2D c) { c.gameObject.GetComponent<Health>().TakeDamage(1); }'),
      s.write('weapons/sword.gd', 'func _physics_process(_d):\n\tfor body in get_overlapping_bodies():\n\t\tbody.take_damage(10)\n'),
      s.write('weapons/axe.gd', 'for area in get_overlapping_areas():\n\tarea.owner.health -= damage\n'),
      s.write('src/combat.js', SWORD_JS),
      s.write('src/orb.ts', 'if (orb.intersectsSphere(enemy.bounds)) enemy.hp = enemy.hp - 5\n'),
    ]
    for (const r of cases) {
      assert.equal(r.json?.hookSpecificOutput.hookEventName, 'PostToolUse')
      assert.match(r.context, /once per swing/)
      assert.match(r.context, /per-attack set of targets already hit/)
      assert.match(r.context, /hit-feel:hit-event-contract/)
    }
    assert.match(cases[0].context, /OnTriggerStay\) in Sword\.cs/)
  } finally { s.done() }
})

test('one edit that breaks both rules gets both reminders in one message', () => {
  const s = scenario()
  try {
    const r = s.write('Assets/Sword.cs', 'void OnTriggerStay(Collider o) { o.GetComponent<Enemy>().health -= 10; Time.timeScale = 0f; }')
    assert.match(r.context, /hit-feel:hitstop-and-time/)
    assert.match(r.context, /hit-feel:hit-event-contract/)
  } finally { s.done() }
})

test('each rule is mentioned once per file per session', () => {
  const s = scenario()
  try {
    const freeze = (file, more) => s.write(file, 'Time.timeScale = 0f;', more)
    assert.notEqual(freeze('Assets/A.cs').stdout, '')
    assert.equal(freeze('Assets/A.cs').stdout, '', 'same rule, same file')
    assert.equal(freeze(join(s.cwd, 'Assets/A.cs')).stdout, '', 'same file given as an absolute path')
    assert.notEqual(freeze('Assets/B.cs').stdout, '', 'another file')
    assert.notEqual(freeze('Assets/A.cs', { session_id: 's2' }).stdout, '', 'another session')
    const other = s.write('Assets/A.cs', 'void OnTriggerStay(Collider o) { hp -= 1; Time.timeScale = 0f; }')
    assert.match(other.context, /hit-event-contract/, 'the other rule is still new for this file')
    assert.doesNotMatch(other.context, /hitstop-and-time/)
  } finally { s.done() }
})

test('only the text an edit adds is judged', () => {
  const s = scenario()
  try {
    const silent = (r, why) => assert.equal(r.stdout, '', why)
    silent(s.edit('A.cs', '  Time.timeScale = 0f;', '    Time.timeScale = 0f;\n    Debug.Log("frozen");'), 'the write was already there, only re-indented')
    silent(s.edit('B.cs', 'void OnTriggerStay(Collider o) {\n  hp -= 1;\n}', 'void OnTriggerStay(Collider o) {\n  hp -= 1;\n  Debug.Log(o.name);\n}'), 'damage in the stay callback was already there')
    silent(s.write('C.cs', 'if (Time.timeScale == 0f) return;\nfloat s = Time.timeScale;\nvar next = t => t.timeScale;'), 'comparisons and reads')
    silent(s.write('D.cs', 'void OnTriggerEnter(Collider o) { if (hitThisSwing.Add(o)) o.GetComponent<Enemy>().hp -= 10; }'), 'damage on enter, once')
    silent(s.write('E.cs', 'void OnTriggerStay(Collider o) { if (hp <= 0 || health == 0) Glow(o); }'), 'an overlap check that only reads health')
    silent(s.write('F.gd', 'var bodies = get_overlapping_bodies()\nprint(bodies.size())\n'), 'an overlap query with no damage')
    silent(s.write('H.js', '// later: game.timeScale = 0 during hit stop\n'), 'a comment writes nothing')
    silent(s.write('H.gd', '# Engine.time_scale = 0.0 froze the tween as well\n\t// Time.timeScale = 0f;\n'), 'comment lines in GDScript and C-like code')
    assert.match(s.edit('G.cs', 'Time.timeScale = 1f;', 'Time.timeScale = 0f;').context, /Three leaks/, 'a changed line is added text')
  } finally { s.done() }
})

test('a Write is judged on what it adds to the text it replaced, and not at all when that text is unknown', () => {
  const s = scenario()
  try {
    const before = 'void Resume() {\n  Time.timeScale = 1f;\n}\n'
    assert.equal(s.rewrite('Pause.cs', before, `// pause menu\n${before}`).stdout, '', 'the time-scale line was already in the file')
    assert.match(s.rewrite('Pause.cs', before, `${before}void Freeze() {\n  Time.timeScale = 0f;\n}\n`).context, /Three leaks/, 'a rewrite that adds a time-scale line')
    assert.equal(s.call('Write', { file_path: 'Slow.cs', content: 'Time.timeScale = 0f;' }).stdout, '', 'no tool result: the text before is unknown')
    assert.equal(s.call('Write', { file_path: 'Slow.cs', content: 'Time.timeScale = 0f;' }, { tool_response: 'ok' }).stdout, '', 'a tool result with no original text')
    assert.match(s.write('Slow.cs', 'Time.timeScale = 0f;').context, /Three leaks/, 'a created file adds all of its text')
  } finally { s.done() }
})

test('the hook is silent for other files, when turned off, and on empty or malformed input', () => {
  const s = scenario(THREE)
  try {
    assert.equal(s.write('docs/combat.md', 'Time.timeScale = 0f;\nvoid OnTriggerStay() { hp -= 1; }').stdout, '', 'documentation is not game source')
    assert.equal(s.write('src/player.js', 'player.speed = 4\n').stdout, '', 'unrelated edit')
    assert.equal(s.write('Assets/A.cs', 'Time.timeScale = 0f;', { options: { feel_lint: 'false' } }).stdout, '', 'turned off')
    assert.equal(s.call('Bash', { command: 'echo "Time.timeScale = 0"' }).stdout, '', 'no file edit')
    assert.equal(s.call('MultiEdit', { file_path: 'Assets/A.cs', edits: 'not-a-list' }).stdout, '', 'malformed edits')
    const empty = runHook(HOOK, {}, { cwd: s.cwd })
    assert.equal(empty.status, 0)
    assert.equal(empty.stdout, '')
  } finally { s.done() }
})

test('hooks.json points only at scripts that exist, and the hook library matches the shared copy', () => {
  const plugin = new URL('../../plugins/hit-feel/', import.meta.url)
  const config = JSON.parse(readFileSync(new URL('hooks/hooks.json', plugin), 'utf8'))
  for (const groups of Object.values(config.hooks)) for (const g of groups) for (const h of g.hooks) {
    const script = h.args[0].replace('${CLAUDE_PLUGIN_ROOT}/', '')
    assert.ok(readFileSync(new URL(script, plugin), 'utf8').length > 0, script)
  }
  assert.equal(readFileSync(new URL('hooks/lib/hook-io.mjs', plugin), 'utf8'), readFileSync(new URL('../../shared/hook-io.mjs', import.meta.url), 'utf8'))
})

test('a time-scale write is noticed in a worktree and in a clone below the start folder', { skip: !hasGit }, (t) => {
  const f = threads(t, GODOT)
  const speaks = (id, started, cwd, file) => runHook(HOOK, { session_id: id, cwd, scratchpad_dir: f.pad, hook_event_name: 'PostToolUse', tool_name: 'Edit', tool_input: { file_path: file, old_string: '', new_string: FREEZE_JS } }, { cwd: started }).stdout !== ''
  assert.equal(speaks('tree', f.main, f.tree, join(f.tree, 'src/game.js')), true)
  assert.equal(speaks('clone', f.above, f.above, join(f.game, 'src/game.js')), true)
  assert.equal(speaks('site', f.above, f.above, join(f.site, 'src/game.js')), false)
  assert.equal(speaks('clone', f.above, f.above, join(f.site, 'src/game.js')), false, 'also after an edit to the game in the same session')
})
