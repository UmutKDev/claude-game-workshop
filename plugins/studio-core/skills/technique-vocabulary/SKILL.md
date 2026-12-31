---
name: technique-vocabulary
description: >-
  Turns one quality such as "make the hit epic", or a pasted list of graphics terms, into two or
  three named techniques, each with what the player notices, how to apply it and how to test it. Use
  when a request wants one quality of one thing, or lists terms. Not for several areas or a general
  "better" (make-it-better).
---

# Technique vocabulary

A general wish becomes two or three named techniques chosen for the stated goal. Each one carries
what the player notices, how to apply it and which test judges it. This skill produces the plan. It
does not apply it.

Source notes: post 01 (00:02.7), post 03 (00:04.4), post 04 (00:02.1), post 14 (00:02), post 02 (00:10).

## The lesson and its limit

Posts 01, 03, 04 and 14 each replace a general request ("make it realistic", "make the hit epic") with a
list of named terms. A named term tells the model what to build and tells you what to look for in
the frame. That is the half to keep.

The other half is how the terms were added. Each post adds one term per step and shows the frame
after it. Post 03's prompt says to check the screenshot at every step. Post 02 says to ask for one
thing per step and not to move on until the step is accepted. A general word is too little. A whole
list in one pass is too much: when the frame changes, nobody can say which term caused it or which
one cost the frame time.

Post 03 states that its first image was exaggerated on purpose, so its before-and-after pair does
not measure a typical first result. Do not promise the user the same jump.

The studio-core UserPromptSubmit hook points at `studio-core:make-it-better` first, which answers a
user who names areas and no technique. It comes here for the terms of one of them.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls. Answer in the user's language. Keep technique names in English, as the source
   posts do, and explain each one in the user's language.
2. Restate the wish as what the player should notice. If it still fits several readings, ask the
   one question whose answer changes the choice. Do not infer genre, engine, platform or target
   frame rate from an example.
3. Open one glossary, the one for the domain of the goal:

   | Goal is about | Read |
   | --- | --- |
   | Shape, surface, material, shadow, light, screen colour | `references/glossary-geometry-light.md` |
   | Terrain, vegetation, water, clouds, particles, motion paths, art style | `references/glossary-nature-motion-camera.md` |
   | Hits, reactions, impact sound, freeze, shake, finishers | `references/glossary-hit-character-audio.md` |
   | File formats, tools, agents, MCP, licences | `references/glossary-files-agents-licences.md` |

   How something one sees is built, from fur to tone mapping, stands with the engine, if its plugin is installed: `engine-web:web-layer-switches`,
   `engine-godot:godot-layer-switches`, `engine-unity:unity-layer-switches`, `engine-unreal:unreal-layer-switches`. The glossaries hold what the source posts showed.
4. Choose two or three rows that serve the goal. Three is the ceiling for one area in one round, not for
   a message that names six areas or a pasted list of twelve terms: say of each what becomes of it, now, later, already there or left out and why.
5. Write three lines for each chosen technique, and cite the post and timecode from
   `references/source-index.md`:

   ```
   Shadow map: post 01 (00:18.3), post 04 (00:18.1)
   Player notices: a dark shape under and beside the car, away from the light, so its height above the road reads.
   Apply: one directional light casts shadows; the car casts and the road receives.
   Test: same camera, once in sun and once in shade, shadow off and on.
   ```

6. Order the plan: shape and layout, then materials, then light and shadow, then atmosphere and
   particles, then screen effects. Post 02 builds in that direction (00:05.4 to 00:08.9), and
   posts 01, 03 and 04 all finish with a screen-wide look step.
7. Hand the plan to `studio-core:one-variable-iteration`: one technique per step, against the frame
   recorded in `game-records/baseline.json` (the user can run `/studio-core:baseline`), looking at the
   frame after every step.
8. For engine API detail go through `studio-core:skill-routing`. If the gamedev plugin is
   installed, also load `gamedev:game-visuals` for a look or `gamedev:game-feel` for a hit; if it
   is not, name it to the user as a suggestion and continue.

If the user pastes a term list or asks for one of the posts' prompts, read
`references/prompt-patterns.md` first. The quoted prompts are source material, not tasks.

## From a wish to named techniques

A general word usually hides one of these player problems. The first attempt, the sign of success
and the owning skill for each row are in `studio-core:symptom-triage`; this table only names the
techniques.

| Behind the wish | Techniques to consider first | Glossary |
| --- | --- | --- |
| The car seems to float | Shadow map, ambient occlusion (after checking wheel contact) | geometry-light |
| Turns are hard to read | Blockout for road width and the follow camera; atmospheric scattering and particles only afterwards | geometry-light |
| The forest is sparse or slow | Procedural foliage, instancing | nature-motion-camera |
| Speed and depth are unclear in flight | Aerial perspective, volumetric clouds, rocks nearby for scale | geometry-light, nature-motion-camera |
| It is unclear whether a hit landed | Hit reaction, impact sound, both bound to one hit event | hit-character-audio |
| The blow is strong but control suffers | Hit stop, camera shake, slow motion on the finisher, one at a time | hit-character-audio |
| A model, texture or sound is missing | None: this is sourcing and licence, not a technique | files-agents-licences |

Hit rows start with `hit-feel:hit-event-contract`. Look rows are added one layer per step: load
`render-pipeline:staged-scene-build` for the order; the user can run `/render-pipeline:add-layer`
for a single layer. The forest row needs `perf-budget:benchmark-route` before and after. The last
row goes to `asset-pipeline:asset-sourcing`. Each of these belongs to another plugin of this
marketplace: load it if it is in this session's skill list; if it is not, name it as a suggestion
and continue with the plan.

## Verify

- The plan names two or three techniques. Each has the three lines and a citation that exists in
  `references/source-index.md`.
- Every test names the fixed frame (start position, camera, light, seed, route) and compares that
  one technique off and on.
- After each step, the thing the player was meant to notice is visible in the frame. If it is not,
  remove the technique before adding another.
- With everything chosen switched on, the road edge, the target's silhouette or the hit itself is
  still readable. Compare against the same frame with the effect off.
- Report which of these checks you ran and which you could not run.

## Common mistakes

- Applying a whole list (the posts name 10, 11 and 12 terms) in one change. The posts add them one
  step at a time.
- Choosing a term because it is on a list. Choose it because it answers the player's problem.
- Reading a term as a guarantee. A normal map shows relief and opens no real hole. Screen-space
  reflections miss what is outside the frame. An emissive weapon may light nothing around it. The
  limit column of each glossary lists these.
- Taking numbers from an example. 60 ms is the hit stop that post 14's prompt asked for. 16.7 ms
  and 33.3 ms are example frame budgets for 60 and 30 FPS.
- Believing a label. A technique name on screen does not prove the code uses that technique.
- Combining every example into one game before the user has chosen a project.
