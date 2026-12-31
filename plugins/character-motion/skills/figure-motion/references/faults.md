# Faults: what is seen, why, and the cure

Find the row by what the player sees. "Script" names the line of `motion-check.mjs` that shows it (`checking.md`); where there is none, the test stands there.
Rows marked * were planted or found on 2026-12-31: the star is for the fault, and its cause may have others. The rest come from the sources below and from judgement.

| Seen | Cause | Cure | Script or test |
| --- | --- | --- | --- |
| Feet slide * | the clip has another speed than the body | rate = body speed / clip speed. Outside about 0.75 to 1.25 another clip, or a longer stride | `clips --speed`, `slides` |
| Feet slide under a blow, or while an enemy strikes in walking * | the clip of the blow turns the hips or stops the legs | the blow for the arms and the chest only, the legs of the walk go on; root and hips from the walk too | `slides` in the state of the blow |
| Feet slide only while steering or sidestepping * | the feet of the clip hold the ground in another direction than the body goes | the share of the sidestep clip from the direction of the body, or turn the hips into it and the chest back | `goes about ... degrees` in `clips` |
| Feet slide or shuffle only between walk and run | the two are mixed at different moments of the step | mix by share of the cycle, with the left foot landing at the same share in both | land each clip on the sheet, compare |
| The figure jumps at a change * | no blend, or a blend that was broken off and started again from its beginning | one routine for all changes that starts at the pose on the screen | `a -> b: jumps` |
| It jumps although every change has a blend * | the engine's fade begins at full weight whatever the weight was (three.js; elsewhere test it) | keep the weights yourself, move each towards its goal by a fixed amount for each step, let them add up to 1 | break every change off half way |
| A stiff pose for a blink * | a clip that plays once has ended and nothing took over, or weights add up to less than 1 | hold the last frame and fade it out together with the next one coming in | `odd frames` |
| It freezes in the last frame * | the state waits for "clip ended", and the clip was broken off | the rules end the state by their own count | `stands still while the body moves` |
| A hitch in every round of a loop * | last pose is not the first; or the first key lies later than 0 | end on the first pose, begin at 0 | `does not close`, `begins at` |
| It floats, or its feet are in the ground * | the root is taken from the hips; or the clip's own lowest point is not 0 | root at the feet. Judge by the clip's lowest point: a sound walk dipped 5 cm under the line at the toes | sheet |
| The blow lands before the weapon arrives * | damage on the press, or reach in the rules longer than the weapon | the step of the blow is fixed by the rules, and the clip is timed so that its contact falls on it | `weapon to the nearest joint` |
| A blow that was broken off still hurts | an event of the fading clip opened the hit area again | the rules know which blow is running and ignore every other | break off in each step of the blow |
| Enemies nobody sees never hit, or hit where they stood | joints are not updated outside the picture | always update figures that can hit | same fight with the camera turned away, same hits |
| A head or lean creeps on during a freeze * | code adds to a joint each step, and the engine writes a joint only when its clip value changes (three.js) | take the clip's value, add once, write | freeze one second, no joint moves |
| Everybody moves in step * | same clip, same first step | shift the start by the figure's number. Three walks begun at different times made a crowd look fully mixed | `move as one` |
| An arm goes through the body | an upper-body clip over a base it was not made for, or another build of body | take the arms from the clip and the rest from the base, by joint; or guide the hand to a point | capture, look at the place |
| Running legs stop and go on when a blow begins * | the blend took hold of the whole body | only joints whose clip changes are blended | `a moment later` |
| The wrist looks like a sweet wrapper | the whole twist sits in one joint | spread it over the forearm, or a twist joint | capture with the palm turned |
| A knee snaps or flips * | the leg is almost straight, so a small shift needs a large turn; or nobody says which way the knee points | give the knee a direction, let the leg give a few percent in length, or slide a little | `jumps` at the knee |
| The whole figure trembles | the body moves in steps, the camera in frames | draw the place between two steps, let the camera follow what is drawn | run at 10 steps a second and look |
| Hair or cape shoots away | the spring still holds the old place after a teleport | reset springs on teleport, respawn and restart | move 100 m in one step |
| Hair swings differently on a fast screen | the spring is worked out for each frame | a fixed step | 30 against 120 updates a second |
| It vanishes at the edge of the picture | its box was measured in the first pose | a larger box, or measure it again | half of the figure outside |
| Giant, tiny or lying down | units or axes of the file | mend the file at its root (`asset-pipeline:import-checklist`, if installed) | height in metres |
| It walks well and feels bad | the answer to a press waits for the clip | let the player's own actions break off any clip | count steps from press to first changed pose |

## Where a cure can go wrong

- **A blend over a blow.** On the worked example a fade of 6 steps cured all 33 jumps of the enemies and made 39 new ones on the hero, whose wind-up is only 3
  steps long. A change has to be shorter than what it leads into.
- **Feet by inverse kinematics.** In the trial of this skill a leg solver took every slide away, and the knees snapped by up to 139 degrees in one step instead: its maker
  had measured hands, head and feet, and not the knees. Where it paid was the leap of an enemy, whose last foot stayed on the ground until it pushed off: both readers
  of the strips preferred that one. So use it for a push-off or a slow walk that is seen from near, and measure the knees. It hides a wrong speed, and where the hips are pulled down for it the figure goes into a crouch. A small studio took its foot system
  [out again](https://www.goodreads.com/author_blog_posts/3916581-sir-unity-mecanim-and-the-trials-of-small-studio-in-game-animation): too dear with several
  enemies, and the feet stood in grass. If it is needed (slopes, a close camera): lock the toe and not the heel, let go when the clip has moved too far away, and
  [prefer a little sliding to a broken pose](https://theorangeduck.com/page/inverse-kinematics-foot-locking).
- **Faster clips.** Asked for twice the speed, [just letting it slide](https://media.gdcvault.com/gdc2016/Presentations/Clavet_Simon_MotionMatching.pdf) often looks better than the clip at twice its rate.

## Order in one step

Input, rules, body. Then clips and their weights, what is added on top, look-at, legs, springs last, then the frame. The VRM format
writes look-at before springs; in Godot these parts all run after the clip, in the order of their nodes. The legs' place is this page's judgement.

## Sources

[Fades of three.js r188](https://github.com/mrdoob/three.js/blob/r188/src/animation/AnimationAction.js) (run); [walk and run at the same moment](https://docs.unity3d.com/6000.3/Documentation/Manual/class-BlendTree.html);
[0.75 to 1.25](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/AnimationLocomotionLibraryRuntim-/UAnimDistanceMatchingLibrary) is a preset of one optional
Unreal function and no measurement; [game states and clip states apart](https://pine-game.com/blog/tech_overview_state_machines);
[knee](https://research.cs.wisc.edu/graphics/Gallery/kovar.vol/Cleanup/cleanup.pdf); [three walks](https://arxiv.org/html/2412.16151v1);
[order for springs](https://raw.githubusercontent.com/vrm-c/vrm-specification/master/specification/VRMC_vrm-1.0/README.md);
[camera and steps](https://raw.githubusercontent.com/godotengine/godot-docs/4.8/tutorials/physics/interpolation/advanced_physics_interpolation.rst).
