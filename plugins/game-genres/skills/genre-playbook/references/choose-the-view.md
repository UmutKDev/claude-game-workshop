# From where does the player look?

The view is chosen once, early. It fixes the controls, the size of rooms, the detail of models and what may attack from where. A second view is no switch: the makers of Resident Evil Village called adding
one [about as much work as a new game](https://gamingbolt.com/resident-evil-villages-third-person-mode-took-as-much-effort-as-creating-a-new-game).

Read this page when the genre's page leaves the view open, when a wish has no page, or when somebody wants to change the view of a game that exists. The page of the genre goes first where it names one.

## The question

In everyday words, and only if the wish does not answer it: **"Do you want to see your hero, or look through the hero's eyes?"** and, if seen, **"from behind, from above or from the side?"** Without an
answer take the default of the genre's page, or for a small game in the browser from above with a fixed direction (own judgement).

## What each view gives and takes

| View | Gives | Takes | What has to be built |
| --- | --- | --- | --- |
| Through the eyes | closeness, fear, looking up, precise hands | the hero's body, whoever comes from behind, a sense of size | hands and tool with an angle of their own, something on all four sides, finer surfaces: Cyberpunk 2077 [doubled its texture density](https://80.lv/articles/interview-how-cyberpunk-2077-s-night-city-was-built-almost-entirely-by-hand/) |
| Over the shoulder | hero and target together, a story close by | enemies outside the picture | the whole body animated, a camera that respects walls, large rooms |
| From far behind | jumps, speed, the land | faces and small things | the same, with coarser detail |
| From above, fixed direction | overview, acting together, many enemies | height, the horizon, faces | small figures and one light; an answer for roofs and trees |
| From the side | jumps that can be measured, two on one screen | depth | one side of everything |
| Fixed cameras | pictures composed like a film; the maker of Silent Hill 2 says they [also saved cost](https://automaton-media.com/en/?p=38940) | freedom; fairness needs work | a camera for each place and the rule for the stick at a cut |

## Decide in this order

1. **What does the player decide most often, and what must be seen for it?** The next platform, the enemy behind, the whole field, the hero's hands. Write it down and strike every view that hides it.
2. **Do height and jumps matter?** Then rather no picture without perspective (own judgement: depth is hard to read in it). A narrow lens of 20 to 30 degrees from further away is a way between (own judgement). Everything in the air gets a
   [shadow straight below it](https://iwataasks.nintendo.com/interviews/3ds/super-mario-3d-land/0/3), whatever the sun does.
3. **How many look at one screen?** More than one: from above or from the side.
4. **Do people play against each other?** Then one view for all. From behind, one [sees round a corner](https://www.pcgamer.com/pubg-first-person-servers/) without being seen.
5. **Who builds it?** For few hands, from cheap to dear (own judgement): from the side or one fixed screen; from above; through the eyes without hands; through the eyes with a weapon; behind the hero; two
   views or a split screen.
6. **Try it.** One room in grey boxes in the two views that are left, the same task in both. The makers of Helldivers 2 began by
   [pulling down the camera](https://blog.playstation.com/2024/03/12/helldivers-2-how-arrowhead-turned-the-twin-stick-shooter-original-into-a-bombastic-ps5-sequel/) of the old game.
7. **Fix it,** and measure with the real camera: the hero's height, a door, a room, a ceiling.

## Rules that go with the view

- A camera near the ground turns with the hero, one from above keeps its direction. In [a test with 50 people](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4158797/) both found the way better like that; it was an empty square, so it is a start
  and no law.
- From above, a steep camera shows no horizon. Then show the place as a whole in another way: a wide first picture, a far goal, a map. Testers of a farm built with this marketplace missed exactly that.
- Through the eyes, put things of known size beside large ones: a bench, a bottle, a door.
- From above, a hero under a roof or a tree needs an outline or a roof that goes away. Plan it with the first house.
- With several views offered: the time of a blow is a value for each view, and what one view shows by the body the other says by sound and hands.
- A zoom range is a promise of the art: models made for a far view fall apart up close, and those made for a close-up are restless from afar.

## Tests

- The decision of step 1, ten times at full speed: was what it needs in the picture in time?
- A still of the first second: hero or hands, the way, and the far goal can be pointed at.
- The narrowest room with the camera at its normal distance: it is not pushed in.
- The smallest screen of the game, for a phone upright: the hero is still found at once.

The numbers and faults of the camera itself: `render-pipeline:follow-camera-readability` and `render-pipeline:camera-faults` if that plugin is installed; if it is not, name it as a suggestion.

## Sources

Linked where they stand, read on 2026-12-31. More on the views: [Unity's guide](https://unity.com/blog/video-game-camera-perspectives), and what makers said who changed theirs:
[Metroid Prime](https://www.gamedeveloper.com/game-platforms/migs-2007-retro-studios-on-the-journey-of-i-metroid-prime-i-), [Alien: Isolation](https://www.gamesradar.com/alien-isolation-third-person/),
[Risk of Rain 2](https://www.gamedeveloper.com/design/how-moving-from-2d-to-3d-shaped-the-design-of-i-risk-of-rain-2-i-). Nothing on this page was tried on a build yet.
