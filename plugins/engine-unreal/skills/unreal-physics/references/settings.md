# Physics settings in Unreal 5.9: which work, which do nothing

Read this before a physics option is changed in Project Settings, `DefaultEngine.ini` or on a component.
"Does nothing" means: a search of the 5.9.0 engine source found no code that reads the option; two of them were
also changed in a running game without effect. Another version can differ, so search again there.

## Read by no code

| Where | Options |
| --- | --- |
| Project Settings, Physics | Bounce Threshold Velocity, Disable CCD, `bSubsteppingAsync`, Contact Offset Multiplier, Min and Max Contact Offset, Enable Stabilization, Enable PCM, Sync Scene Smoothing Factor, Initial Average Frame Rate, Disable Kinematic Static Pairs, Disable Kinematic Kinematic Pairs, Disable Active Actors, PhysX Tree Rebuild Rate, Simulate Scratch Memory Size, Enable Shape Sharing, Warn Missing Locks, Enable 2D Physics, the project-wide Max Depenetration Velocity |

Most are left from PhysX, the engine before Chaos. Guides on the web still recommend them.

## Works

| Goal | Option | Seen in 5.9.0 |
| --- | --- | --- |
| Same fall at low frame rates | `bSubstepping=True`, with the defaults Max Substep Delta Time 0.016667 and Max Substeps 6 | Alike down to 10 frames a second. The two numbers multiplied are the longest frame that is still right: with substeps of 1/120 and 6 of them slow motion is back below 20 frames, and they cost 3.5 times on late frames |
| Physics on its own clock | `bTickPhysicsAsync=True`, `AsyncFixedTimeStepSize` 0.016667 or 0.008333, `MaxPhysicsDeltaTime` 0.1 or more | The same result at every rate, which substepping does not give. A push shows 1 to 4 steps later, so not for what the player steers directly. How a walking character pushes things with it was not tried |
| Slow hits still bounce | `p.CollisionRestitutionThreshold` | The limit is that number times the step: 1000 gives about 17 cm/s at 60 frames |
| One ball rolls faster | `SetPhysicsMaxAngularVelocityInDegrees` | The default is 3,600 |
| One fast thing stops at walls | Use CCD (`SetUseCCD`) | 0 of 560 shots passed a resting wall; without it 5 to 8 of 8, more at low frame rates. In a busy scene with physics on its own clock see the console variable in step 2 of the skill, and set what never moves to Static |
| Weight | Mass Override in Kg, or a Physical Material | A cube of 1 m weighs 178 kg by default |

## Known gaps

- Balls and boxes still hop where pieces of ground meet. On a mesh built by a script at 60 frames balls by up to
  3 cm and boxes by 6; at 30 frames and 20 m/s by 16 and 71 cm, and a box on a floor of separate 1 m cubes by 92 cm.
  On one large piece of floor nothing hopped. The option that keeps edge contacts made it worse for boxes: 29 of 72 hopped with it, 1 of 72 without
  (`p.Chaos.MeshContactGenerator.GuaranteeEdgeContactClassification 0`). Imported meshes and landscapes were not tried.
- With substepping one hit can send one event per substep. Count strength, not events.
- `SuggestProjectileVelocity` with Accept Closest On No Solutions aims wrongly at a target that is out of reach and lower
  than the thrower: 53 degrees where 37 throws farthest. Ask first whether the target is in reach.
- Everything in the game slows down when a frame takes longer than 0.4 s.
- 200 falling cubes took 1 to 2 ms a frame and 1,000 took 4 to 9 ms on an Apple M5 Max. No console or phone was
  measured.
- By default a character climbs steps of 45 cm and slopes of 44.8 degrees.
