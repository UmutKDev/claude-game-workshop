# Light and dark around a figure

`${CLAUDE_PLUGIN_ROOT}/scripts/frame-values.mjs` reads game screenshots and says how far the outline of a figure steps away from the
ground beside it, in L* from 0 to 100, and how much that ground varies by itself. It marks the places to look at. It is a
help for the frame check, not a judge.

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/frame-values.mjs" shots/p2.png shots/p5.png
```

| Option | Use |
| --- | --- |
| `shot.png` with `shot.mask.png` beside it | the normal case, any number of frames; the weakest figure is named at the end |
| `--box x,y,w,h` | no mask at hand. The answer is rough, because the box also holds ground |
| `--step <n>`, `--expect darker\|lighter` | rule V1 of `design/art-bible.md`, when the page gives them |
| `--sheet <out.png>` | a grey copy beside a blurred grey copy: what is left when colour and detail are gone. Works without a mask |
| `--compare <off> <on>`, `--diff <out.png>` | what a layer changed between two frames, see below |

It reads 8-bit RGB and RGBA PNG and refuses other files with the reason. How see-through a pixel is does not count. A figure
with no ground beside it is counted and not measured.

## What a remark means

- The remark comes when the outline step is smaller than what the ground varies by itself. That is a comparison inside the
  picture, not a threshold: no source was found that gives one for enemies. 3:1 and 4.5:1 are rules for text and
  interface parts, and a dark figure on dark ground cannot reach them.
- Studies on hidden targets found the outline to matter far more than the average brightness, and
  [even the best measure explained under a tenth](https://pmc.ncbi.nlm.nih.gov/articles/PMC5217226/) of what people found or missed.
- A figure with a remark may read well through colour, a rim light or motion. One without a remark may be missed when the
  camera moves. Take frames from several places, the darkest one included, and let a person play.
- Tried on the example game of this marketplace on 2026-12-31, at ten places of one route: none of 23 standing enemies had a
  remark in the gray volumes, 13 of 25 had one in the finished look, most of them pale skeletons on pale paving. At least
  one of the thirteen reads well to the eye, a dark red hood on cobbles.
- Quote only numbers the script printed. A model that looks at a picture does not measure it.

## What a layer changed

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/frame-values.mjs" --compare off.png on.png --diff <folder outside the project>/diff.png
```

Two frames of the same frozen moment, the one without the layer first. It needs no mask. It prints how much of the picture changed,
how much of that got lighter and darker, by how much, in which rectangle, and a colour channel that newly runs into its limit
of 255. `--diff` writes the second frame in dark grey with the changes on top: orange got lighter, blue got darker. A change of colour alone, as a grade makes it, is counted and not drawn.

- **It finds what the eye skips.** Contact patches under the ten figures of this marketplace's example game changed 0.13% of the
  pixels. In the difference picture there is a blue line at every foot.
- **"The same, pixel for pixel"** means that the switch did nothing, or that one file was compared with itself. A shadow switch of
  three.js that only freezes the shadows gave itself away like this.
- **Compare two untouched captures first.** What differs between them is noise: grain, temporal smoothing, wind, a clock that still
  runs. A layer can only be judged above it.
- **Take the frames at full size and as PNG.** Scaling down averages thin changes away.
- **It says where and how much, never whether it is better.** In the one pair looked at, the brightness of the whole frame did
  not tell an approved frame of the example game from a rejected one.

Tried on 2026-12-31 on seven recorded layer pairs of that game and on test scenes in three.js 0.188.0. "Changed" means more than
1 L*, which is this plugin's own choice.

## The mask

White is every figure that is measured, black is the ground and everything else, and grey is a figure that is neither, for example
the player who stands in front of an enemy. The mask has the size of the frame and comes from the same
frozen moment and camera. Do not make it by hiding the figure and comparing two pictures: its shadow, glow and
reflections change as well. Take the untouched frame first, then draw the same view with figures in flat white or grey and all else in
flat black, so that a wall in front still hides them. Particles and glass are left out.

Read in documentation and engine source on 2026-12-30. Nothing was run in Godot, Unity or Unreal; three.js was.

| Engine | Way | Watch out for |
| --- | --- | --- |
| Godot | a `SubViewport` on the same world with a camera at the same place; a flat unshaded `material_override` on every mesh; read the image after `frame_post_draw` | pausing stops the tree but [not shader `TIME`](https://docs.godotengine.org/en/stable/tutorials/shaders/shader_reference/spatial_shader.html): set the time scale to 0 as well |
| Unity | in the Editor, [`ObjectIdRequest`](https://docs.unity3d.com/ScriptReference/Rendering.ObjectIdRequest.html) gives the object of each pixel without touching the frame; in a build, a render pass with an override material | film grain and temporal anti-aliasing change with every frame, also when paused |
| Unreal | custom depth with stencil on the figures, shown as a buffer; [automation screenshots](https://dev.epicgames.com/documentation/unreal-engine/API/Developer/FunctionalTesting/FAutomationScreenshotOptions) can switch noisy effects off | that option switches automatic exposure and edge smoothing off, so use it for the mask and not for the frame; the tone curve stays on in 5.9.0, except while a buffer is shown (read in source); Lumen needs several frames after a change |
| three.js | swap every material for a flat `MeshBasicMaterial`, white or black, clear to black, no tone mapping, render once more without the composer, put the materials back | instanced and skinned meshes keep working; sprites and points are left out |

Switch off temporal anti-aliasing, automatic exposure, film grain and motion blur for the frame when the engine shifts it by a
pixel. If two untouched captures of the same moment differ, the moment is not frozen: fix that first.
