# Formulas and two Blender scripts

The engine plugins say in their skill on layer switches how about 75 graphics techniques are built, one page for each family. This page holds what those pages
share: formulas that are the same in every shader language, and two scripts for Blender, both run in Blender 5.3. Lengths are in metres and seconds. Starting values without a source are
own judgement. `random` is any hash of the cell from 0 to 1, `noise` any smooth noise from 0 to 1.

## Bevel in Blender

```python
m = ob.modifiers.new('Bevel', 'BEVEL')  # default width 0.1 m is far too big for props
m.width, m.segments, m.limit_method, m.harden_normals = 0.015, 2, 'ANGLE', True
w = ob.modifiers.new('WN', 'WEIGHTED_NORMAL'); w.keep_sharp = True
bpy.ops.export_scene.gltf(filepath=path, export_apply=True)  # off by default: the modifiers would be lost
```

- Needs applied object scale. The bright line shows only with a light that has a direction, or an environment map, and roughness below 0.7.
- Width in pixels = width x screen lines / (2 x distance x tan(fov / 2)): 1 cm at 5 m, 1080 lines and a view of 50 degrees is 2.3. Below one pixel it crawls.
- `export_apply=True` drops shape keys. On a face apply the bevel before the keys are made and leave the option off.

## Baking a heavy model onto a light one

```python
sc = bpy.context.scene; low, high = bpy.data.objects['low'], bpy.data.objects['high']
sc.render.engine = 'CYCLES'; sc.cycles.samples = 16  # for type='AO': 128
img = bpy.data.images.new('low_normal', 2048, 2048, is_data=True)
nodes = low.active_material.node_tree.nodes; n = nodes.new('ShaderNodeTexImage'); n.image = img
for x in nodes: x.select = False
n.select = True; nodes.active = n  # since 5.0 the image node must be active and selected
bpy.ops.object.select_all(action='DESELECT'); high.select_set(True); low.select_set(True)
bpy.context.view_layer.objects.active = low
bpy.ops.object.bake(type='NORMAL', use_selected_to_active=True, cage_extrusion=0.02, max_ray_distance=0.05, margin=16,
    normal_space='TANGENT', normal_r='POS_X', normal_g='POS_Y', normal_b='POS_Z', target='IMAGE_TEXTURES', use_clear=True)
img.filepath_raw = '//low_normal.png'; img.file_format = 'PNG'; img.save()  # // is the folder of the saved .blend
```

- The low mesh lies in the same place, is triangulated and smooth, has applied scale, UVs without overlap and UV seams at its sharp edges.
- Start with an extrusion of 1 to 2 % of the model's size and a ray distance two to three times that. Smears and holes at corners: the rays miss, so raise the
  extrusion or use a cage. A dark X on flat faces: triangulate before baking.
- Which green the engine wants stands on its page on shape. Turn the light by 180 degrees: no bump may become a dent.
- Then connect the image (Non-Color) to a Normal Map node and that to the input Normal of the Principled BSDF, and export with `export_tangents=True`.

## Masks by height and slope

`mask = smoothstep(0.6, 0.8, up + (noise - 0.5) * 0.2)`. `up` is the upward part of the normal of the mesh in world space, 1 on level ground and 0 on a wall. Do
not take the normal after the normal map, or the border breaks into speckles. For a height mask put the height in place of `up`. Draw the mask alone in black
and white first.

## Snow or moss cover

`cover = smoothstep(edge, edge + 0.1, up + (noise - 0.5) * 0.4)`; an `edge` of 1.2 is none, 0.3 is thick. By `cover` the colour goes to that of the snow, the
roughness to 0.8 and the metalness to 0. For a thick layer also move the vertices along the normal. The mask knows direction and not shelter: under a roof cut
it with a volume or a vertex colour.

## Wetness

`wet` runs from 0 to 1 over about a minute. The shape is Lagarde's, who calls his constants empirical.

- How much the ground soaks up: `f = mix(1, 0.2, (1 - metalness) * saturate((roughness - 0.5) / 0.4))`. Asphalt gets nearly black with 0.2; 0.4 to 0.6 suits
  a street at night.
- Colour times `mix(1, f, wet)`, roughness times `mix(1, f, wet / 2)`. Metalness stays as it is.
- Puddle: `wet * smoothstep(0.55, 0.65, noise)`, only where `up` of the mesh is above 0.9. There the roughness goes to 0.05 and the normal back to that of the
  mesh.

Source: [Lagarde on wet surfaces](https://seblagarde.wordpress.com/2013/04/14/water-drop-3b-physically-based-wet-surfaces/).

## Water waves

One wave along the direction `D`: `height = A * sin(w * dot(D, p.xz) - sqrt(9.81 * w) * t)` with `w = 2 * PI / length`. Gerstner waves add
`Q * A * D * cos(the same)` sideways. Start with four waves, lengths from half to double a middle one, within 30 degrees of the wind, `A = length / 40`, `Q` 0.3
and eight mesh points for the shortest. The sum of `Q * w * A` stays below 1, or the crests fold over.

## Fur shells

The skin is drawn once more for each layer, moved out along its normal by `length * h`, with `h` from 1 / layers to 1.

- One hair in each cell of `uv * density`, with `hairLength = mix(0.45, 1, random(cell))`. Keep the pixel if
  `length(fract(uv * density) - 0.5) < 0.5 * thickness * (1 - h / hairLength)`.
- Multiply the colour by `mix(0.3, 1, h)`: dark roots make most of the effect.
- Bend by `h * h`, gravity 0.4 and wind 0.15 hair lengths, without the part that points into the skin. Hair that lies down: add
  `combDir * length * 0.85 * (0.6 * h * h + 0.4 * h)` and halve the lift.
- Start: 16 layers (8 on a phone, 24 to 32 close up), 0.025 to 0.045 m, density 300 to 400, thickness 0.85. Layers needed = fur height in pixels / 1.5.
- From 1 to 2.5 cells for each pixel fade to the average coverage, or the fur shimmers far away. Discard the copies where the hair has no length.

## Fur that lags behind

`bend = down * 0.22 - smoothedAcceleration * 0.02 - velocity * 0.012`, in hair lengths, times `length * h * h`. Smooth the acceleration by
`1 - exp(-10 * dt)`. Pose the skin first, then push out along the posed normal, and read the pattern from UVs or the rest pose, never from the world. Reset the
smoothed values together with the position, or the fur explodes after a restart.

## Fur fins

One narrow quad for each vertex, two segments high, for single hairs along the outline.

- `visible = 1 - smoothstep(0.16, 0.42, abs(dot(normal, view)))`; near 0 move the quad out of the picture.
- `side = normalize(cross(hairDirection, view))`, width half the hair length but 2.8 to 12 mm, five tapered hairs on each quad, faded in from 8 to 50 percent of
  its height. No fins on fur below 5.8 mm.
- Draw them after the shells, which write depth, and test their depth from a point 0.6 hair lengths nearer to the camera.
