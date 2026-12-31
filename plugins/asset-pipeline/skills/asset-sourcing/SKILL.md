---
name: asset-sourcing
description: >-
  Chooses where a missing model, texture, HDRI or sound comes from: file type and acceptable
  licences first, then one sample in the engine before a pack is taken. Use when an asset is
  missing, when choosing between Poly Haven, Freesound and itch.io, or before a third-party file is
  downloaded. Not for writing the ledger entry (license-ledger).
---

# Asset sourcing

Every third-party file that enters the project answers a stated need, comes under a licence the game
can ship with, and was tried as one sample in the engine before more was taken. The licence is read
on the item, never assumed from the site. Answer in the user's language.

Source notes: post 13 (00:02.6, 00:12.1 and 00:19.1), the claims section "13" on licences, the
tools table rows for Poly Haven, Freesound and itch.io, and the starting-point row "model, texture
or sound missing" (13 and 16).

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls. List what the project already has: its asset folders, the file formats in use
   and `game-records/asset-ledger.json`. An asset already recorded there may meet the need.
2. Write the need in one line from the player's side: what is missing and where it is seen or heard.
   "A rock near the flight path that gives scale" is a need. "Some nature assets" is not.
   If `design/art-bible.md` exists, add the rules the asset must keep: size per role, surface, detail, palette.
3. If it is not known, ask one question: will the game be sold or monetised? The answer decides which
   licences are acceptable. Do not infer it from the project.
4. Fix the file type before searching (first table).
5. Fix the acceptable licences before searching (second table).
6. Pick the source that serves that type (third table). The facts behind that table, each with its
   check date and whether it was verified, are in `references/source-terms.md`;
   for a motion clip or a voice in `references/motion-and-voice-terms.md`; for key pictures, icons, frames,
   typefaces and interface sounds in `references/interface-assets.md`.
7. Ask before anything leaves the machine. Tell the user which site or API would be searched and
   with which words, and wait for a yes to that search. A page the user named can be read without
   asking. With no yes, return the search the user can run themselves and what to look for on the
   item's page.
8. Read the terms on the item itself and note where they were read: the sound's own page, the pack's
   "Asset license" row or description, the licence file in the archive.
9. Propose candidates to the user: title, page URL, licence, what the licence obliges, and what is
   still unknown. Download nothing and add nothing until the user says which one.
10. Take ONE sample first and run `asset-pipeline:import-checklist` on it in the engine. Take the
    rest of a pack only after that sample passes.
11. Record each file when it lands, while the page is still open (`asset-pipeline:license-ledger`).
    The user can do the same with `/asset-pipeline:record-asset <path> <source url>`.

When no source has it, it can be made. If the plugin named here is installed, load the skill; if it is not, name it:
`gen-media:model-from-image-with-trellis` for a model from a picture (NVIDIA; not cleared for a sold game as documented),
`blender-bridge:prop-with-infinigen` for furniture, rocks and indoor materials, `gen-media:voice-with-kokoro` for spoken
lines, `gen-media:music-with-ace-step` for music, `gen-media:rig-with-unirig` for a skeleton (NVIDIA; Mesh2Motion does it without, see the page on motion) and
`gen-media:motion-with-motionbricks` for a narrow kind of motion (NVIDIA).

Comparing several sources can be delegated to the `asset-pipeline:asset-librarian` agent. Say in the
delegating message which online lookups the user agreed to; without that it works offline.

### File type

| The need | Kind | Decide before searching |
| --- | --- | --- |
| A shape in the scene | 3D model | a format the project already imports, polygon density, texture size |
| A surface | texture set | which maps the material uses, and at what size |
| Sky light and reflections | HDRI | size. A panoramic HDRI can light the scene and feed reflections |
| A sound tied to an event (door, footstep, engine) | sound effect | length, and whether it loops |
| A sound tied to a place (wind) | ambience | loop length |
| Music | music track | length, and whether it loops. A separate need from sound effects |
| A figure that moves | animation clip | the skeleton it has to fit, root motion or not, loop or once |
| Somebody who speaks | voice line | the language, who may use the voice for what, one file for each line |
| Menus and HUD | key pictures, signs, frames, a typeface | the look (`references/interface-assets.md`), then the pack's own terms |

