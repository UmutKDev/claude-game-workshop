---
name: skill-routing
description: >-
  Chooses the smallest set of skills for a game task from this marketplace and the linked gamedev
  and threejs-skills catalogs, and separates skills reachable in this session from ones only
  recommended. Use when a task fits several skills, or the user asks which skill to use or plugin to
  install. Not for reading the engine version (engine-version-check).
---

# Skill routing

Scope is decided first, then one starting skill, and a second skill only for a separate need. Every
skill named to the user is marked as reachable in this session or as a suggestion. Nothing is
installed on the user's behalf.

Source notes: the "Choosing a task with Awesome GameDev Agent Skills" section: its scope rules, its "Task and source" table (posts 01, 02, 03, 04, 13, 14, 15) and its engine-choice paragraph.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls.
2. Establish what is reachable. A skill is reachable when its `plugin:skill` name appears in this
   session's skill listing. Anything else is a recommendation, however well the document describes
   it. A Markdown file in the conversation installs nothing. User-run actions of this marketplace
   are written `/plugin:name`. The user starts them, so name them as commands, not as skills to
   load. They may be absent from the listing even when installed: treat an action as available
   when another skill of its plugin is listed.
3. Decide the scope before choosing a skill:

   | Scope | Start with | What it means |
   | --- | --- | --- |
   | From an idea to a playable game | `gamedev:game-loop` | Build a first playable version, play it, fix the most important problem, try again. On an existing game keep its engine and version. Method here: `studio-core:playable-slice`. A known genre starts with `game-genres:genre-playbook`, things made of cubes with `game-genres:voxel-game`, if that plugin is installed. |
   | Testing one idea | `gamedev:prototype-fast` | A small trial that answers one question. Example: two camera distances on the same turn. Does the player notice the turn earlier? Method here: `studio-core:one-variable-iteration`. |
   | Fixing an existing bug | The first skill in the matching row below | Reproduce the fault, start with that one skill, and retest under the same conditions. Move to a second skill only when a separate need appears. Method here: `studio-core:symptom-triage`. |

4. Split the task in two. This marketplace gives the method and the check: fixed frame, one
   variable, measurement, licence record, hit contract, evidence report. Its engine plugins
   (`engine-godot`, `engine-unity`, `engine-unreal`, `engine-web`) hold the engine's own form of a
   method, and the method skill names the one to load. The catalogs give engine API detail. Take
   the method skill first, then at most one catalog skill.
5. Word every upstream skill conditionally. If the plugin is installed, load the skill. If it is
   not, name it to the user as a suggestion and continue with what is reachable.
6. Tell the user in one line which skills are in use and which are suggestions. Answer in the
   user's language.
7. Nothing here or in the catalogs fits, and the user wants a skill for it: if the `find-skills` plugin is installed, load
   `find-skills:find-skills`, which searches the open directory skills.sh; if it is not, name it to the user as a
   suggestion. The search words leave the machine, so use general ones and never the name of the game or a client. Read
   a result's `SKILL.md` and licence before you recommend it: nobody here has reviewed it. The user installs.
8. If the project files or a test environment cannot be reached, say which information is missing
   and give a test plan the user can run. Do not present the plan as a result.

## Task table from the source document

The checks were written for the scenes in the posts. Adapt the scene, keep the shape of the check.

| Task (posts) | Upstream skills, first one first | How to check the result | Method and records here |
| --- | --- | --- | --- |
| 01, 04: a turn cannot be seen while driving | `gamedev:camera-systems`, `gamedev:level-design` | At the same speed, change the camera follow distance first. If the turn is still hidden, test the roadside object that blocks the view separately. | `studio-core:one-variable-iteration` against `game-records/baseline.json` (the user can run `/studio-core:baseline`); `render-pipeline:follow-camera-readability` |
| 03: the Three.js flight scene is too dark | `gamedev:threejs-scene-setup`, `gamedev:threejs-materials-lighting` | With direction and camera fixed, change the light first, then the material. Check the jet's silhouette and the approaching rock in the same frame. | `render-pipeline:light-and-grounding`, then `render-pipeline:surface-detail` |
| 03, 04: the forest raises frame time | `gamedev:performance-optimization`, `gamedev:procedural-gen` | Regenerate the scene with the same random seed and route. Record draw calls and frame time before and after. | `perf-budget:benchmark-route`, `perf-budget:draw-calls-and-instancing`, `game-records/perf-log.jsonl` |
| 02, 13: model and environment do not match | `gamedev:create-game-assets`, `gamedev:game-visuals` | Inspect the scale and texture of the model at the same position. Keep camera and model fixed while changing the lighting. | `asset-pipeline:import-checklist`, `game-records/asset-ledger.json` |
| 14, 15: sword contact feels weak | `gamedev:game-feel`, `gamedev:audio-design` | Add the hit sound alone first, then the short freeze. On a miss neither fires. | `hit-feel:hit-event-contract` first, then `hit-feel:impact-layers` and `game-audio:impact-sound-layers` |
| 15: the command after contact is lost | `gamedev:input-systems`, `gamedev:physics-tuning` | Give the same input shortly before, during and after the freeze. Watch how many times the command is processed. | `hit-feel:input-through-freeze` |
| 03: restarting the web build | `gamedev:web-game-playtest` | With a playable build: start with real key or touch input, fail, start again. Check score, control state and browser errors. | `studio-core:restart-and-state-reset`; with the engine-web plugin installed, `engine-web:web-real-input-playtest`, and the user can run `/engine-web:playtest` |

