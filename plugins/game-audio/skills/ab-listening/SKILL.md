---
name: ab-listening
description: >-
  Judges an impact sound change by playing the same animation with and without the added layer at
  matched level, one pass following only the sound and one only the screen. Use when deciding
  whether a layer earns its place, or when the louder version keeps winning. Not for frame-level
  timing (game-audio:contact-sync-check).
---

# A/B listening

A sound change is kept only after the same animation was heard both ways at close output levels,
and after the listener followed the sound and the screen in separate passes. Claude measures and
prepares the comparison. A person listens.

A person has to listen, at a computer that has the files. A cloud thread of a Claude Code project can
match and measure two recordings it was given, when FFmpeg is there, and hands the listening over
(`studio-core:where-work-runs`).

Source notes: the audio decision paragraph under the melee hit test table, post 14 (00:11.3), post 15 (00:08.8).

## The method

The source notes test the hard metal sound of post 14 this way: play the same animation with the
base accent only, then with the short metallic layer; keep the output levels close; in one trial
follow only the sound, in the other only the screen, and see whether the sound coincides with the
contact.

| Control | Why it is there | How to apply it |
| --- | --- | --- |
| Same animation, same start position and camera | Only the sound differs between A and B. | Use the conditions in `game-records/baseline.json`. If none are recorded, write the ones used into the entry's `Check` line. |
| A is the base hit only, B adds one layer | One change at a time. | A switch per layer (`game-audio:impact-sound-layers`). |
| Output levels close | Otherwise the louder one will sound "better" for being louder. | The script's `match` command gives the gain to apply to B. |
| Pass 1: follow only the sound | What the layer adds is heard without the picture carrying it. | The listener does not watch the hit. They note what they hear at the hit and when. |
| Pass 2: follow only the screen | Whether the sound lands on the visible contact. | The listener watches the weapon reach the target and notes whether the sound arrives there. |

What the player gains when this is done well: a hit whose sound says "contact" at the moment the
picture does, at the same loudness as before.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls. Change nothing but the one sound layer under test.
2. Make A and B differ in one thing. For the weak sword contact of posts 14 and 15 the source notes
   add the hit sound first and the short stop afterwards. Do not add both between A and B.
3. Capture A and B: the same attack sequence, with several hits and one miss, a few seconds each,
   recorded through the same capture path at the same system volume. Keep music identical in both.
   If the game has a music volume setting, run the first comparison with music off and say so.
   Claude usually cannot capture game audio itself; ask the user for the two recordings.
4. Get the gain. This needs FFmpeg; if it is missing, say so and stop.
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-measure.mjs" match <a> <b>`
   The line gives the gain to apply to B, rounded to 0.1 dB. Exit code 1 with the message
   `is too short or too quiet for an integrated loudness figure` means a file is shorter than about
   0.4 s or silent: use captures of a few seconds that contain the hits, not the raw one-shot
   sound files.
5. Apply the gain to a copy of B, never to the original. Checked with FFmpeg 9.1:
   `ffmpeg -i <b> -af "volume=-1.5dB" <b-matched>` for audio, and with `-c:v copy` added before
   `-af` for a video. If the gain is positive and B's true peak plus the gain would pass 0 dBTP,
   lower A by the same amount instead, so that nothing clips.
6. Ask the listener to play A and the matched B twice. Pass 1: attention on the sound only. Pass 2:
   attention on the screen only. Ask three questions and keep the answers in their words:
   - Sound only: is there a difference between A and B, and what does B add?
   - Screen only: does the sound land on the contact in A? In B?
   - Which one stays?
7. Decide. `keep` the layer when the listener hears, at matched level, something that serves the
   hit. `revert` when they hear no difference or choose A: switch the layer off or remove it. If
   the sound does not land on the contact in either version, the layer is not the problem: go to
   `game-audio:contact-sync-check`.
8. Append one entry to `game-records/iterations.md`. The format belongs to
   `studio-core:one-variable-iteration`: a numbered heading and five lines, nothing added. The
   loudness figures and the listener's words go inside `Check` and `Result`:

   ```markdown
   ## <NN> · <date> · <the one sound change>
   - Change: <the layer that was added and its switch>; nothing else touched.
   - Player should notice: <what the hit should now tell the player>
   - Check: A = <base>, B = <base + layer>; <scene, start position, camera, seed, music on or off,
     capture tool>; `match` and `measure` on both; two listening passes at matched level.
   - Result: ran `match` and `measure`: A <n> LUFS, B <n> LUFS, <n> dB applied to a copy of B; above
     1800 Hz A <n> dBFS, B <n> dBFS. Heard (<who listened>): sound only: <their words>; screen
     only: <their words>. Not run: <what was skipped and why>.
   - Decision: keep
   ```

   NN is the number after the file's last entry, or 01 in a new file. `Decision` is `keep` or
   `revert` and nothing else. The reason for a revert goes at the end of `Result`, with the next
   change to try if there is one: `Reverted: too harsh; next, a shorter attack.` The retry gets
   its own entry.
9. If nobody has listened, there is no decision yet and no entry. Report the figures as "measured
   only, not listened", give the two passes to run, and add no further layer until someone has
   listened. Write the entry then.

To run these steps on two files the user already has, the user can type `/game-audio:ab-compare`.

## Verify

| Check | Expected |
| --- | --- |
| `match` on A and the matched copy of B | A gain within 0.1 dB of zero. The first gain was rounded to 0.1 dB. |
| `measure` on A and on B with the same segments | `all` is close. `above 1800 Hz` differs when the layer is bright. |
| The miss inside both captures | No contact sound in A or in B. |
| The new entry in `game-records/iterations.md` | A numbered heading and all five lines. `Result` names who listened and holds an answer for each pass. `Decision` is `keep` or `revert`. |

Report which checks were run and which were not. If nobody listened, the result is "measured only,
not listened", no layer is declared better, and no entry is written.

## Common mistakes

- Comparing at different levels. The louder version wins for being louder.
- Changing two things between A and B, such as a layer and the hit stop.
- Comparing two different animations, or the same one from two cameras.
- Claude describing how a version "sounds". Claude has measurements, not ears.
- Running `match` on one-shot files shorter than 0.4 s. It exits with code 1 and gives no gain;
  compare the RMS rows from `measure` instead.
- Adding `Measured`, `Heard` or other lines to the entry, or writing a decision nobody made.
- Using a reference video as B. Its level includes music and, in post 15, a narrator saying the
  impact word over the effect.
