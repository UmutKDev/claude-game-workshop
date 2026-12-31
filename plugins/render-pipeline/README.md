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
/plugin install render-pipeline --marketplace UmutKDev/claude-game-workshop
```

Installing this plugin installs `studio-core` too, with its five hooks. Every skill here starts
from `studio-core:engine-version-check`, and the records under `game-records/` (the baseline, the
iteration entries and the frame captures) are defined in `studio-core:one-variable-iteration`.

## Skills

| Skill | Kind | What it does |
| --- | --- | --- |
| `staged-scene-build` | knowledge | The six stages from blockout to finishing, what the player notices at each, and the check that closes each stage. |
| `surface-detail` | knowledge | Displacement, normal map or collision change: which one delivers an outline, fine relief, or something the vehicle feels. Metalness and roughness; wet is low roughness, not metal. A page holds the formulas for fur, waves, wetness and snow and two Blender scripts. |
| `light-and-grounding` | knowledge | The floating-object fix in order: wheel contact, directional shadow, contact darkening. Environment light from an HDRI. What to look for in night scenes and caves when the camera turns, and how to find why a shadow flickers. Scale and texture first for a model that does not match its surroundings. |
| `atmosphere-depth` | knowledge | Scattering, aerial perspective, fog, volumetric clouds and god rays, each with a readability test for driving and flight. |
| `procedural-worlds` | knowledge | Noise as a placement mask, ridged terrain, foliage rules, a rule-built city, and a fixed seed so a run can be repeated. Instancing only after a recorded "before" run. |
| `particles-and-water` | knowledge | Particle direction and lifetime, screen-space reflections, wave spectrum and ray-marched vapour, with the limit of each. |
| `finishing-pass` | knowledge | Bloom, colour grading, anamorphic streaks and radial blur, applied last and kept only if the road edge and the target stay visible. |
| `sprite-stacking` | knowledge | A rotating pixel object built from stacked slices, tuned from four directions. |
| `follow-camera-readability` | knowledge | Follow distance, height, look-ahead and field of view tuned on plain volumes before any effect, in any engine. Judged by two camera settings on the same turn at the same speed. Holds numbers to begin with for hero size, horizon, look-ahead and upright phones. |
| `camera-faults` | knowledge | From what the player says about the view to its cause and one cure: hidden or trembling hero, camera in a wall, jumps, turning by itself, cuts, lock-on, bosses, vehicles, sickness. |
| `/render-pipeline:add-layer [layer]` | action, user-triggered | Adds exactly one layer against `game-records/baseline.json`, saves `NN-<change>-before.png` and `NN-<change>-after.png` under `game-records/frames/`, keeps or reverts, and appends the entry to `game-records/iterations.md`. |
| `/render-pipeline:grounding-check [object]` | action, user-triggered | Runs the three-step floating-object diagnosis on one object and reports the first step that failed. Changes nothing in the game; saves the capture of the failing step to `game-records/frames/` as `NN-<change>-before.png`, the "before" frame of the fix it proposes. |

Knowledge skills load when the conversation calls for them. The two actions run only when you type
them; Claude cannot start them.

## The engine side

This plugin holds what is the same in every engine: the stages, the checks and the rule that every
layer sits behind a switch. Where each layer's on and off switch usually lives is a skill of the
engine plugin. The skills here load it when that plugin is installed, and otherwise name it as a
suggestion and find the switch in the project's own code.

| Engine | Skill |
| --- | --- |
| Godot | `engine-godot:godot-layer-switches` |
| Unity | `engine-unity:unity-layer-switches` |
| Unreal Engine | `engine-unreal:unreal-layer-switches` |
| three.js | `engine-web:web-layer-switches` |

## Agents

| Agent | Tools | Use it for |
| --- | --- | --- |
| `technical-artist` | Read, Grep, Glob, Edit, Write, Bash | Implementing one layer behind a switch in its own context. It stops for the frame check and does not decide whether the layer is kept. |
| `frame-reviewer` | Read, Grep, Glob, Bash (read-only) | Judging a before and after pair for readability: the readability rules of `design/art-bible.md`, or road edge, target silhouette, grounding and depth cue. Or holding the stills of a cutscene against its plan file: right shot, subject, pose, text, nothing of play left. Or looking for faults in a sheet of a movement: feet that leave their marks, a leap, a foreign pose. It never rates prettiness, and it says which frame it could not see. |

## Scripts

`scripts/frame-values.mjs` measures light and dark in screenshots: how far the outline of a figure steps away from the ground
beside it, and how much that ground varies by itself. It needs Node 18 and a mask of the figures, or a rough box.

```
node scripts/frame-values.mjs shot.png
node scripts/frame-values.mjs --compare before.png after.png --diff diff.png
```

It says where to look and writes a grey copy on request. It never says that a figure cannot be seen, and it sees no motion.
With `--compare` it holds two frames of the same moment against each other, a layer off and on: how much changed, where, and
whether it got lighter or darker. That needs no mask. It does not say which frame is better.
How to capture a mask and how to read a comparison are in `skills/staged-scene-build/references/frame-values.md`.

`scripts/camera-log.mjs` reads a log of what the camera did in each drawn frame and names what a player would stumble over: a hero out of sight or trembling, a jump, a camera inside a
thing, an obstacle seen too late, a path that depends on the frame rate.

```
node scripts/camera-log.mjs run-60.jsonl run-75.jsonl run-144.jsonl
```

It opens no picture and decides nothing. Its limits are own judgement; the format is in `skills/follow-camera-readability/references/camera-log.md`.

The camera texts were tried once on 2026-12-31: two agents built the same small three.js adventure game from the same sentence, one with these texts and one with those before them. Two judges, also models, saw stills and code
and did not know which was which. Both took the one with these texts, slightly: the way is clearer and nothing overrules the mouse. Its path was the same to 1 mm at 60 and at 144 frames a second, the other's differed by 3 m.
They liked the other's walls as well or better. One pair proves little, and no person's judgement of either camera is recorded.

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
project folder to confirm this is a game project: the `game-records/` folder, or an engine's project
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
- A game project. The fixed test conditions are read from `game-records/baseline.json`, which
  `studio-core` (installed with this plugin) describes and creates.
- A way to capture a frame: the engine's own screenshot call, a browser playtest, or an editor
  bridge. Without one, the skills ask you to take the screenshots and say that they did not see them.
- Optional, from this marketplace: `perf-budget` for frame time, `hit-feel`, `asset-pipeline`,
  `blender-bridge`, and the engine plugin for the project's engine (`engine-godot`, `engine-unity`,
  `engine-unreal` or `engine-web`). Also the linked `gamedev` and `threejs-skills` plugins. The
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
node --test tests/render-pipeline/*.test.mjs
```

The tests cover the hook and the scripts. The Canvas 2D sketch in `sprite-stacking` was written from general
knowledge and was not run; the skill says what to confirm against the installed version.
