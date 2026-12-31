# character-motion

"The animations are bad" is seldom about the animations. Feet slide because a clip runs at another speed than the body. A figure snaps because
one move was cut off and the next one began at once. A blow feels unfair because it was shown for a tenth of a second. With this plugin
Claude finds such causes, repairs them in the order in which a player feels them, and can prove the repair with numbers.

Install:

```
/plugin install character-motion --marketplace UmutKDev/claude-game-workshop
```

Installing it also installs `studio-core`, which it depends on: changes are made one at a time as `studio-core:one-variable-iteration`
describes. The bundle `game-workshop` contains it.

## Skill

Claude loads it on its own when the situation fits.

| Skill | What it does |
| --- | --- |
| `figure-motion` | Eight rules, a way through an existing game and through a new figure, and a check for each promise |

| File | Holds |
| --- | --- |
| `references/checking.md` | What the script reads and says, the log of the running game, sheets that can be judged, and what was tried |
| `references/faults.md` | 25 faults: what is seen, why, the cure, and what proves it |
| `references/timing-and-weight.md` | The answer to a press, lengths of changes, the warning before a blow, weight without more clips, life at rest |
| `references/without-clips.md` | Figures of a few parts, animals, spiders, tails, springs, doors and drawn frames |

What Godot, Unity, Unreal and three.js do with it stands in `references/animation.md` of one skill of each engine plugin.

## Script

`scripts/motion-check.mjs` runs on Node 18 or later, with no dependencies and no network, also in a cloud thread.

```bash
node scripts/motion-check.mjs clips figure.glb --speed 4
node scripts/motion-check.mjs sheet figure.glb Walk walk.png --speed 1.4
node scripts/motion-check.mjs poses log.jsonl
```

`clips` prints for each clip its length, whether it closes, how far it travels, the speed at which its feet hold the ground and the rate that fits the
body. `sheet` draws twelve frames of a clip from the side, over marks that lie on the ground. `poses` reads a log that the running game writes, in any
engine, and names feet that slide, jumps between two moves, single odd frames, poses that stand still while the body goes on, figures that move
as one, and blows that land beside the weapon. It leaves with 1 when it found a fault.

## Agents, hooks and settings

None.

## What must be installed

Nothing beyond Node. The log needs the game to run, and whether a movement is good needs a person.

## With other plugins

| Plugin | What it adds, if installed |
| --- | --- |
| `engine-godot`, `engine-unity`, `engine-unreal`, `engine-web` | the page on figures of the engine: what it does behind your back, and how the log is written |
| `hit-feel` | which blow hits whom, and the moment two figures stop |
| `asset-pipeline` | clips from outside, and what a sold game may do with them |
| `blender-bridge` | clips written by a script in Blender, and the traps of its export |
| `perf-budget` | what a hundred moving figures cost, and what to take away first |
| `render-pipeline` | an agent that has not built the movement and looks at the sheet |

## What trials showed

On 2026-12-31 two agents got a copy each of the worked example `examples/duskway` and the same sentence: feet slide, figures snap, make it better. One began with
this skill, the other with `studio-core:make-it-better` as it was before this plugin. Both kept the rules of the game; all its tests passed. Then the running
games were measured in the same way, joint by joint, over the same 4,295 steps:

| | Before | With this skill | Without it |
| --- | --- | --- | --- |
| A foot on the ground slides, runner / skeleton, in the middle | 3.8 / 23.7 cm | 1.7 / 4.9 cm | 0 / 0 cm |
| Jumps at a change of move or shortly after, the blow itself left out | 33, up to 115 degrees | 25, up to 23 degrees | 57, up to 139 degrees |
| Jumps in the middle of a move | 3, up to 16 degrees | 138, up to 44 degrees | 273, up to 120 degrees |

The agent without the skill held each foot in its place with a leg solver, and the knees paid for it. It had not measured knees.

Two fresh readers then compared six pairs of picture strips without knowing which was which. Of their twelve choices four went to the game made with the skill, two to
the other one, and six times they saw no difference. The two that went to the other one were the surest: an enemy's leap, in which its last foot stays on the ground
until it pushes off. So the numbers are better and the eye is not convinced. One game and one build for each side; the strips skip every second step, in which a
snapping knee can hide; nobody has watched either of them move.

The remarks of both agents were worked into the pages and the script afterwards (blends for single joints, clips that go sideways, jumps shortly after a change),
and nothing was built from them again. In Godot, Unity and Unreal nothing was run.

## What it does not do

- It makes no clips and brings none. It says where they come from.
- It has no motion matching and no crowds. Both need material that a small team does not have.
- The script measures joints, not the soles of a drawn body in the running game. It reads no FBX and no packed `.glb`.
- It cannot tell whether a movement looks good, and neither can Claude. Sheets show faults, not charm.

## Tests

```bash
node --test tests/character-motion/motion-check.test.mjs
```
