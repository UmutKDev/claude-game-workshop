# Models and figures made of cubes

For kind A, and for whatever stands and walks in the other three. This is the one style of art that Claude can make by writing numbers, and that a person can
correct by hand without having learned to model.

## The smallest slice of a game that only looks voxel

A hand-made arena or a row of generated lanes from ordinary models, a camera turned so that three sides of a cube show, one action, one way to lose, a
retry within a second. One figure, one enemy, one thing to collect. No chunks and no digging: the ground is a few boxes.

## The script

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/voxels.mjs" info <file.vox> --cube 0.06
node "${CLAUDE_PLUGIN_ROOT}/scripts/voxels.mjs" glb <file.vox> <out.glb> --cube 0.06 --top arm_l,arm_r,leg_l,leg_r --bottom head
```

`info` prints for each part its size in cubes and metres, the colours, the triangles in three ways, loose cubes, and names that are missing or double. `glb`
writes one node for each visible object of the file, with its name, upright, in metres, with one small colour picture for all. Godot, Unreal and three.js read it as it is; Unity needs its package glTFast
(`com.unity.cloud.gltfast`): name it to the user. `--top` and `--bottom` set
where a part turns: an arm hangs from its upper end, a head sits on its lower one. Without them a part turns about its middle.

Opened and measured on 2026-12-31 in three.js 0.186 and Blender 5.3. Not read: materials (glow, glass, metal), all but one pose of an animation, and
colours of a file that has no table of its own. Merged faces can show single bright dots at edges (`chunks-and-meshes.md`). Files with more needs:
[vengi](https://github.com/vengi-voxel/vengi) (MIT) converts more than 40 formats on the command line.

## Size

| Height of a figure | What it can show |
| --- | --- |
| 8 to 16 cubes | kind and colour; a head of 4 to 5. For a camera far above |
| 24 to 32 | face, hands, a tool. A head of 8 to 10. A good first choice |
| 48 to 64 | fingers, folds, expression. Each correction takes long |

Put it into the game at the real distance: one cube should cover two to four pixels of the screen. Below that the detail is lost and glitters. Big heads and hands read
better than right proportions. Decide the cube size of figures and of the ground together (`voxel-look.md`, row 1).

## Parts and movement

- **Draw each limb as an object of its own and give it a name:** `head`, `body`, `arm_l`, `arm_r`, `leg_l`, `leg_r`. Then a walk is four numbers that swing, and the
  figure needs no skeleton: legs against each other, arms against the legs, the body up and down once in each step, so twice while a leg swings there and back.
- Tie the swing to the distance walked and not to the clock, or the feet slide. Stride and swing belong together: with stiff legs of
  length L that swing by A to each side, each on the ground for half of the time, one whole cycle covers 4 x L x sin(A).
- Move the foot that is on the ground back at an even speed, not along a sine: a sine still slides by 0.23 L at 30 degrees, an even
  angle by 0.02 L. Draw the foot in the air up a little, or it scrapes. More on figures of parts, animals and doors:
  `character-motion:figure-motion`, if that plugin is installed; if it is not, name it to the user as a suggestion.
- With a skeleton: every cube belongs to exactly one bone, with full weight. Automatic weights turn cubes at the elbow into wedges. Automatic rigs from the web
  stretch cube figures; keep the rigid parts and copy only the turns of a motion.
- Whole models changed frame by frame look like stop motion. Fine for a coin or a slime, costly for a hero: each new move draws everything again.
- Check a walk with numbers and not only with a picture: while a foot is on the ground it moves backwards against the body, at walking speed.
- Parts that go into each other at the joint hide the gap when they turn.

## Making models by writing them

1. Write a small script in the project that fills boxes into a grid for each part, with a named colour table of 6 to 12 colours. Keep it: it is the source.
2. Large shapes first, then the outline, then two or three details. Mirror one side and then break the mirror once.
3. Look at **four sides** and from the game's camera. A model that follows a front view alone comes out one cube deep.
4. Run `info`: one piece, few colours, all parts named.
5. Show the user two or three heads or colour tables side by side, and not a description.

## Making them by hand, or from something else

| Way | Mind |
| --- | --- |
| [MagicaVoxel](https://github.com/ephtracy/ephtracy.github.io) | free for any project. The newest build is for Windows; the last one for the Mac is from 2020 |
| [Goxel](https://github.com/guillaumechereau/goxel), [Blockbench](https://github.com/JannisX11/blockbench) | free on all systems. Goxel for cubes, Blockbench for box figures with bones and textures |
| From a mesh | Blender's Remesh in Blocks mode, or a voxelizer. Fill a cell when half of it is covered, not when it is touched, or legs melt together. Then cut to 6 to 8 colours and repair the face by hand |
| From a text or picture with a model | goes through a mesh. Most need a graphics card by NVIDIA with 10 to 24 GB and Linux or Windows. Hunyuan3D's licence leaves out the EU, the UK and South Korea |

## Ready packs

| Pack | Terms |
| --- | --- |
| [Quaternius Cube World Kit](https://quaternius.com/packs/cubeworldkit.html) | CC0. Animated block figures as meshes, no `.vox` |
| [Stack Worlds](https://github.com/playdrop-ai/stack-worlds) | CC BY 4.0: a credit line. 11,314 pieces with `.vox` and animated `.glb` |
| [Mini Mike's Metro Minis](https://github.com/mikelovesrobots/mmmm) | CC BY 4.0: name the author. Over 400 city models in `.vox`, figures without bones |

Read the terms on the day of the download, ask the user before it, and write the entry (`asset-pipeline:license-ledger`, if installed). A heading can promise what the text below
takes back: one pack linked from MagicaVoxel's own page is headed "Attribution" and forbids commercial use.

## Faults of `.vox` files

| Seen | Cause |
| --- | --- |
| All colours one step wrong | the first colour of the table belongs to index 1; 0 is empty |
| The model lies on its back or is mirrored | z is up in the file. Turn (x, y, z) into (x, z, -y) and do not swap two axes |
| Wheels or arms half a cube off | the turning point is the half size rounded down |
| Only one part comes in, or all at one place | the reader takes the first model or leaves out the scene part of the file |
| All frames of an animation at once | the reader shows every model of a shape |

## Sources

[The format](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox.txt) and [its scene part](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox-extension.txt);
[opengametools](https://github.com/jpaver/opengametools/blob/master/src/ogt_vox.h) on turning points; [animated-asset-skill](https://github.com/rehan-remade/animated-asset-skill) on rigid
parts and on checking a walk; [Froxel](https://github.com/lonje/froxel/blob/main/docs/hand-sculpting.md) on small figures;
[2DtoVoxel](https://github.com/NangManCatDev/2DtoVoxel) on models that are flat from the side. The table of sizes puts several of these together.
