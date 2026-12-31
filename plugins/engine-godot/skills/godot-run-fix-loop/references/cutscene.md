# A cutscene in Godot

The Godot form of `cutscenes:cutscene-contract`. Load that skill first if the `cutscenes` plugin is installed; if it is not,
name it to the user as a suggestion. It decides whether the moment needs a scene, holds the plan file and lists the trials. This
page says how a scene is built, left and tried here.

Read on 2026-12-31 from the source and the class reference of Godot 4.8. No Godot was at hand: nothing here, the two scripts
included, was run. Confirm against the project's version (`studio-core:engine-version-check`), and call a script working only after
it ran in the project.

## Build: the scene plays from the plan file

One node has a clock of its own and works out camera, text, sound and poses from the time alone.
`${CLAUDE_SKILL_DIR}/kit/scene_player.gd` is that node in about 60 lines. It reads `cutscenes/<id>.json`, holds the cast in pose
with `AnimationPlayer.seek(t, true, true)`, and has one `finish()`. What the level has to supply stands at the head of the
file: `hold(on)`, `apply(finish)`, nodes named as in the plan, and an input action `skip_scene` that does nothing in play.

What the script leaves out: `blend` plays as a hard cut, and an `AnimationTree` on a figure has to be switched off in `hold(true)`,
or it overwrites the pose.

- Cut between cameras with `make_current()` on the next one. Setting `current` to false hands the view to whichever camera
  comes next.
- The first `Camera3D` that enters the tree becomes current by itself. Set `current` on the play camera.
- `fov` of the plan fits `Camera3D.fov` while `keep_aspect` is `KEEP_HEIGHT`, the default. With `KEEP_WIDTH` it is the horizontal angle.
- Add `cutscenes/*.json` to the export filter for non-resource files, and play one scene in the exported game.

## Build: the scene is on an AnimationPlayer

When a person made the scene in the editor, keep it, in one flat `AnimationPlayer`.

