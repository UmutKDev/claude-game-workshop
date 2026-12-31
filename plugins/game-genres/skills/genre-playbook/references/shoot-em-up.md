# Shoot them up and twin-stick

The player threads a small ship or figure through moving gaps and keeps firing at the right target. It stays good because every hit is visibly
one's own mistake and the way through can be learned.

**Ask once:** Does the player aim freely in all directions inside one arena, or does the ship always shoot forward while the picture scrolls?
Without an answer: free aim in one arena, with mouse or second stick. It needs no stages made by hand.

## Which kind

| Kind | What differs | Known games |
| --- | --- | --- |
| Arena, two sticks | one stick moves, one aims; one closed field at a time; enemies differ by habit and mix; no scrolling stage. Smash TV and Nex Machina go on from room to room | Robotron: 2084, Geometry Wars, Smash TV, Nex Machina |
| Scrolling shooter (shmup) | fires forward only; enemies come in a written order that is learned; the work goes into stages | Battle Garegga, Ketsui |
| Bullet hell | hundreds of slow bullets in patterns, a tiny spot that can be hit, a button for slow flight, a bomb | Touhou series, DoDonPachi, Espgaluda |
| Room by room with loot | rooms, weapons, death ends the run; often a roll that passes through bullets | The Binding of Isaac, Nuclear Throne, Enter the Gungeon |

## The first version

- **Has:** one screen, one ship, free aim, fire held down, three kinds of enemy (one runs at the ship, one keeps away and shoots, one moves in a
  fixed way and cannot be ignored), three lives, score, restart in under a second. Scrolling kind: fire forward, and the enemies come from one side.
- **Leaves out:** long stages, bosses, a shop and upgrades, roll or bomb, online scores, story.
- **Is good when:** in grey shapes, a tester who dies ten times can say each time what hit them.
- **The whole small game:** ten waves of 30 to 40 seconds (own judgement) that grow, with "wave 3 of 10" in sight, or three stages. Every wave brings
  something new: six kinds of enemy, three weapons to pick up, and in waves 5 and 10 a boss with a visible life and three patterns. One emergency button, a
  best score, sound and flash for each hit. After the last life one may go on from the last boss that was met, with the score back at zero.

## Order of building

It can be played after step 5, against the one target of step 3; the first version is complete after step 6. **Fire forward** (scrolling, most bullet
hell): of step 2 only the rest zone counts, for moving. In step 7 the ways part: a written stage, or waves in a closed field. Loot, rooms and what a run
keeps belong to `gamedev:roguelike`.

