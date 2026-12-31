# How cubes look good

A cube has no detail of its own, so nearly all of its beauty is light, colour and what is left out. Go down the table and mark each row whose
"Missing when" is true, then begin with the first of them. If the `render-pipeline` plugin is installed its skills carry the general method; this page
holds what is different with cubes.

| # | Step | The player sees | Missing when | How |
| --- | --- | --- | --- | --- |
| 1 | One size of cube for each role | things that belong together | cubes of different size stand side by side without a rule, or are turned and overlap | decide it for ground, figures and small things. Figures finer than the ground read well: Hytale draws them twice as dense |
| 2 | Sides that differ (face shading) | edges of cubes | in the shade the top and the sides have the same brightness | a fixed value for each side: top 1.0, one pair of sides 0.8, the other 0.6, below 0.5 (Minecraft) |
| 3 | Darker corners (ambient occlusion per corner) | cubes that touch, depth in a hole | the foot of a wall is as bright as its middle | see below |
| 4 | One sun with a shadow | time of day, shape of the land | nothing throws a shadow | the engine's directional light. For pixel textures shadows may snap to the texture's pixels |
| 5 | Light that goes round corners (flood fill) | a cave is dark, a lamp makes a room | the inside of a mountain is as bright as the meadow | see below |
| 6 | An end of the world that is not seen (fog) | distance, one mood | the last chunks pop up in front of the sky | fog in the colour of the sky, finished before the last chunk |
| 7 | A small set of colours | one hand | more than about 30 colours in a picture without a plan, or every block kind equally loud | a palette first. Vary the brightness of single cubes a little; keep the ground quiet and the goal loud |
| 8 | Calm in the distance | no glitter | far ground flickers when the camera moves | see "Textures" |
| 9 | Finish | glow, depth of field, bounced light | 1 to 8 are there | one at a time |

## Darker corners

For each corner of a face look at the three cubes that touch it in the layer in front: two beside, one across. If both beside are solid the value is
0, otherwise 3 minus the number of solid ones. Four steps of brightness, made with the mesh, free while playing.

- Add the values of the two corners on each diagonal and split the face along the diagonal with the larger sum. With one fixed diagonal, the shade looks different on two sides of the
  same pit. Test: a pit and a pillar of one block, and two blocks that touch only at an edge, look the same from above when the scene is turned by 90 degrees.
- It belongs into the soft light and not into the sun: a corner in full sun is bright.
- Check that the material uses the colour of the corners at all. Many do not until it is switched on.

## Light that goes round corners

Two numbers from 0 to 15 for each cell, one for the sky and one for lamps. A lamp starts with its strength and loses 1 for each step. The sky is 15 under
the open sky, falls straight down without loss and loses 1 sideways. Kept apart, the sky's part can turn blue at night without building a mesh again.

- 15 steps reach 14 cells: 14 m with blocks of 1 m and 1.4 m with cubes of 10 cm. For small cubes use a coarser grid for light, or the engine's lamps.
- Taking a lamp away: clear what depended on it, and spread again from the edge.
- A cave that is quite black is no fun. Keep a small lowest value.
- Something that glows does not light its surroundings by itself in most engines. It needs an entry as a lamp.
- Lamps that flicker or are carried would build meshes again all the time: use the engine's light for the nearest few.

**The engine's automatic bounced light** is made for scenes that stand still. A freshly dug tunnel can stay bright and new land can be missing from it.
Try it in a tunnel dug a moment ago before you rely on it, and keep the two methods above as the base. The engine page says what is known.

## Textures

- **One picture for each kind of block** goes into a texture array, one layer each. In one large picture with many tiles (an atlas) neighbours run into
  each other in the distance and a tile cannot repeat over a merged face.
- **Sharp near, calm far.** Nearest filtering close up, smaller versions of the picture (mip levels) and sharpening at flat angles far away. Nearest without
  mip levels glitters.
- **The distance where glitter begins**, for a picture 1080 lines high and a view of 70 degrees from top to bottom (Unreal gives the angle from side to side), computed as
  edge x lines / (2 x tan(half the angle)): pixels of a 32-pixel block at 24 m, of a 16-pixel block at
  48 m; cubes of 5 cm at 39 m, of 10 cm at 77 m. Beyond it use coarser meshes, fewer colours or fog. Smoothing over time (TAA) does not mend it and
  smears fine leaves.
- **Leaves** get thin and vanish far away unless the engine keeps the covered area of the smaller versions.
- **Pixels or flat colours?** Blocks of 1 m look empty without a texture when they fill the screen. Small cubes with a texture turn into noise. Keep one pixel
  size for all blocks.

## Which light for which kind

| Game | Fits |
| --- | --- |
| Block world, weak computers, phones, browser | rows 2, 3 and 5, one sun with a shadow, fog |
| Small cubes that break, strong computers | corners, sun, few real lamps, dust in the light. Teardown sends rays through its own grid and needs its own renderer for that |
| Small arcade scene seen from above | a camera turned so that three sides show, flat colours, one soft shadow, corners. Crossy Road looked a hundred times better to its programmer after the turn |
| Toy on a table | depth of field with the player in focus, a warm light, few details in chosen places. It hides far targets |
| Smooth ground | textures from three sides, blended kinds, wetness and damage for each voxel (Donkey Kong Bananza) |

What looks cheap is mostly one of these: all sides equally bright, pure colours from a colour picker, cubes of mixed size, a hard black
shadow on flat colours, an end of the world in the air, and a glow over everything that hides the rest.

## Sources

[0fps on corners](https://0fps.net/2013/07/03/ambient-occlusion-for-minecraft-like-worlds/), [on light](https://0fps.net/2018/02), [on atlases](https://0fps.net/2013/07/09/texture-atlases-wrapping-and-mip-mapping/);
[light in Minecraft](https://minecraft.wiki/w/Light) and its [newer renderer](https://learn.microsoft.com/en-us/minecraft/creator/documents/vibrantvisuals/lightingcustomization);
[Hytale on models](https://hytale.com/news/2025/12/an-introduction-to-making-models-for-hytale); [Crossy Road](https://www.pocketgamer.biz/making-of-crossy-road/);
[kinds of voxel art](https://gamedeveloper.com/art/voxelart-styles-in-video-games); [Teardown's light](https://juandiegomontoya.github.io/teardown_breakdown.html);
[Bananza's surfaces](https://dev.classmethod.jp/en/articles/cedec-2026-voxel/). The order of the table, rows 1 and 7 and the list of what looks cheap are
this plugin's own.
