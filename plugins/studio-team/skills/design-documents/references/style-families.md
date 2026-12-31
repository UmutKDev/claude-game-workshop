# Style families

What makes each family recognisable, what breaks it, and what it asks of a small team. It is a list to check against, not a
ranking. The facts were read on 2026-12-30 from the pages named; most are the experience of one team, not a rule for all.

| Family | Recognised by | Breaks when | Asks of a small team |
| --- | --- | --- | --- |
| Voxel | one visible cube size per role, rigid parts | cube sizes are mixed without a rule; light suits another kind of voxel look (below) | props are [quick to make](https://colepowered.com/?p=35029); people think of Minecraft |
| Low poly, flat | facets everywhere, flat colours, light does the work | [smooth and flat surfaces mix, triangle sizes jump, light has one temperature](https://gamedeveloper.com/design/how-to-make-low-poly-look-good) | many free packs; a detailed asset stands out at once |
| Pixel art | one pixel size, a small palette, whole-number scaling | pixels are smoothed, rotated or of two sizes | every animation is drawn; [3D models rendered small](https://gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-) save time and flicker a little |
| PS1 or retro 3D | [snapping vertices, warped unfiltered textures, few colours, fog](https://github.com/MenacingMecha/godot-psx-style-demo) | textures are smooth, or modern light does the shading | very few polygons |
| Toon | two or three clear tones, one clean shadow line | shadow lines flicker or form patches on faces | clean faces can need [hand-edited normals](https://www.4gamer.net/games/216/G021678/20140703095/) |
| Ink and paper | lines carry the form, few or flat colours | depth is lost: [keep shadows, fog and lines that fade with distance](https://gamedeveloper.com/gdc2022/how-shedworks-refined-the-art-of-sable-in-pursuit-of-readability) | quick once the line rules stand; tune it at full screen in motion |
| Painted | light and dark are in the texture, [no roughness or normal maps](https://hytale.com/news/2025/12/an-introduction-to-making-models-for-hytale) | the scene light comes from another side than the painted light | every surface is painted by someone |
| Realistic | measured surfaces, one light logic | any weak or foreign asset stands out | [usually too much for one person](https://unity.com/blog/game-art-styles-guide) |
| Abstract | few plain shapes, meaning by colour and motion | two things that act differently look alike | [little art to make](https://www.mcvuk.com/business-news/going-underground-the-story-of-dinosaur-polo-clubs-mini-metro/); every colour needs a job |

## Voxel is several looks

- [Four base looks](https://gamedeveloper.com/art/voxelart-styles-in-video-games): clean steps, pixel art in 3D, textured blocks,
  and small detailed voxels. Pixel art in 3D is flat shaded and hard shadows spoil it. Detailed voxels need the engine's
  shading and contact darkening. When the user says "voxel", the options are kinds of voxel.
- One size for everything is not needed, a rule is: Hytale uses
  [64 pixels per unit for characters and 32 for blocks](https://hytale.com/news/2025/12/an-introduction-to-making-models-for-hytale).
- [Darkening at inner corners](https://0fps.net/2013/07/03/ambient-occlusion-for-minecraft-like-worlds/), baked per vertex, gives
  depth at little cost. Split each face by its corner values, or the shading depends on the direction.
- Destruction: one developer found that [too many cubes hid the hit](https://itch.io/post/10674938). Fewer and larger pieces in the
  first moment, then the small ones.
- Blood can be [switched off](https://gameaccessibilityguidelines.com/?p=3337), so it is never the only sign that a hit landed.

## Settings that decide the look

Read them in the project before judging a picture. Defaults were read in the documentation; confirm them in the installed version.

| Engine | Check |
| --- | --- |
| Godot | the [texture filter is linear](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html) unless changed, and 2D scaling is fractional |
| Unity | pixel art needs [Point filter, no compression and one pixels-per-unit value](https://docs.unity3d.com/Packages/com.unity.2d.pixel-perfect@5.0/manual/index.html) |
| Unreal | the default tone curve [turns bright colours white](https://dev.epicgames.com/documentation/unreal-engine/color-grading-and-the-filmic-tonemapper-in-unreal-engine?lang=en-US), so palette values do not appear on screen; a mesh changed at run time [loses Nanite](https://dev.epicgames.com/documentation/en-us/unreal-engine/geometry-scripting-users-guide-in-unreal-engine) |
| three.js | a toon gradient map needs [NearestFilter](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/materials/MeshToonMaterial.js); flat shading is off by default |

## Free sets for a trial scene

Read on 2026-12-30, not downloaded here. A licence belongs to a pack, not to its maker: read it again on the pack's page.

| Look | Set | Licence as read |
| --- | --- | --- |
| Voxel | [Quaternius Cube World Kit](https://quaternius.com/packs/cubeworldkit.html): characters, enemies, trees, blocks | CC0 |
| Chunky, flat | [KayKit](https://github.com/KayKit-Game-Assets): adventurers, skeletons, dungeon; the [forest pack](https://kaylousberg.itch.io/kaykit-forest) is on itch.io | CC0 in the packs read |
| Small, flat | [Kenney Graveyard Kit](https://kenney-assets.itch.io/graveyard-kit) | CC0 |
| Textured, natural proportions | [Quaternius nature and village kits](https://quaternius.com/packs/stylizednaturemegakit.html) | CC0, a part of each kit is free; the maker's Universal Base Characters are CC0 too; the newest monsters have the [maker's own licence](https://quaternius.com/license.html), which forbids passing them on |
| Pixel art, 2D | [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) | CC0 |

No free set was found with a realistic player, enemy and surroundings in one style.
