---
name: cutscene-contract
description: >-
  Plans and builds a cutscene that leaves the game in the same state whether it is watched, skipped
  or cut off, and first asks whether a cheaper form tells it. Use when a game needs an intro, an
  ending, a boss entrance or a story scene, or hangs, loses control or repeats after a skip. Not for branching talk
  (gamedev:dialogue-systems).
---

# Cutscene contract

A scene is allowed to take the player's controls for one sentence the player needs. It is planned in one file that a
script can check, it shows and changes nothing, and one `finish()` leaves the game in the same state however the scene
ends.

The plan and the check run anywhere, also in a cloud thread; the state trials wherever the game's rules run. Building in an
editor and judging rhythm, acting and sound need the program and a person: `studio-core:where-work-runs`.

Source notes: none for this skill; it was added at the owner's request. The sources read on 2026-12-31 are linked in the
reference files. No engine's behaviour was run.

## The rules

| # | Rule | What the player notices when it is broken |
| --- | --- | --- |
| 1 | The scene has a sentence: what the player knows afterwards that play does not show | a scene to be skipped |
| 2 | The timeline carries picture and sound. Everything that lasts is set by `finish()` | after a skip the door stays shut, the boss never comes |
| 3 | The end and the skip run the same `finish()`, and running it twice does no harm. A save holds the time before the scene or after it, never the middle | the game hangs after a skip, a quit or a double press |
| 4 | There is one camera at every moment, and it shows the shot's subject | a frame of nothing, or of the play camera |
| 5 | Pause and skip are two different buttons, and the skip key does nothing in play | a lost scene, a blow nobody asked for |
| 6 | It plays when its file says so, and never again on a retry | the same seven seconds before every attempt |

## Do this

1. Read the engine and its version from the project (`studio-core:engine-version-check`). Find in the code who owns time,
   input, the camera, the HUD, sound, the save and the retry. Keep the existing controls. Read `design/narrative.md` and
   `design/art-bible.md` when they exist.
2. Write the sentence and choose the form with `${CLAUDE_SKILL_DIR}/references/scene-forms.md`. If a cheaper form carries
   it, say so with one reason before you build. The user decides; a scene they ordered is built. Play itself and words
   during play are level or interface work: stop here and name the skill for it. For portraits and panels the steps
   hold too, with each picture as one shot that has a `subject` and no camera.
3. List what this game cannot show (faces, hands, contact, missing clips) and plan the shots round it. Look at the clips and
   models that exist before you name one.
4. Write the scene file as `${CLAUDE_SKILL_DIR}/references/scene-file.md` describes it, times taken from the voice or from
   the lines read aloud. Check it, and repeat the check after every change:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/scene-check.mjs" cutscenes/<id>.json --names cutscenes/names.json
   ```

5. Build the rough cut: the real cameras and times in the engine, the models or grey volumes that are there, hard cuts,
   text on the screen. No light, no effect, no camera move yet. Show it to the user as a played scene, or as one picture
   strip with the time under each frame, and wait for their word on order and timing. Nobody there to ask: go on, and
   write into the report that nobody approved it. In a game without an editor the scene's clock and its way in have to
   stand before there is anything to see: begin step 6 with this one.
6. Build `enter()`, the scene's own clock and `finish()` as `${CLAUDE_SKILL_DIR}/references/finish-and-skip.md` describes
   them. Let the code read the scene file when it can.
7. Run the trials of that page and compare the states:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/scene-check.mjs" compare watched.json left-first.json left-middle.json left-last.json
   ```

   Keep the ones that need no engine as automated tests in the project's own runner.
8. Look at stills: the first, middle and last frame of each shot and the frames on both sides of each cut, then the first
   second of play, at each frame shape the game runs in, an upright phone too. In each: is the subject there, in front and
   readable; does anyone stand in a rest pose, slide, or pass through something; is the HUD or a marker of play still on;
   does the text cover the subject. A flash of one frame is in no still: where frames can be stepped, draw them all once
   and let a script name those that differ most from both neighbours.
9. Then improve one thing per round (`studio-core:one-variable-iteration`): sound, light, one camera move, a better clip.
   Check the file after each, and the stills of the shots it touched.
10. Ask a person to watch it once, with sound, from the moment before it to the first seconds after it.

For building it in an open editor, load the engine's loop when its plugin is installed: `engine-godot:godot-run-fix-loop`,
`engine-unity:unity-editor-loop` or `engine-unreal:unreal-editor-loop`; for a browser game
`engine-web:web-real-input-playtest`, and `engine-web:web-audio`, because a browser is silent until the first key press or
click: an opening waits for one. If it is not installed, name it as a suggestion and follow the steps above. The Unity
and Unreal bridges have no timeline tool: in Unity write an editor script that builds the timeline from the scene file, and
ask before it is run; in Unreal the user sets the shots in Sequencer from the file, or allows a script by name. Other
parts, each only if installed, else as a suggestion: ambience and music `game-audio:sfx-ambience-music`, a spoken line
`gen-media:voice-with-kokoro`, a missing motion `gen-media:motion-with-motionbricks`, and `asset-pipeline:license-ledger`
for every file that is added.

## Verify

| Check | Expected |
| --- | --- |
| `scene-check.mjs` on every scene file | exit code 0, and each note is answered or accepted |
| `compare` of the watched run with each early exit | the same state; every ignored path has a reason |
| The skip input given five times in a row, and held past the end | at most one skip, and no command reaches the game |
| Retry, load and a second visit | the scene plays or not, as `plays` says, and the state holds what `finish` sets |
| Pause during a line | picture, voice and text stop and go on together |
| The game's own tests and recorded runs | the same results as before the scene was added |
| Stills of each shot | the subject is there, and nothing of play is left in the frame |

Report which of these ran and which did not. Say in words that nobody has watched it with sound, as long as nobody has.

## Common mistakes

- Setting the door, the quest or the boss from an event on the timeline. It works until someone skips.
- Skipping by a jump to the end, and trusting that the engine runs what lies between.
- Testing the skip once, in the middle, with one press.
- Inventing clip names. Print the list the project has.
- Giving a scene marks for its direction. The script finds faults, stills show faults, and neither says that it is good.
- Polishing the light of a shot that the rough cut would have thrown out.
