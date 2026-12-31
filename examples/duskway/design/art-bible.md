# Art bible: Duskway

Owner: art-director · Version 2.0, 2026-12-31 · Scope: the finished game, stage 8 · Reads: design/finished-game.md, design/owner-answers.md
First build: [art-bible-first-build.md](art-bible-first-build.md).

Before you find, make, place or judge something visible, read the rules it touches. Answer with one of: **fits**; **does not
fit** (rule number, place, smallest repair); **the bible does not say** (propose one rule); **not looked at**.
When two rules disagree, the order is: what the runner must strike or steer round, the road, the region's mood, decoration.

## Readability first
| Rule | Must be readable | Against what | Carried by | Rank |
| --- | --- | --- | --- | --- |
| R1 must | [decided] An enemy that stands on the road: what to strike (owner-answers.md, 11) | paving, fog, lantern light | a darker body, a warm light on it, motion | 1 |
| R2 must | [decided] The bolt and the line an archer aims along (`BOLT`, `AIM` in src/stages/1-blockout.js) | paving | brightness, straight line | 1 |
| R3 must | [decided] An obstacle: what to steer round (owner-answers.md, 11) | paving | height, a clear outline, no motion | 2 |
| R4 must | [decided] The warden (assets/warden.glb) | road, enemies | the hat's outline, violet and magenta, a place low in the frame | 2 |
| R5 must | [decided] The road edge (finished-game.md, rule 4) | grass, leaves | a pale raised kerb without gaps | 3 |
| R6 should | [assumed] The gate and the arches | sky, fog | the only shapes that span the road | 4 |

## Style statement
- S1 must [decided] Chunky toy figures with big heads run through a low-poly autumn evening lit by lanterns (assets/, finished-game.md).
- S2 should [assumed] Warm, crooked, a little eerie: lantern light, leaning posts and stones, skulls with a friendly face.

## Value and light
- V1 must [decided] A standing enemy is darker than the paving under it, on most of its outline (owner-answers.md, 11). Pale stone is for steering.
- V2 should [assumed] Darkest to lightest: standing enemy, grass, road, kerb, flames and hit accent.
- V3 must [decided] The camera stands 7.8 m behind the warden and 6.3 m up, and aims 10 m ahead (src/shot.js). The key light is low, from behind the left shoulder (src/stages/2-light.js); its colour is the region's (src/visual/moods.js).
- V4 must [decided] Fog starts 18 to 26 m from the camera (src/visual/moods.js), inside the next four seconds of road: V1 holds there too.

## Palette
Colour is never the only cue: every role also differs by outline or by motion.

| Rule | Role | Colour, as set in the file | Used on |
| --- | --- | --- | --- |
| C1 must | [decided] Warden | violet hat, magenta cape (assets/warden.glb) | kept for the warden |
| C2 must | [decided] Hit | warm gold: sparks #fff3d0, flash #f0d49c, arc added as light (src/feel/values.js) | a blow only |
| C3 should | [assumed] Flame | orange, above the bloom threshold | lanterns, candles, eyes; never a surface |
| C4 should | [decided] Interface | #f4efe6 on #14121c (index.html) | text and plates |

## Shape and size
- F1 must [decided] As filled outlines: the warden is a wide hat over a small body, a husk a round skull, stalker and archer pointed hoods, the keeper horned and twice a husk's height (assets/).
- F2 must [decided] Height as drawn: warden 2.2 m with hat, husk 1.8, stalker 1.9, archer 2.0, keeper 3.6 with horns (assets/, `SCALE` in src/stages/4-characters.js).
- F3 must [decided] Facets are large and flat. A model with more or finer detail than the KayKit sets in assets/ does not fit.

## Surface and detail
- M1 must [decided] Rough, never metallic (`roughness`, `metalness` in the stage files). No mirror, no photo texture.
- M2 should [assumed] The paving stays calmer than what stands on it: stones and joints differ by less than an enemy's outline step.
- M3 should [assumed] Detail lives beside the road, not on it.

## Regions
| Rule | Region | Light, fog and drift (src/visual/moods.js) | How an enemy stays apart there |
| --- | --- | --- | --- |
| G1 should | [decided] The Ember Wood | late gold, plum fog, falling leaves | dark hoods on cobbles; husks: question 1 |
| G2 should | [decided] The Quiet Rows | blue hour, cold thick fog, wisps | dark hoods on pale slabs; husks: question 1 |
| G3 should | [decided] The Broken Court | red dusk, dusty fog, embers | dark hoods on pale slabs; husks: question 1 |

## Settings that decide the look
- P1 must [decided] Flat shading on stone; smooth texture filtering (src/stages/5-world.js, src/world/surfaces.js).
- P2 must [decided] No tone mapping. Bloom 0.42 above 0.85, one colour grade, a vignette of 30% (src/visual/finish.js).

## Order of visual layers
The ids are those of `?off=`. Each layer must keep R1 to R6.

| Stage | Layers | The player notices |
| --- | --- | --- |
| 1 | [decided] 1 | gray volumes |
| 2 | [decided] 2 sky, 3 key light and shadow, 4 contact patches | time of day; things stand on the ground |
| 3 | [decided] 5 colours, 6 textures | materials |
| 4 | [decided] warden, foes | who runs and who comes |
| 5 | [decided] ground, scenery | a place |
| 6 | [decided] 7 air, 8 sky and ridges, lanterns, 9 drift | mood by region |
| 7 | [decided] 10 arc, 11 flash, 12 sparks, 13 shake, dust, bones, hit-stop, sound | the hit |
| 8 | [decided] 14 bloom, 15 grade, 16 vignette | one evening over everything |

## Target and near misses
| Frame | Shows | Mark |
| --- | --- | --- |
| game-records/frames/art-target-quiet-rows.png, 2026-12-31, step 2295 | R1 and V1 kept | [assumed] the owner approved the look, not this frame |
| game-records/frames/art-near-miss-ember-wood.png, step 1019 | almost right, but V1: pale skulls on pale cobbles | [assumed] |

## Exceptions
- X1 [decided] An enemy struck this moment is one flat pale colour (layer 11, src/feel/values.js).
- X2 [assumed] A fallen or sleeping enemy may sink into the road: there is nothing to strike.

## References
| Reference | Taken from it | Not taken | Source, licence, read on |
| --- | --- | --- | --- |
| KayKit Adventurers, Skeletons, Halloween Bits | figures, props, their palette | more detail than theirs | [decided] game-records/asset-ledger.json: CC0-1.0 |

## Open questions
1. [open] How shall the husks keep V1 in all three regions? Darker bones or a dark cloth, calmer paving where they stand, or a stronger rim light.
2. [open] What colour does a thing to pick up have? The game has none yet, and orange already means flame and eyes.

## Next
The owner answers question 1; then `render-pipeline:technical-artist` changes that one thing.
