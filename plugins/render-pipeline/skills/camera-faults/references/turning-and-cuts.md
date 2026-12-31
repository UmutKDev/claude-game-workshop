# Turning by hand, turning by itself, cuts and returns

Keep three directions apart, each in its own variable: where the camera looks, what "up" on the stick means, and where the hero faces. Most faults on this page are two
of them being silently the same.

## By hand

- **A mouse gives a distance, a stick gives a speed.** Only the speed is multiplied by the frame's time. The test: the same mouse path turns the same angle at 30 and at 144 frames a
  second, and one second of full stick does too.
- Published values for a full stick are 140 to 240 degrees a second in game code, and 360 in a tool that maps controllers. Begin with 180 to 240 to the side and three quarters of it up
  and down (own judgement), with a setting for each.
- Test the length of the stick's vector against the dead zone, not each axis. For a soft middle use a curve; if the gamedev plugin is installed, `gamedev:input-systems` has both.
- Slow the turn down before the limit of the pitch instead of stopping dead.
- Movement uses the camera's sideways angle only. With the pitch left in, the hero slows down when the player looks at the ground.
- Smooth the follow, not the hand: what the mouse asks for happens in the same frame.

## By itself

Turning behind the hero is a help for people who play with one thumb and a nuisance for the others.

| Setting | Start | From |
| --- | --- | --- |
| Wait after the last touch | 1 to 2 s | Cinemachine and an Unreal node 1 s, Roblox 2 s, read in their code |
| Trigger | the hero moves; not time alone | [John Nesky's list](https://habr.com/en/articles/272825/) of camera mistakes, read in translation |
| Towards | the direction the hero really moves, not the stick, or it turns into the wall the hero is pushed against | the same |
| Switch | on and off, wait, speed | [Xbox guideline 117](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-117-visual-distractions-motion) asks for a way to turn automatic movement off |

To point at something: a landmark or a moving thing first, a "look" button second, a turn of the camera last. Show it once, then let go. Turn the camera for far things;
for near things shift it, or it swings all the time.

## A cut, or a new fixed camera

**The stick keeps its old meaning until it is let go or clearly turned.** Without this the hero runs back into the old picture and out again. Several makers describe it
independently, among them [a camera designer of Ubisoft](https://www.gamedeveloper.com/game-platforms/gdc-ubisoft-s-adam-thiery-talks-camera-theory).

```text
on a cut:      held = true, heldDirection = direction of the stick
every frame:   if held and (the stick is under 0.1, or more than about 20 degrees from heldDirection): held = false
               if not held: stickYaw = camera yaw
move:          stick turned by stickYaw
```

- Compare directions, not raw stick values: a stick pushed half way is not a new direction. The 20 degrees are own judgement; one toolkit uses 5.
- The new camera shows something of the old picture, so that people know where they are.
- No cut in a fight or in a jump. A new view turned by more than about 90 degrees is a cut anyway; under that a move is calmer.
- A very fast flight is a cut that makes people sick. When control is taken away, cut.

## Zones

- Zones with a camera each overlap. In the overlap the last one entered stays, so nobody who stands on the border flickers between two views.
- Change only if the new one is clearly better and not too soon after the last change. This holds for targets, zones and replay cameras alike. Compare distances, not their squares: a
  margin on squares nearly vanishes far away.
- Lengths to begin with (own judgement, after values read in games): in a fight 0.25 to 0.5 s, a new area 0.7 to 1 s. Let the start of the blend move along with the hero.
- A room camera is held inside the room; an effect such as shake is added after that and may show the edge, so leave a border.

## Coming back

A teleport, a restart, a door, the end of a scene:

- The camera stands behind the hero, the way on is in the picture, and up on the stick goes there. Yooka-Laylee had to
  [patch its doors](https://www.videogamer.com/news/yooka-laylee-patch-fixes-the-camera-dialogue-and-a-lot-of-other-things/) for it.
- Place, speed and target of the smoothing are set in the same frame, the frame is marked as a cut for blur and temporal smoothing, and field of view, shake, roll and time scale are back.
- The start point has a direction. Look at the first frame of every start and every return as a still: hero, way or goal in it, nothing large in front.

## Several players on one screen

Decide first what happens when one of them reaches the edge: hold them, pull, zoom out to a limit, follow the first and bring the others back safely, or split. The limit of the zoom is
the smallest hero that can still be found on the smallest screen. A split draws everything twice; switch the second view off while there is none.

## Tests

- Hold one direction across every camera change: the hero's way in the world bends by less than 10 degrees.
- Hand on the camera for ten seconds while running: nothing else turns it. Hand off, hero still: nothing turns at all.
- Stand on every border between two cameras: one picture.
- Teleport, die and load in the middle of a turn: the first frame is right.
