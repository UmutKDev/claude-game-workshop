---
name: impact-sound-layers
description: >-
  Builds a contact sound from a short attack, a low body and a tail, bound to the hit event so it
  plays only on a real hit. Use when a hit sounds weak or thin, gets lost under music, or also plays
  on a miss. Not for finding or licensing sound files (game-audio:sfx-ambience-music).
---

# Impact sound layers

A contact sound is built from separate layers, and each layer tells the player one thing. The layers
play only when the hit event fires. They are added one at a time, and a layer stays only if a
level-matched comparison shows that it helps.

Source notes: post 14 (00:11.3 and 00:26.8), post 15 (00:08.8), the post 14 segment table, the melee hit test table, glossary rows Impact sound and Layered impact.

## The layers

The glossary names three parts of a layered impact: the first strike, a bodied accent and a
lingering ring. Post 14's prompt asks for "a layered impact sound" in those words.

| Layer | What the player notices | How to apply | How to test |
| --- | --- | --- | --- |
| Body: a low thud | Weight. Post 14 captions its impact sound "gives the hit weight" (00:11.3). | One short low sound, started by the hit event. Start here. | Capture the hit and run `measure`. `above 1800 Hz` sits well below `all`. Note the gap; the next layer is compared against it. |
| Attack: short and bright, often metallic | The moment of contact. A thin metallic sound can also suggest the surface that was hit. | A very short bright sound started in the same handler call as the body. | `measure` the capture with and without it. `above 1800 Hz` rises clearly while `all` moves little. |
| Tail: ring, crack or scattering debris | What happened after contact: metal ringing, something breaking. | A longer decaying sound started with the others. Let it overlap the next hit or cut it; decide which and keep to it. | Play two hits in quick succession. The second attack is still heard over the first tail. |

The swing sound is not a layer of the contact sound. It belongs to the swing: it may play when the
swing starts, hit or miss. The contact layers belong to the hit event and to nothing else.

When the final blow is slowed down in post 14 (00:26.8), the gaps between hits widen and the tail
of the sound gets longer. If the game slows time on a finishing blow, decide what the tail does
there and test it as its own change.

## What the source measured

In post 14 the impact sound is added between two segments of the same video (06 to 11.25 s, then
11.4 to 16.3 s). The overall level rose by 1.4 dB, from -16.0 to -14.6 dBFS RMS. The band above
1.8 kHz rose by 21 dB, from -49.6 to -28.6 dBFS. The source notes say this difference explains why
the hard metallic crack stands out. Music is inside the same measurement.

Reading: the crack stood out through what it added in the bright band, with almost no change in
overall level. When a hit sounds weak, try a short bright layer before raising the volume of the
whole hit. That is something to try and test, not a rule.

These figures describe a published video. They are not targets. Never copy a source recording's
loudness into the game: in post 15 the narrator's voice lies over the impact, and it is part of
every level measured there.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls, sounds and effects. List the audio files the hit already uses.
2. Confirm the hit event exists: one swing, one hit event per target. If contact feedback is
   started from an animation timeline or from a per-frame overlap, fix that first. A layered sound
   that fires twice or on a miss is worse than a plain one. If the hit-feel plugin is installed,
   load `hit-feel:hit-event-contract` for that fix; if it is not, name it to the user as a
   suggestion and continue.
3. Separate swing from contact. If one file holds both the whoosh and the impact, split it, or the
   impact will play on a miss.
4. Start all contact layers from the hit event handler, in the same call, as separate sounds with
   a switch per layer:

   ```text
   on swing_start(attack):            # hit or miss
       play(swing_sound)

   on hit(event):                     # the one hit event, never the animation timeline
       play(body_layer)
       if enabled.attack: play(attack_layer)
       if enabled.tail:   play(tail_layer)
   ```

   This is pseudo-code. For the audio API of the engine in use: if the gamedev plugin is installed,
   also load `gamedev:audio-design` (and `gamedev:godot-audio` in a Godot project); in a three.js
   project, if the threejs-skills plugin is installed, load `threejs-skills:threejs-audio`. If they
   are not installed, name them to the user as suggestions and continue. For sound that a browser game
   synthesises, if `engine-web` is installed, load `engine-web:web-audio`; if it is not, name it as a
   suggestion, and render the sound to a file first wherever a check below measures one.
5. Begin with the body layer alone and check it on a hit and on a miss.
6. Add one layer. Compare the state before and after with `game-audio:ab-listening`. Keep the layer
   or revert it, and record the outcome as one entry in `game-records/iterations.md`, in the format that
   skill shows. Then move to the next layer.
7. Check that each sound file starts at its attack and that the sound lands on the contact
   (`game-audio:contact-sync-check`).
8. Give every sound file a source and licence record. If the asset-pipeline plugin is installed,
   load `asset-pipeline:license-ledger`, which keeps `game-records/asset-ledger.json`; if it is not,
   name it to the user as a suggestion and list each file's source and licence in the reply. For
   where sounds can come from, see `game-audio:sfx-ambience-music`.

Variation between repeated hits, bus layout and ducking music under the hit are mixing topics. They
belong to `gamedev:audio-design`, under the same condition as in step 4.

## Verify

| Check | Expected |
| --- | --- |
| Swing with no target in reach | The swing sound may play. No contact layer plays. |
| One swing, target stays in the hitbox for several frames | The contact sound plays once. |
| Capture with body only, then with body and attack, both through `measure` | `above 1800 Hz` rises clearly and `all` rises less. Level-match the two before anyone judges them (`game-audio:ab-listening`). |
| Each layer switched off in turn | The other layers still play on the hit. Nothing else changes. |
| Listening comparison per added layer | An entry in `game-records/iterations.md` whose `Result` names who listened and whose `Decision` is `keep` or `revert`. |

The measurement command is
`node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-measure.mjs" measure <capture>`; it needs FFmpeg.
Claude cannot hear. A listening result exists only when a person listened and said what they heard.

Report which of these checks were run and which were not. A layer that nobody listened to is
"measured only" and has no entry yet.

## Common mistakes

- Raising the volume of the whole hit when one layer is missing.
- Copying the loudness of a reference video. Its level includes music and, in post 15, a narrator.
- Starting the contact sound from the animation timeline. It then plays on a miss.
- Adding body, attack and tail in one step. Nobody can tell which one helped.
- Mixing the layers into one file before the comparisons are done. No layer can be switched off.
- Treating 1.8 kHz as a design rule. It is the band edge the source notes measured with.