| # | Step (term) | The player notices | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | Movement one can trust | the ship is where the thumb wants it | in 10 tries to stop on a mark the ship comes to rest elsewhere more than once | Speed straight from the input, no acceleration; divide diagonals by the square root of 2. With many bullets add a button for slow flight. A ship that drifts on purpose has to pass the same test. |
| 2 | Aim, and a rest zone for the sticks (radial dead zone) | no drift with the thumb off, no diagonal that sticks | turn the stick slowly in a circle and log the angle: it jumps to 0, 90, 180 or 270 degrees | Test the length of the stick's vector and not each axis, then stretch what remains, so that it starts at 0 and ends at 1. The visible aim turns fast towards the wanted one instead of jumping. The mouse aims directly. |
| 3 | Shots from one store, and one target that shoots back (object pool) | a steady stream of fire, and something to fire at | during 60 seconds of fire memory grows or single frames get long | A list of fixed length moved in one loop, no physics object for each. Test the whole way a shot flies in one frame, or fast ones skip thin enemies. The target moves and fires one aimed shot every second. |
| 4 | Fair hit areas (hitbox, hurtbox) | near misses feel like skill, aiming feels generous | draw the areas over the picture: the player's covers the whole figure or is off its centre, or an enemy kills on touch outside its picture | Player: a small spot in the centre, shown at least in slow flight. Enemy bullets: smaller than their glow. Own shots: larger than drawn. An enemy has two areas: one larger than drawn that your shots hit, and one smaller than drawn that kills on touch. |
| 5 | A death that is understood (respawn grace) | one mistake costs one life and not three, and the next run is one press away | hit the ship 20 times in the thickest moment: two lives are lost within 2 seconds; or a new run takes over a second to start or keeps something of the last | Clear the enemy bullets, bring the ship back at a safe place, let it blink while nothing can hurt it. Once there is a multiplier or a stronger weapon, a lost life lowers it by a step, so that dying to clear the picture never pays. After the last life show the score; one new press, not the fire button still held, starts again in under a second with lives, score, shots and enemies reset. |
| 6 | Few enemy types with one habit each, then mixed | I know each by shape and sound | after five minutes of play a tester sees a still picture and cannot say what each enemy will do | One shape, one colour, one behaviour, one sound at its entry. Difficulty comes from pairs that ask for opposite answers, such as one that chases and one that shoots. |
| 7 | Waves with a warning, or a written stage (telegraph, wave script) | always a way out, always something to do, calm after heavy moments | an enemy appears beside the ship without a mark, or shoots or dies while still outside the picture | Arena: mark the place a full second ahead, with a sound, never on the ship; waves cut off space. Scrolling: a list tied to the place in the stage, 5 to 7 lanes, the next enemy on the other side, none at the edge. |
| 8 | Patterns from three blocks: aimed, fixed, random (pattern script) | aimed shots make me move, fixed shapes make moving interesting | in a running wave nothing hits a ship that stands still for 10 seconds, or drifting slowly sideways is always safe | A pattern is data: count, spread, speed, delay, turn for each shot. One aimed with one fixed. Fast and slow layers apart, so that they do not close up. Scrolling: a boss is three patterns and a visible life bar. |
| 9 | One emergency button, limited (bomb, roll) | a last way out that I have to save | a ring closes and nothing helps, or hammering the button keeps the ship safe for a whole wave | A bomb clears the picture and is counted, a roll passes through bullets and leaves a weak moment. Accept a bomb for a few frames after the hit. |
| 10 | A reason to take risks (risk and reward) | the safe way is the poor way | staying far away is as good in every respect: score, drops, time and safety | With score: a multiplier that falls without kills, points for near misses (graze). Without score: more fire power or better drops up close. |

## Numbers to begin with

| Value | Start | From |
| --- | --- | --- |
| Speed, normal and slow | 240 and 120, or 300 and 150 pixels a second; as a general rule slow is about two thirds | Touhou 6, code rebuilt by fans, width of its field not confirmed; design guide by Boghog. No speeds of known arena games or of enemy bullets were found: begin with the next row and tune on your own screen with the last test |
| The first minutes of an arena | the first enemy falls within 5 s; one kind of enemy in wave 1, one more in wave 2 and in wave 3; enemy bullets at half the speed of the ship, about 20 in the picture at most | own judgement |
| Hit areas in bullet hell | player 2.5 x 2.5 pixels; enemy bullets 4 to 6, middle ones 9 to 16, the largest 32, and their pictures are larger; a near miss reaches 20 pixels further on each side | Touhou 6, code rebuilt by fans |
| Bullets at once | 640 of the enemies and 64 lasers, 80 of the player; or one store of 4,096 | Touhou 6, code rebuilt by fans; example code of Little Polygon |
| After a lost life | nothing hurts for 240 frames (4 s); enemy bullets are cleared for 90 frames after the return, 120 in all; a bomb still counts 6 frames (0.1 s) after the hit. In an arena 2 to 3 s without harm are enough, since the ship goes on firing | Touhou 6, code rebuilt by fans; the arena is own judgement |
| Rest zone of the sticks | left 24, right 27 percent of the full way | Microsoft's default values for Xbox controllers |
| Aim by stick | the visible aim turns at most 720 degrees a second; help inside a cone of about 30 degrees | article by a developer of such games |
| Shots for a normal enemy | 1 to 5, so no life bars are needed | The Binding of Isaac, observed by a developer of another studio |

## What players take for granted

