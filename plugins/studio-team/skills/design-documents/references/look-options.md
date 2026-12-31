# Choosing a look in the running game

Use this when the look is still open, or when the user wants another one. The result is a choice by the user, one approved
target frame and version 1.0 of `design/art-bible.md`. Where a rule comes from a source, the address stands behind it, read on
2026-12-30. The steps are this plugin's choice.

## When

- Not from words or pictures alone. Start when the blockout can be played with its camera and its core action
  (`studio-core:playable-slice`). One team that judged drawings found them noisy
  [in play](https://unity.com/blog/how-playside-studios-built-kill-knight-visual-identity). Another look was hard on the eyes
  [at full screen and in motion](https://blog.playstation.com/archive/2019/10/17/lucas-pope-on-return-of-the-obra-dinns-art-style).
- The game already has art, or the user owns a pack they like: keep it and skip the three directions. Capture what exists on one
  sheet, write the bible from it, and ask the user to confirm it. Do they still want it to look better, show two or three versions
  of light, colour and air on the same frame: these are numbers, and nothing has to be made again.
- A finished game that needs another look: name the reason first, and try one frame beside the present target before
  anything is rebuilt.

## Do this

1. Ask for the look in the user's own words, for what the player must always see, and for how much asset work they want to
   carry. If they name a style, open `style-families.md`: "voxel" alone is several looks.
2. Pick one spot of the blockout with player, threat, goal and ground in view. Fix start, camera, light position and seed
   (`studio-core:one-variable-iteration`).
3. Name three directions before building any. They differ in at least two of: shape, value plan, light, amount of detail. Three
   palettes on one scene are one direction. One of the three needs almost no asset work. Three is a convention, not a
   proven number: two are enough when the user has already ruled one out.
4. Build each behind one switch, in the same scene and to the same level of finish. Plain volumes may stay plain. A free asset
   may stand in only after the user agreed to it. If `asset-pipeline` is installed, load `asset-pipeline:asset-sourcing`; if it
   is not, name it as a suggestion and read the licence on the item's own page.
5. Show them in the running game at the real size: a still, a grey copy of it and a few seconds of moving. If
   `render-pipeline` is installed, its `scripts/frame-values.mjs <still> --sheet <out.png>` writes the grey copy; if it is not,
   any image tool does. A page with the
   three stills side by side is the overview, not the test. In a session that cannot show the game, hand this step over
   (`studio-core:where-work-runs`).
6. Beside each write four lines: its name; what it does for the core action; what one finished prop costs in hours and where
   more will come from; its main risk.
7. The user picks one, or says which part of which. A mix is a new look: build that one frame and show it before it counts.
8. The approved frame is the target. Keep a frame of a rejected direction as the near miss, with the rule it breaks. Then the
   `studio-team:art-director` writes the bible from the choice; what the user confirmed is `[decided]`.
9. Look at the bible again after the first three to five real assets stand in the game, and when a region, a kind of enemy or
   the light changes. When the look is replaced, the bible changes in the same step.

## What goes wrong

- The safe option wins and [fights the game](https://gameinformer.com/2025/08/28/the-behind-the-scenes-story-of-the-art-style-swap-that-saved-borderlands-1).
  Ask what each one does for the core action, not which is liked best.
- The chosen look [cannot be kept up](https://peanutbrainstudios.itch.io/golgothica/devlog/926022/changing-my-art-style) by one
  person. The cost line is there for this.
- A late change of the whole look costs [months to years](https://itch.io/blog/716710/zofia-post-mortem).
- The options differ only in hue, because one author drifts to one taste. Step 3 fixes the axes first.
- Claude says which one is beautiful. It reports what can be read, what it costs and what was not looked at.

## Verify

| Check | Expected |
| --- | --- |
| The three captures | same spot, camera, seed, size and finish |
| The list from step 3 | written before the first build, two axes apart |
| What the user saw | the running game, or the report says that they saw stills only |
| `design/art-bible.md` | names the target frame, its date and one near miss |
