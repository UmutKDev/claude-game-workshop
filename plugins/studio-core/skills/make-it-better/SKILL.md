---
name: make-it-better
description: >-
  Answers a wish in everyday words, such as better graphics, animations, reflections, NPCs or AI,
  new quests, more talk, or a game that feels cheap: looks at the running game, finds the first
  missing step in each area and plans rounds to look at. Use when a request names areas or a
  general "better" and no technique. Not for a known fault (symptom-triage).
---

# Make it better

The user says what they want in their own words, and that is enough. They are never asked for a technique or a term. They get a short
answer: every wish they named, what they will see, and one question they can decide. The game is looked at before anything is
promised.

Someone who does not know the trade can tell a good result from a bad one and cannot say what would improve it. So Claude finds the
cause, and the user judges what they see. The words come afterwards, attached to something on the screen.

This needs the running game, or pictures and a short recording of it. In a cloud thread that cannot show it: read the code, ask for
two or three screenshots, and hand the rest over (`studio-core:where-work-runs`).

Source notes: none; added at the owner's request. The sources behind each order stand in the reference files, read on 2026-12-31.

## Do this

1. Read the engine and its version from the project's files. Start the game, do its core action, lose once, restart. Take a still with
   the game's own camera, and a few seconds of moving when the wish is about animation, enemies, NPCs or feel.
2. Write down every area the message names, in the user's words and order. "Faster" is three wishes: the pace, the speed of the
   figure, or the frame rate. Take the likeliest and say so.
3. Open one page for each area and note which of its steps are missing in this game. Read the line on causes that lie elsewhere before
   you believe the wish. For the answer these pages are enough: other skills are loaded when their round begins.
   In a game of cubes, or one that does not feel like its genre, read the matching page of `game-genres` too, if that plugin is installed.

   | The user speaks of | Page in `${CLAUDE_SKILL_DIR}/references/` |
   | --- | --- |
   | graphics, light, colours, reflections, textures, models, "cheap", "flat" | `look.md` |
   | animation, movement of a figure, "stiff", "sliding" | `animation.md` |
   | enemies, NPCs, AI, "stupid", "lifeless" | `enemies-and-npcs.md` |
   | menus, buttons, texts, display in play, "messy" | `menus.md` |
   | controls, hits, "weak", "floaty", sound, music | `feel-and-sound.md` |
   | places, levels, "empty", "boring", "unfinished", a general "better" with no area | `world-and-unfinished.md` |
   | quests, missions, story, people who should talk more or say something else | no page: "Quests and people who talk" below |

4. Decide how far each wish goes: from the first missing step down to the one where this user would say "yes, that is what I meant". The
   first missing step alone is a repair, and they asked for more. Someone whose menu "looks cheap" wants one that looks made
   for this game, also when its first missing step is a line too many. "More beautiful" is not "easier to see".
5. If what they want to improve does not exist yet (no figure, no enemy, no surface), it will be built, and all of it needs one place
   that holds it together. Have two or three places ready, each in a few words that can be pictured. A folder name is no hint of one.
6. Put the wishes in rounds, in the user's order. Move one only for a reason, and give the reason in half a sentence: it needs another
   one first, or together they show more at once. Two or three wishes that show in the same picture make one round.
7. Write the answer in the form below and wait for the user's word.
8. Make a way back before each round: a commit the user agreed to, or a copy of the project's own files beside the project. With copies
   the latest round can be taken back, or all from a certain one on, and none out of the middle: promise that and no more.
9. Work through the round with the skills its pages name, each change apart from the next (`studio-core:one-variable-iteration`, at
   most three techniques for one wish). A skill that is not installed is named as a suggestion, and its step is done from the row.
   Ask only what those skills must ask: a pick between looks shown in the game, whether the game will be sold, a yes before an online
   search or a download. If the first round holds one of these, the answer says so beforehand.
10. Stop after the round and show the same place before and after, or both recordings. Now name the term, on the thing they see: "the
    dark edge under the crate is called contact shadow; say more or less of it". Offer three everyday answers ("too dark", "too
    slow", "looks odd") and the next round. One plain sentence says what was tried and what nobody has checked yet. If the user said to do everything, go on through all rounds and show them together.

## Quests and people who talk

