# Sizes that fit the figure

A level is a promise about what the body can do. The numbers below show how far figures differ, and how to get the ones that count: those of this game.

## Why nothing can be copied

The untouched starter characters, read in source on 2026-12-31. Heights and lengths of jumps are calculated, not played. "Reach" is how far the middle of the
body travels at full speed until it lands at the same height.

| Starter figure | Height, half width | Runs | Jumps up | Reach | Climbs a step of |
| --- | --- | --- | --- | --- | --- |
| Godot 4.8, script template | 2.0, 0.5 m | 5 m/s | 1.0 m | 4.6 m | no limit set: by calculation up to 0.15 m, higher ones stop it |
| Unreal 5.9, third person | 1.80, 0.35 m | 5 m/s | 1.3 m | 5.1 m | 0.45 m |
| Unreal 5.9, first person | 1.92, 0.34 m | 6 m/s | 0.9 m | 5.1 m | 0.45 m |
| Unity starter assets, third person (sample of 6000.1) | 1.8, 0.28 m | 2, sprint 5.3 m/s | 1.2 m | 1.6 walking, 4.3 sprinting | 0.25 m |
| three.js r188, `games_fps` | 1.35, 0.35 m, eye at 1.0 | 6.2 m/s | 3.3 m | 8 m | nothing |

The same crate is a step for one and a wall for another. In the Unity starter a gap that a sprint crosses cannot be crossed walking. A template's
settings can stand in code and again in the scene: the later one wins, so measure and do not read.

## Measure twelve numbers

In a test room with steps of 0.1 to 2 m, ledges and gaps of 1 to 8 m, by a script that drives the figure at each one. Write down the last success.

| Body and speed | Movement and camera |
| --- | --- |
| width of the collider | height of a jump |
| height standing | reach of a running jump |
| height crouched | the longest attack |
| walking speed | one dodge |
| running speed | how far the camera hangs behind, how high, and how steeply it looks down |
| the highest edge climbed without a jump | the steepest slope walked up |

Keep them in one file, let the code that builds the level read it, and walk the level again when one of them changes. A faster figure needs a larger place.

## What follows from them

For a figure of 1.8 m. P published, C calculated, O this plugin's own judgement.

| Thing | Eyes of the figure | Camera 4 m behind | From |
| --- | --- | --- | --- |
| Doorway | 1 to 1.5 m wide, 2 to 2.2 high | 1.5 to 2.2 wide, 3 to 3.3 high | P Epic (2 high) and The Level Design Book |
| Corridor | 2 to 3 m | 3 to 4.5 m | P Epic, x1.5 P; twice the body is the least that can be borne |
| Ceiling | 3 to 4 m | 3.2 to 4.5 m | P; C from the height the camera reaches |
| Stairs | up to 0.18 m high, at least 0.28 deep | the same | P, real buildings; below the figure's step limit, or an invisible ramp over them |
| A ledge to jump on | up to 0.8 of the jump | the same | O |
| A gap on the way | what leaves 0.2 s, see below | the same | O |
| Main path, side path | 5 m, 3 m | the same or wider (O) | P, one community guide |

- **The time left counts, not the share.** (reach - gap) / speed is the time in which the key may be pressed. A gap of 0.7 of the reach leaves 0.28 s for a
  figure that jumps 4.6 m at 5 m/s, and 0.12 s for one that jumps 2 m. The check walks up to the edge and prints
  up to 0.1 s more, because a body may stand half over it.
- **No unclear middle.** In Uncharted no edge stands just around the limit of climbing, nothing is almost cover, and no ground has a slope between 30 and 45 degrees
  while the hero walks up to 35. For your figure (O): leave out what is between 0.8 and 1.2 times the jump, and the slopes round its own limit.
- **Seats, steps and handrails keep their real size** when the room and its doors grow: the player reads the scale from them (O).
- **Under a low ceiling the camera jumps to the hero's back.** 4 m behind and looking down by 30 degrees it hangs 2.9 to 3.4 m above the floor.
- **Think in seconds.** Ten seconds at 5 m/s are 50 m. Something to see or do every 10 to 20 s suits a small game on foot (O). The 40 seconds often
  quoted belong to [The Witcher 3](https://dtf.ru/games/70450), on horseback.

## Places to fight in

| Thing | Start | From |
| --- | --- | --- |
| Low cover | 0.9 to 1.25 m, nothing else between 0.5 and 1.75 | P, Uncharted: a hero who clings to cover, seen from behind. A figure that jumps 1 m will try to climb it: pick the cover first, then a clearly different jump |
| Between two covers | at least 2 to 3 m | P, one community guide |
| Enemies seen at once | 3 or 4 active | P, one analysed fight of Gears of War |
| Free width for a boss | 2 x (longest attack + one dodge + camera arm): 22 m for 4, 3 and 4 m; 14 m through the figure's eyes | O, never tried, without the boss's own body. No published size was found |
| Everybody against everybody | 5 to 9 s across at full speed; for 2 to 4 players (O) | C, the six arenas of Quake |
| Two teams with bases | the first meeting after 15 s or more | P, symmetrical team shooters |

- A player who feels safer in the doorway fights from the doorway. Give the room a cover a few steps inside, something worth having in the middle, and layers that hide
  a part of it.
- Join dead ends into rings, and cut off corners: backed into one, the hero loses the camera and the way out together (O).
- An enemy outside the picture strikes for free. If a fight is wider than a screen, let that be on purpose.
- Two or three times as many starting points as players, chosen by how far the nearest enemy must walk to see it. That last idea stands in a patent
  (US10226701B2, listed as active until 2037): ask a lawyer before it goes into a game.

## Sources

Read in source: Godot's [template](https://raw.githubusercontent.com/godotengine/godot/4.8-stable/modules/gdscript/editor/script_templates/CharacterBody3D/basic_movement.gd) and its
[open request for steps](https://github.com/godotengine/godot-proposals/issues/2751), Unreal 5.9.0 as installed, Unity's
[sample](https://github.com/UnityTechnologies/U6_Multiplayer_Webinar), [games_fps](https://raw.githubusercontent.com/mrdoob/three.js/r188/examples/games_fps.html).
[Epic on sizes](https://dev.epicgames.com/documentation/en-us/unreal-engine/designer-01-project-setup-and-level-blockout-in-unreal-engine),
[The Level Design Book](https://book.leveldesignbook.com/process/blockout/metrics), [Uncharted](https://80.lv/articles/defining-environment-language-for-video-games/), [real stairs and doors](https://www.access-board.gov/ada/),
[paths and cover](https://studylib.es/doc/9505929/ld-in-pursuit-of-better-levels), [doorways](https://gamedeveloper.com/design/the-door-problem-of-combat-design),
[Gears of War](https://gamedeveloper.com/design/the-art-of-war-gears-of-war---knock-knock), [Quake's maps](https://github.com/fzwoch/quake_map_source),
[team maps](https://www.gamedeveloper.com/design/the-visual-guide-to-multiplayer-level-design), [starting points](https://80.lv/articles/8-secrets-of-a-great-multiplayer-map/),
[the patent](https://patents.google.com/patent/US10226701B2/en).
