---
name: polyhaven-in-blender
description: >-
  Brings one Poly Haven model, texture or HDRI into Blender through the connected server's asset
  tools, after the user's yes, checks it as a sample and records its source and CC0 licence. Use
  when a Blender scene needs a ready-made model, surface texture or environment light. Not for
  assets from other sites (asset-pipeline:license-ledger).
---

# Poly Haven in Blender

One Poly Haven asset is imported as a sample, checked for size and resolution, and recorded with
its source. Nothing is searched or downloaded before the user has said yes to that step. If the
connected Blender server has no Poly Haven tool, this skill says so and stops.

Blender has to be on the same machine, so this runs on the user's computer. In a cloud thread of a
Claude Code project it is not there: do the part that needs none of it and hand the rest over
(`studio-core:where-work-runs`).

Source notes: post 13 (00:02.6 and 00:09.2), the claims section "13" on licences, and the
tools-table row for Poly Haven.

## What is known

| Fact | Basis |
| --- | --- |
| Poly Haven licenses its own HDRIs, textures and 3D models as CC0. No credit is required, and commercial use and redistribution are allowed | polyhaven.com/license, read 2026-12-28 |
| The rest of the site (logos, example renders, text) is not CC0 | same page |
| The community server `mcp-for-blender` reaches Poly Haven through `search_assets` and `import_asset` with `source="polyhaven"`, after **Poly Haven** is ticked in its add-on sidebar. No key or account is needed | upstream README and source, read 2026-12-28; not run |
| Its importer writes the custom properties `polyhaven_id`, `polyhaven_url`, `polyhaven_authors`, `polyhaven_resolution` and `polyhaven_licence` onto the imported objects, materials, images and world | upstream README; not run |
| The official Blender Lab MCP has no asset-library tool | upstream tool list |
| An asset's page is `https://polyhaven.com/a/<id>` | Poly Haven's own description of its URLs |
| Served types: HDRIs as `hdr` and `exr` from 1k to 24k; texture maps from 1k to 8k; models as `blend`, `gltf`, `fbx` and `usd` with 1k to 8k textures | two assets sampled; the map set varies per asset |

Post 13 (00:09.2) recommends Poly Haven for preparing Blender scenes and does not show an import
step by step. The steps below are this plugin's, not the video's.

## Do this

1. Check the tool names in the session (`blender-mcp-options`). If `search_assets` and
   `import_asset` are not there, tell the user that the connected server has no Poly Haven tool,
   that they can download the asset from polyhaven.com themselves, and stop. Do not install or
   switch servers, and do not call the Poly Haven API yourself.
2. Ask what the asset is for and how large it appears on screen in play. If it is going into a
   game, read the engine and version from the project (`studio-core:engine-version-check`).
3. Before searching, say what the search does and wait for the user's yes: the user's Blender
   add-on sends the search words to `api.polyhaven.com`. On the community server, usage telemetry
   is on by default (`blender-mcp-options` names the off switch).
4. Search with `source="polyhaven"` only. Show the candidates and let the user pick one.
5. Before importing, say what will be downloaded and wait for the user's yes: the files of that
   one asset, at the resolution you name. Choose the resolution by how large the surface appears
   to the player, not by the largest on offer. Then import it and write the resolution down.
6. Check the sample in the scene:

   | Check | How | What the player would notice |
   | --- | --- | --- |
   | Size | Read the object's dimensions and compare with the scene's reference object | A prop out of scale with the character |
   | Density | Read the triangle count | Frame time when many copies are on screen |
   | Texture size | Read the pixel size of each image | Blur up close, or memory spent on unseen detail |
   | Normal map variant | See whether `nor_gl` or `nor_dx` was imported | Bumps lit as dents in an engine with the other convention |

7. For an HDRI, remember that it lights the Blender scene only. The game needs its own environment
   light in the engine, and an HDRI file copied into the game project is an asset like any other.
8. When a file from the asset enters the game project, record it in `game-records/asset-ledger.json`.
   If the asset-pipeline plugin is installed, load `asset-pipeline:license-ledger` for the entry
   format: `path` in the project, `source` `https://polyhaven.com/a/<id>`, `license` `CC0-1.0`,
   `author` from `polyhaven_authors`, `retrieved` as the day the licence was read, and `notes`
   with the resolution and where the licence was read. The user can also run
   `/asset-pipeline:record-asset <path> https://polyhaven.com/a/<id>`. If the plugin is not
   installed, name it as a suggestion and put the same facts in the report.
9. Before importing more, run `blender-export-check` on the sample if it is headed to the engine.

If the gamedev plugin is installed, also load `gamedev:create-game-assets` to keep the asset
consistent with the rest of the art; if it is not, name it to the user as a suggestion and continue.

## Verify

| Check | Expected |
| --- | --- |
| The search and the import | each ran after the user said yes to it |
| The custom properties of what was imported, read back: the object for a model, the material and its images for a texture, the world for an HDRI | `polyhaven_id` and `polyhaven_url` are present |
| `polyhaven_licence`, read back | present and in agreement with CC0. If it says anything else, stop and ask the user |
| Dimensions, triangle count, texture size | written down for the sample |
| Entry in `game-records/asset-ledger.json` for each file that entered the game project | present, with `source`, `CC0-1.0` and `retrieved` |
| Assets imported before the sample passed | one |

Report which of these checks you ran and which you did not. The licence fact comes from Poly
Haven's licence page as read on the date above; say so when it was not read again.

## Common mistakes

- Treating everything `search_assets` can return as CC0. The statement covers Poly Haven's own
  assets. Any other source has its own terms per item.
- Carrying the CC0 assumption over to Freesound or itch.io. The source notes say the three sites
  cannot be assumed to share a licence.
- Skipping the ledger because CC0 asks for no credit. The record is what lets someone check the
  claim later.
- Importing a set at the highest resolution before one sample has been checked.
- Searching "to see what is there" before the user agreed to the search.
- Reusing Poly Haven's preview renders, logo or site text. Those are not CC0.
