# Walls, and whatever hides the hero

Two different questions. A wall **pushes** the camera, so that the picture never shows the inside of things. A tree, a roof or a crowd **hides** the hero while the camera
stands well. The first is answered by moving, the second mostly by drawing.

## Three kinds of things

Give each thing in the level two marks, as a maker of a large action game
[did for the level builders](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter47_Tips_and_Tricks_for_a_Robust_Third-Person_Camera_System.pdf).

| Thing | Pushes the camera | Hides the hero |
| --- | --- | --- |
| Wall, floor, ceiling, closed door | yes | yes |
| Leaves, bush, curtain, roof seen from above | no | yes |
| Post, railing, lamp | no | no: the hero may be gone for a moment |
| Enemy, rival, loose box, sign or board | no | yes |

## The camera and the wall

- **Radius.** The camera is not a point. The corners of its near plane reach furthest: `near x sqrt(1 + tan(fov/2)^2 x (1 + aspect^2))`, with the vertical angle. At 60 degrees and 16:9
  that is 1.55 times the near distance. Use a ball of that radius plus a little, and work it out again when the angle or the window changes.
- **Where the line starts.** Inside the hero's own body, at chest or head height. A start point above the head can be in a ceiling, one at the shoulder in a wall. For a camera at the shoulder go
  twice: from the middle to the shoulder, then from the shoulder back.
- **In at once, out softly** over about half a second. To find the cause of "wall fills the picture", raise the near distance for a moment: if the wall goes away, the ball is too small. As a cure it needs a larger ball
  and cuts into the hero.
- **Posts:** the camera goes through them, and one that is nearer than about 1.5 m fades. Do not steer round them: a trial game did, in thirty-odd lines, and its only leap back in 145 s was beside a post.
- **Terrain** is not a wall: rise over a hill instead of moving in. Shorten the distance as the camera sinks, before it touches the ground.
- **Early instead of sudden.** A few lines to both sides of the camera find the wall before the camera does, and turn or shorten early. A second step, for a fault that is
  still there after the first ones. While the hand turns the camera, no such help.
- **Climbing over the hero** when a wall stands close behind keeps him in the picture and loses the way: two trial games did it, up to 66 and 81 degrees, and their stills beside walls show ground only.
  Stop at about 45 (own judgement) and come nearer instead.
- **Too near.** Under about 1 m fade the hero out.
- **Rooms.** A room smaller than the camera's distance is a level fault. Walk the grey boxes with the real camera before anything is built, and make doors and ceilings larger than life.
  [Makers do](https://www.gamesradar.com/why-are-the-doors-so-big-in-video-games-some-developers-explain/), because true sizes look tiny from behind.

## When the hero is hidden

Ask what the player has to see at that moment.

| The player needs | Way | Its price |
| --- | --- | --- |
| to find the hero | an outline or flat shape of the hero through everything | the enemy beside him stays hidden |
| the hero and who stands next to him | the thing in between dissolves, or gets a hole as large as the hero | a wall that is gone completely can [no longer be read as a wall](https://www.gamedeveloper.com/design/slippery-time-evades-me): leave its foot or edge |
| a whole room | take the roof off as one piece when the hero enters | the house has to be built in parts |
| nothing special, the camera is close anyway | move in | with a high or far camera this is a jump |
| all of it, all the time | build the level so that nothing tall stands on the camera's side | the cheapest in a small game with a fixed direction (own judgement) |

- Do not let the camera travel round the obstacle by itself. Nintendo had it in Super Mario Sunshine beside the hero's shape, found that it
  [made some people queasy](https://nintendoeverything.com/yoshiaki-koizumi-talks-super-mario-3d/), and kept the shape for the next fixed camera.
- In a crowd: the outline through everybody, the fallen flatter and darker, nobody walking between camera and hero.
- A hero hidden because the **player** turned the camera there is another case. Makers disagree whether to correct it. Count it apart.

## How much is hidden?

- **Quick:** the log script tests 15 points of the hero against the boxes in the log. One line to the middle is not enough: a head behind a branch and a body behind a wall give the
  same answer.
- **Exact:** draw the hero alone in one flat colour, draw the scene with the hero in that colour, divide the visible pixels by all of them, and write the share as `seen` into the log. In a
  published test the short way with lines [called a partly hidden thing fully visible](http://hcilab.uniud.it/images/stories/publications/2010-05/CameraControl_Smartgraphics2010.pdf).
- **Test the test.** The scenery has to be drawn as a blocker too. In one project a ball behind boards counted as
  [fully visible for 110 frames](https://github.com/KLKH7/the-ninety-labs/pull/118), because the pass left the boards out. Put the hero behind a wall once: the share has to be 0.
- No source gives a limit for how long is too long. Half a second is where the script begins to speak (own judgement).

## Tests

- Along a wall, round its corner, backwards into it, through a door, up to a ceiling: no frame inside, and after the wall the camera is back at its distance.
- Past five posts with the camera turned to the side: no jump.
- The hero stands behind the largest thing, the camera untouched: can somebody point at the hero in the still?
- The hero in the middle of the largest crowd: the same.
