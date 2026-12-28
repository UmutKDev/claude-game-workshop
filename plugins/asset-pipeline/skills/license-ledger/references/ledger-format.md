# Ledger format: `game-records/asset-ledger.json`

This is the file `scripts/asset-ledger.mjs` reads. Everything below describes what that script does,
not a wider standard. The script checks that a record exists and is complete. It cannot tell whether
the record is true.

## The file

- Location: `game-records/asset-ledger.json`, relative to the project root.
- Shape: one JSON object with one key, `assets`, holding an array of entries.
- A missing file is an empty ledger. A file that is not valid JSON, has no `assets` array, or holds
  an entry that is not an object (`null`, a string) is an error: the check exits 1 and prints one
  line that names the file and the reason.
- Everything under `game-records/` in the project root is a record, never an asset: the ledger itself,
  the baseline, the logs and the captures in `game-records/frames/`. Those files need no entry and the
  scan does not look at them. A game folder with the same name deeper down, such as
  `assets/game-records/`, is scanned like any other.
- The scan skips `node_modules`, `venv` and folders whose name starts with a dot wherever they are.
  It skips `Library`, `Temp`, `Logs`, `obj`, `Intermediate`, `Binaries`, `Saved`,
  `DerivedDataCache`, `dist`, `build` and `target` only in the project root or beside a project file
  (`package.json`, `project.godot`, `Cargo.toml`, `pyproject.toml`, `CMakeLists.txt`, a Gradle build
  or settings file, `ProjectSettings`, `Assets`, or a `.uproject`, `.uplugin`, `.csproj`, `.sln` or
  `.mgcb` file). A folder with one of those names anywhere else, such as `assets/obj/`, is scanned.
- The checker reads the nine fields below and no others. Every field is a string. An empty string,
  or one that holds only spaces, counts as missing.

## Entry fields

| Field | What to write |
| --- | --- |
| `path` | A file or a folder, relative to the project root, with forward slashes. A leading `./` and a trailing `/` are ignored. A folder entry covers every file below it. It does not cover a sibling folder whose name only starts the same. Names are compared in composed Unicode form (NFC), so `déjà-vu.ogg` stored decomposed by an unzip tool matches the same name typed here. |
| `title` | The name the creator gave the work, as the source shows it. |
| `author` | The creator's name or username, as the source shows it. For `own`, who in the project made it. |
| `source` | The URL of the item's own page, not the site's front page. For `generated`, the tool and the model. |
| `license` | An SPDX id such as `CC0-1.0` or `CC-BY-4.0`, or one of `own`, `generated`, `custom`, `LicenseRef-<name>`. Upper and lower case are treated alike. |
| `licenseUrl` | A link to the licence text. The licence version is part of that URL. |
| `changes` | What the project modified, in a few words, or `none`. |
| `notes` | Free text: where the licence was read, the terms that matter, what the import check found. |
| `retrieved` | The day the terms were read, as `YYYY-MM-DD`. |

## What each licence class requires

Missing fields in the second column are errors: the check exits 1. Warnings do not fail the check.

| `license` | Must be present | Warnings |
| --- | --- | --- |
| `own` | `author` | none. `retrieved` is not asked for |
| `CC0-1.0` | `source` | no `retrieved` date |
| any id that starts with `CC-BY` | `title`, `author`, `source`, `licenseUrl`, `changes` | `-NC` in the id: non-commercial. `-ND`: no derivatives. `-SA`: share-alike. No `retrieved` date |
| any other SPDX-style id, such as `MIT` or `Apache-2.0` | `source`, `author` | no `retrieved` date |
| `custom` or `LicenseRef-<name>` | `source`, `author`, `notes` | no `retrieved` date |
| `generated` | `source`, `notes` | no `retrieved` date |

Other rules:

- An entry with no `path` or no `license` is an error.
- A licence written as free text, such as `free to use` or `royalty free`, is an error. An id may
  hold letters, digits, `.`, `+` and `-` only.
- Some words have that shape and are refused by name, in any letter case, because a price, a claim
  with no terms or a placeholder is not a licence: `free`, `royalty-free`, `royaltyfree`,
  `freeware`, `paid`, `purchased`, `commercial`, `proprietary`, `copyright`, `copyrighted`,
  `licensed`, `unlicensed`, `unknown`, `none`, `noassertion`, `na`, `tbd`, `todo`, `placeholder`.
  The SPDX id `Unlicense` is a real licence and passes. When the terms are not known, write no
  entry: the file stays unrecorded until someone reads them.
- Beyond that the checker tests the shape of an id. It does not look the id up, so check its
  spelling against the SPDX licence list.
- An entry with an error is not a record yet. The commit gate asks about every file that only such
  entries cover, and says what each entry lacks.
- A `retrieved` value that is not `YYYY-MM-DD` counts as missing.
- When the scan covers the whole project, an entry whose path no longer exists gives the warning
  "nothing exists at this path any more".
