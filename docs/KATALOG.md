# Katalog

Bu dosyayı `scripts/catalog.mjs` betiği üretir. Elle düzenleme. İçeriği değiştirmek için kaynak dosyayı düzelt, sonra `npm run catalog` komutunu çalıştır.

## Özet

| Eklenti | Skill | Ajan | Hook | Ayar |
| --- | --- | --- | --- | --- |
| [`studio-core`](#studio-core) | 14 | 2 | 5 | 3 |
| [`render-pipeline`](#render-pipeline) | 10 | 2 | 1 | 1 |
| [`hit-feel`](#hit-feel) | 8 | 2 | 1 | 1 |
| [`game-audio`](#game-audio) | 7 | 1 | 0 | 0 |
| [`asset-pipeline`](#asset-pipeline) | 6 | 1 | 2 | 1 |
| [`perf-budget`](#perf-budget) | 5 | 1 | 1 | 0 |
| [`browser-game`](#browser-game) | 6 | 1 | 0 | 0 |
| [`godot-bridge`](#godot-bridge) | 3 | 0 | 0 | 2 |
| [`unreal-bridge`](#unreal-bridge) | 3 | 0 | 0 | 2 |
| [`blender-bridge`](#blender-bridge) | 4 | 0 | 0 | 0 |
| [`gen-media`](#gen-media) | 3 | 0 | 0 | 0 |
| [`atolye`](#atolye) | 0 | 0 | 0 | 0 |
| [`atolye-full`](#atolye-full) | 0 | 0 | 0 | 0 |

## studio-core

The working method for making games with Claude: start from the player's problem, name two or three techniques, change one thing at a time against a fixed frame, and report what was actually verified. Reads engine and version from project files and guards them.

Kurulum: `/plugin install studio-core --marketplace UmutKDev/oyun-atolyesi`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `studio-core:audit-game` | Eylem (kullanıcı başlatır) | Audits a game project read-only against seven contracts of this marketplace and prints findings with file, line and a mark: confirmed, likely or needs a run. |
| `studio-core:baseline` | Eylem (kullanıcı başlatır) | Records the fixed test conditions of a game project from its files and the user's answers, never a guessed value. |
| `studio-core:claim-check` | Bilgi | Reads a claim about a tool, repository, model or video with its scope: who stated it, on which hardware or version, and what was shown as opposed to said. |
| `studio-core:doctor` | Eylem (kullanıcı başlatır) | Reports what this marketplace can use in the session: Node, engine and version, atolye/ records, reachable skills and editor tools, ffmpeg and git. |
| `studio-core:engine-version-check` | Bilgi | Reads the engine and its installed version from the project's own files and reports a difference from versions named elsewhere without acting on it. |
| `studio-core:fix-one-thing` | Eylem (kullanıcı başlatır) | Finds the most visible player problem in a game, applies the smallest fix and compares the same scene before and after. |
| `studio-core:gamedev-method` | Bilgi | Sets the working method for a game task: start from the player's problem and the project's files, name two or three techniques, change one thing at a time, report what was run. |
| `studio-core:one-variable-iteration` | Bilgi | Fixes the test conditions of a game change and runs the change loop one variable at a time, with one record per change under atolye/. |
| `studio-core:playable-slice` | Bilgi | Reduces a game idea to the smallest loop that can be played from start to retry: one action, one goal, one fail condition and a fast restart, with controls and camera before any effect. |
| `studio-core:skill-routing` | Bilgi | Chooses the smallest set of skills for a game task from this marketplace and the linked gamedev and threejs-skills catalogs, and separates skills reachable in this session from ones only recommended. |
| `studio-core:studio-roles` | Bilgi | Weighs whether a task needs roles from the Claude Code Game Studios template and, if it does, gives the user the upstream setup commands to run, with what each overwrites. |
| `studio-core:symptom-triage` | Bilgi | Maps a symptom the player meets to the first thing to try, the sign that it worked and the skill that owns the next step. |
| `studio-core:technique-vocabulary` | Bilgi | Turns a general wish such as "make it realistic" into two or three named techniques, each with what the player notices, how to apply it and how to test it. |
| `studio-core:verification-report` | Bilgi | Writes the closing report of a game change in three parts: files changed, checks actually run with what they showed, and what could not be run or measured. |

### Ajanlar

| Ajan | Ne için? |
| --- | --- |
| `studio-core:evidence-auditor` | Read-only audit of a report about a game change: checks each claim against what was really run and returns confirmed, unsupported or contradicted. |
| `studio-core:triage-lead` | Read-only triage of a game project: returns the most visible player problem, two or three techniques with their checks and at most one question. |

İş akışları: `studio-core:deep-audit`

### Hook'lar

| Olay | Eşleştirici | Betik |
| --- | --- | --- |
| `SessionStart` | tümü | `hooks/session-start.mjs` |
| `UserPromptSubmit` | tümü | `hooks/vague-prompt.mjs` |
| `PreToolUse` | `Edit\|Write\|MultiEdit\|Bash` | `hooks/version-guard.mjs` |
| `PostToolUse` | `Edit\|Write\|MultiEdit\|NotebookEdit\|Bash` | `hooks/track-work.mjs` |
| `Stop` | tümü | `hooks/evidence-gate.mjs` |

### Ayarlar

| Ayar | Başlık | Varsayılan |
| --- | --- | --- |
| `prompt_coach` | Vague-request coach | `true` |
| `version_guard` | Engine version guard | `ask` |
| `evidence_gate` | Verification report check | `true` |

## render-pipeline

Builds a game's look one visual layer at a time, from blockout to finishing, and checks each layer against the same fixed frame before the next is added. Covers surface detail, light and grounding, atmosphere, procedural worlds, particles and water, finishing effects and sprite stacking.

Kurulum: `/plugin install render-pipeline --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `render-pipeline:add-layer` | Eylem (kullanıcı başlatır) | Adds one visual layer against atolye/baseline.json, captures the frame before and after into atolye/frames/, keeps or reverts the layer, and appends the entry to atolye/iterations.md. |
| `render-pipeline:atmosphere-depth` | Bilgi | Adds depth with air (scattering, haze, fog, volumetric clouds, god rays) and tests after each layer that the route still reads. |
| `render-pipeline:finishing-pass` | Bilgi | Applies bloom, colour grading, anamorphic streaks and radial blur last, one at a time, and keeps each only if the road edge and the target stay visible. |
| `render-pipeline:grounding-check` | Eylem (kullanıcı başlatır) | Diagnoses one floating object in order (contact, directional shadow, contact darkening) and reports the first step that fails. |
| `render-pipeline:light-and-grounding` | Bilgi | Fixes objects that seem to float, in a fixed order (contact, directional shadow, contact darkening), and sets environment light. |
| `render-pipeline:particles-and-water` | Bilgi | Sets particle direction and lifetime so smoke, mud and sparks read as what they are, and weighs screen-space reflections, a wave spectrum and ray-marched vapour by their limits. |
| `render-pipeline:procedural-worlds` | Bilgi | Fills a world by rule: noise as a placement mask, ridged terrain, foliage by slope and density, a rule-built city, and a fixed seed so runs repeat. |
| `render-pipeline:sprite-stacking` | Bilgi | Draws a pixel-art object as a stack of horizontal slices so it reads as a solid volume while it rotates, without a 3D model. |
| `render-pipeline:staged-scene-build` | Bilgi | Builds a 3D scene in six stages, from blockout to finishing, one change per step, each checked against the same frame. |
| `render-pipeline:surface-detail` | Bilgi | Chooses between displacement, a normal map and a collision change for surface relief, and sets metalness and roughness so wet ground does not read as metal. |

### Ajanlar

| Ajan | Ne için? |
| --- | --- |
| `render-pipeline:frame-reviewer` | Judges a before and after screenshot pair for readability only (road edge, target silhouette, grounding, depth cue) and says which frame it could not see. |
| `render-pipeline:technical-artist` | Implements exactly one visual layer (a shadow map, fog, a normal map, bloom) behind a switch and stops for the frame check. |

### Hook'lar

| Olay | Eşleştirici | Betik |
| --- | --- | --- |
| `PostToolUse` | `Edit\|Write\|MultiEdit` | `hooks/one-layer-guard.mjs` |

### Ayarlar

| Ayar | Başlık | Varsayılan |
| --- | --- | --- |
| `layer_guard` | One-layer guard | `true` |

## hit-feel

Makes a hit read: one swing deals damage once, and damage, contact sound, sparks and the reaction pose all come from one hit event. Adds impact layers one at a time, keeps hit stop and slow motion from leaking, and keeps the next command through a freeze, each with a test.

Kurulum: `/plugin install hit-feel --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `hit-feel:add-juice` | Eylem (kullanıcı başlatır) | Adds exactly one impact layer to a hit that already obeys the hit contract, with the same checks before and after. |
| `hit-feel:finisher-conditions` | Bilgi | Ties slow motion, fracture and combo finishers to one explicit end condition, raised once from the hit event and undone on restart. |
| `hit-feel:hit-audit` | Eylem (kullanıcı başlatır) | Searches combat code for damage, impact feedback, time-scale writes and input reads a freeze could swallow, and reports file, line and the rule each breaks. |
| `hit-feel:hit-event-contract` | Bilgi | Makes one attack damage one target exactly once, and drives damage, contact sound, sparks and the reaction pose from one hit event. |
| `hit-feel:hitstop-and-time` | Bilgi | Gives hit stop and slow motion one owner of the time scale, so a freeze ends on real time and a restart or scene change puts the scale back. |
| `hit-feel:impact-layers` | Bilgi | Adds impact feedback to a working hit one layer at a time (flash, reaction, knockback, sound, trail, sparks, hit stop, shake), each judged by its own test. |
| `hit-feel:input-through-freeze` | Bilgi | Decides once what happens to a command given right before, during and right after a hit stop, and tests that it is handled exactly once. |
| `hit-feel:melee-hit-test` | Bilgi | Turns the melee hit table into automated tests in the project's own runner: swing start, valid contact, knockback, the end of hit stop and the finishing blow. |

### Ajanlar

| Ajan | Ne için? |
| --- | --- |
| `hit-feel:combat-feel-engineer` | Implements hit feel in a fixed order: the hit contract first, then one impact layer per pass with the same checks before and after. |
| `hit-feel:hit-contract-auditor` | Read-only audit of combat code against the hit contract: findings with file, line and the rule each breaks. |

### Hook'lar

| Olay | Eşleştirici | Betik |
| --- | --- | --- |
| `PostToolUse` | `Edit\|Write\|MultiEdit` | `hooks/feel-lint.mjs` |

### Ayarlar

| Ayar | Başlık | Varsayılan |
| --- | --- | --- |
| `feel_lint` | Hit-feel reminders | `true` |

## game-audio

Impact sound for games: build a contact sound from layers, bind it to the hit event, and decide by level-matched A/B listening. Measures recordings with FFmpeg (loudness, level above 1.8 kHz, level jumps) and states what those numbers cannot tell.

Kurulum: `/plugin install game-audio --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `game-audio:ab-compare` | Eylem (kullanıcı başlatır) | Compares two captures of the same hit at matched level: gives the gain, writes a level-matched copy, guides the two listening passes and appends the outcome to atolye/iterations.md. |
| `game-audio:ab-listening` | Bilgi | Judges an impact sound change by playing the same animation with and without the added layer at matched level, one pass following only the sound and one only the screen. |
| `game-audio:contact-sync-check` | Bilgi | Checks from a screen recording whether the contact sound lands on the contact frame, and reports the offset with the resolution of the comparison. |
| `game-audio:impact-sound-layers` | Bilgi | Builds a contact sound from a short attack, a low body and a tail, bound to the hit event so it plays only on a real hit. |
| `game-audio:loudness-measurement` | Bilgi | Measures a sound file or a capture with the plugin's script and explains what LUFS, LRA, dBTP and RMS dBFS can and cannot tell. |
| `game-audio:measure-audio` | Eylem (kullanıcı başlatır) | Measures one audio or video file with the plugin's script and explains loudness, level above 1.8 kHz and the loudest moments in plain words. |
| `game-audio:sfx-ambience-music` | Bilgi | Sorts each sound a game needs into effect, ambience or music, names where it can come from, and sends every file to the licence ledger. |

### Ajanlar

| Ajan | Ne için? |
| --- | --- |
| `game-audio:sound-designer` | Wires impact sound layers to the hit event, measures captures, and reports what was heard separately from what was measured. |

## asset-pipeline

Source and licence for every model, texture, sound and font in a game project: a licence ledger with a checker, a credits generator and an import checklist for the first sample. Asks before a commit adds asset files that have no record.

Kurulum: `/plugin install asset-pipeline --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `asset-pipeline:asset-sourcing` | Bilgi | Chooses where a missing model, texture, HDRI or sound comes from: file type and acceptable licences first, then one sample in the engine before a pack is taken. |
| `asset-pipeline:credits` | Eylem (kullanıcı başlatır) | Generates the credits list from the licence ledger, shows it, and writes it to CREDITS.md at the project root: one line per third-party or generated asset. |
| `asset-pipeline:import-checklist` | Bilgi | Checks the first sample of a new model, texture or sound in the engine before the rest is imported: format, scale, axes, pivot, polygon density, texture size, materials and sound level. |
| `asset-pipeline:ledger-check` | Eylem (kullanıcı başlatır) | Runs the licence ledger checker over the project and explains every line it prints: asset files with no record, incomplete entries and licence warnings. |
| `asset-pipeline:license-ledger` | Bilgi | Adds and maintains entries in the licence ledger at atolye/asset-ledger.json: source, author, licence id and the date the terms were read, one entry per asset file or folder. |
| `asset-pipeline:record-asset` | Eylem (kullanıcı başlatır) | Adds one entry to atolye/asset-ledger.json for a file or folder, after reading its licence at the source, and quotes in the entry where the licence was read. |

### Ajanlar

| Ajan | Ne için? |
| --- | --- |
| `asset-pipeline:asset-librarian` | Finds candidate assets for a stated need, reads the terms of each and reports them. |

### Hook'lar

| Olay | Eşleştirici | Betik |
| --- | --- | --- |
| `PreToolUse` | `Bash` | `hooks/commit-gate.mjs` |
| `PostToolUse` | `Bash` | `hooks/download-watch.mjs` |

### Ayarlar

| Ayar | Başlık | Varsayılan |
| --- | --- | --- |
| `license_gate` | Unrecorded asset gate | `ask` |

## perf-budget

Frame budgets, a repeatable benchmark run, and a before/after comparison of frame time and draw calls that is refused when device, resolution, route, seed or stated scene content differ. Records every run in the game project's atolye/perf-log.jsonl.

Kurulum: `/plugin install perf-budget --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `perf-budget:benchmark-route` | Bilgi | Sets up a repeatable performance run and records it: same device, resolution, route and seed, a warm-up, then a fixed-length capture of frame times and draw calls. |
| `perf-budget:compare-runs` | Eylem (kullanıcı başlatır) | Compares two recorded runs from atolye/perf-log.jsonl and explains the verdict, or names the condition that differs when they cannot be compared. |
| `perf-budget:draw-calls-and-instancing` | Bilgi | Decides whether many copies of one geometry and material justify instancing, and proves the effect with draw calls and frame time recorded before and after on the same route, object count and seed. |
| `perf-budget:frame-budget` | Bilgi | Turns the project's target frame rate into a time budget per frame and judges a measured run on its 95th percentile, not its average. |
| `perf-budget:record-run` | Eylem (kullanıcı başlatır) | Captures one benchmark run under the project's baseline conditions and appends it to atolye/perf-log.jsonl with its label, device, resolution, route, seed and target FPS. |

### Ajanlar

| Ajan | Ne için? |
| --- | --- |
| `perf-budget:perf-analyst` | Measures frame time and draw calls before and after one change under the same conditions and reports the comparison with its limits. |

### Hook'lar

| Olay | Eşleştirici | Betik |
| --- | --- | --- |
| `SessionStart` | tümü | `hooks/perf-status.mjs` |

## browser-game

Starts a three.js playable slice with no build step, where game rules are pure state that node can test and a restart leaves nothing behind. Adds a playtest procedure that uses real key or touch input and reports run and unrun checks separately.

Kurulum: `/plugin install browser-game --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `browser-game:follow-camera-readability` | Bilgi | Tunes a follow camera's distance, height and look-ahead in any engine so the next turn or obstacle is on screen before the player must steer. |
| `browser-game:new-slice` | Eylem (kullanıcı başlatır) | Reduces an idea to one action, one goal, one fail condition and fast retry, then copies a tested three.js slice with no build step into the project. |
| `browser-game:playtest` | Eylem (kullanıcı başlatır) | Runs the real-input playtest on a served web build: start, fail on purpose and restart with keys or touch, then a report that keeps run, synthetic and unrun checks apart. |
| `browser-game:real-input-playtest` | Bilgi | Playtests a web build with real key or touch input: start, fail on purpose, restart, then check score, control state and the console. |
| `browser-game:restart-and-state-reset` | Bilgi | Makes a restart return a browser game to its initial state and proves it by comparing snapshots. |
| `browser-game:web-version-facts` | Bilgi | Reads the three.js revision a project really has, from the lockfile or the import map, keeps it, and checks APIs from guidance for another revision. |

### Ajanlar

| Ajan | Ne için? |
| --- | --- |
| `browser-game:web-playtester` | Playtests a served web build in a separate context and returns what it observed, with real-input, synthetic and unrun checks apart. |

## godot-bridge

Connects Claude Code to the Godot editor through a godot-mcp server that you build from the patched source, and adds a run-and-fix loop and the Godot side of the hit contract. It ships no server code and never launches the published npm package, which predates a security fix.

Kurulum: `/plugin install godot-bridge --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `godot-bridge:godot-hit-signals` | Bilgi | Applies the hit contract in Godot: a hitbox that monitors only during active frames, a per-swing set of targets, one signal carrying the hit data. |
| `godot-bridge:godot-mcp-setup` | Eylem (kullanıcı başlatır) | Explains why godot-mcp is built from source instead of run from npm, lists the build steps for the user to run and shows where the resulting path is saved. |
| `godot-bridge:godot-run-fix-loop` | Bilgi | Runs a Godot project through the godot-mcp tools, reads the debug output, makes one fix and runs the same scene again. |

### Ayarlar

| Ayar | Başlık | Varsayılan |
| --- | --- | --- |
| `godot_mcp_entry` | godot-mcp build/index.js | yok |
| `godot_path` | Godot executable | yok |

## unreal-bridge

Connects Claude Code to the Unreal Editor through the UnrealClaude MCP bridge that you built and installed in your own project, and adds a one-change editor loop and the Unreal side of the hit contract. It ships none of UnrealClaude and states its engine version, security and attribution facts.

Kurulum: `/plugin install unreal-bridge --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `unreal-bridge:unreal-editor-loop` | Bilgi | Drives the Unreal Editor through the UnrealClaude tools one change at a time, with a viewport capture before and after and a read of the output log. |
| `unreal-bridge:unreal-hit-overlaps` | Bilgi | Applies the hit contract in Unreal: begin-overlap with a per-swing set of hit actors, one delegate, effects spawned at the hit point along the hit normal. |
| `unreal-bridge:unrealclaude-setup` | Eylem (kullanıcı başlatır) | Compares the project's engine version with the one UnrealClaude declares, states the security and licence facts, and lists the build and install steps for the user to run. |

### Ayarlar

| Ayar | Başlık | Varsayılan |
| --- | --- | --- |
| `unrealclaude_dir` | UnrealClaude plugin folder | yok |
| `unreal_mcp_url` | Editor HTTP address | `http://localhost:3000` |

## blender-bridge

Checks that keep a Blender model usable in a game engine: scale, axes, pivot, material mapping, density and naming, before export and after import, plus a staged way to build a scene through the Blender MCP server you already have. It ships no MCP server; you choose and install one.

Kurulum: `/plugin install blender-bridge --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `blender-bridge:blender-export-check` | Bilgi | Checks a model before it leaves Blender and after it lands in the engine: scale, axes, origin, material mapping, density, texture size, naming, one sample first. |
| `blender-bridge:blender-mcp-options` | Bilgi | Compares the official Blender Lab MCP server with the community mcp-for-blender and tells from the tool names which one is connected. |
| `blender-bridge:blockout-to-model` | Bilgi | Builds a Blender scene in fixed stages, primitive volumes first, then models, materials and light, one change per step, captured from one camera. |
| `blender-bridge:polyhaven-in-blender` | Bilgi | Brings one Poly Haven model, texture or HDRI into Blender through the connected server's asset tools, after the user's yes, checks it as a sample and records its source and CC0 licence. |

## gen-media

Working notes and a hardware preflight for the two GPU tools the source guide names: ACE-Step 1.5 for game music and MotionBricks for character motion. It installs neither tool and reaches no network host; you install and run them, and every output is recorded as generated.

Kurulum: `/plugin install gen-media --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`

### Skill'ler

| Skill | Tür | Ne yapar? |
| --- | --- | --- |
| `gen-media:gpu-preflight` | Eylem (kullanıcı başlatır) | Runs a read-only script that reports the operating system, architecture and GPUs, then sets them beside the documented requirements of ACE-Step 1.5 and MotionBricks. |
| `gen-media:motion-with-motionbricks` | Bilgi | States what MotionBricks can and cannot do for a game character, with the licence of each part, and runs three trials: skeleton, export, hardware. |
| `gen-media:music-with-ace-step` | Bilgi | Drives music generation on a locally running ACE-Step 1.5 through its localhost REST API: fixed seed, one change per try, a ledger entry per kept file. |

## atolye

Installs the seven core plugins of the oyun-atolyesi marketplace in one step. It has no content of its own.

Kurulum: `/plugin install atolye --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `studio-core`, `render-pipeline`, `hit-feel`, `game-audio`, `asset-pipeline`, `perf-budget`, `browser-game`

## atolye-full

Installs the core plugins of the oyun-atolyesi marketplace together with the two linked skill catalogs, gamedev and threejs-skills. It has no content of its own.

Kurulum: `/plugin install atolye-full --marketplace UmutKDev/oyun-atolyesi`

Birlikte kurduğu eklentiler: `atolye`, `gamedev`, `threejs-skills`

## Bağlı kataloglar

Bu eklentilerin içeriği kendi depolarında durur. Pazaryeri onları kopyalamaz, sabit bir commit ile gösterir.

| Eklenti | Depo | Sabit commit | Lisans |
| --- | --- | --- | --- |
| `gamedev` | https://github.com/gamedev-skills/awesome-gamedev-agent-skills | `07bce98d05ba2a91b191a1e5fc543d9ea53dc6d1` | Apache-2.0 |
| `threejs-skills` | https://github.com/CloudAI-X/threejs-skills | `9dd1234d3a3bbc23be6d0d46bce63c2962b940c6` | MIT |

## Başvuru depoları ve siteler

Bu kaynakların hiçbiri pazaryeri girişi değildir. Sabit commit kimlikleri ve bilinen sakıncalar `references/registry.json` dosyasındadır.

| Kaynak | Tür | Bağlanma biçimi | Kullanan eklenti | Lisans |
| --- | --- | --- | --- | --- |
| [Godot MCP](https://github.com/Coding-Solo/godot-mcp) | MCP sunucusu | köprü eklentisi | `godot-bridge` | MIT |
| [UnrealClaude](https://github.com/Natfii/UnrealClaude) | editör eklentisi | köprü eklentisi | `unreal-bridge` | MIT (UnrealClaude/LICENSE; the repository root has no licence file). The MCP bridge submodule is under "MIT License with Attribution Requirement". |
| [UE5 MCP Server (the UnrealClaude bridge)](https://github.com/Natfii/ue5-mcp-bridge) | belgede yok | köprü eklentisi | `unreal-bridge` | MIT License with Attribution Requirement (GitHub reports NOASSERTION) |
| [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5) | ekran kartı isteyen araç | yalnızca başvuru | `gen-media` | MIT |
| [MotionBricks](https://github.com/NVlabs/motionbricks) | ekran kartı isteyen araç | yalnızca başvuru | `gen-media` | Apache-2.0 AND CC-BY-4.0 (pyproject.toml), with separate terms for the models and the sample motions. GitHub reports NOASSERTION. |
| [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | proje şablonu | yalnızca başvuru | `studio-core` | MIT |
| [Poly Haven](https://polyhaven.com) | varlık sitesi | yalnızca başvuru | `asset-pipeline` | CC0 for all assets (https://polyhaven.com/license) |
| [Freesound](https://freesound.org) | varlık sitesi | yalnızca başvuru | `asset-pipeline` | Per sound: CC0 1.0, CC BY 4.0, CC BY-NC 4.0, or the legacy Sampling+ 1.0 |
| [itch.io game assets](https://itch.io/game-assets) | varlık sitesi | yalnızca başvuru | `asset-pipeline` | Per project, chosen by the creator |
| [MCP for Blender (community, formerly blender-mcp)](https://github.com/ahujasid/mcp-for-blender) | belgede yok | yalnızca başvuru | `blender-bridge` | GPL-3.0-or-later (MIT up to and including version 2.3.4) |
| [Blender MCP (official, Blender Lab)](https://projects.blender.org/lab/blender_mcp) | belgede yok | yalnızca başvuru | `blender-bridge` | GPL-3.0-or-later |
| [MCP for Unity](https://github.com/CoplayDev/unity-mcp) | belgede yok | yalnızca başvuru | yok | MIT |
| [Unity (Unity's official Claude Code plugin)](https://github.com/Unity-Technologies/unity-agent-plugin) | belgede yok | yalnızca başvuru | yok | Not read |
| [Unreal Engine Skills for Claude Code (Epic Games)](https://github.com/EpicGames/unreal-engine-skills-for-claude-code-plugin) | belgede yok | yalnızca başvuru | yok | Not read |
