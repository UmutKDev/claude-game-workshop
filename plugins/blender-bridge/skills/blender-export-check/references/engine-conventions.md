# Engine conventions for a model coming from Blender

Read the section for the target engine only. These are the long-standing conventions of Blender,
glTF 2.0, Godot 4, Unity, Unreal Engine 5 and three.js. An importer option can change what arrives,
and conventions can change between versions: confirm against the version installed in the project
before acting on a row. Nothing here was run in an engine.

## Units and axes

| Where | Up | Front of a model, or view direction | Handedness | One unit |
| --- | --- | --- | --- | --- |
| Blender | +Z | a model's front faces −Y | right | 1 m at unit scale 1.0 |
| glTF 2.0 file | +Y | a model's front faces +Z | right | 1 m |
| Godot 4 (3D) | +Y | cameras and `look_at` face −Z | right | 1 m |
| Unity | +Y | forward is +Z | left | 1 m |
| Unreal Engine 5 | +Z | forward is +X | left | 1 cm |
| three.js | +Y | cameras look down −Z; a glTF model keeps its +Z front | right | no fixed unit; glTF content is in metres |

What follows from the table:

- **Blender to glTF.** Blender's glTF exporter converts Z-up to Y-up when its "+Y Up" option is on.
  A model that faced −Y in Blender then faces +Z in the file.
- **glTF in Godot.** The file's front (+Z) and Godot's view direction (−Z) point opposite ways.
  Check which way a character faces when it moves forward, and fix the facing once at the source
  or in the import settings, not in movement code.
- **Unity and Unreal.** Both are left-handed, and Unreal counts in centimetres. The importer
  converts axes and units. Check the result on the imported root: a leftover rotation of 90° or a
  scale of 100 or 0.01 means the conversion and the export settings disagree.
- **FBX.** An FBX file carries its own axis and unit settings, and Blender's FBX exporter has
  options for both. The usual symptom of a mismatch is the leftover rotation or scale above.

## Symptoms and where to look

| Symptom in the engine | Look at |
| --- | --- |
| Model lies on its back or side | Up-axis option of the exporter; unapplied rotation on the object |
| Model is 100 times too large or too small | Unit conversion between metres and centimetres; scene unit scale; unapplied scale |
| Model faces backwards when it moves | Front axis: −Y in Blender, +Z in glTF, engine forward from the table |
| Model floats or sinks at position zero | Origin placement in Blender |
| Child parts are offset or skewed | Unapplied or non-uniform scale on a parent |
| Faces are dark or see-through from outside | Flipped normals, often from a negative scale |
| Bumps look like dents | Normal-map convention, next section |
| Surface is too shiny, too dull or tinted | A data map read as colour, or a packed map on the wrong channel |

## Normal maps

| Convention | Green channel | Used by |
| --- | --- | --- |
| OpenGL | +Y | Blender, glTF 2.0, Godot, Unity, three.js |
| DirectX | −Y | Unreal Engine |

Poly Haven ships both variants of its normal maps, as `nor_gl` and `nor_dx`. Pick the one that
matches the engine, or flip the green channel in the engine's texture settings. Do not do both.

## PBR inputs

| Blender Principled BSDF | glTF 2.0 | Godot StandardMaterial3D | Unity (Standard, URP Lit) | Unreal material | three.js MeshStandardMaterial |
| --- | --- | --- | --- | --- | --- |
| Base Color | base color | Albedo | Base Map (Albedo) | Base Color | `color`, `map` |
| Metallic | metallic, blue channel of the metallic-roughness texture | Metallic | Metallic | Metallic | `metalness`, `metalnessMap` (blue) |
| Roughness | roughness, green channel of the same texture | Roughness | Smoothness, which is 1 − roughness | Roughness | `roughness`, `roughnessMap` (green) |
| Normal | normal texture | Normal Map | Normal Map | Normal | `normalMap` |
| Emission | emissive | Emission | Emission | Emissive Color | `emissive`, `emissiveMap` |
| baked ambient occlusion | occlusion, red channel | Ambient Occlusion | Occlusion | Ambient Occlusion | `aoMap` (red) |

Rules that hold in every column:

- Base colour and emission are colour data. Roughness, metallic, occlusion and normal maps are
  plain data: Non-Color in Blender, not sRGB in the engine.
- glTF packs occlusion, roughness and metallic into the red, green and blue channels of one
  texture. Poly Haven's `arm` map uses the same order.
- Unity's Standard and URP Lit shaders want smoothness, not roughness, and read it from an alpha
  channel. A roughness map plugged in unchanged gives the opposite result.
- Blender's glTF exporter writes image textures that feed a Principled BSDF. Procedural node
  setups do not export; bake them to images first.

For the engine's own material API, load the upstream skill if its plugin is installed:
`gamedev:threejs-materials-lighting` or `threejs-skills:threejs-materials` for three.js. If it is
not installed, name it to the user as a suggestion and continue.

## File format

| Engine | Main path to check first |
| --- | --- |
| Godot 4 | glTF 2.0 (`.glb` or `.gltf`) |
| three.js | glTF 2.0 through `GLTFLoader` |
| Unity | FBX is the long-standing path; glTF needs an importer package |
| Unreal Engine 5 | FBX is the long-standing path; check what the project's importer setup accepts |

## Names the importer reads

Some importers treat parts of a name as an instruction. Two long-standing examples: Godot reads
suffixes such as `-col` and `-noimp` on node names, and Unreal reads the `UCX_` prefix on an FBX
mesh as a collision shape. An accidental match changes what is imported. Check the engine's
importer documentation for the full list before settling a naming scheme.

## Read-only inspection snippet

Use it only when the connected server has no summary tool for these values, or hand it to the user
to run in Blender's Python console. It changes nothing in the file. Select the objects first.

```python
import bpy

units = bpy.context.scene.unit_settings
report = {"unit_system": units.system, "unit_scale": units.scale_length, "objects": [], "images": []}
for obj in bpy.context.selected_objects:
    entry = {
        "name": obj.name,
        "scale": [round(v, 4) for v in obj.scale],
        "rotation_euler": [round(v, 4) for v in obj.rotation_euler],
        "location": [round(v, 4) for v in obj.location],
        "dimensions_m": [round(v, 4) for v in obj.dimensions],
        "materials": [slot.material.name if slot.material else None for slot in obj.material_slots],
    }
    if obj.type == "MESH":
        obj.data.calc_loop_triangles()
        entry["polygons"] = len(obj.data.polygons)
        entry["triangles"] = len(obj.data.loop_triangles)
    report["objects"].append(entry)
for image in bpy.data.images:
    report["images"].append({"name": image.name, "size": list(image.size), "colorspace": image.colorspace_settings.name})
```

Return or print `report` the way the connected server's tool description asks. Notes:

- `dimensions` is the bounding box with the object's scale included, in scene units.
- Counts come from the base mesh. Modifiers are not included, and an exporter may apply them.
- The property names were checked on 2026-12-28 against the Python API reference bundled with the
  official Blender Lab MCP server. The snippet itself was not run.
