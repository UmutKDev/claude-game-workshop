# The finished game: what changed and who owns what

Owner: producer · Scope: the second build of Duskway, 2026-12-29 · The first build is what the other pages of design/ describe up to that day. Where this page and an older one disagree, this page is right until the older one is revised. The look has its own page again: [art-bible.md](art-bible.md), version 2.0.

## Why

[decided] The owner saw the first build and said that its last stage is not a finished game: it needs animation, environments, level design, characters and textures at least. The first build stays visible as stages 1 to 3, because the distance between a gray box and a finished game is what the example shows.

[decided] The owner agreed to outside assets: three CC0 packs by Kay Lousberg (KayKit Adventurers, Skeletons and Halloween Bits). `tools/pack-assets.mjs` packs the parts in use into `assets/`, 2.8 MB of about 19. `game-records/asset-ledger.json` records them. This replaces the older rule "not made from outside assets" for models and their textures. Sound, music and ground textures are still made in code.

## The eight stages

| Stage | File | What it adds |
| --- | --- | --- |
| 1 blockout | `src/stages/1-blockout.js` | Gray volumes. Every rule already works here |
| 2 light and grounding | `src/stages/2-light.js` | Sky, low key light, shadows, contact patches |
| 3 surface | `src/stages/3-surface.js` | The palette and canvas textures on the gray volumes |
| 4 characters and animation | `src/stages/4-characters.js`, `src/cast/poses.js` | The warden, the husk, the stalker, the archer with its bolts, and the keeper |
| 5 world | `src/stages/5-world.js`, `src/world/` | Ground, road surface, three regions of scenery, arches, the gate with doors, obstacles as models |
| 6 atmosphere | `src/stages/6-atmosphere.js` | Fog and mood by region, far ridges, lantern light, leaves, wisps and embers |
| 7 hit feel and sound | `src/stages/7-feel.js`, `src/audio.js` | Arc, flash, sparks, dust, bones, shake, hit stop, contact sound, footsteps, wind, music |
| 8 finishing | `src/stages/8-finishing.js` | Bloom, grade, vignette |

A stage changes no rule. The same demo gives the same event digest at every stage.

## The rules that are new

- [decided] The road is 540 m, 72 seconds, in three regions of 180 m: `forest` (The Ember Wood), `graveyard` (The Quiet Rows), `court` (The Broken Court). `REGIONS` in src/route.js.
- [decided] The start of each region is a checkpoint, and so is the last stretch before the keeper (`STOPS` in src/route.js). A checkpoint gives all hearts back. A retry starts at the last one passed. N starts again from the first. A won run starts again from the first. `run.checkpoint`, and `state.from`.
- [decided] An enemy sleeps at its post until the runner is `wakeGap` away, then gets up (`huskRise`, `stalkerRise`, `archerRise`) and comes. Where it is met does not depend on how long the run has lasted.
- [decided] Three hearts. A blow costs one and is followed by one second in which nothing hurts. It replaces the one-touch loss of the first two versions: with four minds on the road a single mistake was the end too often.
- [decided] Each kind has a mind of its own, a small state machine in `MINDS` of src/state.js, and none draws a random number: the same presses always meet the same answer, so a player can learn it.
- [decided] New events: `enemy-woke`, `checkpoint`, `enemy-dodged`, `bolt-loosed`, `bolt-struck`, `blocked` and `hurt`. `run-started` carries `from`. src/state.js says what each carries.

## The third pass: speed, minds, movement, menu

[decided] The owner played the second build and asked for four things: a faster game, better animation, better enemies and a tidier menu.

| Asked for | Before | Now |
| --- | --- | --- |
| Faster | 6 m a second, 3 m a second of steering, 90 s | 7.5 and 4.5, 72 s; drawn between two steps, so a display faster than 60 Hz shows no stutter |
| Enemies | Husks walked straight, stalkers turned | See the table below |
| Animation | One strike, stiff capes, one way to rise | Three strikes in turn and a full turn for the last hit point; a lean into each turn; capes that hang and stream; two ways to rise; leaps, dodges, aiming, shield; dust under the feet, bones that bounce |
| Menu | A title and two plates, a line of stage keys always in the corner | One stack of screens: title, pause, settings, how to play, how it was built, loss and win. Each loss says what to do about it |

| Kind | What it reads | What it does | The answer |
| --- | --- | --- | --- |
| Husk | The runner's line, from 22 m | Leans towards it, leaps from 7 m and cannot turn in the leap | Strike as it leaves the ground, or step aside |
| Stalker | The runner's line from 16 m, and a swing begun 5.8 to 11 m away | Cuts in; jumps 2.2 m aside from that swing, once | Wait, then strike |
| Archer | The runner's line, until 20 steps before it looses | Shows the line on the road, looses, reloads; stops when the runner is within 13 m | Step off the line, or strike the bolt |
| Keeper | The side the runner is on | Comes again on the other side, then behind a shield, then down the middle | Follow it, and strike when the shield comes down |

## The opening

[decided] The owner asked for a short opening of 6 to 8 seconds that plays when the player starts from the title: the closed gate behind the warden, a husk getting up from the road, the warden, and one line of text. The player can skip it, and then the run begins.

- [decided] `cutscenes/opening.json` is the plan and is what plays: `src/cutscene.js` reads the cues, `src/shot.js` the cameras. A time or a camera is changed there and nowhere else.
- [decided] It shows and changes nothing. No step of the run is made while it is on. Its end and the skip are one call, `leave()`, which starts the run as the title did before.
- [decided] The run goes on from its last picture: the camera ends on the follow camera, and the husk is brought as far up as the first step of a run finds it.
- [assumed] It plays each time the player starts from the title, and never on a retry, on N, in the demo or in a recording. It needs its cast, so it plays at stages 5 to 8.
- [assumed] Enter skips on the second press; the first one asks for it on the screen. Space does not skip, because it is the swing.
- [assumed] The line: "There is no way back. There is only the road." No voice: the warden's face does not move.
- [open] The owner has not seen the order and the timing of the four shots, and nobody has heard it.

## Level design by region

| Region | Teaches | Tests | Rest |
| --- | --- | --- | --- |
| The Ember Wood | One husk, one more, then the first block | A group of three across the lines | Before the first stalker, which comes alone |
| The Quiet Rows | The first archer stands alone behind two husks | Two stalkers on two lines; an archer that shoots over a husk | After the arch and before the last stalker |
| The Broken Court | Nothing new | A stalker before three husks; a stalker with an archer behind it | The quiet walk to the keeper |

`GROUPS` in src/route.js places an enemy by the point at which it reaches the runner, so the table can be read as the player meets it.

## Rules every view module keeps

1. No wall clock and no `Math.random`. Time is `ctx.clock`, `ctx.moment.seconds` or the step count; random numbers are `ctx.seeded(n)` for a layout and `ctx.random()` for an effect.
2. `exit` puts back what `enter` changed (`changes()` in src/visual/kit.js) and disposes of what it made. Never dispose of an asset: clone, or share it and leave it alone.
3. A stage file imports nothing from `three`: it comes through `ctx.THREE`, so node can load the file.
4. The road reads first: what to strike, what to steer round and where the road ends are clear at running speed in every region.
