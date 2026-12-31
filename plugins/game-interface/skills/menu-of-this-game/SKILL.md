---
name: menu-of-this-game
description: >-
  Finds a look for title, menus and display that belongs to this one game: main colour, lettering,
  selection mark and materials taken from its world. Use when a menu looks cheap, plain, generic or
  made by AI, or a game gets its first title screen. Not for which screens exist
  (screens-and-settings) or the look of the world (studio-team:design-documents).
---

# The menu of this game

One question judges every screen: **would it still work under the title of another game?** If so, it is not this game's yet. Atlus dropped a
layout for the results of Metaphor: ReFantazio [for that reason](https://www.gamebusiness.jp/article/2025/03/21/23978.html).

Whether a look is good is the user's to say: they choose between versions shown in the running game. A cloud thread without a picture prepares them
and stops there (`studio-core:where-work-runs`).

Source notes: none; added at the owner's request.

## Where makers begin

| Game | First step | Source |
| --- | --- | --- |
| Persona 3 to 5 | one main colour; the logo and the typeface are settled with it. In 5 hardly any second colour, so that the first stays | [talk of the makers](https://www.famitsu.com/news/201711/13145540.html) |
| Return of the Obra Dinn, by one person | the title screen, before anything else; it stayed the same for four and a half years | [interview](https://gamedeveloper.com/design/for-lucas-pope-i-return-of-the-obra-dinn-i-was-a-bunch-of-appealing-design-problems) |
| Mini Metro, by two brothers | printed maps and signs of real undergrounds | [post-mortem](https://www.gamedeveloper.com/audio/postmortem-dinosaur-polo-club-s-i-mini-metro-i-) |

## Signs of a menu nobody designed

One list for games was found, in OpenAI's [skill for browser games](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-ui-frontend/SKILL.md): panels of equal weight round every edge, and the look of an office
dashboard. The others come from lists for web pages, among them the one in Anthropic's own
[frontend-design skill](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md), and carry over by judgement. Each is fine when the world asks for it.

| Sign | In its place |
| --- | --- |
| Boxes of equal size, equal corners, equal soft shadow | words without boxes and one strong mark for the chosen one. Where a frame is needed, a thing of the world: a sign, a ticket, a page, a crate label |
| Nearly black ground, one bright accent, glow | the ground from the darkest tone of the game's own picture, the accent from what the player hunts or fears. No glow unless something there gives light |
| Violet gradient, blurred blobs, glass panels | the scene itself behind the words, with a calm place left free for them |
| Cream ground, contrast serif, terracotta, hairlines, small labels in a typewriter face | the newer version of the same thing: ask what in this world is made of paper, and if nothing is, leave it |
| Emoji and thin line icons from a web set | shapes drawn by one hand, filled, or none. Emoji look different on every device |
| Inter, Roboto, Poppins or the system's face as a title | lettering this world would have on its walls |
| Small spaced capitals over every heading, "SYSTEM READY" | say it in the game's voice or leave it out |
| Everything centred, title, subtitle, two buttons | one side for the words, the other for the scene |
| "Start Game, Options, Credits" | the same entries in this world's words, as long as nobody has to guess: "Take the road", but "Settings" |

## Do this

1. Read the engine (`studio-core:engine-version-check`), `design/art-bible.md` if there is one, and take a still of the game at its best place.
   No picture yet: the title screen is the first one that gets finished, as a trial of the whole look.
2. Name five things of this world that carry writing or marks: road signs, stamps, carved wood, tickets, instruments. From them come four decisions, each with its
   origin written beside it: **main colour, lettering, frame or none, mark for the chosen entry.** A decision without an origin is a guess, and it will be the usual one.
3. Choose the typeface by setting one line of the game's own text in eight faces in a still of the game, and not from a list in memory: such lists end in
   the same five faces for every game. One face with character for titles, one quiet one for everything that is read. Check it with
   `${CLAUDE_SKILL_DIR}/references/type-and-colour.md`: letters of every planned language, digits of equal width, licence.
4. Ask next where the words stand. First try them **in the world**: on the road, the wall, the sail, with a thing or the figure of the player as the mark and the volume counted in what the game counts.
   Only then a plate at the side. In two trials menus were added to a finished small game, and five agents played them without being told which was which. First place for the look went every time
   to one that stands in the world: words on the road with the player's cube beside them, a post office in the street whose windows light up, a sign on a roof over opening shutters. Cards laid over the scene stayed behind
   that one also when they were drawn as envelopes, and a house wall that was only a dark plate with a list was called a panel. In a browser such words stay HTML, turned with `transform`, so that keys, screen readers and the check still find them.
5. Build one screen in two versions that really differ, not in two shades, inside the running game. Show both; the user picks. Only then
   carry it to the others.
6. Make the chosen entry unmistakable: mark, colour and place change together. It has to be found in a grey, blurred copy.
7. Put the scene behind it, moving slowly or not at all, and a calm ground under the words: a menu can be handsome and its smaller words unreadable where fog or a rock moves behind them. How dark the ground
   must be stands in the same file. In a pause the place where the player stopped stays in sight, on a phone held upright too.
8. Movement last. The mark jumps at once, eased over about 0.1 second; a page comes in about 0.2 and goes faster. These are
   [values for software](https://www.nngroup.com/articles/animation-duration/), not from games. A press during a movement counts: nothing waits for the show. With "less motion" set, nothing slides.
9. Sound: one short tone for moving, one for choosing, one for back, quieter than anything in play, on the effects volume or one of their own, varied
   a little. If `game-audio` is installed, load `game-audio:sfx-ambience-music`.
10. Write the four decisions and their origins into the art bible, if the project keeps one (`studio-team:design-documents`), and every file that came from outside into the licence
   record (`asset-pipeline:license-ledger`, if installed).

## Verify

| Check | Expected |
| --- | --- |
| Put the title of another game over the still | it looks wrong |
| Ask of colour, lettering, frame and mark where in the world each comes from | an answer for at least three |
| Hide title and words, lay the still beside four menus of other games | somebody who knows the game finds it. Without a person: not checked |
| Grey and blurred copy | the chosen entry is seen first |
| `game-interface:interface-check` | size and contrast hold in the new look, too |

Report which of these a person judged and which only you did.

## Common mistakes

- Taking single signs of the table away. If the idea is missing, the next usual thing comes in.
- A title from the world over controls from a web form: the list and the box of the browser stand in every form. Draw switches, sliders and lists as the rest is drawn.
- A typeface with character for the settings, where forty words have to be read.
- A different layout for every screen. A studio can afford it; a small game gets one idea and holds it.
- Copying a famous menu. The first drafts of Metaphor failed when they followed Persona.
- Styling before the screens lead back and forth (`game-interface:screens-and-settings`).
