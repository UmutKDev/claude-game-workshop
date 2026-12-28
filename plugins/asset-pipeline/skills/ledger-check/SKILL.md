---
name: ledger-check
description: >-
  Runs the licence ledger checker over the project and explains every line it prints: asset files
  with no record, incomplete entries and licence warnings. Writes nothing. Türkçe: lisans kayıtlarını
  denetle.
disable-model-invocation: true
argument-hint: "[commercial] [staged]"
---

# Ledger check

Runs the checker once, reports exactly what it printed, and explains each line in the user's
language. It changes nothing: no entry is added, edited or removed, and no file is deleted, until
the user asks for it.

Source notes: the claims note "13 · Üç sitede aynı lisans varsayılamaz", the starting-point row
"Model, doku veya ses eksik" (13 and 16), and the tools table rows for Freesound and itch.io.

Arguments: $ARGUMENTS

## Do this

1. Work from the project root, the folder that holds `atolye/`. If the session is somewhere else,
   pass `--root <dir>` instead of changing directory.
2. Choose the flags:
   - `--commercial` when the arguments say `commercial`, or the user has said in this conversation
     that the game will be sold or monetised. If it is not known, run without the flag and say so.
   - `--staged` when the arguments say `staged`: only asset files newly staged for commit are looked
     at.

   Pass them as flags, spelled exactly. The script refuses a flag it does not know and a bare word
   such as `commercial`, so a mistyped flag cannot run a looser check.
3. Run it:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/asset-ledger.mjs" check`
   with the chosen flags. Note the exit code.
4. Show the output as printed, then explain it line by line with the table below. Group lines that
   say the same thing about many files.
5. For each problem, say what would fix it and what you would need from the user. Then stop and ask
   which fixes to make. Fix nothing before the answer.

## What each line means

| Output | Meaning | What to offer |
| --- | --- | --- |
| `N asset file(s) have no source and licence record:` and a list | These files are covered by no entry. At most 20 are listed, then a count | ask where each came from, then add its entry with the procedure in `asset-pipeline:license-ledger`. The user can also run `/asset-pipeline:record-asset <path> <source url>`. Do not guess |
| `error: ledger entry N (path): missing "path"` or `missing "license"` | The entry cannot be checked at all | ask for the missing value |
| `error: … "X" is not an SPDX licence id` | The licence was written as free text, or as a word that names a price or stands in for terms nobody read: `free`, `royalty-free`, `paid`, `commercial`, `proprietary`, `unknown`, `none`, `tbd`, `todo` and the like | read the real licence from the source and write its id, or `custom` with the terms in `notes`. If the terms cannot be found, the file stays unrecorded |
| `error: … <licence> needs "field", …` | That licence class requires fields the entry lacks. The hint in brackets says what belongs there | read the missing facts from the source page. For CC BY, `changes` may be `none` |
| `error: … non-commercial licence: …` | Seen with `--commercial` only. The asset cannot ship in a game that is sold or monetised | replace the asset, or get other terms from its creator. Rewording the entry is not a fix |
| `warning: … non-commercial licence: …` | The same fact, without `--commercial` | ask whether the game will be sold |
| `warning: … no-derivatives licence: …` | The asset may be used only as published | ask whether the file was trimmed or edited. If so, it needs replacing |
| `warning: … share-alike licence: …` | An adapted version of the asset must carry the same licence | tell the user. The decision is theirs |
| `warning: … no "retrieved" date (YYYY-MM-DD) …` | Nobody wrote down when the terms were read | open the source again, confirm the terms, write today's date |
| `warning: … nothing exists at this path any more` | The entry points at a file or folder that is gone | ask whether it moved or was deleted. Do not remove the entry unasked |
| `error: the scan stopped at 20000 asset files and any beyond that were not checked. …` | The folder holds more asset files than one scan reads. The rest were not looked at, so the result is not a pass | if the root is wider than the game project, run again with `--root <project folder>`. Otherwise say that a whole-project check cannot finish here and that `staged` checks what a commit adds |
| `N asset file(s) checked, all recorded.` | Every asset file is covered. With `No problems.` there are no warnings either | nothing |
| `<file> is not valid JSON: …`, `<file> must contain an "assets" array` or `<file>: ledger entry N is not an object` | The ledger file itself is broken. Nothing was checked | show the place. Repair it only when asked |
| `--root <dir> does not exist or is not a folder`, `--ledger <file> does not exist`, `git found no repository at <dir>, so no staged files could be read` or `git could not list the staged files at <dir>: …` | A path given to the command is wrong, or `staged` was asked for where git cannot list the staged files. Nothing was checked | correct the path, or pass the repository's folder as `--root`, and run again. Never report this as a pass |
| `unknown flag …`, `unexpected argument "…"`, `unknown command "…"`, `--root needs a value` or `--ledger needs a value`, then the usage text | The command line was wrong. Nothing was checked | correct the command and run again |

Exit codes: 0 means every asset is recorded and no entry has an error. 1 means a failed check, an
unreadable ledger, a path that does not exist or staged files that git could not list. 2 means wrong
usage: an unknown flag such as `--commerical`, a stray word, or `--root` or `--ledger` without its
value. Warnings never change the exit code. The last three rows of the table are printed alone, on
the error stream.

An entry with an `error:` line is not a record yet: the commit gate asks about the files it covers
until the entry is complete.

What counts as an asset file is decided by extension: models, textures and images, audio, fonts and
video. Everything under `atolye/` in the project root is a record and is never counted, the captures
in `atolye/frames/` included. Dependency folders (`node_modules`, `venv`, any folder whose name
starts with a dot) are skipped everywhere. Build and cache folders such as `Library`, `obj`, `build`,
`dist` and `target` are skipped only in the project root or beside a project file (`package.json`,
`Cargo.toml`, a `.csproj` and the like). The same name elsewhere, as in `assets/obj/`, is read.

## Verify

- The command ran in this session and its exit code is stated.
- Every line of the output is accounted for in the explanation.
- `git status` shows no change made by this skill.

Report three things separately: what was run, what it showed, and what it cannot show. The checker
proves that a record exists and is complete. It does not open a licence page, so it cannot tell
whether a record is true, and it cannot read the terms inside `notes` of a `custom`, `LicenseRef-`
or `generated` entry. Never describe a passing check as legal clearance.

## Common mistakes

- Editing the ledger so the check passes before the user has agreed to the fix.
- Filling a missing licence from memory of what the site usually uses.
- Deleting an entry because its file is gone, when the file was only moved.
- Running without `--commercial` for a game that will be sold and reporting "no problems".
- Reading exit 2 as a result. A usage error checked nothing.
- Reporting a check from an earlier session as if it had been run now.