Not in the document: for a floaty jump, jump height or coyote time start with `gamedev:platformer`. Keep the peak height, shorten
the fall, and check that the first platform is still reachable.

**The engine changes the skill, not the method.** The document gives three different project
examples. Damage written twice in one attack: in Godot inspect collision events with
`gamedev:godot-physics`, in Unity with `gamedev:unity-physics`. Damage correct and only the spark in
the wrong place: in Unreal inspect the contact point and the effect's direction with
`gamedev:unreal-niagara`. In all three, `hit-feel:hit-event-contract` states what "once" means,
and the engine plugin holds the engine's own form of it: `engine-godot:godot-hit-signals`,
`engine-unity:unity-hit-triggers`, `engine-unreal:unreal-hit-overlaps`.

## How this relates to the gamedev router

`gamedev:router` picks among the catalog's own skills, 83 in the full bundle with the router
counted. It detects the engine from project files and the task from the request, opens one skill,
and reads a second only for a specific remaining problem. Installed from its own marketplace, the
catalog may also add a session-start line asking for the router to be loaded first; the entry in
this marketplace carries no hook. If that line is present, follow it. The two do not compete:

| Question | Answered by |
| --- | --- |
| Which catalog skill fits this engine and task? | `gamedev:router` |
| Does this task need a fixed frame, a measurement, a licence record, the hit contract or an evidence report, and which plugin here owns it? | this skill |
| Which catalog entry do we hand over to after the method step? | `references/catalog-map.md` |

## Bundles and prefixes

The gamedev catalog is published as bundles. This marketplace links the full one, `gamedev`. The
smaller ones come from the upstream marketplace.

| Bundle | Skills | Holds |
| --- | --- | --- |
| `gamedev` | 83 | The router and all 82 skills |
| `router` | 1 | The router alone; it routes among whatever else is installed |
| `godot` / `unity` / `unreal` | 16 / 9 / 6 | One engine each |
| `ebitengine` / `web-engines` / `other-engines` | 1 / 7 / 12 | Go 2D; browser playtest, Phaser, PixiJS, three.js; Bevy, pygame, Love2D, Defold, Roblox |
| `disciplines` / `genres` / `workflows` | 16 / 9 / 6 | Cross-engine technique; genre templates; game loop, jam, prototype, publishing, docs |
| `game-starter` | 3 | `game-loop`, `game-visuals`, `web-game-playtest` |

- A full install puts 83 descriptions into the skill listing, and Claude Code drops descriptions
  when the listing outgrows its share of the context. A smaller set may suit a project better, for
  example `router`, one engine bundle and `disciplines`. Installing the full bundle beside a
  smaller one duplicates entries.
- The prefix is the bundle that was installed: `gamedev:godot-physics` under the full bundle,
  `godot:godot-physics` under the engine bundle. This marketplace writes `gamedev:<name>`; use the
  prefix the listing shows.
- threejs-skills is a separate plugin with 18 skills, all named `threejs-*`. The gamedev catalog
  has three of its own (`threejs-scene-setup`, `threejs-gltf-loading`,
  `threejs-materials-lighting`). Pick one to start with, not both.
- Never install a plugin, a package or an MCP server for the user. Name the bundle, say what it
  adds and let the user decide. The upstream commands are quoted in `references/catalog-map.md`.

## Verify

- Every skill in the reply is marked as loaded in this session or as a suggestion.
- One starting skill per need. A second skill has a separate need written next to it. A message that names several areas has
  several needs: `studio-core:make-it-better` takes them one after the other.
- The check from the task row ran under the same conditions before and after, or is reported as
  not run.
- No install command was run.
- Report which of these you checked and which you could not.

## Common mistakes

- Loading many skills to be safe. A count of skills is not work done, as a count of roles is not.
- Reading the document's table as installed capability.
- Choosing a skill by the engine of an example. Post 03 is Three.js; the user's project decides.
- Opening a second skill before the first check has run.
- Sending a method question to the catalog. When it was read on 2026-12-28 it had no enforcement
  hooks, no licence ledger check and no hit-contract harness; those live here.
