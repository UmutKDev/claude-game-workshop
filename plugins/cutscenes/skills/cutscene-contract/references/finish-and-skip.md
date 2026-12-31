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

## Why a jump to the end is not enough

An engine's own jump does different things to the events it passes, so nothing the game needs may hang on one. A game that
plays its scenes with a clock of its own can pass over this table.

| | Events between here and the end | The end itself |
| --- | --- | --- |
| [Godot 4.8](https://docs.godotengine.org/en/4.8/classes/class_animationplayer.html), `AnimationPlayer.seek()` | passed over; without `update_only` the nearest method key before the target still runs | no `animation_finished` |
| Godot 4.8, `AnimationPlayer.advance()` | all run | `animation_finished` comes |
| [Unity Timeline 1.8](https://raw.githubusercontent.com/needle-mirror/com.unity.timeline/master/Runtime/Playables/TimeNotificationBehaviour.cs), time set while playing | signals in between fire | as played |
| Unity Timeline 1.8, `Evaluate()` | none in that call; some can still fire on the next played frame | with the wrap mode Hold the director [does not stop](https://discussions.unity.com/t/simple-suggestion-to-prevent-performance-issues-caused-by-timeline-playabledirector/1569312), so nothing may wait for its `stopped` event |
| [Unreal 5](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Runtime/MovieScene/EUpdatePositionMethod), position set with `Play` or `Jump` | `Play` runs them, `Jump` does not | each track's own [Keep State or Restore State](https://dev.epicgames.com/documentation/en-us/unreal-engine/what-happens-when-my-cinematic-ends-in-unreal-engine); Restore State on the Level Sequence actor overrides every track |
| [three.js r188](https://github.com/mrdoob/three.js/blob/r188/src/animation/AnimationMixer.js), `AnimationMixer.setTime()` | your own code decides | a finished one-shot action stays switched off when time goes back; reset it |

Read from documentation and source on 2026-12-31, not run. Confirm against the installed version.

## The trials

Start the scene, leave it as the row says, dump the state at the first moment the player has control, and compare it with
the dump of a scene watched to the end (`scene-check.mjs compare`).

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
- No flashing. There are [published limits](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-118-photosensitivity.md),
  and this plugin does not measure them.
