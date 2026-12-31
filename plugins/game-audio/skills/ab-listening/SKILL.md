---
name: ab-listening
description: >-
  Lets a person choose between two versions of a sound without knowing which is new: a page with both at
  equal loudness, eight turns, one question, and a count that says whether the choice means anything. Use
  when deciding whether a sound change stays, or when the louder version keeps winning. Not for frame-level
  timing (game-audio:contact-sync-check).
---

# Blind A/B listening

A sound change is kept only after a person chose it at equal loudness, without being told which version is
new. Claude prepares the page and counts the answers. A person listens.

A person has to listen, at a computer that has the files. A cloud thread of a Claude Code project can
make the page from two recordings it was given, when FFmpeg is there, and hands the listening over
(`studio-core:where-work-runs`).

Source notes: the audio decision paragraph under the melee hit test table, post 14 (00:11.3), post 15 (00:08.8).

## The method

The source notes test the hard metal sound of post 14 this way: play the same animation with the base accent
only, then with the short metallic layer; keep the output levels close; in one trial follow only the sound, in
the other only the screen. The page is the trial for the sound. The screen gets its own look in step 8.

| Control | Why it is there | How to apply it |
| --- | --- | --- |
| Nobody says which is new | Who knows it hears it | The page names nothing, the order lies in a key file |
| Equal loudness | The louder one wins for being louder | The script measures both and turns the louder one down |
| One difference | Otherwise nobody knows what was chosen | A switch per layer (`game-audio:impact-sound-layers`) |
| Eight turns, the new one first in four | One right guess is a coin; three or four cannot settle anything | The default of the script |
| A choice and no mark from 1 to 5 | One person's marks have no fixed size, choices can be counted | One question on the page |

What the player gains: a sound that somebody preferred for what it is, and no layer that only made the mix louder.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the existing controls. Change
   nothing but the one sound under test, and let A and B differ in one thing. For the weak sword contact of posts 14
   and 15 the source notes add the hit sound first and the short stop afterwards: do not add both between A and B.
2. Get a clip of each, 2 to 4 seconds: the same moment, through the same path, at the same volume. Choose the kind by the
   question. *Is it the better sound?* The sound alone, rendered or cut free. *Is it heard in the game?* The moment in the game,
   music identical in both, as sound or as a screen recording (`.mp4`, `.mov`, `.webm`). There the whole clip is brought to
   equal loudness and not the change in it, so the new sound may win for standing out more. If that was the wish, fine;
   say so in the result. Claude usually cannot record the game: ask the user for the recordings.
3. Look at both files: `node "${CLAUDE_PLUGIN_ROOT}/scripts/audio-check.mjs" <now> <new>`. A cut end or a clipped peak would be
   judged in place of the change; a clip cut out of music gets a short fade at both ends. This and the next steps need FFmpeg;
   if it is missing, say so and stop.
4. Say before anybody listens what the new version is for and that it stays if it is chosen: a reason found after the count is
   none. When the user is the listener too, say what it is for ("so that you notice this moment") and not what was changed.
5. Make the page in a folder that is no part of the game's build, with a name that says nothing about the change: the listener sees it.
   Two different changes get a page each:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/blind-listen.mjs" make <folder> --pair <now> <new> --words <words.json>
   ```

   `<now>` is the version in the game, `<new>` the change. Repeat `--pair` for two or four moments of the same change. The words
   on the page are English: for another language, and to say when in the clip the moment comes, write a JSON file with the keys
   of `WORDS`, at the top of the script. Keep the introduction to three or four short sentences. The originals stay as they are.
6. Hand over the page: open `index.html`, two minutes, choose even when unsure, send back the line at the end. Name the
   loudspeaker or the headphones the change is meant for, otherwise the ones the listener plays with. Say that you do not know
   the order, and that the file ending in `.key.json` stays closed on both sides until the line is back. Play nothing yourself.
   When the question is what a sound says and not which one is better, ask that first and name nothing: "What is happening here?"
7. Count the eight digits in the line the listener sends. The words behind them go into the entry and into no command:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/blind-listen.mjs" score <folder>.key.json <digits>`

   | New version kept, of 8 | Decision |
   | --- | --- |
   | 7 or 8 | `keep`. Guessing gets there in 3.5 percent of cases |
   | 2 to 6 | None. The usual end for a small difference, and no proof that there is none: the version that was there stays, or the difference is made larger |
   | 0 or 1 | `revert` |

8. A contact sound gets one more look, with the recording and not blind: attention on the screen only, does the sound land on the
   contact? If not, in either version, the layer is not the problem: go to `game-audio:contact-sync-check`.
9. Append one entry to `game-records/iterations.md`. The format belongs to `studio-core:one-variable-iteration`: a numbered heading
   and five lines, nothing added. The figures and the listener's words go inside `Check` and `Result`:

   ```markdown
   ## <NN> · <date> · <the one sound change>
   - Change: <the layer that was added and its switch>; nothing else touched.
   - Player should notice: <what the hit should now tell the player>
   - Check: now = <file>, new = <file>; <scene, start position, camera, seed, music on or off, capture tool>; blind page,
     8 turns, <headphones or loudspeakers>.
   - Result: <n> dB applied to match; new version kept <n> of 8 (<who listened>), noticed: <their words>; screen: <their words>.
     Not run: <what was skipped and why>.
   - Decision: keep
   ```

   NN is the number after the file's last entry, or 01 in a new file. `Decision` is `keep` or `revert` and nothing else; an
   undecided count that leaves the old version is a `revert`. The reason goes at the end of `Result`, with the next change to
   try: `Undecided: reverted; next, a shorter attack.`
10. If nobody has listened, there is no decision and no entry. Report the figures as "measured only, not listened", hand over
    the page, and add no further layer until somebody has.

For two files the user already has, the user can type `/game-audio:ab-compare`. To bring a whole set of files to one level, with no
choice to make, use step 5 of `game-audio:loudness-measurement`.

## Verify

| Check | Expected |
| --- | --- |
| The page, opened by the listener | Both versions play, nothing on it says which is new, and it ends with a line that holds eight digits |
| `audio-measure.mjs match` on the two copies in the page's folder | A gain within 0.1 dB of zero, 0.2 for recordings with a picture |
| The key file | Not opened before the answers were in |
| The miss inside both captures | No contact sound in either |
| The new entry in `game-records/iterations.md` | A numbered heading and all five lines. `Result` names who listened. `Decision` is `keep` or `revert` |

Report which checks were run and which were not. One listener shows one person's taste: for what players prefer ask at least six,
better twelve ([ITU-T P.800](https://www.itu.int/rec/T-REC-P.800-199608-I/en), written for telephone speech).

## Common mistakes

- Telling the listener what was changed, or that the second one is new, before they chose.
- Asking three times and calling three right guesses a result. Guessing does that once in eight.
- Reading "undecided" as "nobody hears a difference". A listener who prefers the new one seven times in ten reaches 7 of 8 in about
  one test of four.
- Testing five changes one after the other and keeping the one that got through: chance alone lets one of five through in 16 percent of cases.
- Changing two things between A and B, or comparing two animations or two cameras.
- Claude describing how a version sounds, or passing on what an AI model said about it as listening. Claude has measurements, not ears.
- Using a reference video as B. Its level includes music and, in post 15, a narrator saying the impact word over the effect.
