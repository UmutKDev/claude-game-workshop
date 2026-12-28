# Glossary: hit, character and game audio

Sixteen terms from the source document's third glossary group. They come from post 14 (a sword hit
built up in ten steps, no narration) and post 15 (a samurai duel in six steps). Pick two or three
rows for the stated goal. The definition column is quoted from the source document's glossary. The
other columns come from its per-post notes; citations are post number and timecode.

Before any row in this table is applied, the hit itself must be correct: one attack, one target,
one damage event (`hit-feel:hit-event-contract`). Every effect below reads from that event.

| Term | Definition (source document) | What the player notices | Limit or misreading |
| --- | --- | --- | --- |
| Game feel | The effect that input, motion and audio-visual responses leave on the player. | The sum of the rows below: how input, motion and the audio-visual answer land together. | Post 15 says hit feel is what makes players delete a game in the first minute and offers no user data for it. In its opening, the close-up, the ground colour, fire, light and colour change together with the hit response. |
| Hit reaction | The target showing the hit with a movement of the body or the head. | The target knows it was hit: its upper body and head lean back. The pose is the first thing that reports contact, 14 (00:05.9). | It can be seen while the character stays in place. It is not knockback. Tune the reaction animation and the physical push separately. |
| Knockback | The target being pushed back in the play area after contact. | The target changes position, 14 (00:08.6); it staggers and takes a step back, 15 (00:18). | Test it against a wall: the target must not pass through the surface. Post 15 asks for the reaction pose and the displacement together; they are still two settings. |
| Impact sound | A short impact sound that signals the moment of contact. | Weight, 14 (00:11.3). A thin metal sound can suggest the surface type; a low, full hit can suggest weight. | It belongs on the contact moment: post 15 says a small delay loses the feel (00:08.8) and measures no number of milliseconds. A miss plays no contact sound. Do not copy a source recording's loudness into the game. |
| Layered impact | Combining different sounds such as the first strike, a full-bodied accent and a lingering timbre. | A first crack, a body and a tail heard as one hit. Post 14's prompt asks for it by name. | Compare the same animation with the basic accent alone and then with the short metallic layer, at close output levels, so the comparison is about the layer. |
| Weapon trail | Turning the recent past positions of the weapon into a visible trail. | The direction of a fast swing is easier to follow: a thin light arc tracks it, 14 (00:13.9). | It shows the sword's path, not the hit. It may play on a swing that misses. |
| Spark particles | Scattering short-lived bright particles from the contact point. | Where the blow landed, 14 (00:16.4), and which way the force came from: sparks fly the way the sword travels, 15 (00:14.2). | They must use the same contact point and direction as the damage. If damage is right and only the sparks are misplaced, check the contact point and the effect's direction. |
| Hit stop | Stopping motion for a very short time so that the contact can be read. | The collision pose is held for a moment, 14 (00:19); "the game stops for a blink", 15 (00:21.9). | 60 ms is what post 14's prompt asked for; post 15 gives only "a blink". At 30 frames per second 60 ms is about 1.8 frames. The edit cannot prove the game stopped for 60 ms. Decide beforehand what happens to the next input. Compare 0, 30 and 60 ms on the same attack. |
| Radial blur | Blur that spreads outward from a chosen centre. | The eye is drawn to the blow: a brief blur spreading from the centre, 14 (00:21.6). | While it stresses the impact it can cover the surrounding detail for a moment. |
| Emissive weapon | Showing the weapon surface bright as if it were emitting light. | The sword and its trail turn golden, 14 (00:24.2). | Whether it really lights other objects depends on the rendering used. Keep it apart from hit flash: the weapon glows, the target flashes. |
| Hit flash | The target that is hit changing colour or brightness for a short time. | The hit is announced by a short colour change: the target turns into a white silhouette, 15 (00:04.9; seen near 00:07.1 and 00:08.1). | It is the target's flash, not the weapon's glow (see emissive weapon). |
| Camera shake | A brief shaking of the camera to convey the intensity of the event. | The force of the event: "the screen trembles slightly", 15 (00:21.9). | Post 15 asks for freeze and shake in one step. They are two requests: the freeze affects character time, the shake affects the camera. Try them one at a time. The hit must still read with shake switched off. |
| Slow motion | Reducing the rate at which time flows. | The last blow is stretched: arc and sparks stay visible longer and the sound's tail lengthens, 14 (00:26.8). | Unlike a freeze, motion visibly continues. It fires only on the chosen finishing condition. Compare the time scale after a normal hit, after the last hit and after a restart. |
| Fracture physics | An object breaking into pieces and the motion of those pieces being computed. | Helmet, armour and body pieces separate, 14 (00:30.9). | The picture alone does not rule out a prepared animation. Like slow motion, it fires only on the chosen finishing condition. |
| Combo | Moves or attacks that link to one another. | A chained finisher: close-up, a wide arc, a strike to the ground and a column of fire, 15 (00:26.9). | Post 15 ties it to low health in speech only; no health threshold appears as a number. Choose the condition and state it. |
| SFX / ambience | SFX refers to specific sound effects, ambience to the background of a place that gives a sense of continuity. | A sword sound belongs to an event; wind belongs to the place. | Music and in-game effects are separate needs. Each recording carries its own licence (post 13). |

