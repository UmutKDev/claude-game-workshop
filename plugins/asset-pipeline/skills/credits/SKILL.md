---
name: credits
description: >-
  Generates the credits list from the licence ledger, shows it, and writes it to CREDITS.md at the
  project root: one line per third-party or generated asset.
disable-model-invocation: true
---

# Credits

Turns the ledger into the attribution text that CC BY and similar licences require, shows it, and
writes it to `CREDITS.md` at the project root. The text comes from the ledger only, so it is as
complete and as true as the ledger is. Answer in the user's language.

Source notes: the claims section "13" on licences, the glossary row "CC0 / CC BY", and the
tools table row for Freesound.

## Do this

1. Work from the project root, the folder that holds `game-records/`.
2. Check the ledger first:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/asset-ledger.mjs" check`
   If it reports unrecorded files or errors, show them and ask whether to continue. Credits made
   from an incomplete ledger are incomplete, and the file must not look finished when it is not.
3. Generate the text:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/asset-ledger.mjs" credits`
4. Show the output to the user as printed.
5. Look at the target before writing. If `CREDITS.md` exists and does not begin with the generated
   heading (`# Credits`, then "Third-party and generated assets used in this project."), it was
   written by hand: show the difference and ask before replacing it.
6. Write the output to `CREDITS.md` at the project root, unchanged. Do not reword titles, shorten
   names or drop links. A creator's name is copied as the source shows it.
7. Tell the user where players will see these credits. `CREDITS.md` in the repository does not
   reach players by itself. Whether it ships with the build, is linked from the store page or is
   mirrored on a credits screen is the user's decision; name the options and stop.

## What the output contains

| Part of a line | Comes from | Notes |
| --- | --- | --- |
| `**Title**` | `title` | the path is used when there is no title |
| `by Author` | `author` | left out when the entry has none |
| `source: URL` | `source` | for a generated asset this names the tool and model |
| `licence: [id](link)` | `license`, `licenseUrl` | the bare id when there is no link |
| `changes: …` | `changes` | left out when it is `none` or empty |

- Every entry is listed except those marked `own`.
- CC0 assets are listed too. CC0 asks for no credit, so those lines may be removed from the shipped
  credits if the user wants. Ask; do not decide.
- Generated assets are listed with their tool and model. A store asks for more: Steam wants what was made with the help of AI
  and reaches players described in its content survey, by a press report marketing material too, itch.io on the project's edit page. Say so when the ledger holds a
  `generated` entry; the user answers. What was read:
  `${CLAUDE_PLUGIN_ROOT}/skills/asset-sourcing/references/motion-and-voice-terms.md`.
- An empty ledger gives the single line "No third-party assets recorded."

What CC BY 4.0 asks for, and how the line covers it: credit to the creator (`by`), a link to the
material (`source`), a link to the licence (`licence`), and a statement of changes (`changes`).
Freesound asks for the same items in its own wording: the sound's name, the username, the sound's
URL and the licence. Credit may be given in any reasonable manner: the CC BY 4.0 text gives a link
to a page that holds the information as an example, and Freesound accepts a link to a full list.

## Verify

- The ledger check ran in this session; its exit code and any open problems are stated.
- `CREDITS.md` holds exactly what the `credits` command printed.
- Each CC BY entry in the ledger has a line with title, author, source and licence link.
- The count of lines equals the count of ledger entries that are not `own`.

Report which of these were run and which were not. Say plainly that the file's reach to players was
not checked, and that the tool cannot tell whether the ledger's facts are true.

## Common mistakes

- Generating credits from a ledger that still has unrecorded files, and calling the result complete.
- Overwriting a hand-written credits file without asking.
- Tidying the text: translating titles, fixing a username's spelling, removing "changes".
- Treating `CREDITS.md` in the repository as proof that players can see the attribution.
- Adding people or tools to the file by hand. Add them to the ledger and generate again.
