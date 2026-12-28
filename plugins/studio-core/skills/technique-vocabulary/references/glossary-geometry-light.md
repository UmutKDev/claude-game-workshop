# Glossary: geometry, surface and light

Sixteen terms from the source document's first glossary group. Pick two or three rows for the
stated goal. Do not apply the table. The definition column is quoted from the source document's
glossary. The other columns come from the document's per-post notes; citations are post number and
timecode.

Read the limit column before promising a result. A term names a technique, not an outcome.

| Term | Definition (source document) | What the player notices | Limit or misreading |
| --- | --- | --- | --- |
| Blockout | A draft in which the main masses are placed with simple boxes. | Where things are and how big they are: colourless volumes set proportion and perspective, 02 (00:05.4). | It checks position only. Colour and material arrive in later steps, 02 (00:06.3 to 00:07.3). Fix road width and the follow camera here, before fog or particles. |
| Blender | A 3D working environment for modelling, materials, animation and image production. | The object's shape: boxes become a car with spoiler, glass, tail-light strip and twin exhaust, 01 (00:08.3). | It is a program, not a technique; the other steps name techniques. Post 04 shows no Blender session (00:07.7). When a model moves into the game, check scale, axis, pivot and material mapping separately. |
| Mesh (geometry) | An object's network of vertices, edges and faces. | The silhouette changes: adding a spoiler to the car box changes its form. | Shape and material are separate changes. In 03 (00:07.9) the silhouette changed with the material, so the difference cannot all be credited to the material. |
| Displacement | Moving the points of a mesh according to a height value. | The outline changes: facades rise in the city, 01 (00:05.8); a flat plain becomes a slope, 04 (00:05). | It moves surface points and needs enough surface detail. It does not describe where buildings, windows or signs go. If the slope affects driving, check the collision surface too. |
| Normal map | A texture that shows small relief by changing the surface direction in the light calculation. | Fine roughness in the asphalt, 01 (00:10.5); the pattern of tyre tracks in mud, 04 (00:13.1). | The relief is shading. No real hole is opened, and the wheel's interaction with the track can stay the same. Real depth and vehicle physics are separate problems. Look at the edge to tell them apart. |
| Texture | An image that carries information such as colour, roughness or direction on the surface. | Materials separate from each other: water, buildings and clothing take colour, 02 (00:07.3). | For a sourced texture, check its size and file format before using it and record its licence (post 13). |
| PBR | Physically Based Rendering. It computes approximately the response of materials to light using physical principles. | Body and wet road pick up the light around them, 01 (00:13.6); wet mud shines, 04 (00:15.6); metallic paint on the jet, 03 (00:07.9). | It is an approximation, and it brings no shadows: 01 says "but there is no shadow" at this step. |
| Metalness / roughness | The first is the degree to which the surface behaves like metal, the second how much the reflection will spread. | The character of the reflection: how wide it spreads on glass, paint and mud. | A wet road shining does not make it metal. Wetness can be shown with low roughness. When testing wetness, tune roughness on its own. |
| Shadow map | Computing which points are in shadow from the depth recorded from the light's angle. | The body's height above the ground is easier to read: darkness under and behind the vehicle, 01 (00:18.3), 04 (00:18.1). | The shadow's direction depends on the light. It is a different cue from contact darkening. For a floating car, check wheel contact before the shadow. |
| Ambient occlusion (AO) | Shows approximately the reduction in access to ambient light near other surfaces. | Objects sit on the ground: corners deepen, 01 (00:20.5); rock bases darken, 04 (00:20.6). | It is an approximation and shows only where surfaces come close to each other. It does not replace the directional shadow. |
| HDRI | High Dynamic Range Image. An image that carries a wide brightness range. | Environment light and reflections on the scene, when the image is panoramic, 13 (00:02.6). | The source says the panoramic form can supply environment light and reflections. It says nothing about other forms. Record source and licence per item (post 13). |
| Atmospheric scattering | The scattering of light in the air. | Sun and sky colour, and how distant haze looks: a warm sunset, 01 (00:24.3); fog on the summit while the road ahead keeps contrast, 04 (00:23.1). | One heading covers daylight in 01 and haze in 04. Say which one is wanted. Add it after the road reads, and check that the road edge and the target's silhouette survive. |
| Aerial perspective | A depth cue formed by distant surfaces losing contrast and colour saturation. | Depth: far facades fade and the road seems to run to the horizon while the near car stays sharp, 01 (00:26.5). | It is a depth cue. As with fog, check that the target's silhouette is not lost (test route, step 4). |
| Screen-space reflections (SSR) | Derives reflection from the colour and depth present in the frame. | Water carries the silhouettes of the bridge and the shore, 03 (00:26.7). | It has limited access to what is outside the frame, so the reflection of an object that leaves the view can go missing. |
| Bloom | The operation of spreading a halo of light around very bright pixels. | A bright core widens into a halo: the exhaust flame "catches fire", 01 (00:38). | The glow also mixes into the road's reflection. With glare added, check that the road edge and the target's silhouette are still visible. |
| Color grading | Adjusting the colour, tone and contrast of the finished image. | The mood of the same road, warmer or cooler: a warmer film look, 01 (00:40.3); stronger colour separation, 04 (00:33.8). | It works on the finished image, so it comes last. In 01 speed blur at the frame edges changed in the same step and also affects the result. Watch the tones left in the shadows. |

