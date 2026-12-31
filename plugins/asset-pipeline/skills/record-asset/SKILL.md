---
name: record-asset
description: >-
  Adds one entry to game-records/asset-ledger.json for a file or folder, after reading its licence
  at the source, and quotes in the entry where the licence was read.
disable-model-invocation: true
argument-hint: "<path> <source url>"
---

# Record asset

Adds exactly one entry to `game-records/asset-ledger.json`, built from terms that were read, not
remembered. If the licence cannot be read, no entry is written and the user is told what is missing.
Answer in the user's language.

Source notes: post 13 (notes on limits, 00:12.1 and 00:19.1), the claims section "13" on
licences, the tools table rows for Poly Haven, Freesound and itch.io, and the glossary
row "CC0 / CC BY".

Arguments: $ARGUMENTS

The first argument is the path of the file or folder, relative to the project root. The second is
the URL of the item's own page. For an asset made by a tool, the second argument names the tool. For
the team's own work it can be left out.

## Do this

1. Check the path. If it is missing or nothing exists there, stop and ask. Use a folder path only
   when every file in the folder shares source, author and licence. A path under `game-records/` is the
   project's own record, such as a capture in `game-records/frames/`: it needs no entry, so say so and stop.
2. Read `game-records/asset-ledger.json`. If an entry already covers the path, show it and ask whether to
   update it. Do not add a second entry for the same path.
3. Find the licence. Read every one of these that exists; do not stop at the first:
   1. The item's own page at the source URL (on itch.io the "Asset license" row, then the
      description). Use whatever tool this session has for reading a web page. If it has none, or
      the page will not open, ask the user to paste the licence line and the URL they copied it
      from. If no source URL was given for a third-party asset, ask for it. Do not search for it.
   2. A licence or readme file next to the asset or in the archive it came from.
   3. Nothing else. A site's reputation, a search result and your own memory are not sources.

   If two places disagree, record `custom`, put both statements in `notes`, and tell the user.
4. Check the per-source facts in the `asset-sourcing` skill's reference,
   `${CLAUDE_PLUGIN_ROOT}/skills/asset-sourcing/references/source-terms.md` (animation clips and voices:
   `motion-and-voice-terms.md` beside it):
   - Poly Haven: every asset on the site is CC0. The source is the asset's page.
   - Freesound: the licence is on the sound's own page. Take the version from its licence link.
   - itch.io: the "Asset license" row under "More information", then the description, then the
     archive. If two of them disagree, record `custom`, put both statements in `notes`, and tell
     the user.
5. Map what was read to a `license` value (table below). When it does not map cleanly, use `custom`
   and copy the terms on commercial use, redistribution and attribution into `notes`.
6. Build the entry with the fields that class requires. Copy title and author as the source shows
   them. Set `retrieved` to today's date as `YYYY-MM-DD`. Begin `notes` with where the licence was
   read, quoting the words that state it:
   `Licence read from <page or file>: "<the words>".`
7. For a CC BY asset, ask what was changed since download and write it in `changes`, or `none`.
8. Show the finished entry, then append it to the `assets` array. Create the file as
   `{ "assets": [] }` first if it does not exist. Leave every other entry as it was.
9. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/asset-ledger.mjs" check` and report the lines about
   this entry.

## From licence to entry

| What the source says | `license` | Fields the entry needs besides `path` |
| --- | --- | --- |
| The team made it | `own` | `author` |
| CC0, public domain dedication | `CC0-1.0` | `source` |
| Creative Commons Attribution 4.0 | `CC-BY-4.0` | `title`, `author`, `source`, `licenseUrl`, `changes` |
| Attribution, another version or with NC, ND or SA | the matching id, such as `CC-BY-NC-4.0` or `CC-BY-3.0` | the same five |
| Another licence that has an SPDX id | that id, such as `MIT` | `source`, `author` |
| A named licence with no SPDX id, such as Sampling Plus | `LicenseRef-<name>` | `source`, `author`, `notes` with the terms |
| Terms written by the creator in prose | `custom` | `source`, `author`, `notes` with the terms |
| Made with a generation tool | `generated` | `source` naming tool and model, `notes` with the terms on the output |

Every entry except `own` also gets `retrieved`. The full format and an example of each class are in
`${CLAUDE_PLUGIN_ROOT}/skills/license-ledger/references/ledger-format.md`.

## Verify

- The entry's `notes` name the page or file where the licence was read and quote its words.
- `retrieved` is today's date.
- The check prints no `error:` line for this entry, and the path no longer appears under "have no
  source and licence record". An entry with an error is not a record: the commit gate still asks.
- The ledger is still valid JSON and holds one entry more than before.

Report what was read and by whom: the licence page opened in this session, a file in the pack, or
text the user pasted. If the terms could not be read, say that the asset is still unrecorded. Do not
present an entry built from a guess as a record.

## Common mistakes

- Guessing the licence from the site's name. Only Poly Haven uses one licence for all its assets.
- Recording a price or a placeholder as a licence. "Free", "paid" and "unknown" say nothing about
  reuse, and the checker refuses them.
- Writing the site's front page as `source` instead of the item's page.
- Recording a whole folder as one entry when its files come from different creators.
- Rewriting or reformatting other entries while adding one.
- Leaving out `changes` on a CC BY asset that was trimmed or converted.
