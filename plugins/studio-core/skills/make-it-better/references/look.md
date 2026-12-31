# Graphics, light, reflections, textures, models

Go down a table and mark every row whose "Missing when" is true. Begin with the first of them and go as far as the wish asks. The
orders are put together from several sources, named at the end of each part; no single one gives the whole order.

**These tables are for 3D with light.** In a 2D, pixel-art or deliberately flat game go by rows 1, 2 and 7 of the first one. Tone
mapping, shadows and fog are missing there on purpose, unless the style asks for them.

**Often the cause is elsewhere.** "Bad textures", "bad models" and "cheap graphics" are first of all a question of light: a
lighting artist and an art director say independently that good light saves a weak model and bad light ruins a good one. "No reflections" is first a
question of the surfaces.

**Look like this.** One still with the game's own camera where the player spends most of the time, one in the darkest and one in the
emptiest place. A grey copy of each: with `render-pipeline` installed `scripts/frame-values.mjs <still> --sheet <out.png>`. In the
project: how many lights, which cast shadows, what is behind the scene, which materials share the same values.

## The whole picture

| # | Step | The player sees | Missing when | Do | Goes on in |
| --- | --- | --- | --- | --- | --- |
| 1 | One idea of the look (art direction) | things that belong to one world | there are only plain shapes, or models from sources that do not match | name the place, three colours and one family of shapes; then change what breaks them | `studio-team:design-documents`, its page on choosing a look |
| 2 | Figure and ground apart (silhouette, value contrast) | the hero, the threat and the goal at once | in the grey copy one of the three cannot be found within a second | before the figure gets louder, make the ground behind it quieter, and darker behind a light figure or lighter behind a dark one | `render-pipeline:light-and-grounding` |
| 3 | Bright and dark handled well (linear colour, tone mapping) | highlights that glow and do not burn out | bright places are flat white or turn an odd colour; no tone mapping is set. Do this before lights are tuned, it changes all of them | set linear colour in the project settings and one tone mapping for the whole picture | the documentation of the installed version; for the switch the engine plugin's skill on layer switches, where it has that row |
| 4 | One main light with shadows (key light) | shape, depth, a time of day | everything is equally bright from all sides; things have no shadow and seem to float; many lights of the same strength. The cure for a flat scene is fewer lights | one strong light from the side that casts shadows, the others weak or off | `render-pipeline:light-and-grounding` |
| 5 | Sky, bounced light, air (ambient light, fog) | distance and one mood | the background is one flat colour, shadow sides are black or evenly grey, far things are as crisp as near ones | a sky, weak light in its colour, haze in the colour of the horizon | `render-pipeline:atmosphere-depth` |
| 6 | Surfaces | wood, stone and metal that differ | see "Textures" | see "Textures" | `render-pipeline:surface-detail` |
| 7 | Finish (colour grading, bloom) | one last bit of unity | only when 1 to 6 are there. It hides their faults and does not mend them | a small shift of colour, a glow on the few brightest things | `render-pipeline:finishing-pass` |

In a game that is already built, a change of colour or fog is a few numbers and shows at once. It may come early, when its switch
shows that it hides nothing.

Sources: [Scott Warren](https://80.lv/articles/scott-warren-building-light-for-games/) and
[eight developers on lighting](https://mcvuk.com/development-news/eight-expert-game-lighting-tips/) on light before models and on too many
lights; [Valve](https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf) on outlines and on [light fog behind dark enemies](https://www.l4d.com/blog/post.php?id=2129);
[Unity](https://unity.com/blog/engine-platform/spotlight-team-best-practices-making-believable-visuals-in-unity) on colour first. They
differ on when to light: in the grey rough version or after the models stand. Rough light early and the last light late serves both.

## Reflections

| # | Step | The player sees | Missing when |
| --- | --- | --- | --- |
| 1 | Surfaces that differ in smoothness (roughness) | wet, polished and dull things look different | nearly all materials have the same roughness. Then no reflection setting helps |
| 2 | Something to reflect (environment map, sky) | light and colour on metal and water | the scene has no sky or environment image; metal looks black or dull grey |
| 3 | The right place reflected (reflection probe, about one for each room) | a room in the metal, not the sky | indoors, shiny things show the sky |
| 4 | Near things in the floor (screen-space reflections) | the lamp in the wet street | 1 to 3 are there and moving things are missing. What is outside the picture cannot appear in it: that is the method, no fault |
| 5 | A true mirror (planar reflection, ray tracing) | the player in the lake | one place in the game needs it. It draws the scene again, or needs a strong graphics card: measure |

Say which of these the user will get when it is less than they will expect: "the floor shines, and you will not see yourself in it".

Read first which method the engine uses. Where it already traces reflections, as Lumen does in new Unreal projects, rows 3 to 5 change
nothing on the screen: go by rows 1 and 2 and the quality settings of that method. Unreal's quality level Low switches Lumen off (5.9),
and there rows 3 and 5 count again.

Goes on in `render-pipeline:surface-detail` for row 1, `render-pipeline:light-and-grounding` for row 2 and `render-pipeline:particles-and-water` for water.
Probes, mirrors, glass and wet ground: the page on reflection and water in the engine plugin's skill on layer switches. Sources: [Unreal on reflections](https://dev.epicgames.com/documentation/en-us/unreal-engine/reflections-environment-in-unreal-engine),
[Godot on probes](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/reflection_probes.html).

## Textures

| # | Step | The player sees | Missing when |
| --- | --- | --- | --- |
| 1 | Clean colour (base colour without light in it) | things that sit in the scene and are not pasted on | shadows are painted into the picture, or colours are nearly black: no lamp makes those bright |
| 2 | Wear in the shine (roughness map) | scratches and damp when the light moves | the surface has a colour picture and one single roughness value |
| 3 | The same sharpness everywhere (texel density) | no sharp crate beside a blurry wall | texture pixels for each metre differ by more than about double between neighbours |
| 4 | Calm large areas | the important thing stands out | small detail has the same strength everywhere |
| 5 | No wallpaper (decals, trim sheets, a few single pieces) | walls that do not repeat | the same mark can be found three times in one view |
| 6 | Higher resolution | more in a close view | only here. It mends none of the rows above |

New textures come from outside: `asset-pipeline:asset-sourcing`, one sample first, a yes before the download. Sources:
[Adobe](https://www.adobe.com/learn/substance-3d-designer/web/the-pbr-guide-part-2) on colour and roughness,
[CryEngine](https://www.cryengine.com/docs/static/engines/cryengine-5/categories/23756816/pages/25535458) on sharpness,
[Francois Hurtubise](https://80.lv/articles/using-tileable-textures-in-game-environments) on repetition.

## Models and characters

| # | Step | The player sees | Missing when | Goes on in |
| --- | --- | --- | --- | --- |
| 1 | Right size and direction | a door one can go through | the figure is not the height the level was built for; something lies on its side | `asset-pipeline:import-checklist` |
| 2 | An outline that says what it is | who that is, from the game's camera | as a black shape, two kinds cannot be told apart | `studio-team:design-documents` |
| 3 | One family | nobody looks borrowed | neighbours differ in detail, proportions or outline style | the same, its art bible |
| 4 | A skeleton and the basic clips | a body that can move | the model is one rigid piece | `animation.md` |
| 5 | More detail | a closer look rewarded | the camera ever gets that near |

Replacing, reworking and restyling are three different jobs. Offer the one that fits as a choice with its price: a ready-made
model is quick and not the user's own, a restyled one keeps what is there, a new one takes a person or a generator and time.
These rows are this plugin's own order.
