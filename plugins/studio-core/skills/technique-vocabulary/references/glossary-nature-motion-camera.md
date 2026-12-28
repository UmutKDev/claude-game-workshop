# Glossary: nature, motion and camera

Sixteen terms from the source document's second glossary group: generated terrain and vegetation,
water and clouds, particles, motion paths, lens looks and art styles. Pick two or three rows for
the stated goal. The definition column is quoted from the source document's glossary. The other
columns come from its per-post notes; citations are post number and timecode.

Most of these terms come from post 03, which shows no code and no run log. The post attributes each
result to a term. Treat that as the author's statement, not as proof of how it was built.

| Term | Definition (source document) | What the player notices | Limit or misreading |
| --- | --- | --- | --- |
| Procedural | Creating content with rules and parameters instead of placing every object one by one. | A large amount of varied content: a forest, a city. | One rule set does not serve everything: in 03 the forest and the city need different rules. Keep the random seed fixed so a scene can be produced again for comparison. |
| Procedural noise | A numeric field that varies in space in a controlled way. | Road, rock and plants form irregular clusters, 04 (00:10.7). | It is a field of numbers. It needs a rule that reads it, for example a mask that decides where grass thickens. |
| Ridged fractal terrain | Terrain generation that combines irregularities at different scales so that they form sharp ridges. | The canyon's silhouette: flat brown slopes break into sharp ridges, 03 (00:12). | It changes the outline. If the new shape affects movement, check the collision surface too (test route, step 3). |
| Procedural foliage | Distributing plants by rules such as slope, height or density. | Dense tree tops of different colour and height replace triangles, 03 (00:15.8). | The same method can mix tree species. Post 04 does not show the forest holding its frame rate: measure with the same route and tree count. |
| Procedural city | Deriving parts such as roads, buildings, floors and windows by rules. | Facades with floors and windows of different brightness, 03 (00:22.5). | The impression of interiors needs a separate visual technique. The frame cannot show that each window has its own 3D room behind it. |
| Instancing | Drawing the same geometry and material many times with different transform information. | Similar trees spread along both sides of the road: one tree becomes a forest, 04 (00:31.1). | It can reduce draw calls for similar trees; "can" is the source's word. Record draw calls and frame time before and after on the same route. Post 04 shows no measurement. |
| Particle system / simulation | Managing elements such as smoke, mud or sparks by initial direction, speed, lifetime and size. | Motion made visible: exhaust smoke spreads, 01 (00:32.6); mud thrown from the tyre shows acceleration, 04 (00:28.4); softer flame and smoke, 03 (00:18.7). | The mass matters, not the single particle. Lifetime and direction differ per effect: smoke spreads in air, mud leaves the tyre and returns to the ground. In 01 the flames still looked like toys until the bloom step. |
| Ocean wave spectrum | The distribution of waves of different direction, amplitude and frequency. | A still reflection breaks up into moving water, 03 (00:30.1). | Reflection decides what is seen; the waves decide how the surface changes. They are two techniques. The card's small line says "32 different waves on top of each other"; no coefficients are shown. |
| Ray marching | Advancing step by step along a ray and sampling the density in a volume. | A white cone around the jet's body, 03 (00:33.2; visible at 00:36.5). | The post attributes the cone to this method. A term on screen does not prove the code uses it. |
| Volumetric clouds | Clouds that have density in space. | The view closes gradually as the camera enters the layer: the jet partly disappears in thick cloud, 03 (00:37.6). | The cloud hides the route. Flight direction and the approaching obstacle must stay readable during the pass. |
| God rays | Distinct beams that appear when the light is partly blocked. | Beams from a bright opening add depth between the clouds, 03 (00:41.1). | The source gives no specific warning. Apply the general visibility check: effect off and on against the same frame. |
| Anamorphic lens | An optical arrangement in cinema that records the image by squeezing it horizontally. | Horizontal light streaks and black bars at top and bottom, 03 (00:44.7). | Here the look is imitated with horizontal light streaks. The source notes it can also be produced digitally. |
| Spline | A curve controlled by points. | A long body draws arches over the road: the dragon, 01 (00:29.8). | The curve is the path only. The motion is the position on that curve changing over time. |
| Skeletal animation / rigging | Rigging builds the control skeleton of the model. In animation the bones and joints move over time. | Figures move their limbs: the people at the roadside wave, 04 (00:25.8). | Rigging and animation are two steps. For generated or transferred motion, try the target skeleton and the export with a small example first; post 08's motion-transfer example does not show a fit to a game character's skeleton. |
| Sprite stacking | Creating an appearance of volume by drawing a series of two-dimensional slices on top of one another at different heights. | An impression of volume as the layers turn: the pixel house, 05 (00:38.4). | It is an impression of volume from flat slices. Test a small object from four directions to find the layer spacing. |
| Low poly / pixel art | In the first, form is built with a small number of polygons; in the second, drawing is done with a visible pixel grid. | A visible, deliberate style. | Both can be a deliberate style choice. Do not "fix" them toward realism unless the user asks. |

## Pairs that get confused

| Pair | How the source document tells them apart |
| --- | --- |
| Procedural foliage and instancing | Foliage rules decide where plants appear. Instancing draws many similar ones and can reduce draw calls. Post 04 uses noise for the rock and grass distribution and instancing for the forest (00:10.7 and 00:31.1). |
| Reflection and waves | In 03 the water first mirrors the scene (00:26.7), then the still reflection breaks into waves (00:30.1). Judge each in its own step. |
| Ray marching and volumetric clouds | Ray marching is the sampling method. Volumetric clouds are the thing the player flies through. |
| Smoke and thrown mud | Both are particle systems. Exhaust smoke spreads in the air; mud leaves the tyre and returns to the ground. Lifetime and direction differ. |
| Style and low quality | Low poly and pixel art can be chosen on purpose. Ask before "improving" them. |

## Checks the source document gives for this group

- Regenerate the scene with the same random seed and the same route. Record draw calls and frame
  time before and after the change (task table, posts 03 and 04).
- For a forest: same route and same tree count, so frame time and draw calls can be compared
  (starting-point table, 03 (00:15.8) and 04 (00:31.1)).
- For flight: rocks nearby for scale, haze far away, a cloud layer on the way through. Direction
  and the approaching obstacle stay readable inside the cloud (01 (00:26.5) and 03 (00:37.6)).
- Frame budgets of 16.7 ms at 60 FPS and 33.3 ms at 30 FPS are examples. The frame rate of a source
  video does not show how fast the game ran.

Where these rows are applied in this marketplace: `render-pipeline:procedural-worlds` (noise,
terrain, foliage, city, instancing), `render-pipeline:particles-and-water`,
`render-pipeline:atmosphere-depth` (clouds, god rays), `render-pipeline:sprite-stacking`, and
`perf-budget:draw-calls-and-instancing` with `perf-budget:benchmark-route` for the numbers.

For engine detail: if the gamedev plugin is installed, load `gamedev:procedural-gen` for seeded
generation or `gamedev:performance-optimization` for the measurement loop; in a three.js project
with the threejs-skills plugin installed, `threejs-skills:threejs-geometry` covers instancing and
`threejs-skills:threejs-performance` covers draw calls. If they are not installed, name them to the
user as suggestions and continue.
