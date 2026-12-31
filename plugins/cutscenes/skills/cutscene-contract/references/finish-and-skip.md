# Leaving a scene

Cutscenes break as software. Remnant 2 had to repair two boss fights that
[stayed locked or did not start](https://mp1st.com/title-updates-and-patches/remnant-2-update-1-000-006-fires-out-for-heaps-of-improvements-this-august-8)
after the player had quit during a scene, and Cyberpunk 2077 a player who
[was stuck](https://www.shacknews.com/article/126175/cyberpunk-2077-patch-13-notes-free-dlc-and-bug-fixes-galore) after
skipping a dialogue. The studios do not say why. What this page prevents is the usual way to get there: a part of the
game's state that only the timeline sets.

## One way out

```text
enter(scene)   takes the controls and the camera, hides what does not belong in the frame,
               keeps what has to be given back
play(time)     picture and sound only, worked out from the time alone
finish()       1. stops the scene's sounds and animations
               2. gives back what enter() took
               3. sets everything in the scene file's "finish", last
               Called twice for one scene, it does nothing the second time.
               enter(), a load and a retry arm it again
```

- The order matters. Stopping an animation can put old values back, and a figure that is given back its old place undoes
  the end of the scene. Then the state says the bridge is down, and the picture shows it up.
- The natural end and the skip both call `finish()`. There is no third way out.
- A load or a retry that goes back to before a scene which is not shown again calls it too, or the gate stays shut. `enter()`
  has not run then, so there is nothing to give back. A save written after the scene already holds the result: `finish()`
  there would overwrite what the player has done since.
- `finish()` does not ask how far the scene got.
- A save is written before the scene or after `finish()`, never in between. A game that is closed during the scene comes
  back at the save before it, or straight after `finish()`: decide which, and write it into `plays`.
- The rules of the game stand still during the scene. Their clock, their random numbers and their step count go on after
  it as if it had not been there.
- The scene has one clock of its own, which stops on pause. Picture, sound and text read that clock.

A scene that stands before play, such as an opening, has nothing to take and nothing to give back. Its `finish()` is the
call that starts the game, and the first step of the rules comes after it.

A scene between two levels is of the same kind: the old level is over before `enter()`. `finish()` writes what lasts to
where the save keeps it and then loads the next level, which reads it when it starts. Nothing of the old level is given
back.

What `enter()` takes and `finish()` gives back: input, camera and its smoothing, time scale, HUD, music and ambience
levels, enemies and physics that were held, collision that was switched off, and the place and pose of everyone in `cast`
whom `finish` does not place. Where a figure stands somewhere else afterwards, that place belongs into `finish`.

## What an engine's own calls do

None of them is a skip by itself. Each leaves something half done, and each something else.

| | Ends a scene cleanly | Do not trust |
| --- | --- | --- |
| [Godot 4.8](https://docs.godotengine.org/en/4.8/classes/class_animationplayer.html) (read) | `AnimationPlayer.stop(true)`, called by `finish()` | `seek` to the end stops the player without any signal. `advance` runs every method key on the way. Plain `stop()` puts the first frame back |
| [Unity Timeline 1.8](https://raw.githubusercontent.com/needle-mirror/com.unity.timeline/master/Runtime/Playables/TimeNotificationBehaviour.cs) (read) | `director.Stop()`, called by `finish()` before it sets anything. `finish()` runs from the game's own code, never inside the `stopped` event | A jump to the end with `Evaluate()` can fire every signal that is left. The `stopped` event comes before the tracks have written their last state |
| [Unreal 5.9](https://dev.epicgames.com/documentation/en-us/unreal-engine/what-happens-when-my-cinematic-ends-in-unreal-engine) (run) | the player's `Stop()`, with `finish()` on `On Stop` | `Go To End And Stop()` loses every section that ended before the last frame, and every event: a door stood at 125 in place of 350 |
| [three.js r188](https://github.com/mrdoob/three.js/blob/r188/src/animation/AnimationMixer.js) (run) | a `finish()` of your own, and poses worked out from the time | After a clip that plays once has ended, `AnimationMixer.setTime()` shows its first frame or the rest pose |

The order of calls, what happens to input, HUD and pause, a script or two and the skip as a test stand on one page for each
engine: `references/cutscene.md` in `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop`,
`engine-unreal:unreal-editor-loop` and `engine-web:web-real-input-playtest`. If the engine's plugin is installed, load that skill and read
the page; if it is not, name it to the user as a suggestion and go by this one.

Read or run on 2026-12-31. Confirm against the installed version.

## The trials

Start the scene, leave it as the row says, dump the state at the first moment the player has control, and compare it with
the dump of a scene watched to the end (`scene-check.mjs compare`, with `--plan` for the scene file).

| Leave it | What it catches |
| --- | --- |
| on its first tick | something `enter()` has not set up yet |
| in the middle, during a line and during a blend | a sound, a text or a camera that stays |
| on its last tick | `finish()` run twice, or not at all |
| with the skip input given five times in a row | a skip that is taken twice, or a press that goes through to the game |
| with a movement key held, before and through the end | a character that runs off by itself |
| paused, then skipped | a clock that did not stop |
| by the retry or restart the game has, then again | the scene plays again where `plays` says it does not |
| by closing the game or reloading the page, then loading | half a state in the save |
| by hiding the window or the tab, then coming back | sound and picture apart |

The press that skips is not also a command. Take a skip key that does nothing in play. With the attack or the jump key the
first thing the player does after the scene is a blow nobody asked for, and dropping that one press is not enough: whoever
presses five times has let go of the key in between. A key that is held through the end counts only after it was let go.

For a game whose rules run without the engine the first seven rows are automated tests. The last two need the real
program.

## What the player is owed

- Every scene can be left, also the first time. Pause is [another button](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-108-difficulty-options.md)
  and works in every scene.
- One accidental press should not lose the scene: hold for a moment, or show "press again to skip". Say on the screen
  which.
- Subtitles are on, or offered [before the first scene](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-104-subtitles-captions.md).
  The speaker is named when the speaker changes.
- A player who asked for less motion or no camera shake gets it here too: cut between still cameras in place of moves.
- The first frame of play shows the hero from the play camera with the way on in it. A direction that is held keeps the meaning it had in the last picture until it is let go, or the
  hero runs back. How: `render-pipeline:camera-faults`, page `turning-and-cuts.md`, if that plugin is installed; if it is not, name it as a suggestion.
- No flashing. There are [published limits](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-118-photosensitivity.md),
  and this plugin does not measure them. [IRIS](https://github.com/electronicarts/IRIS) by Electronic Arts (BSD-3-Clause, the user
  installs it) reads a recording and names flashes. It misses some, and a pass is no certificate. On a Mac its Python port
  `iris-pse-detection` is the easier way. Stripes are looked at only when that is switched on, in the port with
  `iris scene.mp4 --pattern-detection`; the ready programs for Windows and Linux are from 2024 and good for flashes only.
