---
name: ab-compare
description: >-
  Compares two captures of the same hit at matched level: gives the gain, writes a level-matched
  copy, guides the two listening passes and appends the outcome to atolye/iterations.md. Türkçe:
  iki kaydı karşılaştır.
disable-model-invocation: true
argument-hint: "<a> <b>"
---

# A/B compare

Compares two captures at matched level and writes down what was measured and what a person heard.
No version is declared better from numbers alone, and no decision is recorded that nobody made. If
FFmpeg is missing, it says so and stops. Answer in the user's language.

Source notes: the audio decision paragraph under the melee hit test table, post 14 (00:11,3), post 15 (00:08,8).

Arguments: `$ARGUMENTS`

A is the reference, for example the base hit only. B is the variant, for example the base hit with
the short metallic layer. Both are audio files, or videos with an audio stream.

## Do this

1. If two files were not given, ask for them and stop. Ask what the one difference between A and B
   is. If more than one thing differs, or the animation, camera or music differs, say that the
   result cannot be assigned to one change, and ask whether to go on.
2. Check that FFmpeg is there: `ffmpeg -version`. If the command is not found, tell the user that
   this command needs FFmpeg on PATH, that nothing was compared, and stop. Do not install it.
3. Get the gain:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-measure.mjs" match "<a>" "<b>"`
   The line gives the gain to apply to B, rounded to 0.1 dB. If the command exits with code 1 and
   says a file `is too short or too quiet for an integrated loudness figure`, ask for captures a
   few seconds long that contain the hits. Do not continue without a gain.
4. Measure both, with the same `--segments` on each if the user gave hit spans:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-measure.mjs" measure "<a>"` and the same for B.
   Keep `all` and `above 1800 Hz` of both for the record.
5. Write a level-matched copy of B next to B. Never overwrite A or B. Checked with FFmpeg 9.1:
   - audio: `ffmpeg -i "<b>" -af "volume=<gain>dB" "<b-matched>"`
   - video: `ffmpeg -i "<b>" -c:v copy -af "volume=<gain>dB" "<b-matched>"`

   If the gain is positive and B's `true peak` plus the gain would pass 0 dBTP, the copy would
   clip. Lower A by the same amount into a copy of A instead.
6. Run `match` again on the pair that will be played. The gain should now be within 0.1 dB of
   zero; the first gain was rounded to 0.1 dB.
7. Guide the listening. Claude cannot hear; the user or a tester listens. Ask them to play A and
   the matched copy twice and to answer after each pass:
   - Pass 1, attention on the sound only: is there a difference, and what does B add?
   - Pass 2, attention on the screen only: does the sound land on the contact in A? In B?
   - Which one stays?
   Wait for the answers. Do not fill them in.
8. When the listener has answered, append one entry to `atolye/iterations.md` in the game project.
   Create the folder and the file if they are missing. Never rewrite earlier entries. The format
   belongs to `studio-core:one-variable-iteration`: a numbered heading and five lines, nothing
   added. The figures and the listener's words go inside `Check` and `Result`:

   ```markdown
   ## <NN> · <date> · <the one sound change>
   - Change: <what B has that A does not>; nothing else touched.
   - Player should notice: <what the hit should now tell the player>
   - Check: A = <file and what it holds>, B = <file and what it holds>; <scene, start position,
     camera, seed, music on or off, capture tool>; `match` and `measure` on both; two listening
     passes at matched level.
   - Result: ran `match` and `measure`: A <n> LUFS, B <n> LUFS, <n> dB applied to a copy of <A or
     B>; above 1800 Hz A <n> dBFS, B <n> dBFS. Heard (<who listened>): sound only: <their words>;
     screen only: <their words>. Not run: <what was skipped and why>.
   - Decision: keep
   ```

   NN is the number after the file's last entry, or 01 in a new file. `Decision` is `keep` when
   the change in B stays and `revert` when it goes, and nothing else. The reason for a revert goes
   at the end of `Result`, with the next change to try if there is one:
   `Reverted: too harsh; next, a shorter attack.`

   If nobody can listen now, write no entry: there is no decision to record. Say that the result
   is "measured only, not listened" and that the entry is written once someone has listened.
9. Reply with a short table of measured against heard, the decision, and what was not checked.
   If the sound does not land on the contact in either version, point to
   `game-audio:contact-sync-check`.

## Verify

| Check | Expected |
| --- | --- |
| `match` on the two original files | Exit code 0 and a numeric gain. |
| `match` on the pair that was played | A gain within 0.1 dB of zero. |
| A and B on disk | Unchanged. Only the matched copy is new. |
| `atolye/iterations.md` | One new entry at the end, with a numbered heading and all five lines. Earlier entries untouched. No entry if nobody listened. |
| The entry's `Result` line | The measured figures and the listener's own words. |
| The entry's `Decision` line | `keep` or `revert`, as the listener chose. |

Report which checks were run and which were not.

## Common mistakes

- Deciding from the numbers. A higher `above 1800 Hz` figure shows that B is brighter, not that it
  is better.
- Letting the louder file win. Match first, then listen.
- Overwriting an original capture with its matched copy.
- Comparing a capture of the game with a reference video. The video's level includes music and,
  in post 15, a narrator.
- Applying a positive gain without checking the true peak.
- Writing a listener's answer or a decision that nobody gave.
- Adding `Measured`, `Heard` or other lines to the entry. The format has five lines.
