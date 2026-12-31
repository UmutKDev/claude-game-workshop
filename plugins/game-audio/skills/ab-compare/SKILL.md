---
name: ab-compare
description: >-
  Makes a blind listening page from two versions of a sound at equal loudness, counts the answers
  and appends the outcome to game-records/iterations.md.
disable-model-invocation: true
argument-hint: "<now> <new>"
---

# A/B compare

Lets a person choose between two files without knowing which is new, and writes down what was measured and what the
person chose. No version is declared better from numbers alone, and no decision is recorded that nobody made. If
FFmpeg is missing, it says so and stops. Answer in the user's language.

Source notes: the audio decision paragraph under the melee hit test table, post 14 (00:11.3), post 15 (00:08.8).

Arguments: `$ARGUMENTS`

The first file is the version in the game, for example the base hit only. The second is the change, for example the
base hit with the short metallic layer. Both are audio files, or screen recordings with sound (`.mp4`, `.mov`, `.webm`).
The reasons behind the steps are in `game-audio:ab-listening`.

## Do this

1. If two files were not given, ask for them and stop. Ask what the one difference between them is. If more than one
   thing differs, or the animation, camera or music differs, say that the result cannot be assigned to one change,
   and ask whether to go on.
2. Check that FFmpeg is there: `ffmpeg -version`. If the command is not found, tell the user that this command needs
   FFmpeg on PATH, that nothing was compared, and stop. Do not install it.
3. Look for faults: `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-check.mjs" "<now>" "<new>"`. Name each `fault` it prints: the
   listener would judge it in place of the change. Ask whether to repair the file first. A clip cut out of music only needs a
   short fade at both ends.
4. Keep the figures for the record:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-measure.mjs" match "<now>" "<new>"` for the gain, and `measure "<file>"` on each for
   `all` and `above 1800 Hz`, with the same `--segments` on both if the user gave hit spans. Exit code 1 with
   `is silent, or too quiet to have a loudness` means a file without sound: ask for another one.
5. Write `words.json` in the user's language with the keys of `WORDS`, at the top of `blind-listen.mjs`. Leave it out for
   English. Then make the page in a new folder outside the game's build, with a name that says nothing about the change:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/blind-listen.mjs" make "<folder>" --pair "<now>" "<new>" --words "<words.json>"`
   Copies at equal loudness are written there. The two files stay as they are.
6. Hand over the path of `index.html`: two minutes, on the loudspeakers or headphones the listener plays with, choose even when
   unsure, send back the line at the end. Say that you do not know the order, and that the file ending in `.key.json` stays
   closed on both sides until then. Play nothing yourself. Wait for the line. Do not fill it in.
7. Count the eight digits in it; the words behind them go into the entry and into no command:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/blind-listen.mjs" score "<folder>.key.json" <digits>`
8. If the files are recordings of a hit, ask for one more look with the attention on the screen only: does the sound land on
   the contact? If it does not, point to `game-audio:contact-sync-check`.
9. Append one entry to `game-records/iterations.md` in the game project. Create the folder and the file if they are missing.
   Never rewrite earlier entries. The format belongs to `studio-core:one-variable-iteration`: a numbered heading and
   five lines, nothing added:

   ```markdown
   ## <NN> · <date> · <the one sound change>
   - Change: <what the new file has that the other has not>; nothing else touched.
   - Player should notice: <what the hit should now tell the player>
   - Check: now = <file and what it holds>, new = <file and what it holds>; <scene, start position, camera, seed, music on
     or off, capture tool>; blind page, 8 turns, <headphones or loudspeakers>.
   - Result: <n> LUFS and <n> LUFS, <n> dB applied to match; above 1800 Hz <n> and <n> dBFS. New version kept <n> of 8
     (<who listened>), noticed: <their words>; screen: <their words>. Not run: <what was skipped and why>.
   - Decision: keep
   ```

   NN is the number after the file's last entry, or 01 in a new file. `Decision` is `keep` when the new version stays and
   `revert` when it goes, and nothing else. When the count is undecided the old version stays unless the user says otherwise;
   write "undecided" into `Result`. The reason for a revert goes at the end of `Result`, with the next change to try if there is one.

   If nobody can listen now, write no entry: there is no decision to record. Say that the result is "measured only, not
   listened" and that the entry is written once someone has listened.
10. Reply with a short table of measured against chosen, the decision, and what was not checked.

## Verify

| Check | Expected |
| --- | --- |
| `make` | Exit code 0, a folder with `index.html` and two sounds, and a key file beside the folder |
| `audio-measure.mjs match` on the two copies in the folder | A gain within 0.1 dB of zero, 0.2 for recordings with a picture |
| The two files that were handed in | Unchanged |
| `game-records/iterations.md` | One new entry at the end, with a numbered heading and all five lines. Earlier entries untouched. No entry if nobody listened |
| The entry's `Result` and `Decision` | The count, the listener's own words, and `keep` or `revert` |

Report which checks were run and which were not.

## Common mistakes

- Deciding from the numbers. A higher `above 1800 Hz` figure shows that a version is brighter, not that it is better.
- Saying which version is new, or what was changed, before the line has come back.
- Opening the key file to be helpful. The count is worth nothing after that; make a new page.
- Comparing a capture of the game with a reference video. The video's level includes music and, in post 15, a narrator.
- Writing a listener's answer or a decision that nobody gave.
- Adding `Measured`, `Heard` or other lines to the entry. The format has five lines.
