# Building with ready pieces

Few pieces are enough. The wood of Firewatch is 23 tree models placed about 4,600 times; a city builder by Kenney runs on 15 models and one colour picture of 10 KB.

## Free packs for places

Read on 2026-12-31. Terms change: read the page of the pack again and write the day into the ledger (`asset-pipeline:license-ledger`, if installed). No legal advice.

| Source | Holds | In a game that is sold | Files in a public repository | Note |
| --- | --- | --- | --- | --- |
| [Kenney](https://kenney.nl/support) | dungeon, city, nature, 2D tiles | yes, CC0 | yes | the city kit runs on one small colour picture |
| [KayKit](https://kaylousberg.itch.io/) | dungeon, forest, city, hexagon map | yes, CC0 | yes | the copies on GitHub are old versions; GitHub does not recognise the licence, the text says CC0 |
| [Quaternius](https://quaternius.com/) | nature, village, ruins, city | yes | CC0 packs yes | 82 of 84 packs are CC0. Two newer packs of characters forbid passing the files on |
| [Poly Haven](https://polyhaven.com/license), [ambientCG](https://docs.ambientcg.com/license/) | realistic rocks, plants; textures | yes, CC0 | yes | trees are far too heavy for a small game: the middle one has 750,000 polygons |
| [Megascans on Fab](https://quixel.com/news/update-megascans-are-going-free-again) | 3D scans | yes, any engine | **no**, a private one only | free again since 2026-11-05 |
| [Unity Asset Store](https://unity.com/legal/as-terms) | all kinds | only beside substantial content of one's own | no | forbids assets as input for AI programs without consent. Whether that covers an agent that reads the file is unclear: ask |
| Models under CC-BY, from any site | all kinds | with credit | with credit | may not be shipped with copy protection without asking the author: consoles, iOS, some stores |

For a public repository CC0 is the simple choice (own judgement). CC-BY files may lie there with their credit. Of all others commit only names, links and versions.
Free of charge does not mean free to sell: the free version of [Sprout Lands](https://cupnooble.itch.io/sprout-lands-asset-pack), a well-known 2D farm, may not go into a game that is sold.

**Weigh before you load.** Count the triangles in the glTF file: add up `count` of the index accessors of all meshes and divide by three. The number on a site can be far off.

## One hand

Packs clash in four things, and all four can be read from the files. In this order (own judgement):

1. **Scale.** The figure beside a door, a crate and a tree of each pack. Correct it at import and never on single copies.
2. **One light, one kind of material.** The same roughness for all matte things. One shiny pack among dull ones shows first.
3. **Colour.** Move every palette picture to one set of 16 to 32 colours. For packs with a palette that is one small picture and no model.
4. **Edges and detail.** Rounded pieces beside razor-sharp ones, a scan of 100,000 triangles beside a crate of 500: put the odd pack far away or leave it out.

Check: one object of each pack in a row, same light, grey floor, then the same still in grey. What stands out there stands out in the game.

## A kit of walls and floors

- Every size is a multiple of one cell, and every piece stays inside its cell. For a figure of 1.8 m seen from behind: cell 4 m, half step 2 m, wall 4 m high (own judgement). Bethesda begins with a cube of two figures.
- One rule for where a piece is held and turned, for each type of piece, fixed before the first room. A later change moves every copy that was placed.
- A dungeon needs about eight pieces (own judgement): floor, wall, wall with doorway, pillar, stair, frame, broken wall, ceiling. A pillar on each joint takes the place of corner pieces.
- **The test of a kit is a ring:** a corridor leaves a room, goes round and comes in by another door. If it does not meet, a corner is wrong. Then two floors on top of each other. By script: end and start agree within 1 mm (own judgement). Before
  anything is painted.
- Break the grid on purpose: a turned wing behind an arch, rocks and pillars set freely in a room of the grid, a platform on the floor.

## Hiding that there are few

- Players notice a repeated barrel before a repeated wall: Bethesda's experience, not a measurement. Spend variety on small things, and use a striking one once.
- Trees and loose stones turn freely, trees between 0.85 and 1.2 of their size (own judgement), a little lighter or warmer for each copy. Pieces of a cliff do not. Doors, steps, crates and fences keep their size. The check counts copies that look like their neighbour.
- A ground that repeats, from cheap to dear: layers that repeat at different rates; the same picture turned by 90 degrees and mixed in through a large mask; a very large, faint pattern of light and dark; hexagon tiling. Look from the highest place a player stands on.
- **Decals** (stains, cracks, moss laid on a wall) break up equal walls. What the engine at hand cannot do with them is looked up for its version.
- One strip of edges and trims (a trim sheet) for all buildings pays when there are several styles of building. With one style a palette pack is quicker (own judgement).

## Sources

[Bethesda's kits](http://blog.joelburgess.com/2013/04/skyrims-modular-level-design-gdc-2013.html), [Firewatch](https://www.pcgamer.com/uk/why-less-is-more-when-it-comes-to-firewatchs-beautiful-trees/), [Kenney's city builder](https://github.com/KenneyNL/Starter-Kit-City-Builder),
[Quaternius's newer licence](https://quaternius.com/license.html), [Fab's summary](https://www.fab.com/eula), [CC-BY and copy protection](https://creativecommons.org/faq/), [Poly Haven's numbers](https://api.polyhaven.com/assets?t=models),
[ground that repeats](https://iquilezles.org/articles/texturerepetition/). Read, not run. Not opened: the full text of Fab's licence.
