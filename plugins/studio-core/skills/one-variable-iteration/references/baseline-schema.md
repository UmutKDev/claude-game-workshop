# game-records/baseline.json

The fixed test conditions of one game project. Every before/after comparison in this marketplace is
taken under these conditions. One file per project, at `game-records/baseline.json` in the project root.
In a game project the studio-core session start hook tells Claude whether this file exists.

## Rules

1. A value is read from a project file, or given by the user, or it is `null`. Never a guess and never
   a value from an example.
2. `target_fps` comes from the user only. The source notes mention 60 and 30 FPS (about 16.7 ms and
   33.3 ms per frame) as example budgets. They are not defaults.
3. Units, axes and angle conventions are the engine's own. Do not convert them.
4. A field that does not apply (for example `camera.fov` in a 2D game) is `null`. Say in `notes` what
   takes its place.
5. Changing `device`, `resolution`, `route` or `seed` starts a new series. Measurements taken before
   the change cannot be compared with measurements taken after it.
6. The file holds conditions only. Results go beside it, as `studio-core:one-variable-iteration`
   defines:

   | Path | Holds |
   | --- | --- |
   | `game-records/iterations.md` | one entry per change |
   | `game-records/frames/` | before and after captures, named `NN-<change>-before.png` and `NN-<change>-after.png`, where NN is the entry number |
   | `game-records/perf-log.jsonl` | measurements |

## Fields

| Field | Type | Meaning | Where the value comes from |
| --- | --- | --- | --- |
| `scene` | string | Scene, level or entry file the test runs in, as a project-relative path | project files |
| `start.position` | array of numbers | Where the player or vehicle starts: `[x, y, z]`, or `[x, y]` in 2D | scene or spawn code |
| `start.heading_deg` | number | Facing direction at the start, in degrees, in the engine's convention | scene or spawn code |
| `camera.mode` | string | The project's own name for the camera rig: `follow`, `first-person`, `fixed`, `orbit` or another | camera code or scene |
| `camera.distance` | number | Distance from the target, in engine units | camera code or scene |
| `camera.height` | number | Height above the target, in engine units | camera code or scene |
| `camera.look_ahead` | number | How far in front of the target the camera aims, in engine units; `null` when it aims at the target | camera code or scene |
| `camera.fov` | number | Field of view in degrees, as the engine stores it | camera code or scene |
| `light` | string | The fixed light state: a time of day when the project has a day cycle, otherwise which light setup is used | scene, or the user |
| `seed` | number or string | Random seed for everything scattered or generated | code; `null` when randomness is not seeded |
| `route` | string | Short stable name of the test route. The same value is passed as `--route` when frame times are recorded | the user |
| `route_steps` | string | How to drive the route so that anyone can repeat it: inputs, landmarks, duration | the user |
| `resolution` | string | Render resolution as `WIDTHxHEIGHT` | project settings, or the user |
| `device` | string | The machine or handset the checks run on | the user |
| `target_fps` | number | The frame rate this project aims for on `device` | the user, never an example |
| `notes` | string | Anything a later reader needs: fields left `null` and why, an unseeded scatter, the axis of `fov` | you |

`seed: null` has a consequence: frames that depend on random placement cannot be compared. Say so in
`notes` and in the report. Adding a seed is a change of its own, with its own iteration entry.

## Example

The values are illustrative. They are not defaults for any project.

```json
{
  "scene": "levels/ridge_road.tscn",
  "start": { "position": [12.0, 0.5, -40.0], "heading_deg": 90 },
  "camera": { "mode": "follow", "distance": 6.0, "height": 2.2, "look_ahead": 4.0, "fov": 70 },
  "light": "time of day 17:30, day cycle paused",
  "seed": 1337,
  "route": "ridge-loop",
  "route_steps": "Full throttle from the start line to the second hairpin marker. About 30 s. No reset.",
  "resolution": "1920x1080",
  "device": "the user's laptop, as named by the user",
  "target_fps": null,
  "notes": "target_fps not given yet. Ask before any budget statement."
}
```

## Where to look first

These are common places, written from general knowledge of Godot 4, Unity 6, Unreal Engine 5 and
three.js. They were not run against any project. Confirm each one exists in this project and matches
its installed version before relying on it. If a place is missing, ask the user. Do not guess.

| Value | Godot | Unity | Unreal | three.js or other web |
| --- | --- | --- | --- | --- |
| `scene` | `project.godot`, `run/main_scene` | `ProjectSettings/EditorBuildSettings.asset`, scene list | `Config/DefaultEngine.ini`, `GameDefaultMap` | the HTML entry and the module it loads |
| `resolution` | `project.godot`, `[display]` window size | `ProjectSettings/ProjectSettings.asset`, default screen size | project or user settings; ask | canvas or viewport size used for the test; ask |
| `start` | the spawn node's transform in the scene file | the spawn object's transform in the scene | the Player Start actor of the map; ask if the map is binary | the position set on the player object at start |
| `camera` | the camera or spring-arm node and its script | the camera object, or its rig component | the camera or spring-arm component | the arguments of the camera constructor and the follow code |
| `seed` | calls that set a seed | calls that initialise the random state | random streams created with a seed | a seeded generator in the code |

Search hints for `seed`: `seed(`, `.seed`, `InitState(`, `FRandomStream`. In JavaScript, placement that
calls `Math.random()` directly is not seeded: record `null` and say so.

For engine API detail: if the gamedev plugin is installed, load the engine skill it provides (for
example `gamedev:godot-nodes-scenes` or `gamedev:threejs-scene-setup`). If it is not installed, name
that skill to the user as a suggestion and continue with what the files show.

## Checks

- The file parses: `node -e "JSON.parse(require('fs').readFileSync('game-records/baseline.json','utf8'))"`.
- Every non-null value can be traced to a file path or to the user's answer.
- `target_fps` is `null` or the number the user gave.
- `route` is short and contains no spaces, so it can be passed on a command line unchanged.
