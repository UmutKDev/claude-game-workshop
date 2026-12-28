---
name: sprite-stacking
description: >-
  Draws a pixel-art object as a stack of horizontal slices so it reads as a solid volume while it
  rotates, without a 3D model. Use when a top-down pixel game needs an object that turns, a
  rotating sprite looks paper-thin, or the slices show gaps. Türkçe: piksel obje dönerken
  düz duruyor, sprite stacking nasıl yapılır, katmanlar arasında boşluk var. Not for drawing the
  slices (gamedev:create-game-assets).
---

# Sprite stacking

A set of 2D cross-sections is drawn one above the other at different heights. As the object turns,
every slice turns with it and the offsets between them give the impression of volume. The spacing
between slices is tuned on one small object, looked at from four directions, before any other
object is made.

Source notes: post 05 (00:38,4) and the glossary entry Sprite stacking. The source shows a rotating
pixel house and gives no code and no numbers. The steps below are the usual way to implement what
it describes.

## How it works

| Part | Rule | What the player notices |
| --- | --- | --- |
| Slices | Cut the object into horizontal cross-sections, bottom to top. Slice 0 is the footprint. | Nothing yet: one slice alone is a flat floor plan |
| Offset | Draw slice `i` shifted up the screen by `i * spacing` pixels | The object gains height |
| Rotation | Rotate every slice by the object's heading around the same centre point | The object turns as one solid thing |
| Draw order | Bottom slice first, top slice last | Upper parts cover lower parts, as they would in a real object |

The picture is still 2D. Each slice is an ordinary sprite and the height is an offset on screen,
so the object costs one draw per slice.

## Do this

1. Read the engine and version from the project (`studio-core:engine-version-check`). Keep the
   existing controls and the existing camera.
2. Start with one small object, as the source notes suggest. A hut or a crate with 8 to 16 slices
   is enough to judge the effect. These counts are a suggestion, not values from the source.
3. Store the slices as frames of one sheet, in order from bottom to top, all the same size and
   with the rotation centre at the same pixel in every frame.
4. Draw the stack. The sketch below uses the browser Canvas 2D API (`save`, `translate`, `rotate`,
   `drawImage`, `restore`), which has been stable for many years. The sketch was not run while
   this skill was written. Confirm the calls against the project's engine and version before
   relying on it. In any other engine, port the idea: same position, same rotation, a vertical
   offset per slice.

   ```js
   // sheet: slices side by side, each w x h pixels. x, y: where the footprint stands on screen.
   // heading: radians, as ctx.rotate expects. For degrees pass heading * Math.PI / 180.
   function drawStack(ctx, sheet, w, h, count, x, y, heading, spacing) {
     for (let i = 0; i < count; i++) {
       ctx.save()
       ctx.translate(x, y - i * spacing)
       ctx.rotate(heading)
       ctx.drawImage(sheet, i * w, 0, w, h, -w / 2, -h / 2, w, h)
       ctx.restore()
     }
   }
   ```

5. Turn off texture smoothing for the slices, or the pixel edges blur when they rotate (on a
   canvas context: `ctx.imageSmoothingEnabled = false`).
6. Tune the spacing from four directions: heading 0, 90, 180 and 270 degrees (0, `Math.PI / 2`,
   `Math.PI` and `3 * Math.PI / 2` in the sketch). Begin with a spacing equal to the on-screen size
   of one sprite pixel and change it in whole pixels.
7. Capture the four views into one image and compare it with the previous capture after every
   change of spacing. Change nothing else between captures.
8. When several stacked objects share a scene, sort the objects by the screen position of their
   footprints before drawing, so that a near object's upper slices cover a far object.
9. Count the draws. Objects times slices is the draw count for this technique. If the scene needs
   many stacked objects, measure the frame time on the same route before and after. If the
   perf-budget plugin is installed, load `perf-budget:benchmark-route`; if it is not, name it as a
   suggestion and report the cost as not measured.
10. For making the slices as pixel art: if the gamedev plugin is installed, load
    `gamedev:create-game-assets`; for the sprite API of the engine in use, `gamedev:pixijs-rendering`
    or `gamedev:phaser-core`. If it is not installed, name them to the user as suggestions and continue.

## Verify

| Check | Expected |
| --- | --- |
| Four headings (0, 90, 180 and 270 degrees) side by side | The object reads as the same solid thing in all four |
| Between slices, at every heading | No background shows through. A visible gap means the spacing is too large for the slice count. |
| Height against footprint | The object looks neither stretched nor squashed. Too small a spacing flattens it. |
| Slow full turn | No slice slides sideways against the others. Sliding means the rotation centre differs between frames of the sheet. |
| Pixel edges while turning | Hard edges, no blur |
| Two stacked objects passing each other | The one whose footprint is lower on screen covers the other |

Report which of these you ran and which you could not. If you did not see the four views, say so.

## Common mistakes

- Tuning the spacing on a large, detailed object first. Use a small one; the spacing carries over.
- Rotating the whole finished stack as one image. Each slice must rotate around its own centre at
  its own height.
- Slices of different sizes or with a drifting centre in the sheet.
- Leaving texture smoothing on.
- Using sprite stacking where the camera tilt changes. The offsets assume one fixed viewing angle.
- Treating the pixel look as a fault to fix. Low poly and pixel art can both be deliberate style choices.
