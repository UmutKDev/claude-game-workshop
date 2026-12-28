# render-pipeline

Builds a game's look one visual layer at a time, and checks every layer against the same fixed
frame before the next one is added.

The source field guide shows the same pattern in posts 01 to 04. Posts 01, 02 and 04 open with the
flat result of a one-sentence request (post 03 says its first image was exaggerated on purpose, so
it is not a typical first output). Post 02 states the rule: build the scene in order and ask for
one thing per step. Post 03's prompt asks for a screenshot check at every step. Applying a whole
list of terms in one pass leaves no way to tell which term changed the picture; that reasoning is
this plugin's, the videos do not show it. What works is an order (boxes, models, materials, light,
weather, finishing), one change per step, and a look at the same frame after each step. This plugin
turns that into skills for each stage, an action that adds one layer and records the decision, and
a hook that speaks up when several layers arrive in a single edit.

## Install

```
/plugin install render-pipeline --marketplace UmutKDev/oyun-atolyesi
```

Installing this plugin installs `studio-core` too, with its five hooks. Every skill here starts
from `studio-core:engine-version-check`, and the records under `atolye/` (the baseline, the
iteration entries and the frame captures) are defined in `studio-core:one-variable-iteration`.

## Skills

| Skill | Kind | What it does |
| --- | --- | --- |
| `staged-scene-build` | knowledge | The six stages from blockout to finishing, what the player notices at each, and the check that closes each stage. |
| `surface-detail` | knowledge | Displacement, normal map or collision change: which one delivers an outline, fine relief, or something the vehicle feels. Metalness and roughness; wet is low roughness, not metal. |
| `light-and-grounding` | knowledge | The floating-object fix in order: wheel contact, directional shadow, contact darkening. Environment light from an HDRI. Scale and texture first for a model that does not match its surroundings. |
| `atmosphere-depth` | knowledge | Scattering, aerial perspective, fog, volumetric clouds and god rays, each with a readability test for driving and flight. |
| `procedural-worlds` | knowledge | Noise as a placement mask, ridged terrain, foliage rules, a rule-built city, and a fixed seed so a run can be repeated. Instancing only after a recorded "before" run. |
| `particles-and-water` | knowledge | Particle direction and lifetime, screen-space reflections, wave spectrum and ray-marched vapour, with the limit of each. |
| `finishing-pass` | knowledge | Bloom, colour grading, anamorphic streaks and radial blur, applied last and kept only if the road edge and the target stay visible. |
| `sprite-stacking` | knowledge | A rotating pixel object built from stacked slices, tuned from four directions. |
| `/render-pipeline:add-layer [layer]` | action, user-triggered | Adds exactly one layer against `atolye/baseline.json`, saves `NN-<change>-before.png` and `NN-<change>-after.png` under `atolye/frames/`, keeps or reverts, and appends the entry to `atolye/iterations.md`. |
| `/render-pipeline:grounding-check [object]` | action, user-triggered | Runs the three-step floating-object diagnosis on one object and reports the first step that failed. Changes nothing in the game; saves the capture of the failing step to `atolye/frames/` as `NN-<change>-before.png`, the "before" frame of the fix it proposes. |

Knowledge skills load when the conversation calls for them. The two actions run only when you type
them; Claude cannot start them.

`skills/add-layer/references/layer-switches.md` lists where each layer's on and off switch usually
lives in three.js, Godot 4, Unity and Unreal Engine 5. Its three.js rows say which pass names stop
at r187: r188 removed `SSAOPass`, `GTAOPass` and `SSRPass`.

## Agents

| Agent | Tools | Use it for |
| --- | --- | --- |
| `technical-artist` | Read, Grep, Glob, Edit, Write, Bash | Implementing one layer behind a switch in its own context. It stops for the frame check and does not decide whether the layer is kept. |
| `frame-reviewer` | Read, Grep, Glob, Bash (read-only) | Judging a before and after pair for readability: road edge, target silhouette, grounding, depth cue. It never rates prettiness, and it says which frame it could not see. |

## Hook

| Event | Script | Behaviour |
| --- | --- | --- |
| PostToolUse on `Edit`, `Write`, `MultiEdit` | `hooks/one-layer-guard.mjs` | In a game project, when one edit names three or more technique families that were not in the text it replaced, adds one note for Claude: split them and check the frame between. Once per file per session. |

The ten families it knows: bloom, screen-space reflections, ambient occlusion, god rays, colour
grading and tone mapping, fog, shadow mapping, particles, depth of field and blur, lens effects.
It matches identifiers of three.js, Godot 4, Unity and Unreal (`UnrealBloomPass`, `glow_enabled`,
`castShadow`, `ParticleSystem`), not plain words such as bloom, fog or particle. Comment lines and
lines that switch a layer off (`= false`, `= null`, `(false)`) are not counted. A family the
replaced text already named, even switched off, is not counted either, so flipping three existing
switches on in one edit goes unnoticed. The note says the edit names the layers; the hook cannot
tell whether they reach the frame.

