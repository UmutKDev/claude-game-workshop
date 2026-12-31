# three.js: the working files of the kit

The files in `kit/` build what three.js 0.188.0 does not bring along for `WebGLRenderer`. They were run in a headless Chromium on one Mac, in the test room
`lab.html` and in three scenes that other agents built with them. Copy a file into the project and keep its names.

A page that is opened by a double click loads no module files of its own. If the user only wants to open it, put the kit and the scene into one HTML file; three.js itself may
still come from an address through the import map. Take out the `import` and `export` lines of the kit files, or wrap each file in a function that returns what it exports.

## fur.js

`addFur(mesh, options)` returns the fur, a child of the mesh. Lengths are in the units of the mesh.

```js
const fur = addFur(fox, { length: 0.058, spacing: 0.003, layers: 40, tuft: 0.04, droop: 0.2, through: 0.8,
  short: (p, n) => p.z > 0.4 ? 0.2 : 1,                                     // short on the face, 0 is bare
  paint: (p, n) => p.y < 0.1 ? black : n.z > 0.6 ? white : orange,          // THREE.Color, for markings
  comb: (p, n) => backwards.clone().multiplyScalar(0.8) })                  // the way the hair lies, 0 to 1 long
fur.setLayers(12)                                                           // fewer when far away or in a mirror
fur.look.furPull.value.set(0.2, -0.3, 0)                                    // wind and weight
```

- **Size for the picture, not for nature.** A fox about 0.7 m tall, seen from 2 to 2.5 m, looked right with 0.058 m and a spacing of 0.003 m. Hairs of half that size came out about one pixel wide.
- **Grain at the outline** at a pixel ratio of 1: draw at 1.5 times the size (`renderer.setPixelRatio(1.5)`, the composer too). In a blind comparison all three judges preferred the fox that was drawn
  so; it also had longer hair. The target needs `samples: 4`.
- **`through`** lets the first `DirectionalLight` shine through the outline when it stands behind. It makes the difference between a dull edge and a glowing one. From the side away from the sun turn it
  down: a coat that glows in front of a dark wood looks pasted in.
- **Comb** along the body and down the legs; without it every animal looks like a plush toy.
- The sun must be the first `DirectionalLight`. With a second one the light through the hair no longer knows the sun's shadow.
- The body mesh needs points where its markings and its short places change: the functions are asked once for each point.

## mirror-floor.js

`createMirrorFloor(options)` returns a mesh. Options: `width`, `depth`, `material` (a `MeshStandardMaterial` of its own), `resolution`, `blur`, `strength`, `edge`, `ripple`, `streak`, `simplify`.

- **`streak: 0.6` to `1`** draws lamps out into long lines on rough wet ground. A polished floor keeps 0. Puddles are places with low roughness: the picture is sharp there by itself.
- **`glint`** (0.3) is what is left of the lamps' own shine where the floor mirrors, because they stand in the picture already. A low sun over still water wants 0.1 or less, or it floods the bloom.
- **Own shader code on the floor:** the function sets `material.onBeforeCompile`. Wrap that function afterwards, do not replace it.
- **A bright line along the foot of a wall:** the mirrored camera looks up from below, and one-sided walls let the sky through. Make them `side: THREE.DoubleSide`.
- **`AirPass` does not know the mirrored way.** Haze and shafts are added up to the floor and not beyond, so a far shore stands too clear in a lake. `scene.fog` is in the picture.
- **The mirror costs what the scene costs.** In `simplify` cut the layers of fur, hide grass and small things, and lower `fur.look.furThrough`, or the feet get a hard bright rim in the floor.

## air.js

`new AirPass(camera, sun, options)`, right behind `RenderPass`, on a target with a `depthTexture`. It needs one `DirectionalLight` with shadows and `PCFShadowMap`.

- `far` is how deep the eye looks into the air: the size of the room indoors, or the sky behind a window turns white. Outdoors take it to about the trees that make the shafts: over open land and water all air counts
  as lit and gives a flat veil. `near` keeps the first metres free, so that no haze lies on the figure.
- `forward` above 0.5 makes the shafts bright towards the sun and hides them from behind; 0.15 to 0.3 shows them from the side too. A view straight into the sun may want more. Turn the camera round once before settling on it.
- "Like in a dusty room": add `scene.add(createDust(sun, { center, size }))` of `dust.js`. The motes glow only in the shafts. Outside air.js they work too, with the same shadow map.
- For a street with many coloured lamps it does not fit. Use `scene.fog` and a soft sprite round each lamp.

## surface.js

`bake({ size, height, shade, relief })` gives colour, normal and roughness from one height field; `noise(seed)` and `layers(field, u, v, period, count)` are its material; `stoneBlocks()` and `marble()` are examples.

- **Marble under a mirror stays pale or middle grey** (`tone` 0.24 to 0.6) unless the user says black: in a trial all three judges found the black floor worse, because dark things vanish in it.

- **The grain decides what it is.** Asphalt with grains of 5 cm looked like waves on water; 2 cm and less is a road. Bricks with thick, even joints look like a toy castle: vary width, colour and edge, and keep
  the joint under a tenth of the brick.
- Give every texture `generateMipmaps` and anisotropy, or it flickers.

## lab.html

A room with twelve techniques and a switch for each. `?off=fur,bloom` starts without two, `?bare=1` without all, `?panel=0` without the switches. `window.__lab.set(name, true or false)` lets a script turn
one. It is the model for the switches of a project.

**Probe grid.** `LightProbeGridWebGL` lights only what lies inside its box: let the box reach into the walls, or a dark band runs along their foot. Its bake draws the whole scene six times for each probe; with
dense columns that took 6 to 19 seconds. Bake with the fur and the fine shapes hidden.