- Mouse and controller both work, and the buttons can be changed.
- Two actions while aiming are ideal, four the most, all on shoulder buttons and triggers (the same developer's article).
- 60 frames a second without drops: a slow frame here is a lost life.
- A setting for fewer flashes and less shaking.

## Faults

| The player says or does | Cause | Cure |
| --- | --- | --- |
| "That did not touch me" | the area is as large as the picture or off centre, or an enemy's wide area for shots also kills on touch | step 4, and show the spot |
| "My aim moves on its own" | the help nudges slowly against the thumb | slow the turning near a target, or lock at once inside a narrow cone; show it, and let it be switched off |
| "I did not see that bullet" | same brightness as the ground, yellow over fire, or drawn below explosions | dull ground; bullets on top of everything, bright core, dark rim, pink, red or purple; small fast ones above large slow ones. Check in a grey picture |
| Dead in a corner without a way out | enemies stand at the edge, or all strong ones come at once | keep the edges free, bring strong ones one after another, let ground guns stop when the ship is close |
| "They shoot before I see them" | they are active before they enter | a strip at the entry where they neither fire nor take damage |
| Tired after three minutes | the same strength all the time | strain and rest in turns, and single striking moments that one remembers |

## Tests

- Stick turned through 360 positions: no step in angle above 5 degrees; at rest with 0.15 of noise the output is zero.
- A shot at three times the normal speed at an enemy 4 pixels thick, at 30 and at 144 frames a second: the same number of hits.
- A bot that tries nine moves some steps ahead plays each pattern for 30 s from 50 starts: a pattern it never survives is probably unfair.
- Three bots, 50 runs each: one stands still and fires, one dodges and aims, one also uses the emergency button and the risks of step 10. Waves and score
  rise in this order, and the second one beats the first boss in at least half of its runs (own threshold).
- For each death log how long the killing bullet was in the picture: under 0.5 s is a fault (own threshold).

## Not at the beginning

- Six stages with bosses: enemies are placed by hand, and each boss is tuned by playing it many times. Make one stage of 90 seconds.
- Playing online: a delay of a few frames decides hits.
- Many weapons before one feels good: its sound, flash, recoil and hit take longer than its code.

## Goes on in

If the plugin is installed, load it; if it is not, name it as a suggestion: `gamedev:input-systems` for rest zones and changing buttons,
`hit-feel:impact-layers` for the flash, sound and sparks of a hit, `gamedev:game-ai` for enemies that chase or keep away, `gamedev:roguelike` for runs with
rooms and loot, `perf-budget:frame-budget` for judging a crowded picture, `studio-core:restart-and-state-reset` if something survives a restart.

## Sources

[Design guide by Boghog](https://shmups.wiki/library/Boghog's_bullet_hell_shmup_101) on movement, hit areas, lanes, patterns and colours. Touhou 6, code rebuilt by fans (use the numbers, copy no code):
[player](https://github.com/happyhavoc/th06/blob/master/src/Player.cpp), [bullets](https://github.com/happyhavoc/th06/blob/master/src/BulletManager.cpp),
[limits](https://github.com/happyhavoc/th06/blob/master/src/BulletManager.hpp). [Microsoft on rest zones](https://learn.microsoft.com/en-us/windows/win32/xinput/getting-started-with-xinput).
[A developer on two-stick controls](https://gamedeveloper.com/design/everything-i-learned-about-dual-stick-shooter-controls).
[Seven games to study](https://www.gamedeveloper.com/design/7-twin-stick-shooters-that-game-developers-should-study), with Isaac.
[Geometry Wars on shapes and sounds](https://www.gamedeveloper.com/pc/the-color-and-the-shape-bizarre-creations-on-i-geowars-i-sensible-aesthetic). [A store of bullets](https://blog.littlepolygon.com/posts/bullets/).
[Patterns as data](https://flukz.org/devlog/bullet-pattern-design-shmup/). This plugin's own judgement: the order, the fork in step 7, the boss, step 9, the warning time, the "Missing when" column, the limits in the tests.
