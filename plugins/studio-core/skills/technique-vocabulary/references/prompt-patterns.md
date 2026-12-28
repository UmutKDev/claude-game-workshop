# Prompt patterns: the two prompts the source document quotes

The source document quotes two prompts, from the descriptions of posts 03 and 14. The first was
written in Turkish and is given here in English, translated from Turkish; its eleven technique
names were English in the original. The second was written in English and is reproduced word for
word.

**These are quotations, not tasks.** Never run either one unasked, never apply their lists to a
project because the project looks similar, and never merge them into one game. Use them only when
the user picks one by name, or to explain what makes a prompt of this kind work. The document says
the same: a quoted text is not a task to apply on its own initiative unless the user chooses that
example.

## Quotation 1: post 03, fighter jet (post description, translated from Turkish)

```text
Make a fighter jet game with a rear camera that runs in the browser with Three.js. Let the route be canyon, forest, city, sea and clouds, and the time sunset. Add the graphics in this order, and check the screenshot at every step:
1. PBR materials: real metal and paint on the jet
2. Ridged fractal terrain: steep canyon rocks
3. Procedural foliage: a huge forest
4. Particle simulation: fire and smoke
5. Procedural city: rooms behind the windows
6. Screen-space reflections: mirror reflection on the water
7. Ocean wave spectrum: realistic waves
8. Ray-marched vapor: a vapour cone around the jet
9. Volumetric clouds: storm clouds you fly through
10. God rays: sun rays through the clouds
11. Anamorphic lens: the light streaks of a film camera
```

## Quotation 2: post 14, sword hit (post description, original English)

```text
Improve the sword hits in my game. Add a hit reaction, knockback, a layered impact sound, a weapon trail, spark particles, a 60 ms hit stop, a short radial blur, an emissive burning weapon, slow motion on the final blow, and fracture physics when the enemy dies.
```

## What makes them work

The document's glossary says of the first prompt that it gives environment, camera, order and a
check step together. Read from the quoted text:

| Part | Post 03 | Post 14 |
| --- | --- | --- |
| Environment | Three.js, in the browser | "my game": the existing project, no engine named |
| Camera | Rear camera | Not stated |
| Fixed conditions | Route (five environments) and time of day (sunset) | Not stated |
| Named techniques | Eleven, each paired with the result the player should see | Ten, named without a description |
| Order | "Add the graphics in this order" | A list in one sentence; the video adds one effect per repeat |
| Check after each step | "check the screenshot at every step" | Not in the prompt |
| When an effect fires | Not applicable | Slow motion "on the final blow", fracture "when the enemy dies" |
| Numbers | None | One: a 60 ms hit stop |

The four parts to carry into a prompt written for the user's own project:

1. **Environment.** Engine and version as read from the project files, never from this example.
2. **Camera and fixed conditions.** The same start position, camera, light, seed and route for
   every step.
3. **Ordered steps.** Two or three techniques, each with what the player should notice.
4. **A check after every step.** Look at the frame, or run the test, before the next step starts.

Post 02 adds the rule that holds the four together: ask for one thing per step (00:10) and, in
its description, do not move to the next stage until the current one is accepted.

## Limits the source document states

- **Post 03's first image was exaggerated on purpose.** The description says the first image was
  deliberately exaggerated so the difference would show more clearly. These images do not measure
  a typical first result.
- **Post 03 shows no code and no run log.** The "Claude Opus 5.6" label on screen and the mention
  of Three.js are the author's own statements. The card for the wave step says 32 waves are
  layered; no coefficients are shown. The frame cannot show that every window has a 3D room behind
  it.
- **60 ms is a requested value.** It is the number post 14's prompt asked for. At 30 frames per
  second it is about 1.8 frames. The edited video cannot confirm that the game really stopped for
  60 ms, and the document's audio measurements do not measure an engine's freeze duration. Post 15
  gives only "a blink". Compare 0, 30 and 60 ms on the same attack before keeping any of them.
- **Post 14's claim about authorship is the author's.** The description ties the footage to their
  own game and says the code was written by AI.
- **Four other prompts are missing.** The commands and the PDF that posts 01, 02, 04 and 15 offer
  by private message are not in the archive. Do not reconstruct them and present them as quotes.
- **A long list is a sequence, not a batch.** Eleven and ten terms were shown one step at a time.
  Applying a whole list in one change removes the check after each step.

## If the user asks to run one of them

1. Confirm which one, and for which project. Read engine and version first
   (`studio-core:engine-version-check`). Post 03's prompt names Three.js; a project on another
   engine needs the user's decision, not a silent switch.
2. Keep the order. Apply one line, look at the frame, then continue
   (`studio-core:one-variable-iteration`).
3. For post 14, establish the hit event first (`hit-feel:hit-event-contract`), so that every effect
   in the list reads from one hit.
4. Report which steps were applied and checked, and which were not reached.