It reads the text of the edit. Only when that text names three families does it look at the
project folder to confirm this is a game project: the `atolye/` folder, or an engine's project
file in the root or one folder below (`project.godot`, `*.uproject`, a `package.json` that lists
three.js or another web game library, an HTML file that pins three.js). Anywhere else it stays
silent. A no is asked again at the next such edit, because the session may be the one that creates
the game. It ignores documents (`.md`,
`.mdx`, `.txt`, `.rst`), runs no other program and reaches no network host.

## Settings

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `layer_guard` | boolean | `true` | Set to `false` to turn the one-layer guard off. |

## What it needs

- Node 18 or later on the machine that runs Claude Code, for the hook.
- A game project. The fixed test conditions are read from `atolye/baseline.json`, which
  `studio-core` (installed with this plugin) describes and creates.
- A way to capture a frame: the engine's own screenshot call, a browser playtest, or an editor
  bridge. Without one, the skills ask you to take the screenshots and say that they did not see them.
- Optional: `perf-budget` for frame time, `hit-feel`, `asset-pipeline`, `browser-game` and
  `blender-bridge` from this marketplace, and the linked `gamedev` and `threejs-skills` plugins. The
  skills use them when they are installed and only name them as suggestions when they are not.

## What it deliberately does not do

- It does not teach an engine's rendering API. It gives the method and the check, then points to
  the upstream skill for the API.
- It does not rate how a frame looks. Every check is about what the player can read: the road
  edge, the target's silhouette, whether an object stands on the ground, the next turn.
- It does not measure frame time. It names the steps that need a measurement and hands them to
  `perf-budget`. Without it the cost is reported as not measured.
- It does not block an edit. The hook adds a note after the edit and leaves the decision to you.
- It does not treat a graphics term on screen as proof that a technique is in the code, and it
  does not take numbers from the source videos as targets.
- It does not install an engine, a package or an add-on, and it does not download an asset or look
  anything up online before you have said yes to that step.

## Tests

```
node --test tests/render-pipeline/hooks.test.mjs
```

The tests cover the hook. The engine names in `layer-switches.md` and the Canvas 2D sketch in
`sprite-stacking` were written from general knowledge and were not run in any engine. Each file
says what to confirm against the installed version.

## Türkçe

render-pipeline, oyunun görüntüsünü her adımda tek bir görsel katman ekleyerek kurar ve her katmanı
aynı sabit kareyle karşılaştırır. Yöntem kaynak belgeden gelir: Sahneyi sırayla kurun, her adımda tek
şey isteyin, her adımdan sonra aynı kareye bakın. Bu eklentiyi kurduğunuzda `studio-core` da kurulur.

- `staged-scene-build`: Sahneyi altı aşamada kurar: kutular, modeller, malzeme, ışık, hava, son rötuş.
- `surface-detail`: Displacement, normal map ve çarpışma yüzeyini ayırır. Islaklığı düşük pürüzlülükle verir.
- `light-and-grounding`: Yüzen nesneyi sırayla düzeltir: tekerlek teması, yönlü gölge, temas kararması.
- `atmosphere-depth`: Pus, sis ve bulutla derinlik verir. Virajın ve engelin okunduğunu her katmanda sınar.
- `procedural-worlds`: Ormanı, araziyi ve şehri kurallarla ve sabit tohumla üretir.
- `particles-and-water`: Parçacığın yönünü ve ömrünü ayarlar. Yansıma, dalga ve buhar tekniklerinin sınırını söyler.
- `finishing-pass`: Bloom, renk düzenleme ve bulanıklığı en sona bırakır. Yol kenarı görünüyorsa efekti tutar.
- `sprite-stacking`: Dönen piksel nesneyi üst üste dizilen katmanlarla çizer.
- `/render-pipeline:add-layer [katman]`: Tek katman ekler, önce ve sonra karelerini `atolye/frames/` klasörüne kaydeder, kararı `atolye/iterations.md` dosyasına yazar.
- `/render-pipeline:grounding-check [nesne]`: Yüzen nesne için üç adımlı teşhisi çalıştırır. Oyunu değiştirmez.
- `technical-artist` ajanı tek katmanı uygular. `frame-reviewer` ajanı iki kareyi okunabilirlik açısından değerlendirir.
- Hook yalnızca oyun projesinde çalışır. Tek düzenleme, değiştirdiği metinde bulunmayan üç veya daha fazla katmanın motor adını içerdiğinde bunları ayırmayı hatırlatır. Yorum satırlarını ve katmanı kapatan satırları saymaz. `layer_guard` ayarıyla kapatılır.

Kurulum: `/plugin install render-pipeline --marketplace UmutKDev/oyun-atolyesi`