- A whole-project scan stops at 20,000 asset files. The check then fails with an error line that
  says so, because the files beyond that were not looked at. `--staged` has no such limit. When git
  cannot list the staged files, `--staged` prints one line that says so and exits 1.
- An unknown flag, a stray word, or `--root` or `--ledger` without its value is a usage error: the
  script prints the reason and the usage text, exits 2 and checks nothing.
- With `--commercial`, the non-commercial warning becomes an error. The checker cannot read the
  terms of a `custom`, `LicenseRef-` or `generated` entry: read their `notes` yourself.

## Complete example

One entry of each class. The Poly Haven page and the ACE-Step facts are real and were read on
2026-12-28 (see the `asset-sourcing` skill's `references/source-terms.md`). Every other name, URL and
value is a placeholder: `SOUND_ID`, `example_user` and everything under `example.com` stand for what
the real source page shows. On itch.io the `source` is the pack's own project page.

```json
{
  "assets": [
    {
      "path": "assets/characters/hero",
      "license": "own",
      "author": "Project team",
      "notes": "Modelled and textured for this project."
    },
    {
      "path": "assets/textures/concrete_floor_01",
      "source": "https://polyhaven.com/a/concrete_floor_01",
      "license": "CC0-1.0",
      "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
      "retrieved": "2026-12-28",
      "notes": "Licence read from https://polyhaven.com/license: every asset on the site is CC0. Import check 2026-12-28: 2k maps, nor_gl normal map used."
    },
    {
      "path": "assets/audio/sword_hit.wav",
      "title": "Example metal hit",
      "author": "example_user",
      "source": "https://freesound.org/s/SOUND_ID/",
      "license": "CC-BY-4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
      "changes": "Trimmed to 0.4 s and converted to mono.",
      "retrieved": "2026-12-28",
      "notes": "Licence read from the licence line on the sound's own page."
    },
    {
      "path": "assets/audio/wind_loop.ogg",
      "title": "Example wind ambience",
      "author": "example_user",
      "source": "https://freesound.org/s/SOUND_ID/",
      "license": "CC-BY-NC-4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-nc/4.0/",
      "changes": "none",
      "retrieved": "2026-12-28",
      "notes": "Licence read from the licence line on the sound's own page. Placeholder for the prototype: replace it before the game is sold."
    },
    {
      "path": "assets/ui/icons",
      "title": "Example icon set",
      "author": "Example Author",
      "source": "https://example.com/icon-set",
      "license": "MIT",
      "licenseUrl": "https://example.com/icon-set/LICENSE",
      "retrieved": "2026-12-28",
      "notes": "Licence read from the LICENSE file inside the archive, kept at assets/ui/icons/LICENSE."
    },
    {
      "path": "assets/ui/example-ui-pack",
      "title": "Example UI pack",
      "author": "Example Creator",
      "source": "https://example.com/example-ui-pack",
      "license": "custom",
      "retrieved": "2026-12-28",
      "notes": "Licence read from the pack page's description; the page has no Asset license row. Terms as written there: commercial use allowed, the raw files may not be redistributed, credit not required."
    },
    {
      "path": "assets/audio/old_door.wav",
      "title": "Example door",
      "author": "example_user",
      "source": "https://freesound.org/s/SOUND_ID/",
      "license": "LicenseRef-CC-Sampling-Plus-1.0",
      "licenseUrl": "http://creativecommons.org/licenses/sampling+/1.0/",
      "retrieved": "2026-12-28",
      "notes": "Licence read from the licence line on the sound's own page. Sampling Plus has no SPDX id. Freesound's own reading: like attribution non-commercial, and no commercial advertising. Credit the author. Not for a game that is sold."
    },
    {
      "path": "assets/music/theme.flac",
      "title": "Main theme",
      "source": "ACE-Step 1.5 (https://github.com/ACE-Music/ACE-Step-1.5), model acestep-v15-turbo",
      "license": "generated",
      "retrieved": "2026-12-28",
      "notes": "Seed 1234 (example value). Code and model weights: MIT. Terms on the output: the model card on Hugging Face says generated music may be used commercially; the GitHub README has no such sentence and asks users to disclose AI involvement. Listed as AI-generated in the credits."
    }
  ]
}
```

## What the checker says about this example

- `check`: no errors. One warning, on entry 4: "non-commercial licence: this asset cannot ship in a
  game that is sold or monetised".
- `check --commercial`: that line becomes an error and the check exits 1.
- Entry 7 is also unusable in a sold game, by Freesound's reading of that licence, but
  `--commercial` does not fail on it: its terms are in `notes`, which the checker does not read.
- `credits`: seven lines, one for each entry except the first. Own work is left out.

The marketplace repository's tests run the checker on the JSON above, so the example and the script
cannot drift apart unnoticed.
