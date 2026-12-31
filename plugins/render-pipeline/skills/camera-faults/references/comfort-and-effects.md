# Effects of the camera, and people who get sick

Shake, kick, zoom, sway and blur say something to the player, and each of them makes somebody ill. So each has a size, an end and a switch.

## Order and ownership

1. Follow, then walls. This pose is kept: aiming lines, interaction and the next frame read **this** one.
2. On a copy: sway and bob, then kicks, then shake, then a limit on the sum.
3. The player's settings multiply here, and zero means zero.
4. Draw the copy, and forget it.

- Several shakes add up without a limit in most engines. Either one value for all of them with a top, or only the largest counts. Test: ten enemies die in one second.
- One function returns the field of view: the setting, plus sprint and blow, replaced by aiming. Two writers are a zoom that never ends.
- A shift of the camera after the wall test can push it into the wall. Turning is safer than shifting, and small.
- Which clock? In the pause menu everything stands. In a hit stop a shake that is meant to be felt runs on real time (`hit-feel:hitstop-and-time`, if installed).
- Death, restart, scene and teleport put back: shake, kick and its speed, roll, bob, field of view and its owner, blur.

## Sizes

State a size as a share of the picture's height, or as an angle, never in metres: at 60 degrees a shift of 5 cm moves a thing 1 m away by 4.3 percent of the picture and a thing 50 m away
by 0.1. That is why a shake in 3D [turns the camera](http://www.mathforgameprogrammers.com/gdc2016/GDC2016_Eiserloh_Squirrel_JuicingYourCameras.pdf) rather than shifting it. One degree is 1.5
percent at 60 degrees and 2.4 at 40, so a zoomed view needs less.

| Effect | Start for a small third-person game | Where it comes from |
| --- | --- | --- |
| Small hit | 0.3 to 0.5 degrees, 0.1 to 0.15 s | own judgement |
| Heavy hit, damage taken | 1 to 1.5 degrees, with a direction, 0.25 to 0.35 s | the times: Unreal's combat template |
| Near explosion | up to 3 degrees, falling with distance, 0.5 to 1 s | own judgement |
| Landing | down in 0.15 s, back in 0.3, by the height of the fall | the times: Quake III's code |
| Sprint | 3 to 6 degrees wider, in 0.3 to 1 s | 3 degrees and 1 s: an old Unity sample |
| Walking sway, first person | up to 0.6 degrees, one dip for each step | Quake III's code |
| Lean of the horizon | none in play | own judgement |

None of these was play-tested. Shake is worth having: a [study of 2026](https://doi.org/10.1098/rsos.251930) changed nothing but its strength, and a stronger one gave more of the feeling
"I did that" (abstract read; comfort was not reported there).

**Motion blur** changed neither results nor enjoyment clearly [in a racing game](https://doi.org/10.1145/2522628.2522653). Build it last or not at all. **Depth of field** belongs in scenes, menus
and photographs; in play the eye chooses where to look.

## What is known about getting sick

Studies with ordinary monitors exist, mostly in driving simulators. Hardly any of them tests a setting of a game's camera.

| Said | Known |
| --- | --- |
| "Bob and sway are harmless" | swinging up and down on top of a forward movement [doubled the score](https://doi.org/10.3357/asem.2079.2007) of 16 people, at 1.8 to 7.4 swings a second for ten minutes. Nothing is known about walking alone |
| "Whoever steers is fine" | people who drive in a game get sick [less often](https://doi.org/10.1037/a0024097) than people who watch the same picture. It speaks against moves nobody asked for; it does not prove anything about a short one |
| "Field of view 90 cures it" | no study found. Players complain in both directions, so give a slider |
| "Match the angle to the screen" | two laboratory tests disagree |
| "Third person is safe" | [no difference](https://doi.org/10.1016/j.trf.2024.03.011) in a driving simulator |
| "A dot in the middle helps" | a small study found less nausea in people who watched. For players on a screen it is not shown. Offer it, promise nothing |
| "30 frames a second make you sick" | an [analysis of 41 simulator studies](https://doi.org/10.1007/s00221-022-06485-6) found no evidence for an effect. It compares studies and has little data for high rates; nobody tested 30 against 60 directly |

Whoever has worked on a build for weeks is used to it. Judge comfort with somebody new, and stop at the first sign.

## What to offer

The tag ["Camera Comfort"](https://accessiblegames.com/resources-for-tag-implementation/) of the large makers is a ready definition of done: shake, bob, motion blur and turning the view for the story are not in the game, or can be
switched off or down to zero, and the speed of the camera can be lowered.

The starts are own judgement where no link stands.

| Setting | Start | Range |
| --- | --- | --- |
| Shake, with kicks and landings | on, moderate | 0 to 100 percent; a slider that cannot go below 10 fails the tag |
| Bob and sway | off, or very small | to zero |
| Motion blur | off | on and off |
| Widening with speed and blows | small | to zero |
| Camera speed, sideways and up apart | a measured value | [at least half to one and a half times](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-107-input.md) |
| Inverting | off | each axis by itself |
| Field of view in first person | 90 across on a monitor, less on a television | 60 to 110, with a word on what it does |
| Turning behind the hero by itself | on for a stick, off for a mouse | on and off, wait, speed |
| Less movement, one switch | read the system's wish at the first start | sets the others to zero |

- At most three flashes in any second, cuts included.
- An event that was shown by shake alone needs a second sign (`hit-feel:impact-layers`, if installed).

**The test,** after [Microsoft's](https://docs.xbox.com/build/game-principles/accessibility/accessibility-feature-tags.md): play 30 minutes and list every effect of the camera; switch all of them off; play 30 minutes again. Whatever still moves
the view without a hand is on the list.
