---
name: license-ledger
description: >-
  Keeps the licence ledger at game-records/asset-ledger.json: source, author, licence and the date
  the terms were read, one entry per asset. Use when
  the user asks whether a file may be used, an asset is added, edited or replaced, a CC BY credit must be worded, or the commit gate names
  unrecorded files. Not for choosing the source (asset-sourcing).
---

# Licence ledger

Every model, texture, sound and font in the project has a record of where it came from and under
which terms, in one file that a script can check. Licences differ per item, so the record is per
file or per folder, never per site. The player sees the result as credits that name the right
creators; the test is the checker's exit code. Answer in the user's language.

Source notes: post 13 (notes on limits, 00:12.1 and 00:19.1), the claims section "13" on
licences, the tools table rows for Freesound and itch.io, and the glossary row
"CC0 / CC BY".

## What each licence asks

| `license` | What it asks of the game | The entry must hold |
| --- | --- | --- |
| `own` | nothing from outside | `author` |
| `CC0-1.0` | no permission and no credit. Do not imply the author endorses the game | `source` |
| `CC-BY-4.0` | credit the creator, link to the material, link to the licence, and say whether it was changed | `title`, `author`, `source`, `licenseUrl`, `changes` |
| `CC-BY-NC-*` | as CC BY, and the asset cannot ship in a game that is sold or monetised | the same. The checker warns |
| `*-ND` | share the asset only as published. Do not trim, repaint or otherwise edit it | the same. The checker warns |
| `*-SA` | an adapted version of the asset carries the same licence | the same. The checker warns |
| another SPDX id, such as `MIT` | what that licence text says. Read it | `source`, `author` |
| `custom`, `LicenseRef-<name>` | whatever the creator wrote | `source`, `author`, and `notes` with the terms on commercial use, redistribution and attribution |
| `generated` | the terms of the tool, of the model and on its output | `source` naming tool and model, `notes` with the terms on the output |

Every entry except `own` also needs `retrieved`, the day the terms were read as `YYYY-MM-DD`, because
creators and sites change their terms. CC BY 4.0 makes the title optional; licence versions 3.0 and
earlier require it. The ledger asks for it on every CC BY entry so the credit line is complete.

Field-by-field rules and a complete example file with one entry of each class:
`references/ledger-format.md`. Read it before writing the first entry in a project.

## Do this

This is the whole procedure for adding one entry by hand. Other skills hand asset recording over to
it.

1. Name the path: one file, or one folder when every file in it shares source, author and licence.
   Never cover a folder of mixed sources with one entry. Everything under `game-records/` is the project's
   own record (the ledger, the logs, the captures in `game-records/frames/`) and gets no entry.
2. Open `game-records/asset-ledger.json`. If it does not exist, the ledger is empty; create it as
   `{ "assets": [] }` when the first entry is written. If an entry already covers the path, show it
   and update that one. Do not add a second entry for the same path. Leave every other entry as it is.
3. Establish the source: the URL of the item's own page, not the site. Take it from the user, or
   from the command that brought the file in during this session. If it is not known, ask. Do not
   search the web for where a file came from. The team's own work and tool output have no page:
   go to step 5.
4. Read the licence. Read every one of these that exists; do not stop at the first:
   1. The item's own page. On Freesound, the licence line on the sound's page. On itch.io, the "Asset
      license" row under "More information", then the description. Poly Haven states one licence for
      all its assets on its licence page. Use whatever tool this session has for reading a web page.
      If it has none, or the page will not open, ask the user to paste the licence line and the URL
      they copied it from.
   2. A licence or readme file next to the asset or in the archive it came from.

   A site's reputation, a search result and your own memory are not sources. If two places disagree,
   record `custom`, put both statements in `notes`, and tell the user. If the terms cannot be found,
   write no entry and no placeholder such as `unknown` or `tbd`, which the checker refuses: tell the
   user the file is unrecorded and why. What was read about each source,
   with its check date: `${CLAUDE_PLUGIN_ROOT}/skills/asset-sourcing/references/source-terms.md`, for
   animation clips and voices `motion-and-voice-terms.md` beside it.
5. Choose the `license` value. Use the SPDX id when the licence has one, with the version the
   licence link on the item shows. Use `LicenseRef-<name>` for a named licence with no SPDX id, such
   as Freesound's old Sampling Plus. Use `custom` for terms the creator wrote in prose, `generated`
   for tool output, `own` for the team's own work.
6. Fill the fields that class requires (table above). Copy title and author as the source shows
   them. Set `retrieved` to today's date. Begin `notes` with where the licence was read, quoting the
   words that state it: `Licence read from <page or file>: "<the words>".`
7. On a CC BY entry, write `changes`: what the project modified since download, or `none`. Ask when
   it is not known. Update it whenever the file is edited later.
8. For a generated asset, name the tool and the model in `source`. In `notes`, write the terms that
   apply to the output and where they were read. The terms of the code, of the model weights and of
   the output can differ, so record each one that was read.
9. Show the finished entry to the user, then append it to the `assets` array.
10. Run the check from the project root and report the lines about this entry:
    `node "${CLAUDE_PLUGIN_ROOT}/scripts/asset-ledger.mjs" check`
    Add `--commercial` when the user has said the game will be sold or monetised. Add `--staged`
    to look only at asset files newly staged for commit.

The user can start the same steps for one file with `/asset-pipeline:record-asset <path> <source url>`,
check the whole project with `/asset-pipeline:ledger-check`, and write the credits file with
`/asset-pipeline:credits`.

If the gamedev plugin is installed, `gamedev:create-game-assets` keeps its own art manifest with
provenance fields. That manifest serves art production; this ledger is the file the commit gate and
the checker read. If the plugin is not installed, name the skill to the user as a suggestion and
continue.

## Verify

| Check | Expected |
| --- | --- |
| `check` from the project root | exit 0 and the line "N asset file(s) checked, all recorded." |
| `check --commercial`, when the game will be sold | exit 0. A non-commercial entry is an error here |
| Each new entry | `notes` says where the licence was read and quotes its words, and `retrieved` holds a date |
| The lines about the new entry | no `error:` line. An entry with an error is not a record: the commit gate still asks about the files it covers |
| Each `custom`, `LicenseRef-` and `generated` entry | its `notes` were read by you for commercial use and redistribution. The checker cannot read them |
| `node "${CLAUDE_PLUGIN_ROOT}/scripts/asset-ledger.mjs" credits` | one line per third-party entry, with title, author, source and licence link for each CC BY asset |

Report which of these were run and which were not. The checker proves that a record exists and is
complete. It cannot tell whether the record is true, so say who read the licence texts themselves:
you, the user, or nobody.

## Common mistakes

- Recording the site instead of the item. "From itch.io" is not a source.
- Writing a price or a placeholder as the licence: "free", "free to use", "paid", "commercial",
  "unknown", "tbd". None of them is a licence. The checker refuses free text and the words listed
  in `references/ledger-format.md`, but beyond them it tests only the shape of an id: any other
  single word passes as if it were an SPDX id. Check the id against the SPDX list yourself.
- Guessing a licence so that the commit gate passes. An honest missing record is better than a
  wrong one.
- Assuming version 4.0. Read the version from the licence link on the item.
- One folder entry over files from different creators.
- Leaving `changes` at `none` after the file was trimmed or converted.
- Treating a passing `--commercial` check as clearance. Custom terms live in `notes`.
- Trusting a licence tag as proof of rights. Freesound's own FAQ says uploads can infringe; when an
  asset looks lifted from a known work, tell the user.