### Licence

| If the game will | Acceptable | Not acceptable |
| --- | --- | --- |
| be sold or monetised | `CC0-1.0`; `CC-BY-4.0` with credits; custom terms that allow commercial use | any `-NC` licence; Freesound's old Sampling Plus licence |
| stay free and unmonetised | the same, plus `-NC` licences with credits | |
| trim or otherwise edit the asset | licences without `-ND` | `-ND` licences |

A share-alike licence (`-SA`) puts the same licence on adapted versions of the asset. Ask the user
before taking one.

### Source

| Source | Use it for | Licence | Where the terms are |
| --- | --- | --- | --- |
| Poly Haven | 3D models, textures, HDRIs | CC0 for every asset on the site | the site's licence page |
| Freesound | sound effects and ambience | set per sound: CC0, CC BY or CC BY-NC (not in a game that is sold), and an older Sampling Plus licence on some uploads. Its API needs a key | the licence line on the sound's own page |
| Quaternius animation libraries, KayKit Character Animations, Mesh2Motion | walking, fighting, talking and sitting clips for a humanoid; the first and the last also for animals | CC0 for these; some newer packs of Quaternius differ | the pack's own page |
| Kenney, KayKit, Quaternius | whole sets for a place: dungeon, town, nature, village | CC0 for Kenney, for KayKit's free packs and for most of Quaternius, also in a game that is sold | the licence file in the pack |
| itch.io game assets | 2D, 3D, UI, music and sound packs | set per pack by its creator. Free of charge does not mean free for a game that is sold. The structured licence field is optional | the "Asset license" row under "More information". If it is absent: the description, then the archive |

For a place built from packs (which may lie in a public repository, how two packs are made to match, how a kit is tested) load
`level-building:level-building` and its page on ready pieces, if that plugin is installed; if it is not, name it as a suggestion.

Read the weight of a model from the file: add up `count` of the index accessors of all meshes in the `.gltf` or `.glb` and divide by
three. A site's number can be far off; for one tree of Poly Haven it was twelve times too low.

Three needs have their own skill in other plugins. If the blender-bridge plugin is installed and the
scene is being built in Blender, load `blender-bridge:polyhaven-in-blender` for the Poly Haven route.
If the gen-media plugin is installed and the music is to be generated, load
`gen-media:music-with-ace-step`. If the gamedev plugin is installed, also load
`gamedev:create-game-assets` when the need is new art to be drawn or generated instead of sourced.
Where one of them is not installed, name it to the user as a suggestion and continue.

### What each rule buys

| Rule | What the player notices | How to apply it | How to test it |
| --- | --- | --- | --- |
| Type and licence before the search | Nothing in the game has to be pulled or swapped after release for a licence reason | steps 3 to 5 | every candidate in the proposal carries a licence id and where it was read |
| Terms read per item | Credits that name the real creators | steps 8 and 11 | the ledger check exits 0 |
| One sample before the pack | Props at the right size and facing, sounds level with the mix | step 10 | the sample passes `asset-pipeline:import-checklist` in the fixed frame |

## Verify

- Each candidate was proposed with page URL, licence id, where the licence was read, and what it
  obliges.
- No online search or API lookup ran before the user agreed to that search, and no asset file was
  added before the user's go-ahead.
- The first sample went through the import checklist in the engine.
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/asset-ledger.mjs" check` exits 0 after the file was recorded.
  Add `--commercial` when the user has said the game will be sold.

Report which of these were run and which were not. A licence page that could not be opened is "not
read", never "free".

## Common mistakes

- Reading "free" on a listing as a licence. itch.io lists paid and discounted packs too, and a price
  says nothing about reuse.
- Assuming one licence for a whole site. That holds for Poly Haven's own assets only.
- Taking a whole pack before one file was tried in the engine.
- Searching first and fixing the file type afterwards, which ends in format conversions.
- Looking for music in a sound-effect library. Music and in-game effects are separate needs.
- Using Poly Haven's logo or preview renders. The site's own content is not CC0.
- Planning a Freesound search through its API without an API key.
