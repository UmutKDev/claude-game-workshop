# A cutscene in Unity

The Unity form of `cutscenes:cutscene-contract`. Load that skill first if the `cutscenes` plugin is installed; if it is not, name it
to the user as a suggestion. It decides whether the moment needs a scene, holds the plan file and lists the trials. This page says
how a scene is built, left and tried here.

Read on 2026-12-31: Timeline 1.8.13, Cinemachine 3.1, Input System 1.20, and the reference of Unity 6. No Unity was at hand. The three
scripts of the kit passed a C# compiler against stubs written by hand; they were not compiled or run in Unity. Read the editor
version first (`studio-core:engine-version-check`). From 6.6 Timeline and Cinemachine carry the editor's version number; propose no
package version from another line.

## Build

Neither bridge can finish a cutscene by its tools: bindings, camera shots and signals have none. A script does it, from the plan file.

| Script in `${CLAUDE_SKILL_DIR}/kit/` | Does |
| --- | --- |
| `BuildScene.cs` | makes the `.playable`, its director in the open scene, a camera for each shot, and the voices, sounds and clips with their bindings. A second run replaces the timeline. Names the cues it could not build |
| `ExportScene.cs` | writes a built timeline back as JSON: clips by the plan's ids with start and seconds, what is bound, signals |
| `Cutscene.cs` | `Enter()`, the skip, the end and `Finish()` in the order below, for the Input System |

They need Timeline, Cinemachine 3 (Unity 2022.3 or later) and, for `Cutscene.cs`, project-wide input actions (Unity 6). Look into
`Packages/manifest.json` first and copy nothing when one is missing: a file that does not compile keeps the project out of play mode.

Copy the first two out of the plugin into the project. Ask the user before each run: they change the open scene. The user commits first.

- With Unity's command line (`references/unity-cli.md`) they lie outside `Assets`, take the plan's path as an argument, and
  `--dry-run true` is the compile check they still lack:

  ```bash
  unity command script run --file AgentScripts/BuildScene.cs --entry BuildScene.Run --args '["cutscenes/drawbridge.json"]' --dry-run true
  ```

- With MCP for Unity they lie in `Assets/Editor`. After the compile, `execute_code` runs `return BuildScene.Run("cutscenes/drawbridge.json");`.

What the builder leaves to the project: subtitles (Timeline has no track for them), moving cameras (`eyeEnd`, `aimEnd`), `from` and
`to`, and a cue that names neither clip nor sound. In the plan a path in `audio` begins with `Assets/`, or the file cannot be loaded.

When the builder is changed or written anew, keep these lines of it:

- The asset is created on disk before its first track, or tracks and clips are not saved.
- Each shot has an `exposedName` of its own, or all of them show the last camera.
- Animation tracks are set to `ApplySceneOffsets`; the default starts root motion at the world's origin.
- An activation track that you add is set to `Revert`; the default keeps whatever a skip left. It hides its object outside its clips.
- The length stays based on the clips. With a fixed length the last shot is already off at the end.

After a change in the Timeline window: export, copy start and seconds into the plan by id, from the tracks named Voice and Sound only
the start, and check the plan again. Any entry under
`signals` is a question: does something that lasts hang on it?

## Leave

Wrap mode Hold, no jump, and `Finish()` from `Update`. In this order:

1. Return if it has run, and set the flag before anything else.
2. `director.Stop()`. No `time = duration` and no `Evaluate()` before it.
3. Give back what `Enter()` took.
4. Set everything in the plan's `finish`, places and poses included.
5. `CinemachineCore.ResetCameraState()`, so that the play camera does not swing over. Leave it out for a wanted blend.

Why so:

- `director.stopped` comes before activation tracks write their last state and before Cinemachine lets the camera go. What
  `finish()` sets inside that event is written over. With Hold it does not come at all.
- The usual advice to set the time to the end, call `Evaluate()` and then `Stop()` can fire every signal that had not fired. The source
  leaves it open, and nothing here needs the jump.
- The natural end is `director.time >= director.duration - 0.001` in `Update`. That the time rests at the end with Hold is read from the
  source and not documented: watch once that the scene ends by itself. Do not use `state`: a pause changes the state too, and in 6.0 and 6.1 a
  director [can go on past its end](https://issuetracker.unity.com/issues/6909/playabledirectors-state-remains-set-to-playing-even-when-the-timelines-time-property-exceeds-its-duration).
- After `Stop()` a figure with an Animator Controller goes back to it. Place and pose afterwards are the work of `finish()`.
- A signal may start a sound. It never opens the door.
- After a load or a retry behind a scene that is not shown again, `Finish()` does nothing, because no scene is on. Call what sets the
  result yourself: the action you give to `Enter()`.
- The Cinemachine brain leaves the shot's field of view and clip planes on the main camera. A play camera with a script of its own:
  switch script and brain over in `Enter()`, and give back lens, place and script in `Finish()`.

## Input, HUD and pause

- Project-wide input actions are all on from the start. Give the skip an action map of its own, switched off when the game starts and
  on only in the scene, and leave pause in a map that stays on.
- An action of type Value, such as Move, reads a held key as soon as its map is on again, and the character walks off. Switch
  each action on when none of its keys is down (`Cutscene.cs` does). When `Finish()` loads the next level, a key held across the load
  counts there at once.
- The director runs on Game Time, and a pause sets `Time.timeScale` to 0 together with `AudioListener.pause`. `director.Pause()` lets the
  figures drop back to their controllers.
- Look at three things before the first frame: a hit stop that holds the time scale at 0 freezes the scene too; an Input System
  set to Fixed Update reads no key at time scale 0; a Cinemachine brain with Ignore Time Scale goes on during a pause.

## Try it

In play mode, all nine trials of the contract. On the first tick an activation track that was never evaluated writes nothing. The
dump is the contract's, plus the enabled action maps, as JSON at the first step of play; `compare` it with the watched run. A project with the Test Framework keeps it as a PlayMode test.

With Unity's command line an agent can press the key itself (`runtime simulate_key`) and take a still at a scene time (`job wait`
with a capture); see `references/unity-cli.md`. With MCP for Unity the user plays the steps.

If the gamedev plugin is installed, `gamedev:unity-animation` has the detail of Animator Controllers; if it is not, name it as a
suggestion.