## Pairs that get confused

| Pair | How the source document tells them apart |
| --- | --- |
| Hit reaction and knockback | The body bending and the whole character being pushed are shown separately in post 14 (00:05.9 and 00:08.6). |
| Weapon trail and sparks | The trail tells the sword's path. The sparks tell the point of impact. |
| Hit stop and slow motion | A freeze stops motion for a very short time. Slow motion lowers the flow of time and motion continues. |
| Hit flash and emissive weapon | Post 15's white flash is on the target. Post 14's glow is on the weapon. |
| Freeze and shake | One changes character time, the other moves the camera. Post 15 names them in the same step (00:21.9). |

## Order the posts use

- Post 14: hit reaction, knockback, impact sound, weapon trail, spark particles, hit stop, radial
  blur, emissive weapon, slow motion, fracture physics (00:05.9 to 00:30.9). Each repeat adds the
  next effect.
- Post 15: flash, sound, sparks, recoil, freeze with shake, combo (00:04.9 to 00:26.9).

## What the source document measured about the sound

In post 14, between the interval 06 to 11.25 s and the interval 11.4 to 16.3 s, the total level
rises by 1.4 dB and the band above 1.8 kHz rises by 21 dB. That is the step where the impact sound
enters. The sharp metallic crack stands out through the high band, not through overall loudness.
The music is inside the same measurement, and these figures do not measure a game engine's freeze
duration.

## Checks from the source document's melee hit test

| Event | Expected in the game | Try |
| --- | --- | --- |
| Swing starts | Weapon trail and the whoosh may play | With no target: no hit sound and no damage |
| Valid contact | Damage runs once for that attack and target; sound, reaction pose and sparks use the same contact data | Keep the sword inside the target for several frames: one hit is not counted again |
| Target moves back | Reaction animation and physical push are tuned separately | At a wall: the target does not pass through |
| Freeze ends | Motion continues; handling of the next input was decided beforehand | 0, 30 and 60 ms on the same attack |
| Finishing blow | Slow motion and fracture fire only on the chosen condition | Time scale after a normal hit, the last hit and a restart |

Where these rows are applied in this marketplace: `hit-feel:impact-layers` (one layer at a time),
`hit-feel:hitstop-and-time`, `hit-feel:input-through-freeze`, `hit-feel:finisher-conditions`,
`hit-feel:melee-hit-test` for the table above, and `game-audio:impact-sound-layers` with
`game-audio:ab-listening` for the sound.

For engine detail: if the gamedev plugin is installed, load `gamedev:game-feel` or
`gamedev:audio-design`; if it is not, name them to the user as suggestions and continue.
