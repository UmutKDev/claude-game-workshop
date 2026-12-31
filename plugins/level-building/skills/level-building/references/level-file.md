# The level as a file, and what the check does with it

The check reads a plain JSON file. It knows no engine. A game that keeps its level as data writes this file with a few
lines of code; an engine project exports it from the open scene: for each collider its middle, size and turn.

Metres, y up. `turn` is in degrees about the y axis, as `rotation.y` in three.js. `at` is always the middle of the **foot**, not of the box.

## An example

A hall with a ditch one jumps over or climbs out of, a key on a crate, a locked door and a tower behind the end wall. The check passes it without an
error and without a note.

```json
{
  "id": "gatehouse",
  "body": { "width": 0.7, "height": 1.8, "step": 0.3, "slope": 45, "speed": 5, "jump": 1.2, "reach": 4.5, "eye": 1.6 },
  "start": [0, 0, 1],
  "goal": [0, 0, 27],
  "things": [
    { "id": "floor-south", "kind": "floor", "at": [0, -0.5, 6], "size": [10, 0.5, 12], "place": "hall" },
    { "id": "ditch", "kind": "ditch", "at": [0, -1.5, 13.25], "size": [10, 0.5, 2.5], "place": "hall" },
    { "id": "floor-north", "kind": "floor", "at": [0, -0.5, 22], "size": [10, 0.5, 15], "place": "yard" },
    { "id": "wall-west", "kind": "wall", "at": [-5.15, -1.5, 14.75], "size": [0.3, 5, 29.5], "group": "shell" },
    { "id": "wall-east", "kind": "wall", "at": [5.15, -1.5, 14.75], "size": [0.3, 5, 29.5], "group": "shell" },
    { "id": "wall-south", "kind": "wall", "at": [0, -1.5, -0.15], "size": [10.6, 5, 0.3], "group": "shell" },
    { "id": "wall-north", "kind": "wall", "at": [0, -0.5, 29.65], "size": [10.6, 4, 0.3], "group": "shell" },
    { "id": "gate-left", "kind": "wall", "at": [-3, 0, 21], "size": [4, 3, 0.4], "group": "shell" },
    { "id": "gate-right", "kind": "wall", "at": [3, 0, 21], "size": [4, 3, 0.4], "group": "shell" },
    { "id": "door", "kind": "door", "at": [0, 0, 21], "size": [2, 2.4, 0.2], "opens": "key" },
    { "id": "crate", "kind": "crate", "at": [3.6, 0, 17.5], "size": [1, 0.9, 1], "place": "yard" },
    { "id": "key", "kind": "key", "at": [3.6, 0.9, 17.5], "size": [0.3, 0.2, 0.3], "solid": false, "take": true },
    { "id": "stairs", "kind": "stairs", "at": [-3.8, 0, 25], "size": [1.6, 1.2, 3], "ramp": true, "place": "yard" },
    { "id": "ledge", "kind": "ledge", "at": [-3.8, 0, 27.5], "size": [1.6, 1.2, 2], "place": "yard" },
    { "id": "lamp", "kind": "lamp", "at": [0, 2.4, 8], "size": [0.4, 0.5, 0.4], "hangs": true, "solid": false },
    { "id": "tower", "kind": "tower", "at": [0, 0, 36], "size": [4, 11, 4], "hangs": true }
  ],
  "marks": [{ "id": "tower", "at": [0, 0, 36], "height": 11 }],
  "events": [
    { "what": "the gap", "at": [0, 0, 12] },
    { "what": "the key", "at": [3.6, 0.9, 17.5] },
    { "what": "the door opens", "at": [0, 0, 21] }
  ],
  "rooms": { "start": "hall", "goal": "yard", "ways": [["hall", "yard"], ["hall", "cellar"], ["cellar", "yard"]] }
}
```

## The body

Measure these in the running game, as `measures.md` tells, and do not take them from a table.

