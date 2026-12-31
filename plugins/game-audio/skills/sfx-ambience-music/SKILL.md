---
name: sfx-ambience-music
description: >-
  Sorts each sound a game needs into effect, ambience or music, names where it can come from, and
  sends every file to the licence ledger. Use when a game is missing sounds, when choosing between
  Freesound, an itch.io pack and generated music, or before an audio file is committed. Not for
  building an impact from layers (game-audio:impact-sound-layers).
---

# Effects, ambience and music

Each sound is assigned to an event, to a place, or to music before a file is chosen. One sample is
tried in the engine before a whole set is adopted. Every file that enters the project has its
source and licence recorded.

Source notes: post 13 (00:12.1 and 00:19.1), post 16 (00:22.6 and 00:38.7), the claim checks for posts 13 and 16, glossary row SFX / ambience.

## Three needs

The glossary's example: the sword sound is an event, the wind is the setting. The tool table adds
that music and in-game effects are separate needs.

| Need | Belongs to | What the player notices | How to apply | How to test |
| --- | --- | --- | --- | --- |
| Effect (SFX) | An event: a contact, a footstep, a door | That the event happened. | Start it from the event, once per event. | Fire the event N times and count N sounds. No event, no sound. |
| Ambience | A place: wind | That the place goes on around them. | Start and stop it with the place. Loop it. | It keeps playing through events. After a restart it plays once, not doubled. |
| Music | Neither. A third need | A continuous layer under everything else. In the source videos it runs under the narration and the effects. | Its own source and its own volume control. | With music on, the contact sound is still heard on the contact. |

## Where each can come from

| Source | What it offers | Licence | Read before use |
| --- | --- | --- | --- |
| Freesound | Recordings for effects and ambience. Post 13 names door, footstep, engine and ambient sounds. | Set per sound by its uploader: CC0, CC BY, CC BY-NC, and an older Sampling+ licence on some sounds. | The licence link on that sound's own page, the uploader's name, and whether credit is required. |
| itch.io game assets | Packs, music among them. Post 13 names 2D, 3D, UI and sound effect assets. | Set per pack by its creator. The page's licence field is optional, so the terms may only be in the description. | Commercial use and redistribution terms in the pack description. Not every pack is free. |
| Kokoro | Speech only, with fixed voices and no acting: `gen-media:voice-with-kokoro`, if that plugin is installed. | Code and weights Apache-2.0; it installs GPL code, so only the finished files go into the game. | Whether a placeholder voice is enough, or the part needs an actor. |
| ACE-Step 1.5 | Music only: songs with or without vocals, 10 seconds to 10 minutes. Its documents describe no sound-effect generation. | Code and model weights are tagged MIT. Its model card says generated music may be used commercially; its README asks users to disclose AI involvement. | Whether this machine can run it, and what the output terms are on the day of use. |

A sound the team records or synthesises itself needs no outside source. Record it as `own`.

Facts in this table about Freesound, itch.io and ACE-Step were read from their pages on 2026-12-28
by this marketplace's authors. The itch.io notes come from a summarised reading and are the
weakest of the three. Terms change. Before relying on one, have the page read again: by the user,
or by you once the user has said yes to that fetch.

### Reading the claims about ACE-Step

- Post 16 says it produces a song "in under 10 seconds". The project's documents give under 10
  seconds for an RTX 3090 and under 2 seconds for an A100. They do not say how long the song behind
  the 3090 figure is. Do not read the number as what another computer will do.
- The 10 seconds is generation time. It is not the length of the track.
- The narrator of post 16 calls it a tool that wants a graphics card, not an AI plugin.
- This marketplace did not run it. Running it, and checking the machine first, belongs to the
  `gen-media` plugin of this marketplace, if it is installed.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Note which
   audio formats the project already uses. Keep the existing sounds and controls.
2. List only the sounds the current playable slice needs. Mark each one: event, place or music.
3. Pick a source per sound from the table. Do not ask a music generator for a sword hit.
4. The licence that counts is the one on the specific sound or pack, not the site's. Poly Haven
   is CC0 for its own assets; that says nothing about a Freesound recording or an itch.io pack. A
   page the user named can be read. Do not search a site or fetch any other page until the user
   has said yes to that step.
5. Name the kind of sound to look for and what to check on its page. The user downloads. Do not
   create accounts or API keys for the user.
6. Try one sample in the project's engine before adopting a set: import it, start it from its event
   or place, measure its level, and look for a cut end, clipping or a bad loop (`--loop` for ambience, `--loop --bpm <tempo>` for
   music). Write the level down. Both commands need FFmpeg:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-measure.mjs" measure <file>`
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-check.mjs" <file>`
7. Record the file's source and licence before it is committed. If the asset-pipeline plugin is
   installed, load `asset-pipeline:license-ledger`, which keeps `game-records/asset-ledger.json`; if it
   is not, name it to the user as a suggestion and list source, author, licence and changes per
   file in the reply. Trimming, converting, normalising and layering are changes; a CC BY sound
   needs them written down. A layered sound built from several downloads needs every source
   recorded. Captures and other files under `game-records/` are records, not assets, and need no ledger
   entry.
8. Hand over. Hit sounds go to `game-audio:impact-sound-layers`. For buses, ducking and mixing: if
   the gamedev plugin is installed, load `gamedev:audio-design`; in a three.js project, if the
   threejs-skills plugin is installed, load `threejs-skills:threejs-audio`. If they are not
   installed, name them to the user as suggestions and continue.

## Verify

| Check | Expected |
| --- | --- |
| Ledger check of the project, if the asset-pipeline plugin is installed (`asset-pipeline:license-ledger`) | No audio file without a record. Without that plugin: not run, and said so. |
| Each effect: fire its event three times, then cause a miss or a non-event | Three sounds, then none. |
| Ambience: stay in the place through several events, then restart | It continues through the events. After the restart it plays once. |
| Music on and off, same hit | The contact sound is heard on the contact both times (`game-audio:ab-listening`). |
| The sample tried in step 6 | Its measured level and its licence are written down, and `audio-check.mjs` prints no `fault` for it. |

Report which checks were run and which were not. A licence nobody read is "not checked", not "free".

## Common mistakes

- Assuming one licence per site. Licences differ per sound and per pack.
- Assuming everything listed on itch.io is free. The page in post 13 shows discount tags.
- Asking ACE-Step for sound effects. It generates music.
- Reading "under 10 seconds" as a promise for this machine, or as the length of the track.
- Adopting a large pack before one sound from it was tried in the engine.
- Starting ambience from an event, so that it restarts on every hit.
- Shipping a CC BY-NC sound in a game that will be sold, or editing a CC BY sound without noting
  the change.