Somebody who asks for more wants more to do and more to hear. Write that richly first, then go through the faults:

1. Everybody has something to say from the start, on what just happened, on each other, on what the player did, and a question the player may ask.
2. A quest has a trail to read, a choice with a result, or a place that is different afterwards. Take, walk, bring back is an errand.
3. A line asks what is so now: known already, owned, heard of, done, still there, day or night. Most untrue lines lack a condition. They are found in a table made with the game's own code: each person, each stage, each state of the side quests, and what is said and
   asked there. Read alone in the script they all look right.
4. A reward and its mark "taken" are written in the same step and saved at once, also while the talk is still open.
5. What was given back, sold, refused or lost can be had again or is no longer needed. No ending hangs on one timer that a talk can block. A word before the last chance.
6. Fast presses answer nothing unread, and a choice that can be made only once is not selected beforehand: `engine-web:web-talk`, or the page on talk in
   `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop`, `engine-unreal:unreal-editor-loop`, if installed.
7. Afterwards open every screen once, also those you did not mean to touch: map, journal, shop, ending. In one trial a comment had swallowed the line that draws the map.
8. Tell the user that no person has read the lines yet. There is no advice on style here: the card that was tried made readers choose the other version.

## The answer

About 200 words in all, read in one go on a phone. In the user's language and in this order:

```text
<what the game is today and what it will be, in one or two sentences that can be pictured>

| You asked for | Now | You will see |
| <their word> | <up to ten words> | <up to ten words> |

<the rounds in one line each, with a rough time for every one>
<one line: the way back, and that you stop after each round>
<one line: the one thing they may not expect, or the one thing not on their list that would show most>

**<one question>** <two or three answers, your recommendation, and what "ok" stands for>
```

- Every wish has a row, and no row holds a second sentence. What needs more words is said when its round begins.
- "Now" comes from this game: "18 enemies, 9 can be passed untouched", never "the AI is basic". A short cell exaggerates easily, so
  look for the exception before you write it: does one kind of enemy do it already, does the menu stand over a picture already? What is
  there is not called new, a goal in the notes is not called a fact, a demo that was watched is not called played, and a number keeps
  its outcome: "striking blindly fells 20 of 27, and then loses".
- A wish that goes against a rule written down in `design/` is the first thing to ask about: say that the rule would change.
- "You will see" is the wish come true, not the repair: "a title and buttons in the style of the wood", not "one line less".
- One disappointment, the largest: the figure stays made of simple shapes, the floor will not mirror the player. A list of what will
  not be possible takes the joy out of it.
- Ask what is theirs to decide and what the first round needs, in this order: what the game becomes or where it takes place, when that
  changes; may it get harder, longer or different; then nothing. A decision for a later round is announced ("I will ask before it gets
  harder") and asked then. Never decide one of these for them in a subordinate clause. A shade of colour, or how heavy a step feels, is
  shown later in two versions and not asked now.
- The question is the last thing. Whoever has read what "ok" means stops reading.
- Plain words, in every language: "jumps at you", not "lunges". Leave out terms, names from the code, skill names, versions, test
  counts and what a tool did. One half sentence for what was not looked at.

## Verify

| Check | Expected |
| --- | --- |
| The words of the message against the table | every wish has a row, in their order or with a reason |
| Each "Now" | seen, counted or read in this project, and still true for someone who knows every kind of enemy and every screen |
| Each "You will see" | the user would call the wish fulfilled |
| The answer read as someone who knows no game terms | no word they would have to look up; the question can be answered |
| Length | about 200 words, no cell with two sentences |
| The first change | made after the user's word, with the way back in place |
| After a round | the user saw before and after of the same place, and the round can be taken back |

Report what was run, what was seen and what was only read.

## Common mistakes

- Cutting six wishes down to one, or to three techniques, without a word about the rest.
- Asking which technique, engine setting or style name they mean.
- Answering the first missing step in place of the wish.
- A careful, complete and long answer. In a blind trial two readers took a shorter one over it all six times.
- Saying that the game looks good already to somebody who asked for it to look better.
- Believing the wish. "The AI is stupid" is often an enemy that is too weak or gives no sign; "bad textures" is often the light.
- Adding effects because they are effects. Too many make a game worse to play, as well as none.