| Field | Meaning |
| --- | --- |
| `width`, `height` | the collider, standing. The whole width, twice the radius of a capsule |
| `step` | the highest edge it climbs without a jump, 0 if none |
| `slope` | the steepest ground it walks up, in degrees. The ground itself counts, not the direction of the walk: who measures along the walk climbs every wall at a slant |
| `speed` | the speed the reach was measured with |
| `jump`, `reach` | height of the jump, and how far the body's middle travels until it lands at the same height. Leave both out if there is no jump |
| `eye` | height of the eye, or `[metres behind, metres above]` for a camera behind the figure |

## A thing

| Field | Meaning |
| --- | --- |
| `id`, `kind` | the name; what it is. Things of one kind are compared with each other |
| `at`, `size`, `turn` | middle of the foot, `[width, height, depth]`, degrees |
| `foot` | `[width, depth]` of what one bumps into, where it is smaller than the thing: the trunk of a tree. Without it, `size` counts |
| `solid: false` | one walks through it, and it hides nothing: grass, a key, a trigger |
| `ramp: true` | its top rises along its depth, from nothing at -z to `size[1]` at +z: a slope, or stairs with an invisible ramp |
| `hangs: true` | it may hang in the air: a lamp, a sign, scenery out of reach |
| `sunk: true` | it is meant to be mostly under the ground |
| `row: true` | it stands in line on purpose: fences, graves, pillars. Left out of the search for twins |
| `group` | things of one group may stand in one another: the walls of one house. They are left out of the search for twins too |
| `take: true` | the player has to be able to get to it |
| `opens` | on a door: the id of the thing that opens it. The door is solid until that thing was reached |
| `locked: true` | the user placed it; no script moves it. The check ignores the field |
| `place` | the place it belongs to. Places are compared by their kinds of things |

An arch or a doorway is several boxes, one for each side and one above, all of one `group`. One box over the opening closes it.

`ground` is for open land: `{ "from": [x, z], "cell": 1, "heights": [[...], ...] }`. `heights[j][i]` is the height at `x + i * cell`, `z + j * cell`. `marks`
are landmarks (`id`, `at`, `height`), `events` whatever happens (`what`, `at`), `jumps`
the gaps the player is meant to jump (`from`, `to`, on firm floor before and behind), `rooms` holds `start`, `goal` and `ways`, pairs of room names. `limits` changes a
threshold for this level, such as `{ "quiet": 40 }`; its names stand in brackets below. A `note` may stand on the level, the body and each thing and is not read.

## What it says

| Line | Kind | When (name of the threshold) |
| --- | --- | --- |
| the goal cannot be reached | error | no walk, step, drop or jump leads there, with every door opened whose key can be reached |
| no way on and no way back | error | spots from which neither the goal nor the next key can be reached; one or two alone count only if half steps lead nowhere from there either |
| one walks or jumps out of the world | error | there is a place without any floor below that the body gets into |
| a thing hangs in the air | error | more than 0.1 m between its foot and what is under it (`air`), or a thing one walks through with nothing below. A solid thing with nothing at all below it is not reported, because floors over nothing are how levels are built, nor is a lintel or a roof held by walls of its own `group`, or a bridge between two banks |
| a thing to take cannot be reached | error | no spot within a metre and half a body |
| a jump that cannot be made | error | `jumps` only: running straight from `from` to `to` one lands lower or higher than `to`. Where there is no gap a note says so |
| a room without a way | error | `rooms` only |
| the jump leaves too little time | note | under 0.2 s between the first and the last moment that works, on the way to the goal or in `jumps` (`spare`) |
| the way is narrow | note | a body 1.25 times as wide would not pass (`tight`). That is where one sticks; a comfortable width stands in `measures.md` |
| nothing in sight, nothing happens | note | over 20 s of the way with neither the goal nor any landmark ahead in view (`blind`), or without an event (`quiet`) |
| a landmark that is not seen | note | from under 25 percent of the way to it (`seen`) |
| an edge above the slope | note | with `ground` only: 0.3 m of air under one corner (`edge`) |
| the ground comes through a floor | note | in a part of a slab the ground lies above it, by less than 2 m |
| more than half under the ground | note | 60 percent of the height sunk in the ground or in a floor, a slab only when its top is gone |
| stairs that miss their floor or are too steep | note | the end of a `ramp` lies more than `step` below or above what it leads to; it is steeper than `slope` |
| a passage that is a little too low | note | under a beam, on ground one gets to, is between three quarters and the whole height of the body |
| a thing over an edge | note | more than half of its foot has nothing under it |
| a lock that can be walked round | note | both sides of a door are reached without the thing that opens it. A shortcut that is opened from behind is one on purpose |
| an event nobody meets, a thing to take inside another | note | no spot within 3 m of the event; the thing cannot be seen |
| one that is not like the others | note | of four or more of a kind, up to three are 1.3 times larger or smaller than the rest, or lack a `foot` |
| things in one another | note | over 0.1 m deep (`inside`); one line with the number of pairs, their kinds and the deepest |
| twins, places with the same things | note | of eight or more, over 15 percent look like their nearest neighbour (`twins`); over 60 percent of the kinds are shared (`shared`) |
| the start has no floor, the walk does not end | error | nothing was walked: mend this first |

