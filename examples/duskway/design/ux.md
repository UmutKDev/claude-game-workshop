# UX: Duskway

> Written for the first build: six stages, 270 m, no outside assets. The second build is in [finished-game.md](finished-game.md), which is right where the two disagree.

Owner: ux-designer · Scope: milestones 1 and 2 and the six stages, as built · Reads: every document under design/ (design/owner-answers.md is the owner's word), index.html, src/, tests/, tools/, README.md, the four builders' reports and the lead's observations of 2026-12-28 · This page describes a built game: each line marked decided names the file, the owner's answer or the report that shows it. It is not a playtest result. What was run stands under "Checked" in each section and what was not under "Not checked"; in the lead's words, "Nobody played the game as a person would" and "Nobody listened to the sound".

## Control map
Input device: [decided] a keyboard in a desktop browser (user's goal). Touch is the template's four buttons and no more (user's goal; index.html lines 78 to 87).

- [decided] Engine: three.js 0.188.0, pinned by the import map of index.html (lines 41 to 48); no build step, and package.json holds only `node --test`. Every row below is read from the input code and kept as it is.

| Action | Input | Read from | Mark |
| --- | --- | --- | --- |
| Swing the staff | Space or J; touch button "Swing" | src/input.js line 7; index.html line 85 | [decided] |
| Steer left; steer right, while held | Left arrow or A; Right arrow or D; the two arrow touch buttons | src/input.js lines 9 and 10; index.html lines 80 and 81 | [decided] |
| Retry | R or Enter: one press, at any time, with no confirm; touch button "Start / retry" | src/input.js line 8; src/run.js lines 64 to 68; index.html line 84 | [decided] |
| Start the first run | The retry input: start and retry are one input (design/owner-answers.md, 3) | src/input.js line 8; src/run.js lines 82 to 88 | [decided] |
| Pause | None: no key and no menu | src/input.js lines 6 to 13 hold no such key | [decided] |
| Choose the stage | 1 to 6 while the game runs, as 1 to n; `?stage=<1 to 6>` on load, 6 without it | src/input.js line 12; src/options.js line 47; design/owner-answers.md, 10 | [decided] |
| Sound off and on | M while the game runs; `?sound=0` on load | src/input.js line 11; src/main.js lines 47 and 73; design/owner-answers.md, 10 | [decided] |
| Camera shake off | `?shake=0`, or the reduced-motion setting the browser reports; no key | src/options.js line 53; design/owner-answers.md, 10 | [decided] |

- [decided] Keys are matched by position (`event.code`, src/input.js lines 5 to 13). Every action of the run has a key that is not a letter (the arrows, Space, Enter), and the start plate names that key first (src/hud.js line 5). M has no such twin: on a keyboard layout that moves M the plate's "M" names another key, and `?sound=0` is the way round (open question 2).
- [decided] A held key acts once: key repeat starts no second swing and no second restart (src/input.js line 43). The game's keys do not scroll the page (line 42), and a key pressed with Ctrl, Cmd or Alt stays the browser's (line 41).
- [decided] Steering lasts as long as the key or button is down, and left and right together steer nowhere. A retry or a window that loses focus drops what is held, so a key still down after a retry steers again only once it is pressed again (src/input.js lines 20 to 34 and 50).
- [decided] After `run-failed` or `run-won` the swing and steer inputs raise nothing and only R or Enter act: no step runs in an ended run (src/state.js line 91; src/run.js line 100), so a swing pressed a moment too late cannot restart the run.
- [decided] With `?demo=1` the swing and steer keys are not read; R, Enter, 1 to 6 and M still are (src/input.js lines 15, 16 and 30). No touch button switches a stage or the sound (index.html lines 78 to 87).
- [decided] Checked in node, synthetic, with hand-made event objects: the key map, key repeat, the shortcuts left alone, 1 to 6 and M, held steering, the touch buttons and the demo (tests/view.test.mjs lines 178 to 251). `npm run check` exits 0 with 430 tests passing (game-records/iterations.md, entry 50).
- [decided] Checked with key events a tool sent to the page (builders' reports; lead's observations): Enter and R started and retried; Space and J swung and hit; A, D and both arrows steered; the keys 1, 2, 3 and 6 switched the stage and its label, and 4 and 5 the stage (lead, 2026-12-29); M switched the options line; the Left arrow left `scrollY` at 0; J before the start and Space and J after a fail raised no swing. In the steering runs a script ran the ticks, so the key path was real and "the passing of time is not" (core-2 report).
- [open] Not checked, in the reports' words: "A held key (key repeat), a key held across a restart, a hidden tab for 5 s and the touch buttons were not exercised with real input: the tool sends press and release only" (core-1); "A steer key held across a restart, and Space and J in one tick, with real keys: not run" (core-2); nobody won a run in real time, because the pane's key action "cannot hold a key and cannot be timed against the run" (lead); "Other browsers, other machines" (lead).

## HUD
Only what the player needs to make the next decision.

- [decided] During a run the plate is hidden and the HUD says nothing about the run (src/hud.js lines 20 to 23 and 37): what to strike, the keeper's hit points and the gate are read in the world. There is no score, timer, health or progress bar (design/vision.md, "What the game is not").
- [decided] The keeper's hit points show on its body only, as three marks, one for each hit point left; the HUD shows no number (design/owner-answers.md, 12; src/stages/1-blockout.js line 188).

| Element | Shows | Where | Hidden when |
| --- | --- | --- | --- |
| [decided] Start plate | "Duskway" · "Space or J: swing the staff" · "Arrows or A and D: steer" · "Enter or R: start" (src/hud.js line 5) | 12% from the top, centred (index.html line 59) | from the first `run-started` until the page is loaded again (src/hud.js line 37); never shown with `?demo=1`, `?selftest=1` or `?record=`, where the run starts on load (src/hud.js line 31; src/options.js line 50) |
| [decided] Fail plate | The cause in words: "A husk reached you", "The keeper reached you", "You ran into a stone block" or "You left the road"; then "Enter or R: run again" (src/hud.js lines 6 to 13 and 38) | the same place | on `run-started` |
| [decided] Win plate | "The keeper fell. You are through the gate." · "Enter or R: run again" (src/hud.js lines 14 and 39) | the same place | on `run-started` |
| [decided] Options line | "1 to 6: stage (<label>) · M: sound on" or "off" (src/hud.js line 19). Built by the owner's answer 10, which gives the shake no key, so the "0: camera shake" of the earlier page is gone (core-1 report, differences) | the last line of each plate (src/hud.js line 24) | during a run |
| [decided] Stage label | The number and name of the highest stage switched on, "1 blockout" to "6 finishing" (src/stages.js line 115) | top left corner (index.html line 57) | never in live play; under `?capture=` and `?record=` it is hidden with the plates and the touch buttons (src/main.js line 83; core-1 report, differences) |
| [decided] Touch buttons | Left and right arrows; "Start / retry" and "Swing" | bottom left and bottom right (index.html lines 62 and 78 to 87) | under `?capture=` and `?record=` only: they also show on a desktop with a keyboard (open question 4) |

- [decided] Look: text #f4efe6 on a plate of #14121c at 75%, a system font at 1rem with the title at 1.5rem, the same in every stage (index.html lines 54 to 60; design/art-bible.md, Palette, Interface).
- [decided] The HUD is DOM text over the canvas and holds no three.js (src/hud.js lines 1 to 3). A recorded frame is the canvas alone: it carries no plate, and a stage label only when `?caption=` has the game draw one in (design/owner-answers.md, 13; src/record.js lines 24 to 33 and 52).
- [decided] The options line shows the switch, not what can be heard: at stages 1 to 4, which are silent (design/owner-answers.md, 14), it still reads "M: sound on" (src/stages.js line 117). The state of the camera shake shows nowhere on the page (open question 3).
- [decided] Checked in a browser, by the builders: the start plate on load; "A husk reached you", "You left the road" and "You ran into a stone block" after those fails; the win plate after the demo's win; no plate after a restart and none in a recorded frame (core-1 and core-2 reports). The lead read the label "6 finishing" after the key 6.
- [open] Not checked: no report names the plate "The keeper reached you" as seen, and node has no HUD test: core-1 skipped it because "plates were checked in the browser". What a plate covers was not judged: it starts 12% from the top, the horizon lies 11.5% from the top at 1280 by 720 (core-2 report), and no recorded frame carries a plate. Never run: "a window resize in live play" (core-1); it "was a dispatched event, not a real resize of the window" (visual). From stage 4 on "A lantern post near the camera stands in the lower right corner of the frame" (lead), where two touch buttons sit, and beyond the read zone a post can meet a husk on a bend (game-records/iterations.md, entry 33).

## Menus and flow
[decided] page load -> start plate, no step runs (src/run.js lines 35 and 88) -> R or Enter -> run -> `run-failed` or `run-won`: the run stops (src/state.js line 91) and a plate shows -> R or Enter, one press -> run
- [decided] Retry is one press of R or Enter from a run, a fail plate or a win plate (user: "R or Enter restarts at once, to the exact initial state"). Built: it is taken at the start of the next tick at any time scale and is never buffered, with no confirm, countdown or fade, and the run record is made new (src/run.js lines 64 to 68 and 82 to 87). A retry never shows the start plate again (src/hud.js line 37).
- [decided] Start: the first run waits for R or Enter (design/owner-answers.md, 3). Sound does not wait for that key: the audio context is made in the first key or pointer press of any kind (src/input.js lines 40 and 51; src/audio.js lines 216 to 228; feel report, differences), so a `?demo=1` page is silent until a key is pressed.
- [decided] Pause: none is built. [assumed] None is wanted: a run lasts about 45 s (user's goal) and a retry costs one key; the owner has not said so. When a hidden tab comes back, its first tick is capped at 0.1 s, so the run goes on from where it was (src/main.js lines 16 and 134); no plate is shown for it.
- [decided] Fail and goal: plates over the stopped run, not screens of their own. The fail plate names the cause, and both plates end with the retry line (src/hud.js lines 38 and 39).
- [decided] A stage switch or M opens no menu, shows no plate and neither restarts nor stops the run; the stage label and the options line follow it (src/main.js lines 51 to 54; src/hud.js line 35). A stage switched on in mid-run builds its look from the current state (design/owner-answers.md, 9).
- [decided] First view: a plain address opens at stage 6 with the start plate over it (src/options.js line 47), and "No document names a default stage" (core-1 report, differences). The slice is `?stage=1` (open question 1).
- [decided] Checked: after each retry sent as a key event the run record equalled a fresh one, from a fail and from the middle of a swing (core-1, four retries; core-2, R after the edge fail and Enter after a block fail) and 12 ticks after the final blow, in its slow motion, with the ticks run by a script (feel report). The key 3 "switched the running game to stage 3" (lead).
- [open] Not checked: a retry from the win plate with a real key (node only: tests/run.test.mjs line 173); "a hidden tab for 5 s" (core-1); a whole run in real time: "A whole run played with real keys at stage 5 was not done" (feel).

## Feedback
One row per event of the GDD.

- [decided] Each "Seen" cell names first what stage 1 shows, with no sound and no effect (src/stages/1-blockout.js lines 175 to 189), then what stage 5 adds (S5: src/stages/5-feel.js, with its values in src/feel/values.js). Stages 1 to 4 are silent (design/owner-answers.md, 14), so the stage 1 part alone carries each event. "Heard" points at design/audio-direction.md; src/audio.js builds it.
- [open] The last column is still a requirement: `?shake=0` was shown to leave the other layers as they are, and nobody looked at a shake-off frame beside a shake-on frame.

| Event | Seen | Heard | Still reads with shake off |
| --- | --- | --- | --- |
| `run-started` | [decided] The plate clears and the run record is new, so runner, enemies and marks stand at their first places (src/hud.js line 37; src/run.js line 84). S5 drops arc, flash, sparks and shake offset (src/stages/5-feel.js lines 68, 110, 144 and 175). | no cue; every voice stops and the wind starts once | Required: no shake is tied to it. |
| `swing-started` | [decided] The staff sweeps ahead and is at full extension in the first step that can strike (src/stages/1-blockout.js lines 178 to 180; core-1 report, entry 05). S5: a pale crescent at the staff's tip for 0.14 s (layer 10). | the air sound | Required: no shake is tied to it. |
| `hit` | [decided] Husk: its mark goes out and it lies flat, in the step of the hit. Keeper: one of its three marks goes out and it is thrown back along the road; on the third it lies flat (src/stages/1-blockout.js lines 183 to 188). S5: the struck body alone in the accent colour for 0.1 s (11; a felled husk flashes lying down), 14 sparks (12), a hit stop of 3, 4 or 6 ticks, a camera shake of 0.05, 0.1 or 0.18 m over 0.2 s (13), and on the keeper's last hit slow motion at 0.3 for 0.7 s. | the contact layers, by `targetKind` and `felled` | Required. Shown, synthetic: with `?shake=0` the camera offset stays zero and the frozen ticks, flash, sparks and arc are the same as with shake on (tests/feel.test.mjs line 263; feel report). |
| `swing-missed` | [decided] The staff finishes its sweep and returns, and nothing else answers. S5: the arc alone, with no flash, sparks, stop or shake (tests/feel.test.mjs line 251). | silent, by intent | Required: a miss has no shake. |
| `run-failed` | [decided] The run stops where it ended (src/state.js line 149), and the fail plate names one of four causes (src/hud.js lines 8 to 13). | the falling thud; the wind drops under it | Required: no shake is tied to it. |
| `run-won` | [decided] The runner reaches the gate line, the run stops (src/state.js line 156) and the win plate shows (src/hud.js line 39). | the two rising tones | Required: no shake is tied to it. |

- [decided] No event flashes the whole screen: the flash changes the material of the struck body's torso, head and bar and nothing else (src/stages/5-feel.js lines 106 to 116). [assumed] One body for 0.1 s, with two hits at least 34 steps (0.567 s) apart (src/audio.js, `contact`), stays under the general practice limit of three flashes in a second. That is arithmetic, not a measurement, and the bloom of stage 6 widens the flash (visual report, entry 14).
- [decided] Checked on recorded frames of the scripted demo: at the hit on husk 11 stage 5 shows the arc, the husk in the accent colour on frames 7 to 13, 14 sparks and one pose held on frames 7 to 10; a miss shows the arc and nothing else (feel report). The lead looked at the six stage frames: "On every stage both kerbs and the next husks stay readable". At the final blow, stage 5, "the keeper flashes, sparks fly, and slow motion holds the runner near the keeper at frame 40"; at stage 4 "the keeper falls with no feedback".
- [open] Not checked: "Nobody listened to the sound", and frame times were not measured (lead). "All FEEL values are untried by a person"; "Whether the contact sound lands on the contact frame for a person: not measured"; "Live play at the display's own rate was not judged" (feel). "Nothing was watched in motion at stages 2 to 6" (visual).

## Accessibility options
| Option | Default | What it changes | Mark |
| --- | --- | --- | --- |
| Camera shake | on; off where the browser reports reduced motion | It can be turned off (user's goal): `?shake=0` (design/owner-answers.md, 10). Off starts no shake and leaves the camera where the follow camera put it (src/stages/5-feel.js line 176; src/scene.js line 60). | [decided] |
| Camera shake: what off leaves alone | | Arc, flash, sparks, hit stop, slow motion and sound stay as they are (tests/feel.test.mjs line 263). | [decided] |
| Hit stop and slow motion | on from stage 5 | `?off=hit-stop` turns both off together; the slow motion has no switch of its own (src/stages/5-feel.js lines 199 to 213; feel report, differences). | [decided] |
| Sound | on from stage 5 | M, or `?sound=0`, turns all sound off. `?off=ambience` turns the wind off alone, and `body`, `attack`, `tail` and `fall` likewise (src/audio.js lines 235 to 264). No volume per bus, no slider and no options screen. Every event reads with no sound, as it must in stages 1 to 4. | [decided] |
| One stage 5 picture layer at a time | on | `?off=10`, `11`, `12` or `13` turns the arc, the flash, the sparks or the shake off alone (index.html lines 15 to 17; src/stages/5-feel.js line 218). | [decided] |
| Colour is not the only cue | always | Roles differ by value, shape and motion in the gray stage 1 too, and a hit point is a mark that is there or gone (src/stages/1-blockout.js line 188). The plates differ by their words (src/hud.js lines 8 to 14). | [decided] |
| Text size | the browser's | HUD text is 1rem or larger (index.html lines 54 and 60), so the browser's zoom and font size scale it. A plate's lines do not wrap (line 59): at a large zoom or in a narrow window a plate can pass the window's edges. | [decided] |

- [decided] Order for the shake: `?shake=` in the address wins, then the reduced-motion setting, then on. A recording reads the address only, so one set records the same on every machine (src/options.js lines 52 and 53; tests/options.test.mjs line 39).
- [decided] The plate is a `role="status"` element, so a screen reader is told when it changes, and the two arrow buttons carry spoken names (index.html lines 74, 80 and 81).
- [open] Not checked: "The reduced-motion setting was not changed in the browser; its order against `?shake=` is tested in node only" (core-1); "the pane reports prefers-reduced-motion false and I found no way to emulate it" (feel). No report names a screen reader, a browser zoom or a narrow window. "The pointer path to the audio context (touch buttons) was not checked in the browser, only keys" (feel).

## Later
| Screen or option | Why it waits |
| --- | --- |
| [decided] A settings screen, a pause menu, volume sliders | "menus beyond start and retry" are out of scope (user's goal) |
| [decided] A touch layout beyond the four buttons, and touch buttons for stage and sound | "a mobile layout beyond the template's touch buttons" is out of scope (user's goal) |
| [decided] A keeper counter in the HUD | there is no number on the HUD (design/owner-answers.md, 12) |
| [decided] A key for the camera shake | "it needs no key" (design/owner-answers.md, 10) |
| [assumed] Rebinding | every action of the run already has two keys, one of them not a letter |
| [assumed] A tutorial | the start plate names the keys, and the first husk of a 45 s route is the lesson |
| [assumed] A progress bar, a timer, a score | the world carries the progress, and the game has no score (design/vision.md) |
| [assumed] Other languages | the texts of src/hud.js lines 5 to 19 are in one language, which is enough for one loop |

## Open questions
1. [open] First view. A plain address opens the finished game, stage 6, with the start plate over it, and no document chose that. Should the page open at stage 6, or at stage 1, so that a reader climbs the stages with the keys 1 to 6?
2. [open] M is matched by key position and has no key that is not a letter, so on a layout that moves M the plate names the wrong key. Leave it, match M by its letter, or give it a second key? A change to a binding is the owner's to make.
3. [open] Should the options line say what is true at the current stage, for example "sound: from stage 5" at stages 1 to 4, and show the state of the camera shake? `?shake=0` stands only in README.md and in a comment of index.html.
4. [open] The touch buttons show on every device, over the lower corners of the picture. Keep them so, as the template has them, or show them only after a first touch?
- [decided] No longer open: the keys beyond the owner's list are 1 to 6 and M, and the shake has no key (design/owner-answers.md, 10); R or Enter starts the first run (3); a README frame carries no plate, and a label only by `?caption=` (13); the keeper's hit points stay on its body (12); the template's touch buttons are left, right, start/retry and swing (index.html lines 78 to 87).

## Next
[assumed] studio-team:qa-lead acts next and needs the "Not checked" lines of this page as cases for a person at a keyboard: a held key, a key held across a retry, a hidden tab, the touch buttons, the reduced-motion setting, a retry from the win plate, the plate "The keeper reached you", a plate over the far road at 1280 by 720 and at a large zoom, and a run won in real time at `?stage=1`. The owner answers open questions 1 to 4. Suggestions, because no other plugin was named as installed: engine-web:web-playtester presses every row of the control map; render-pipeline:frame-reviewer, named in design/owner-answers.md, 18, judges a live frame with a plate on it; hit-feel:combat-feel-engineer tries the stage 5 values with the shake on and off; a person listens, as design/audio-direction.md asks.
