# A cutscene in Unreal

The Unreal form of `cutscenes:cutscene-contract`. Load that skill first if the `cutscenes` plugin is installed; if it is not, name it to
the user as a suggestion. It decides whether the moment needs a scene, holds the plan file and lists the trials. This page says how
a scene is built, left and tried here.

Run on 2026-12-31 in Unreal Engine 5.9.0 on macOS, in Play-in-Editor without a window, about 90 plays of small sequences with moving
actors, spawned actors, one to three cameras and events. Sound, skeletal animation, sub-sequences, network play, packaged games and
any picture were not tried. What is only read says so. Other versions differ: confirm in the project's own.

## Build

With the editor's own server (`references/epic-mcp.md`) the sequence can be built and read back by tools. The names and the scripts
here are those of 5.9. In 5.8 (read) take the Sequencer toolsets that `list_toolsets` shows and `describe_toolset`; the scripts were
not tried there. UnrealClaude has no tool for Sequencer: with 5.7 the user sets the shots from the plan file.
[ue-mcp](https://github.com/db-lyon/ue-mcp) (MIT, read, not run) has some for 5.4 to 5.9, and it writes pictures through the camera cuts.
It puts a C++ plugin into the project, compiled there except on Windows with 5.7 to 5.9, it can run any Python, and its setup takes
the entry of Epic's own server out of the client's settings (it keeps a backup, and `--dry-run` shows the plan). Name it to the user
with these facts, and leave the choice there.

1. Let the engine teach the tools. Its own skills are read with `ToolsetRegistry.AgentSkillToolset.GetSkills` and full paths; a short
   name gives an empty answer without an error:
   `/AnimationAssistantToolset/Python/animation_toolset/skills/sequencer_core_PY.SequencerCoreSkill` and
   `.../sequencer_camera_PY.SequencerCameraSkill`.
2. Build. The chain that worked, arguments from `describe_tools`:

   | Under | Tools, in order |
   | --- | --- |
   | `LevelSequenceEditor.LevelSequenceEditorBlueprintLibrary` | `CreateLevelSequence` |
   | `LevelSequenceEditor.LevelSequenceEditorSubsystem` | `OpenLevelSequenceAsync`, later `CreateCameraBinding` for each shot, `AddActors` |
   | `SequencerScripting.MovieSceneSequenceExtensions` | `SetDisplayRate`, `SetPlaybackRange`, `GetTracks`: the camera cut track is found there |
   | `SequencerScripting.MovieSceneBindingExtensions` | `FindTracksByType` for the transform track of a binding |
   | `SequencerScripting.MovieSceneTrackExtensions` | `GetSections`, `AddSection` |
   | `SequencerScripting.MovieSceneSectionExtensions` | `SetRange`, `SetCameraCutBinding`, `GetNumericChannels`, `AddDoubleKey`, `SetCompletionMode` |
   | `EditorToolset` | `AssetToolset.SaveAsset`, `LevelToolset.SaveCurrentLevel` |

3. Export and check. `${CLAUDE_SKILL_DIR}/kit/export_scene.py`, sent through `PythonScriptingTools.execute_python`, reads the length, the
   cuts and the cues back. Take over only the times, by hand; the ids stay the plan's. Its `names` are the list for `scene-check.mjs
   --names`. Neither the tools nor the engine's `SequenceValidator` report a gap or an overlap between two cuts.

Traps that were met:

- Open the sequence first. Without that, adding actors returns nothing and a camera binding comes back with an all-zero id, both
  as success.
- An added actor has a transform track already. A second one is accepted, and the two are averaged: the actor goes half the way.
- Frames are whole frames of the display rate, and the end frame is not part of a section. Raw properties are in ticks.
- A new section restores its state when it ends, unless the project's settings say otherwise.
- A new camera carries keyed tracks for focal length, focus and aperture on its `CameraComponent`. A lens set on the actor is overridden:
  change the key. `fov` in the plan is vertical: focal length = 13.365 / 2 / tan(fov / 2) in mm for the default filmback.
- For a long scene Epic recommends one camera and one cut for each shot sequence (read).

The player's own figure in a scene is a stand-in that is bound to the real pawn at run time. Epic describes
[two ways](https://dev.epicgames.com/documentation/en-us/unreal-engine/how-to-reference-the-player-in-unreal-engine-cinematics); with both the
stand-in and the pawn bound, two of them are on the screen (read).

## The way in and out

`${CLAUDE_SKILL_DIR}/kit/make_scene_actor.py` makes both for a moment inside a level: a Level Sequence actor, and a Blueprint actor whose
`PlayScene` starts it, whose held skip key calls `Stop()`, also while the game is paused, and whose `Finish` hangs on `On Stop`. Fill in the
constants at its top: the values that last come from the script under "Try the skip". It makes a new asset and changes the open
level, so commit first and ask the user. Run it once for each scene. Tried in 5.9.0: watched, left in its own tick, on the first and the
last tick, by a real held key, after five short taps, while paused, with the skip key held since before, with two scenes in one level,
and with a movement key held over two plays: the states were equal. Closed in the middle it left no error in the log.

What it leaves to the project: the trigger that calls `PlayScene`, the save, the HUD widgets, a hint on the screen that says how to skip,
and the pause menu. In a C++ project the same three parts go into the class that owns the scene.

- Graphs are written as text with `BlueprintToolsets.BlueprintDslToolset` `Write`; `Docs` explains the language, `FindNodeReferences` gives
  a node's exact name, and the engine's `BlueprintBasicsSkill` the rest. The target of a call is the pin :`self`.
- A held movement key is still down when the scene ends, and the pawn runs off with it. The kit ignores movement until it was let go.
  `SetIgnoreMoveInput` counts its calls: one too many, and the player never walks again.
- An actor that takes input swallows its key for all others. The kit takes input only while its scene is on.
- `SetLasting` sets world places, a parent before what is attached to it.

## Leave

**The skip calls `Stop()` and nothing else. `finish()` hangs on the player's `On Stop`. Pause at End is off.**

This passed every trial: watched, left in the tick it was started, on the first, a middle and the last tick, five times in a row, with
the scene paused, with the game paused, and from inside an event of the sequence. `finish()` ran once each time.

What each way leaves of an actor that rises from 50 to 350 under a Keep State section, left half way:

| Way | The actor | Its section had ended before the last frame | Events not yet passed | `On Stop` | `On Finished` |
| --- | --- | --- | --- | --- | --- |
| watched to the end | 350 | 350 | run | yes | yes |
| `Stop()` | 182 | stays where it was | do not run | yes | no |
| `Go To End And Stop()` | 350 | stays where it was | do not run | yes | no |
| position to the end with `Jump` | 182, and it then reports a finished scene | stays where it was | do not run, but for one on the target frame | yes | yes |
| position to the end with `Play` | 350 | 350 | run | yes | yes |
| the same while the scene is paused | 200 | 350 | run | no: input stays locked | no |

So `Go To End And Stop`, which Epic's pages name for skipping, loses every section that ends earlier, and every event. `finish()` sets
what lasts, and then the plain `Stop()` is enough.

- By the time `On Stop` fires, restored actors, view, input, HUD and pawn are already given back. Stop first, then set: here the order
  comes by itself.
- `On Stop` fires too when the level closes or the game ends. `finish()` first asks whether there is still a player controller, and
  writes the save one tick later: on the way out that tick does not come, and the save stays the one from before the scene.
- A `finish()` called straight from an event of the sequence is partly undone, because the stop waits until the event is over. Let the
  event call `Stop()`.
- Pause at End holds everything, input included, while `On Finished` already fires. Whoever wants the held last picture calls
  `Stop()` afterwards.
- `Finish Completion State Override`: Force Restore State undoes everything the scene did, Force Keep State leaves the game looking
  through a scene camera. Leave it at None.
- Spawned actors with the owner External stay after the scene, and every further play adds one. What is to stay, `finish()` spawns.
- A second play begins at frame 0 and runs the events again. Kept actors stand at their end until their section begins: let
  `enter()` set the start.

## Input, HUD and pause

- `Disable Movement Input`, `Disable Look At Input`, `Hide Hud` and `Hide Player` of the playback settings come back on every real stop.
  They do not remember what was before: a pawn or a HUD that the game had hidden is shown afterwards. If that can be, `finish()` sets it.
- `Hide Hud` reaches the old HUD class only. Widgets made with UMG are hidden and shown by `enter()` and `finish()` (read).
- The view goes back to whatever the game looked through before.
- Pausing the game pauses the sequence, and it goes on from the same frame. A skip out of the pause menu works.
- After a load or a retry behind a scene that is not shown again, `Finish` does nothing, because no scene is on. Call what sets the
  result yourself, in the kit `SetLasting`, when the level begins.

## Try the skip

`${CLAUDE_SKILL_DIR}/kit/what_a_skip_loses.py`, sent the same way, plays the sequence once to its end and three times to an early
`Stop()`. Its answer names what only a watched scene leaves behind, in the form of the plan file:

```json
{"finish has to set": {"Chain.place": [600, 200, 250], "Bridge.turn": [0, 0, 0]}}
```

`turn` is roll, pitch, yaw. The plan's `leaves` and `finish` have to name these, and `finish()` has to set them. It looks at place, turn, size and
visibility of the bound actors and components. Lights, materials, poses, spawned actors, other properties and what events do are
yours to list, and `bound to nothing` names bindings it could not follow.

Then try the game's own way in and out with all nine trials of the contract, and dump the state with a script. A real key press comes
from `InputToolset.InputToolset.ApplyInput`, here Enter held for 0.7 s:

```json
{"request": {"entries": [{"key": {"keyName": "Enter"}, "value": {"x": 1, "y": 0, "z": 0}}], "durationSeconds": 0.7}}
```

Test in Play-in-Editor, never by scrubbing: closing a sequence in the editor puts every animated value back. A call of more than about
two minutes is given up by Claude Code (read); split a long test.

Without a window there are no stills. A script can still ask in each tick which camera looks (`get_view_target`), whether the subject's
bounds lie inside its frame, and what a line from the camera to it hits first. In one trial that found a bridge that rose out of its
shot. It does not replace looking: say that nobody has seen the picture.