Five lines of a kind are printed, then their number. The numbers under it (seconds of the way, least time of a jump, share of the way with a landmark in sight, loops, rooms with one
door, rooms every way passes) are for comparing two versions of a level. The thresholds are this plugin's own starting values.

Exit code 0 means no error, 1 an error in the level or the file, 2 a wrong call. `--spacing 0.25` walks with shorter steps than half a metre. `plan` draws a
level with errors too and ends with 0; it ends with 1 when nothing could be walked.

## The walk

From the start it goes half a metre in eight directions, again from every place it gets to, and jumps where walking ends. Then it looks
backwards from the goal: a place from which nothing leads there is a trap. That finds what a finished path hides, because a
path proves only itself.

- **The plain body is not your figure.** It takes the numbers of the file. Coyote time, a wall jump, a dash or a moving lift are not in it. A
  game in JavaScript hands in its own movement and then the walk uses the real code:

  ```js
  import { checkLevel } from '<the plugin>/scripts/level-check.mjs' // ${CLAUDE_PLUGIN_ROOT}/scripts/level-check.mjs
  // move(at, [dx, dz], length): what the game's own step function makes of holding that direction for so far
  const move = (at, direction, length) => [walkWith(game, at, direction, length), jumpWith(game, at, direction)]
  console.log(checkLevel(level, { move })) // each entry: { at: [x, y, z], kind: 'walk' | 'drop' | 'jump' } or { fell: [x, y, z] }
  ```

  The time left for a jump and the search for narrow holes belong to the plain body and fall away then, so run it once without `move` too.
- The walk avoids a jump where it can. A gap over a pit one can climb out of is therefore crossed through the pit. Name such gaps in `jumps`.
- Over 400,000 places, about 155 by 155 m of open ground, it starts again with longer steps and says so. Then give it a part of the map: the things and the ground of that
  part, a `start` and a `goal` inside it.
- Sight, events and seconds belong to the shortest way. Who is led another way round is better served by two files, one for each stretch.
- A tree with a `foot` hides what is behind its crown, and below a third of its height only what is behind the trunk.
- It can miss a hole hardly wider than the body, and it sees no moving thing.
- A navigation mesh answers "can one walk from A to B" faster, and is enough after a small change. It does not show a wall without a
  collider, a jump or a pit. When a path function of an engine says yes, compare the last point of the path with the goal: Unity, Godot and
  recast-navigation-js all return a path that stops short, without an error.

## Sources

The walk from place to place follows [the tool made for The Witness](https://caseymuratori.com/blog_0005) and the
[explorer of 2007](https://faculty.nps.edu/cjdarken/pubs/levelexploration.pdf). Walls without colliders that a mesh-bound bot
missed: [EA, 2020](https://ar5iv.labs.arxiv.org/html/2103.15819). Paths that stop short:
[Unity](https://docs.unity3d.com/6000.3/Documentation/ScriptReference/AI.NavMesh.CalculatePath.html),
[Godot](https://raw.githubusercontent.com/godotengine/godot-docs/master/tutorials/navigation/navigation_using_navigationpaths.rst),
[recast-navigation-js](https://raw.githubusercontent.com/isaac-mason/recast-navigation-js/main/packages/recast-navigation-core/src/nav-mesh-query.ts), read and not run.
The thresholds, the fields and the order are this plugin's own.
