# Movement without clips

Figures of a few rigid parts, animals, tails, doors and drawn frames. This is the way for a programmer without an animator, and it needs no file from outside.

## A figure of rigid parts

Body, head, two arms, two legs, each a mesh of its own that turns about its upper end. A best-selling block game walks with
[four rotations out of one cosine](https://raw.githubusercontent.com/Mojang/bedrock-samples/main/resource_pack/entity/player.entity.json) of the distance walked, the legs 1.4 times as far
as the arms, and the body does not bob. (Mojang's files are an idea to follow and not to copy.)

1. **The clock is the distance walked**, so feet stop when the body stops.
2. **Stride and swing belong together.** For a leg of length L without a knee, on the ground for half of the cycle: distance for one whole cycle = 4 x L x sin(A), A being the largest swing
   to one side. For another share d of the cycle on the ground: 2 x L x sin(A) / d. Choose A and L, and the stride follows. With any other stride the feet slide.
3. **The foot on the ground goes back evenly.** A sine still slides by 0.23 L at 30 degrees. With p from 0 to 1 while the foot is down, `angle = asin(sin(A) * (1 - 2 * p))` slides by 0;
   a plain even angle by 0.02 L. (Worked out twice, independently.)
4. **The foot in the air is lifted.** Two straight legs in opposition are always equally high, so the swinging one scrapes: draw it up by a few percent of L, or bend it.
5. **The bob follows from the legs:** the hip sinks by L x (1 - cos(angle)) at each step. An invented bob lets feet hover or sink.
6. Arms against the legs at less than their swing, a lean from the acceleration, the head turned first. At rest a small slow swing of the arms.

Hopping hides everything about feet: a height of 0.2 m takes 0.4 s at real gravity. Squash that keeps the volume: width and depth = 1 / sqrt(height).
For figures made of cubes: `game-genres:voxel-game`, if that plugin is installed.

## Animals and many legs

A gait is a list of offsets, as parts of one cycle, and the share of the cycle each foot is down.

| Gait | right hind | right front | left hind | left front | Each foot down |
| --- | --- | --- | --- | --- | --- |
| walk | 0 | 0.25 | 0.5 | 0.75 | well over half |
| trot | 0 | 0.5 | 0.5 | 0 | about half |
| canter, left lead | 0 | 0.3 | 0.3 | 0.6 | less, then a moment in the air |

The offsets of walk and trot are [measured in horses](https://pmc.ncbi.nlm.nih.gov/articles/PMC11828748/); of the canter only
[the order](https://pmc.ncbi.nlm.nih.gov/articles/PMC10252091/) is. Its spacing and the last column are judgement. Nine animals of the block game share
[one walk](https://raw.githubusercontent.com/Mojang/bedrock-samples/main/resource_pack/animations/cat.animation.json) with diagonal legs in step, so one gait may do. An animal starts to trot at about sqrt(0.35 to 0.5 x 9.81 x leg length): 1.0 to 1.2 m/s for legs of 0.3 m. The 0.35 was
[measured in horses](https://pmc.ncbi.nlm.nih.gov/articles/PMC10360120/).

- **Spiders and robots** step when a foot is too far from its place: each foot has a rest place that moves with the body, steps when it is farther away than a limit, lands a little beyond it on a
  raised curve, and only one group is in the air. Eight legs, as a tarantula walks: [L1 R2 L3 R4 against R1 L2 R3 L4](https://pmc.ncbi.nlm.nih.gov/articles/PMC6935789/), each foot down for about two thirds.
- **Snakes and tails:** put the head at its new place, then set every next joint at a fixed distance from the one before, along the line between them, with a limit on the angle
  ([source](https://github.com/argonautcode/animal-proc-anim/blob/main/Chain.pde)). Skip it while the head stands still.
- **Fish and grass** move in the vertex shader: a wave that grows towards the tail, or one slow bend along the wind and a small quick flutter with another start for each plant.

## Following and springs

| Wish | Use | Not |
| --- | --- | --- |
| follow smoothly | `x += (goal - x) * (1 - exp(-rate * dt))` | `lerp(x, goal, 0.1)` in each frame: after 0.25 s 45 percent of the way is left at 30 frames a second, 2 at 144 |
| follow with weight, no wobble | the closed form below | the hand-written `v += a * dt; x += v * dt`: at 30 frames a second it explodes from about 4 Hz |
| wobble | the hand-written spring at a fixed step of at most 1/60 s, damping ratio 0.3 to 0.5 (judgement) | functions that stop at the goal, such as Unity's `SmoothDamp` |

Closed form ([Daniel Holden](https://theorangeduck.com/page/spring-roll-call)): `y = 2 * ln(2) / halflife; j = v + (x - g) * y; e = exp(-y * dt); x = e * ((x - g) + j * dt) + g; v = e * (v - j * y * dt)`.
After one "halflife" from rest 60 percent of the way is left: it is a dial, not a half-life. Angles go the short way round; reset every spring when the figure is put somewhere else.

## Doors, chests, lifts

A door is a rule and then a turn.

- One number from 0 (shut) to 1 (open) and four states: shut, opening, open, closing. Every change starts from the number as it is, and takes time
  [in proportion to the way left](https://drafts.csswg.org/css-transitions-1/#reversing). A second press half way is the normal case.
- It turns about its hinge, so the origin of the model lies there. It opens away from whoever used it.
- Somebody is in the way: it goes back, and waits before it tries again. [Quake's rule](https://github.com/id-Software/Quake/blob/master/QW/progs/doors.qc) does that, waits 3 s, and hurts whoever stood there.
  Do not count on the engine to stop it: in Unreal a turn is no collision test at all.
- 90 degrees in [0.9 s](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/server/props.cpp) is the preset of the engine behind Half-Life 2. Fast at first and slow at the end reads as pushed by hand.
- What blocks the way changes at one fixed step, not when the picture has finished.

## Drawn frames

| Movement | Pictures | In |
| --- | --- | --- |
| walk | 3, 4, 6 | [Super Mario Bros.](https://gist.github.com/1wErt3r/4048722), Doom's imp, [Sonic](https://github.com/sonicretro/s1disasm/blob/master/_incObj/01%20Sonic.asm) |
| rest | 2 | [Shovel Knight](https://old.yachtclubgames.com/2020/03/creating-a-shovel-knight-character-sprite/), other figures |
| attack | 3, two of them the wind-up | Doom's imp |

- Pictures are held shorter the faster the figure goes. A run of 8 pictures at 80 ms or of 4 at 160 ms takes the same time; [too many look sluggish](https://www.slynyrd.com/blog/2018/8/19/pixelblog-8-intro-to-animation).
- Going from walk to run keep the number of the picture, if both have the same count and phase. Set the picture yourself; in Godot `play()` with another name begins at 0.
- Positions are whole pixels; keep the rest in a remainder and move when it, [rounded, is not zero](https://www.maddymakesgames.com/articles/celeste_and_towerfall_physics/index.html).
- A programmer gets many frames from a 3D model rendered small without smoothing, as [Dead Cells](https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-) did. Single pixels will flicker.
- [Aseprite](https://raw.githubusercontent.com/aseprite/docs/main/cli.md) ([its terms](https://raw.githubusercontent.com/aseprite/aseprite/main/EULA.txt); games made with it may be sold) writes sheet and times without a window:
  `aseprite -b hero.aseprite --list-tags --filename-format "{frame}" --sheet hero.png --data hero.json`. Read, not run.

## Check

- One foot over one step in Node: its way over the ground while it is down is under 2 percent of the leg.
- At 20, 30, 60 and 144 steps a second a follow and a spring end at the same place, and nothing explodes.
- The door: press twice within 0.3 s, stand in its way on both sides, leave and come back.
- `motion-check.mjs poses` takes figures of parts too: write each part as a joint, its end as `foot_l` and `foot_r`.
