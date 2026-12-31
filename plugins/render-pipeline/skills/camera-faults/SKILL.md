---
name: camera-faults
description: >-
  Finds why a game camera bothers the player and cures it: the hero hidden or trembling, a look into a wall, sudden
  jumps, a view that turns by itself, controls that flip on a cut, sickness. Use when the camera feels bad, or one
  with walls, lock-on, bosses or several views is built. Not for bends seen too late (follow-camera-readability).
---

# Camera faults

A camera is good when nobody speaks of it. This skill starts from what the player says about the view, names the cause, gives one cure and has a script show
that it worked. The method is the same in every engine.

Reading the code and the log runs anywhere, also in a cloud thread. A frame log needs the game to run, and comfort needs a person: `studio-core:where-work-runs`.

Source notes: none for this skill; it was added at the owner's request. The sources read on 2026-12-31 are linked in the reference files. What is this plugin's
own judgement says so there.

## Seven rules that prevent most of it

| # | Rule | What the player notices when it is broken |
| --- | --- | --- |
| 1 | The camera follows the place where the hero is **drawn** in this frame, not the last physics step. Order: input, game steps, blended hero, camera, draw | the hero trembles, on fast screens only |
| 2 | Two distances: the one the player wants and the one the walls leave. In at once, out softly | the view jumps, or stays close for ever after one wall |
| 3 | Only walls, floors and ceilings push the camera. Posts, leaves, enemies and loose things do not | the view pumps in and out |
| 4 | The player's hand wins. Whatever turns by itself stops at a touch and waits | "it fights me" |
| 5 | A follow has two numbers: how fast it closes up and how far it may fall behind | a fast hero leaves the picture |
| 6 | One place writes the camera, once a frame. Effects are added last, on a copy that nothing reads back; one function owns the field of view | shots miss while the view shakes; a zoom never ends |
| 7 | A teleport, a restart and a door set the camera in the same frame | the view flies through the level |

## The faults

| What the player says | Cause | Cure | Shown by |
| --- | --- | --- | --- |
| "The hero trembles" | rule 1; or two smoothings, one after the other | blend the hero between two steps, then move the camera with the frame's time | the log at 75 or 144 frames a second. At 30 and 60 it can be clean |
| "I look into the wall" | one ray from the middle, or a ball smaller than the corner of the near plane | `references/hidden-hero.md`: the radius | `inside` in the log |
| "It jumps at me and back" | rules 2 and 3 | flags for what pushes, soft way out | jumps in the log, those towards the hero included |
| "Where am I?" | something stands between, and no rule says what happens then | `references/hidden-hero.md`: outline, dissolve or move in | time out of sight |
| "It turns by itself" | rule 4, or turning towards the stick instead of the movement | `references/turning-and-cuts.md` | turning while the hero stands |
| "He runs back at every new picture" | the stick takes its meaning from the new camera at once | keep the old meaning until the stick is let go: `references/turning-and-cuts.md` | hold one direction across each cut |
| "I started facing a tree" | the start has a place and no direction | the direction belongs to the start point | the first frame of every start and return |
| "A rival or a sign fills the picture" | near things are not counted | move the camera back or up, make the thing see-through, move the sign | the largest near thing |
| "The boss is all legs" | the distance is made for enemies of the hero's size | `references/fights-and-vehicles.md` | frames with both in the picture |
| "Slower on my other computer" | a smoothing or a stick without the frame's time | time in both; never in the mouse | two logs, 30 against 144 |
| "I feel sick" | sway, fast zoom, moves nobody asked for | `references/comfort-and-effects.md` | everything switched off, what still moves? |
| "The horizon leans" | rotations added up over many frames | keep two angles and build the camera from them each frame | look at the horizon after two minutes of play |
| "Everything is close and I see only ground" | the camera looks down by more than half its vertical angle | flatter, or show the place in another way: `render-pipeline:follow-camera-readability` | the horizon line of the log |

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the existing controls.
2. Put the player's words into a row of the table. Two rows at once: take the one that the player met first.
3. Find the one place that writes the camera. Two places that write it are the fault to repair before any other (rule 6).
4. Show the fault before changing anything: write a frame log on a fixed route and read it with the script,
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/camera-log.mjs" run-60.jsonl run-75.jsonl run-144.jsonl`.
   The format and the way to write it: the page `camera-log.md` of `render-pipeline:follow-camera-readability`.
5. Make one cure, on this one fault (`studio-core:one-variable-iteration`). For the smoothing itself, orbit and two-dimensional cameras: if the gamedev plugin is
   installed, also load `gamedev:camera-systems`; if it is not, name it to the user as a suggestion.
6. For the engine's own parts and their traps read `references/camera.md` of one skill of the engine's plugin: `engine-godot:godot-run-fix-loop`,
   `engine-unity:unity-editor-loop`, `engine-unreal:unreal-editor-loop` or `engine-web:web-real-input-playtest`. If the plugin is not installed, name it to the user
   as a suggestion and go on with the steps here.
7. Run the same route again, at the same rates. Then walk along a wall, round a corner, through a door, past a post and into the narrowest room, with a hand on the
   camera and without. A cure at one wall often breaks another.
8. Write the entry in `game-records/iterations.md` as `studio-core:one-variable-iteration` says.

## Verify

| Check | Expected |
| --- | --- |
| The log before the change | shows the fault. A log that shows nothing is the wrong route, or the wrong rate |
| The log after it | the remark is gone and no new one came |
| Frame rates | at least one that is no multiple of the game's step, 75 or 144 for a step of 1/60 |
| The checker itself | the hero was once put behind a wall on purpose, and the log said hidden |
| The hand | while it moves the camera, nothing else does |
| All camera effects switched off | the game can be played, and every event still reads |
| Comfort, speed, beauty | named as open until a person has played |

Report which of these you ran and which you could not. A camera that was read and not run is unverified.

## Common mistakes

- More smoothing against trembling. It hides a wrong order and adds lag.
- Checking at 60 frames a second only. In a trial on this marketplace's example game a camera that followed the physics step was clean at 60; at 144
  the hero shook to and fro in the picture 229 times in the worst second.
- Letting everything push the camera and then smoothing the jumps. On a test level the same camera leapt at the hero eight times in ten seconds with posts counted as walls, and once
  without.
- Taking numbers from another function's lesson. "0.5" is 0.65 m of lag at 6 m/s in Cinemachine, 3 m in Unity's `SmoothDamp` and 12 m in an Unreal spring arm.
- Asking a picture model whether the camera is good. It sees single stills; jumps and trembling are between them.
- Naming a famous game as proof. For most of them no maker has said how the camera works.