- No master animation that starts other players through Animation tracks. By the source neither a jump nor the end leaves the
  last clip surely in its end pose, and [a report](https://github.com/godotengine/godot/issues/104046) describes one frame of delay.
- Method keys may start a sound or a spark. They are deferred by default, so the keys of the last tick arrive after a `finish()`
  that hangs on `animation_finished`. Nothing that lasts belongs into one, and a method that a key calls returns at once when the
  scene is over.
- Long lists of keys are safer built with the `Animation` API (`add_track`, `track_insert_key`) and saved than written as
  `.tscn` text: one wrong count is easy to miss.
- For the plan file a script reads the times back: true keys on a camera's `current` are shots, text and audio keys are lines,
  Animation keys are cues (`track_get_key_time`, `track_get_key_value`). The rest of the plan stays by hand.

## Add-ons that may already be there

Both are MIT and read, not run. The user adds them; neither is needed.

- [Phantom Camera](https://github.com/ramokz/phantom-camera) (Godot 4.4 or later) moves the real camera between several set-up
  ones. A change is a move of one second unless its tween has the duration 0: check every hard cut. Focus and exposure
  animated on it play in the editor and not in the game.
- [Dialogue Manager 4](https://github.com/nathanhoad/godot_dialogue_manager) (Godot 4.6 or later) runs talk with a fixed id for each
  line: take these ids for `lines`. Its `skip_mutations()`, from 4.3.0 on, stops waiting for a running action and does not end
  it, so what lasts belongs into `finish()` here too. Read the version in the add-on's `plugin.cfg`.

## Leave

What each call does to a scene on an `AnimationPlayer`:

| Call | Values | Method and audio keys | Signal |
| --- | --- | --- | --- |
| `seek(end, true, true)` | at the end | none, except those at time 0 when `play()` came in the same frame | none: the player stops in silence, and an `await animation_finished` waits for ever |
| `seek(end, true)` | at the end | the last method key once more | none |
| `advance(1000)` | at the end | every method key, the last audio key of each track | `animation_finished`, without a loop |
| `stop()` | back to the first frame, also after a natural end | as `seek` | `current_animation_changed` |
| `stop(true)` | as they are | none | `current_animation_changed` |
| the end by itself | at the end | all | `animation_finished` |

`finish()`, in this order:

1. Mark the scene as over, and return if it already was.
2. `stop(true)` on the scene's player, `kill()` on its tweens (`kill` sets no last value and sends no signal), `stop()` on every
   sound player that the scene started by other means.
3. Give back what `enter()` took: places and clips of the cast, camera, HUD, music level, time scale, input.
4. Set everything in the plan's `finish`.

After a load or a retry behind a scene that is not shown again, `finish()` does nothing, because no scene is on. Call what sets the
result yourself: `level.apply(plan.finish)`.

## Input, pause and time

- Hold the player with a flag or `set_physics_process(false)`. `process_mode` disabled takes a body out of the physics by default,
  and a trigger it stands in can fire a second time when it comes back.
- `set_input_as_handled()` hides a press from `_unhandled_input`, not from `Input.is_action_pressed()`. Code that polls needs a gate
  of its own.
- A key held through the end: `Input.action_release()` does not help, because the next key repeat presses the action again. Remember
  which actions are down when `finish()` runs, and pass over each until `is_action_pressed()` has been false once.
- Leave `get_tree().paused` to the pause menu. The scene's node stays pausable, and then clock, picture and sound stop together. A
  skip from the menu calls `finish()` itself, which needs no processing.
- `get_tree().create_timer(s)` goes on during a pause unless its second argument is false. Read the scene's clock instead.
- Hold music by its volume, not by `stream_paused`: the end of a pause sets that to false.
- `Engine.time_scale` slows the scene's clock and not the sound. `enter()` sets it to 1 through whoever owns it, `finish()` gives
  it back.
- Start a scene from a trigger with `call_deferred`.

## Try the skip

`${CLAUDE_SKILL_DIR}/kit/skip_test.gd` plays the scene, leaves it on the first tick, in the middle, on the last tick and by the held
key, and compares the state each time with the watched run. The level needs a `dump()` that returns its state as a
`Dictionary`. Set the two paths at the top. The user runs it from a terminal, or Claude does in a session that has Godot:

```bash
godot --headless --path . --import
godot --headless --path . --fixed-fps 60 --quit-after 20000 --script res://tests/skip_test.gd
```

It has passed when the output holds `SKIP TEST 5 of 5` and no line with `ERROR`. The exit code says nothing. The fifth check is that
the watched state differs from a level in which the scene never ran: a dump that does not see the result would let every skip pass.
The dumps lie in the user data folder that the last line names, and `scene-check.mjs compare` of the `cutscenes` plugin reads them.

Under `--headless` nothing is drawn, and `await RenderingServer.frame_post_draw` never returns. The tools of this plugin's bridge do
not reach animations, and they drop the output of a game that ends by itself, so neither is used here.

## Pictures

```bash
godot --path . --write-movie /abs/out/frame.png --fixed-fps 30 --quit-after 240
```

- PNG gives one numbered picture for each frame. For the stills that the contract's `scene-check.mjs stills --fps 30` lists, the one at
  time `at` is number `floor(at * 30)` counted from the picture in which the scene begins.
- Write PNG or AVI. The OGV writer [can write without end](https://github.com/godotengine/godot/issues/126240).
- The size comes from the project settings or `override.cfg`, not from `--resolution`.
- In a cloud thread without a graphics card the same command works under `xvfb-run` with `mesa-vulkan-drivers`, never with `--headless`.
  Others measured 0.2 to 0.3 s for each frame of a modest scene. The log has to name `llvmpipe`. Judge light and frame rate on a
  real graphics card.

If the gamedev plugin is installed, `gamedev:godot-animation` has the detail of tracks and trees; if it is not, name it as a
suggestion.