## Pairs that get confused

| Pair | How the source document tells them apart |
| --- | --- |
| Displacement and normal map | Displacement moves points and changes the outline. A normal map changes shading only. Look at the edge. |
| Metal and wet | The car body is metal and the road is wet. Both can shine. Compare how wide the reflection is on glass, paint and mud. |
| Shadow map and ambient occlusion | The shadow appears on the side where the light is blocked. Occlusion appears where surfaces approach each other. They give different cues. |
| Atmospheric scattering and aerial perspective | Scattering sets sun and sky colour and the look of haze. Aerial perspective is the depth cue from distant surfaces losing contrast and saturation. Post 01 adds them as two steps (00:24.3 and 00:26.5). |
| Shape and material | Separate them. A new silhouette and a new material in one step cannot be judged apart. |

## Order the posts use

- Post 02: boxes, models, coating, light, rain (00:05.4 to 00:08.9).
- Post 01 within this group: displacement, Blender, normal map, PBR, shadow map, ambient occlusion,
  atmospheric scattering, aerial perspective, then bloom and colour grading at the end.
- Post 04 follows the same order for the nine steps it shares with post 01. The timecodes for both
  are in `source-index.md`.

## Checks from the source document's test route

The step numbers are the document's own.

- Step 2, fix the frame: start position, light, camera distance and the random seed. Replay the
  same route after every change.
- Step 3, separate shape from material. Thin asphalt marks may need only a normal map. A slope
  that affects driving needs its collision surface checked.
- Step 4, check visibility. As shadow, fog, exhaust and glare are added, ask whether the road edge
  and the target's silhouette are being lost. Switch the effect off and compare with the same frame.
- Step 5, measure the cost on the target device at the same resolution and route, before and after.

Where these rows are applied in this marketplace: `render-pipeline:surface-detail` (displacement,
normal map, PBR), `render-pipeline:light-and-grounding` (shadow map, ambient occlusion, HDRI),
`render-pipeline:atmosphere-depth` (scattering, aerial perspective) and
`render-pipeline:finishing-pass` (bloom, colour grading).

For engine API detail: if the gamedev plugin is installed, load `gamedev:game-visuals`; in a
three.js project with the threejs-skills plugin installed, `threejs-skills:threejs-lighting`,
`threejs-skills:threejs-materials` or `threejs-skills:threejs-postprocessing`. If they are not
installed, name them to the user as suggestions and continue.
