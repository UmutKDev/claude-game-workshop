# game-genres

"I want to make a racing game" says a great deal to somebody who has made one, and nothing about what to build first. With this plugin
Claude knows for 22 genres which action the game lives on, what belongs into the first version, in which order the rest is added, which
numbers to start with, what usually goes wrong, and how to test it. A second skill does the same for games made of cubes, down to the
engine.

Install:

```
/plugin install game-genres --marketplace UmutKDev/claude-game-workshop
```

Installing it also installs `studio-core`, which it depends on: the first version is built with `studio-core:playable-slice`, and changes are
recorded as `studio-core:one-variable-iteration` describes. The bundle `game-workshop` contains it.

## Skills

Claude loads them on its own when the situation fits.

| Skill | What it does |
| --- | --- |
| `genre-playbook` | Finds the genre from what the player does, reads one page and builds its first version; in a game that exists it goes down the page and names what is missing |
| `voxel-game` | Tells four kinds of voxel game apart, holds the eight rules that keep one fast and whole, and leads to the page the kind needs |

The pages of `genre-playbook`, about 100 lines each:

| Group | Pages |
| --- | --- |
| Speed and sport | `racing`, `ball-sports`, `endless-runner` |
| Fighting | `fighting`, `brawler`, `souls-like-and-adventure`, `horde-survival`, `shoot-em-up` |
| Places and tension | `metroidvania`, `horror`, `stealth`, `story-and-detective` |
| Thinking | `real-time-strategy`, `turn-based-tactics`, `auto-battler-and-lanes` |
| Building and calm | `city-and-management`, `factory`, `idle`, `farming-and-cozy`, `job-simulator` |
| Others | `online-with-others`, `rhythm` |
| For all | `choose-the-view`: through the eyes, from behind, from above, from the side or fixed; what each gives, takes and costs |

Platformer, roguelike, RPG, first-person shooter, tower defence, card game, visual novel, survival crafting and puzzle are not here on purpose: the
linked `gamedev` catalog has a good skill for each, and `genre-playbook` sends Claude there.

The pages of `voxel-game`:

| File | Holds |
| --- | --- |
| `references/chunks-and-meshes.md` | Why one object for each cube fails, chunks, the mesh, colliders, smooth ground, and nine tests that need no engine |
| `references/world-and-player.md` | Land, caves, loading, saving, the body, picking, enemies, several players |
| `references/breaking.md` | One hit in seven steps, what falls, debris, enemies that come apart, explosions |
| `references/voxel-look.md` | Light, corners, textures and distance, in the order in which they show |
| `references/models-and-figures.md` | Sizes, figures from named parts, making models by code, packs with their terms |

What Godot, Unity, Unreal and three.js do with it stands in `references/voxels.md` of one skill of each engine plugin.

## Script

`scripts/voxels.mjs` runs on Node 18 or later, with no dependencies and no network.

```bash
node scripts/voxels.mjs info figure.vox --cube 0.06
node scripts/voxels.mjs glb figure.vox figure.glb --cube 0.06 --top arm_l,arm_r,leg_l,leg_r --bottom head
```

`info` prints size, colours, triangles in three ways, cubes that float, and parts without a name. `glb` writes a file for any engine (Unity needs its glTFast package), upright, in
metres, with one named node for each part, so that a figure can walk without a skeleton.

## Agents, hooks and settings

None.

## What must be installed

Nothing beyond Node. Building a game needs its engine, and whether it is fun needs a person.

## With other plugins

| Plugin | What it adds, if installed |
| --- | --- |
| `engine-godot`, `engine-unity`, `engine-unreal`, `engine-web` | the voxel page of the engine, and the loop in which a version is run |
| `gamedev` | nine more genres, and the skills for AI, levels, saving and interface that the pages name |
| `hit-feel`, `render-pipeline`, `game-audio` | how a blow, a picture or a sound gets better once the first version stands |
| `perf-budget` | a repeatable measurement of the route that digs and runs |
| `asset-pipeline` | the licence record of every model and pack |

## What trials showed

On 2026-12-31 agents built small browser games from everyday wishes, with these plugins and without them. Two other agents, who
were not told which was which, played each pair and chose the one they would go on with.

| Wish | State of the page | Choices for the game made with the skill |
| --- | --- | --- |
| Race; fight against a crowd | as first written | 0 of 2; 0 of 2 |
| Race; fight, each against the first winner | corrected after its trial | 1 of 2; 2 of 2 |
| Horror; farm | not yet corrected by a trial, though the steps of the skill were | 1 of 2; 0 of 2 |
| Farm, against the last winner | corrected after its trial | 0 of 2, by a little |
| City; horde of enemies | read against the faults found until then and corrected | 2 of 2; 2 of 2 |
| Two games made of cubes, measured only | as first written | the same frame rate, and more computing with the skill while things break |

While their pages were uncorrected, the games made with the skill won one choice of eight; with corrected pages they won seven of ten. The numbers are
small, with one build for each side, and the builders also used other skills of these plugins. The six pages were corrected again afterwards without
another trial. The other sixteen were read against the same faults and never built from.
`docs/ARCHITECTURE.md` has the details and the limits.

## What it does not do

- It holds no engine for voxels and no finished game. It names the packages that exist, with their limits.
- The numbers are other games' numbers or this plugin's own judgement, and each says which. They are a place to start.
- `voxels.mjs` does not read materials, later frames of an animation, or files without a colour table of their own.
- No page says whether a genre sells.

## Tests

```bash
node --test tests/game-genres/voxels.test.mjs
```
