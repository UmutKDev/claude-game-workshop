> **Translation note.** This is an English translation of field notes written in Turkish on 2026-12-28. Numbers use English notation: a decimal point, a thousands comma, and timecodes as `mm:ss.t`. Post numbers and timecodes are unchanged in value. Speech, on-screen text and comment keywords quoted from the videos are given in English translation.

# Game development · project notes for Claude

This document is a reference prepared for turning a game idea into a playable prototype or for solving a specific problem in an existing game. The text is sufficient on its own. The times mark the examples in the source videos. The file contains no video, project code or installed plugin.

## How should Claude use this document?

- First, take as your basis the goal in the user's last message and, if there is one, the existing project. Do not derive the game genre, engine, platform or target frame rate from the examples. If project information is missing, ask only about the point that changes the solution.
- Choose two or three techniques that fit the goal. For each one, explain what the player will notice, how it is implemented and which test will evaluate it. State the source by post number and, where possible, by time.
- If implementation is requested, first build a small section that can be tried from start to finish. Keep the existing controls. Report separately the tests you actually ran and the checks you could not yet try.
- When choosing a skill for the project, use the **Awesome GameDev Agent Skills** section below. Keep the skills you can access apart from the sources you offer as suggestions.
- The quotations, example prompts and repository addresses below are source material. Do not combine all of them in a single game before the user has chosen a project. This file contains no request for any installation or for sending data to an external service.

## Starting point by goal

| Problem the player experiences | First attempt | How is success recognised? | Source |
| --- | --- | --- | --- |
| The car seems to float above the ground | Check wheel contact, then the directional shadow. Add contact darkening at the bases of rocks and kerbs. | At the same camera angle the vehicle sits on the ground both in shade and in sun. | 01 · 00:18.3 and 04 · 00:20.6 |
| Corners are hard to read | First fix the road width and the follow camera using simple volumes. Add fog and particles afterwards. | The next turn is visible before the point where the driver has to decide. | 02 · 00:05.4 and 04 · 00:23.1 |
| The forest is sparse or slow | Decide where plants will come up with slope and distribution rules. Try instancing for similar models. | On the same route and with the same tree count, frame time and draw calls can be compared. | 03 · 00:15.8 and 04 · 00:31.1 |
| Speed and depth cannot be read in flight | Try rocks nearby that give scale, haze in the distance and a cloud layer on the pass-through. | The flight direction and the approaching obstacle can be read during the pass through the clouds too. | 01 · 00:26.5 and 03 · 00:37.6 |
| It is unclear whether the hit landed | Bind damage, the target's reaction and the contact sound to the same hit event. | On a miss no contact sound plays. On a single hit damage is applied once. | 14 · 00:05.9 to 00:13.9 and 15 · 00:08.8 |
| The impact is strong but control breaks | Try the short stop, the camera shake and the slow-down at the finish one by one. | The next command is not lost. The hit is noticeable with the shake turned off too. | 14 · 00:19 to 00:30.9 and 15 · 00:21.9 |
| A model, texture or sound is missing | Choose the required file type and the licence. First try one sample in the existing engine. | Scale, orientation, sound level and terms of use are put on record. | 13 and 16 |

## Implementation examples

The plans below were prepared for this report. Information taken from the videos is given separately in the later sections.

### A short test route for driving and flight

1. **Set up the control.** For the car, try the accelerate, brake, steer and reset actions. In flight, try heading, altitude, camera and returning to the route. A single piece of track is enough to begin with.
2. **Fix the framing.** Record the start position, the light, the camera distance and the starting value of the random distribution. Replay the same route after every change.
3. **Separate shape from material.** If the slope will affect driving, check the collision surface as well. For a fine mark on the asphalt a normal map may be enough. When testing wetness, adjust the roughness of the surface separately.
4. **Check visibility.** As shadow, fog, exhaust and glow are added, do the edge of the road and the silhouette of the target disappear? Turn the effect off and compare with the same frame.
5. **Measure the cost.** On the target device, with the same resolution and route, record the frame times before and after. For example, if 60 FPS is the target there are about 16.7 ms per frame, and 33.3 ms for 30 FPS. These are example budgets. The frame rate of the source video does not show the speed at which the game runs.

### Hit test for melee combat

| Event | Expected state in the game | Test |
| --- | --- | --- |
| The swing starts | The weapon trail and the sound of cutting the air may play. | With no target present, no hit sound and no damage should occur. |
| A valid contact happens | For the same attack and target the damage rule is run once. The contact sound, the reaction pose and the spark use the same contact information. | Check that a single hit is not counted again while the sword is inside the target for several frames. |
| The target goes back | The reaction animation and the physical push are tuned separately. | Next to a wall, try that the target does not pass through the surface. |
| The short stop ends | The motion continues. How the next input will be handled is decided beforehand. | Compare the 0, 30 and 60 ms samples on the same attack. 60 ms is only a value that appears in the prompt in post 14. |
| The finishing blow | The slow-down and the fracture come into play only on the chosen end condition. | Compare a normal hit, the final hit and the time scale after a restart. |

**An example decision for sound.** To test the effect of the hard metal sound in post 14, listen to the same animation first with the basic accent alone, then with the short metallic layer. Keep the output levels close. In one trial follow only the sound and in the other only the screen, and see whether the sound coincides with the contact. Because the narrator's "THUD" emphasis in post 15 is also mixed into the recording, do not carry the loudness of the source recording straight into the game.

## Choosing an engine and tools

| Need | Related source | Before deciding |
| --- | --- | --- |
| Choosing the development skill that suits the project | [Awesome GameDev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) · Additional source | Determine the engine, the version and the goal. Choose the relevant skill and the verification step from the table below. |
| A 3D scene in the browser | [Three.js Skills](https://github.com/CloudAI-X/threejs-skills) · 03, 08 and 11 | The example in post 03 uses Three.js. Check the installed Three.js version. Evaluate the skill package and the library separately. |
| Working with the Godot editor | [Godot MCP](https://github.com/Coding-Solo/godot-mcp) · 16 | Determine the project's Godot version, the editor and the operations that can be called. |
| Working with the Unreal Engine editor | [UnrealClaude](https://github.com/Natfii/UnrealClaude) · 16 | The card says 5.7. Verify support for the engine version in the project separately. |
| Models, textures and environment light | [Poly Haven](https://polyhaven.com) · 13 | Look at scale, polygon density, texture size and file format. |
| Sound effects and ambience | [Freesound](https://freesound.org) · 13 | Keep the licence, the creator and the attribution requirement of every recording. |
| 2D, 3D and interface packs | [itch.io](https://itch.io/game-assets) · 13 | Check the redistribution and commercial use terms in the pack description. |
| Character motion | [MotionBricks](https://github.com/NVlabs/MotionBricks) · 16 | Try the target skeleton, export and hardware compatibility with a small sample. |
| Music generation | [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5) · 16 | The duration and hardware claims are in the source check section. Music and in-game effects are separate needs. |
| Organising development roles | [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) · 16 | Of the roles in the template, consider only those the real task needs. |

### Choosing a task with Awesome GameDev Agent Skills

[gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) is an independent source added to this guide afterwards. The [skill catalogue](https://github.com/gamedev-skills/awesome-gamedev-agent-skills#catalog) listed 82 skills for 12 game engines and libraries at the time of review. Of these, 51 concern engines and web tools, 16 shared development topics, 9 game genres and 6 workflows. A [router](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/router/SKILL.md) is provided separately.

**In Claude chat** use this table to decide. If you cannot access the links, take the tests below as your basis. Uploading the Markdown file does not install the skills. **In Claude Code**, if the plugin is already installed, `/gamedev:router` can choose the relevant skill. For full game development work `/gamedev:game-loop` can be used. The available commands depend on the installation method. [Installation options](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/docs/INSTALLATION.md)

**First determine the scope of the work.**

- **From an idea to a playable game.** With [`game-loop`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/workflows/game-loop/SKILL.md) create the first playable version, play it, fix the most important problem and try again. If you are working on an existing game, keep its engine and version.
- **Testing a single idea.** With [`prototype-fast`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/workflows/prototype-fast/SKILL.md) set up a small trial that answers a single question. For example, compare two camera distances on the same corner. Does the player notice the turn earlier?
- **Fixing an existing bug.** Reproduce the problem, start with the first skill in the relevant row and try again under the same conditions. Move to the second skill only if a separate need arises.

The links in the table go to the relevant instructions in the repository. The tests were prepared according to the scenes in this report.

| Task and source | Related skills | How do you check the result? |
| --- | --- | --- |
| 01 and 04 · The corner cannot be seen while driving | [`camera-systems`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/camera-systems/SKILL.md) and [`level-design`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/level-design/SKILL.md) | At the same speed, first change the camera follow distance. If it still cannot be seen, try the roadside object that blocks the view separately. |
| 03 · The Three.js flight scene is too dark | [`threejs-scene-setup`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/web-engines/threejs-scene-setup/SKILL.md) and [`threejs-materials-lighting`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/web-engines/threejs-materials-lighting/SKILL.md) | With the direction and the camera fixed, change the light first, then the material. Check the jet's silhouette and the approaching rock in the same frame. |
| 03 and 04 · The forest increases frame time | [`performance-optimization`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/performance-optimization/SKILL.md) and [`procedural-gen`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/procedural-gen/SKILL.md) | Generate the scene again with the same random seed and route. Record draw calls and frame time before and after the change. |
| 02 and 13 · Model and environment do not match | [`create-game-assets`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/create-game-assets/SKILL.md) and [`game-visuals`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/game-visuals/SKILL.md) | Examine the scale and the texture of the model at the same position. Keep the camera and the model fixed while changing the lighting. |
| 14 and 15 · The sword contact is weak | [`game-feel`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/game-feel/SKILL.md) and [`audio-design`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/audio-design/SKILL.md) | First add the hit sound alone, then the short stop. On a miss neither of them should trigger. |
| 15 · The command after the contact is lost | [`input-systems`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/input-systems/SKILL.md) and [`physics-tuning`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/physics-tuning/SKILL.md) | Give the same input just before, during and after the stop. Observe how many times the command is processed. |
| 03 · Restarting in the web version | [`web-game-playtest`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/web-engines/web-game-playtest/SKILL.md) | If there is a playable version, start it with real key or touch input, fail and start again. Check the score, the control state and the browser errors. |

**The effect of the engine choice.** If damage is written twice in the same attack, examine the collision events with [`godot-physics`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/godot/godot-physics/SKILL.md) in Godot and with [`unity-physics`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/unity/unity-physics/SKILL.md) in Unity. If the damage is correct and only the spark comes out in the wrong place, inspect the contact point and the direction of the effect with [`unreal-niagara`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/unreal/unreal-niagara/SKILL.md) in Unreal. These are three different project examples.

**Watch for version mismatch.** The UnrealClaude card in post 16 shows Unreal Engine 5.7, and the Three.js Skills image in post 08 shows r186. The additional repository's [version guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/docs/VERSION-SUPPORT.md) gives the values 5.9 and r188 respectively for new projects. Verify the current version from `*.uproject` in Unreal, and from `package.json` and the dependency lock file in Three.js. This difference alone does not make a case for a version upgrade.

### Methods from the other posts that can be carried over to a game

- **05 · 00:38.4 — Sprite stacking.** As the horizontal layers of the pixel house rotate, they give an impression of volume. In an isometric game it can be used to try out layer spacings by examining a small object from four directions.
- **06 · 00:34 and 00:42.5 — Blender.** The first part explains modelling, light and camera knowledge. The second part shows editor control through MCP. When moving the model into the game, check scale, axis, pivot and material mapping separately.
- **08 · Image 10 and 11 · Card 12 — Three.js Skills.** Both images show the same repository. Do not count them as two different tools. The neighbouring MotionClone example in post 08 is offered for transferring a motion pattern from a reference video. Direct fitting to a game character's skeleton is not shown.

## Three example tasks that can be given to Claude

These are options written for the report. The example that relates to the user's request can be adapted.

### For an existing game

> Examine the engine and the core game loop of my existing project. Pick the single most obvious problem the player may experience. Explain the reason for your choice with two timecodes from this file. Apply the smallest fix and compare the same scene before and after. Write down the files you changed, the test result and the points you could not measure.

### For skill selection and verification

> In my project the sword sometimes deals damage twice in a single swing. First determine the current engine and version. From the Awesome GameDev Agent Skills catalogue choose a single starting skill suited to this bug and explain why. Let the target stay in the contact area for several frames. I expect one damage event on a single swing, two on two separate swings and zero on a miss. Keep the existing effects. If you have no access to the project files or the test environment, state which information is missing and give a workable test plan.

### For a new prototype

> Reduce the game idea I give you to a small prototype that contains a single player action, one goal, one fail condition and a quick retry. First get the controls and the camera working. Then add two suitable techniques from this file one at a time. State what each stage contributes for the player and how it can be tried.

---

## Scope of the sources

The seven videos that focus directly on games and the Galata example (02), which explains setting up a 3D environment, are together in this section. From 05, 06, 08 and 11 only the game-related techniques were summarised above.

| No. | Post | Source | Date · UTC | Length or count |
| --- | --- | --- | --- | --- |
| 01 | City race and the dragon | [@emreileai](https://www.instagram.com/p/DhcWLCdoCTw/) | 27.12.2026 | 49.32 s |
| 02 | Building the scene in order at Galata | [@okan.trzglu](https://www.instagram.com/p/DhdlV7tx80u/) | 27.12.2026 | 15.62 s |
| 03 | Five environments the fighter jet flies through | [@fit_yazilim](https://www.instagram.com/p/DhcmV-0gQXM/) | 27.12.2026 | 59.67 s |
| 04 | An off-road vehicle on the Kackar road | [@ridvancoskun.ai](https://www.instagram.com/p/Dhb_W9qKVNJ/) | 27.12.2026 | 43.53 s |
| 13 | Finding models, sounds and game assets | [@cureshotdev](https://www.instagram.com/p/DhK3vIAxFF-/) | 20.12.2026 | 31.62 s |
| 14 | Telling the sword blow through sound | [@schole444](https://www.instagram.com/p/Dhc0IZhx6gZ/) | 27.12.2026 | 40.12 s |
| 15 | Six steps in a samurai fight | [@ridvancoskun.ai](https://www.instagram.com/p/DhdWo4BgWAg/) | 27.12.2026 | 38.64 s |
| 16 | Game engines, music and agents | [@ugur.isiklii](https://www.instagram.com/p/Dhav3CxBp8r/) | 26.12.2026 | 57.34 s |

**Sources of the additional techniques**

| No. | Post | Source | Date · UTC | Length or count |
| --- | --- | --- | --- | --- |
| 05 | Five tools from poster to pixel art | [@tacogelistiriyor](https://www.instagram.com/p/DhVem6bKP6M/) | 24.12.2026 | 50.30 s |
| 06 | 3D production with a whale and a lighthouse | [@ibotoai](https://www.instagram.com/p/DhVgxHCw93X/) | 24.12.2026 | 54.51 s |
| 08 | 10 repositories for video editing with Claude | [@kaanandcode](https://www.instagram.com/p/Dg7x5dTgnEa/) | 14.12.2026 | 12 JPG |
| 11 | 15 video tools in a single image | [@ramofflow](https://www.instagram.com/p/DgSyrkYt87R/) | 28.11.2026 | 1 JPG |

**Reading note.** The 92 timecodes show the approximate start of the topic in minutes and seconds. The spoken words were edited for readability. Some of the technical names were moved to the topic column. Social media calls addressed to the viewer were summarised. The scene comments rest on the observations in the archive, and the audio measurements on local recordings. A technique name appearing on screen does not prove that the technique is used in the source code.

## Same technique, two separate roads

Post 01 covers the yellow car in the city, post 04 the off-road vehicle in Kackar. Both videos have 12 steps. You can compare the nine shared steps with their timecodes in the table.

| Shared heading | 01 · City | 04 · Mountain | Where can you see the difference? |
| --- | --- | --- | --- |
| Displacement | `00:05.8` | `00:05` | In the city heights are added, on the mountain slope. Watch the region where the outlines change. |
| Blender | `00:08.3` | `00:07.7` | Two boxes turn into different vehicle shapes. Here a piece of software is named, whereas in the other steps it is mostly a technique name. |
| Normal map | `00:10.5` | `00:13.1` | The fine roughness in the asphalt and the track in the mud are under the same heading. Look at the edge to tell a real hollow from surface shading. |
| PBR | `00:13.6` | `00:15.6` | The bodywork is metal, the road is wet. Both can shine. Compare the width of the reflection on glass, paint and mud. |
| Shadow map | `00:18.3` | `00:18.1` | Look under and beside both vehicles. A shadow appears in the direction where the light is cut off. |
| Ambient occlusion | `00:20.5` | `00:20.6` | In the city the narrow corners darken, on the mountain the bases of the rocks. The effect is seen where surfaces come close to one another. |
| Atmospheric scattering | `00:24.3` | `00:23.1` | In the first, daylight is emphasised; in the second, haze. Follow the colour change on distant objects. |
| Particle system | `00:32.6` | `00:28.4` | Exhaust smoke spreads in the air; mud breaks away from the wheel and returns to the ground. The lifetime and direction of the particles differ. |
| Color grading | `00:40.3` | `00:33.8` | The city gains a warm film look, the mountain road a more distinct colour separation. Watch the tones that remain in the shadows. |

> **The three remaining steps of each**
>
> Post 01 has atmospheric perspective for the sense of distance, movement along a curve for the dragon and glow for the exhaust. In post 04 noise is used for the distribution of rock and grass, skeletal animation for human movement and instancing of the same tree for the forest.

## When does the impact sound come forward?

The first two seconds of video number 14 let you hear the finished effect. Then the sound is pulled back. With the "Impact Sound" heading at 00:11.3 the metallic hit comes back distinctly.

| 14 · Time | Scene | All¹ | High band¹ | High-band accent² |
| --- | --- | --- | --- | --- |
| 02 to 05.8 | Plain trial | -21.4 | -56.7 | 02.55 |
| 06 to 11.25 | Reaction and knockback | -16.0 | -49.6 | 08.70 |
| 11.4 to 16.3 | Impact sound and trail | -14.6 | -28.6 | 14.75 |
| 16.5 to 21.5 | Sparks and stop | -13.8 | -28.0 | 20.55 |
| 21.6 to 26.7 | Blur and glow | -11.9 | -25.2 | 25.15 |
| 27 to 30.8 | Slow motion | -11.4 | -25.4 | 28.05 |
| 31 to 34.7 | Fracture | -10.6 | -22.9 | 32.10 |
| 35 to 37.4 | Final repeat | -9.5 | -21.1 | 35.95 |

¹ Interval averages in dBFS RMS. The high band was computed with a third-order Butterworth filter that separates out what is above 1.8 kHz. ² The start, in seconds, of the loudest 50 ms high-band window within the interval. The values are not the exact frame time of the contact.

### The first two stages and the next two stages

Going from the 06 to 11.25 s interval to the 11.4 to 16.3 s interval, the total energy level rises by 1.4 dB and the high band by 21 dB. This difference explains why the hard, metallic crack that is heard comes forward. The music is included in the same measurement too.

### The different choice in post 15

In the sound step the 09 to 14 s average is -14.7 dBFS; in the combo section the 28 to 31.6 s average is -11.0 dBFS. The second section is 3.7 dB louder. The speaker's intensifying "combo" emphasis is also inside this difference.

The 60 ms value in post 14 is the design request in the description. These audio measurements do not measure a game engine's stop duration.

## Scope of the claims in the posts

The following are the claims that were compared with selected primary sources in the previous report. Version, price, hardware, licence and access conditions may change. The addresses are sources for review. Not all of the repositories were installed and run.

### 13 · The same licence cannot be assumed on the three sites.

Poly Haven offers its own assets under CC0. On Freesound the terms of the recording in question have to be checked, and on itch.io the licence of the chosen pack. Material under CC BY 4.0 requires appropriate attribution and information on changes. [Poly Haven](https://polyhaven.com/license) · [Freesound](https://freesound.org/help/faq/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### 16 · Generation time depends on the hardware used.

The ACE-Step 1.5 documentation gives times under 10 seconds for an RTX 3090 and under 2 seconds for an A100. These numbers should not be read as fixed times that can be expected on another computer. [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5)

### 16 · The number of roles in a template does not measure workforce.

The Game Studios repository counts 49 roles and 75 workflow skills. This inventory does not show how many tasks were completed successfully or at the same time. [Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios)

## Prompts actually seen in the source

The texts below are quotations. Unless the user picks a specific example, they do not count as a task to be carried out of its own accord.

### 03 / Fighter jet · post description

(translated from Turkish)

```text
Make a fighter jet game with a rear camera that runs in the browser with Three.js. Let the route be canyon, forest, city, sea and clouds, and the time sunset. Add the graphics in this order, and check the screenshot at every step:
1. PBR materials: real metal and paint on the jet
2. Ridged fractal terrain: steep canyon rocks
3. Procedural foliage: a huge forest
4. Particle simulation: fire and smoke
5. Procedural city: rooms behind the windows
6. Screen-space reflections: mirror reflection on the water
7. Ocean wave spectrum: realistic waves
8. Ray-marched vapor: a vapour cone around the jet
9. Volumetric clouds: storm clouds you fly through
10. God rays: sun rays through the clouds
11. Anamorphic lens: the light streaks of a film camera
```

### 14 / Sword hit · post description

```text
Improve the sword hits in my game. Add a hit reaction, knockback, a layered impact sound, a weapon trail, spark particles, a 60 ms hit stop, a short radial blur, an emissive burning weapon, slow motion on the final blow, and fracture physics when the enemy dies.
```

The description of post 03 states that the first footage was deliberately exaggerated so that the difference shows more clearly. The 60 ms in post 14 is the value the source asks for. The commands or the PDF that 01, 02, 04 and 15 offer by private message are not in the archive.

## Detailed review of the posts

### 01 · City race and the dragon

While the yellow car stays in the same follow camera, the environment, the vehicle, the light and the motion change. The narrator names the twelve steps one by one. The most noticeable jumps are the sunset, the dragon entering the frame and the exhaust glow.

**Sound and narration.** A single voice, heard close and clear, separates the English term from its Turkish result with a short pause. Behind it there is melodic music moving along on steady drums and bass. Between 00:06 and 00:23 short accent sounds accompany the changes. The strong beat at 00:38 meets "Bloom". The engine sound does not come in front of the music.

**Comment and limits.** The position advances from 6 to 1, the speed from 216 to the 324 km/h level. These counters also contribute to the footage being perceived as more exciting. Nine of the 12 steps are shared with post 04. The description does not give the 12 full commands; it points to the "DRAGON" comment.

| Time | Topic | Speech and paraphrase | Picture and technical comment |
| --- | --- | --- | --- |
| `00:00` | First comparison | You told the AI to make this, and this came out. | First the wet street with a dragon, then single-colour geometry. A vertical line shows the difference in the same framing. |
| `00:02.7` | The question changes | Stop saying "make it realistic". Write these 12 terms. | The struck-through general phrase gives way to operations shown one by one. |
| `00:05.8` | 01 · Displacement | The dead-flat ground became a city. | Facades rise around the street. The technique moves surface points. On its own it does not describe the placement of buildings, windows and signs. |
| `00:08.3` | 02 · Blender | The boxes turned into a car. | The spoiler, the glass, the tail-light strip and the twin exhaust can be made out. Blender is the 3D software in which these objects can be produced. |
| `00:10.5` | 03 · Normal Map | The asphalt is now like real asphalt. | The fine roughness on the road scatters the light in different directions. The visible relief does not show that a real pit was opened. |
| `00:13.6` | 04 · PBR | Now the metal looks like a real metal. But there is no shadow. | The bodywork and the wet road gather the light of the surroundings. The metallic value and the roughness determine the character of the reflection. |
| `00:18.3` | 05 · Shadow Map | The shadows have come too. | The places where the vehicle and the buildings cut off the light darken. A depth comparison is made from the light's point of view. |
| `00:20.5` | 06 · Ambient Occlusion | Depth has come to the corners. The sky is next. | The bases of surfaces that come close to one another darken. Contact darkening and the directional shadow give different cues. |
| `00:24.3` | 07 · Atmospheric Scattering | The sun came out. | At about 00:25 an orange sunset is seen on the left and blue sky on the right. The scattering of light in the air supports the warm tone. |
| `00:26.5` | 08 · Aerial Perspective | The city is now endless. | The distant facades fade and the sense that the road stretches to the horizon grows. The near vehicle stays sharp. |
| `00:29.8` | 09 · Spline animation | And the dragon came. | The long body draws arches one after another over the road. A spline is a smooth curve that the motion can follow. |
| `00:32.6` | 10 · Particle System | Dust and smoke everywhere. Only one is left ahead, but the flames look like toys. | The small particles in the air and the orange shapes coming out of the exhaust can be told apart. The purple rival stays on the right. |
| `00:38` | 11 · Bloom | Now it has caught fire. | The white core of the exhaust widens with a yellow halo. The light also mixes into the reflection on the road. |
| `00:40.3` | 12 · Color Grading | There is your film. | The sunset is more orange, the shadows darker. The speed blur at the edges of the frame also affects the result. |
| `00:42.1` | Closing | A closing with first place and the dragon. The 12 prompts are promised by private message. | The first-place indicator, the dragon and the two exhaust flames stay together. The final text promises 12 prompts. |

### 02 · Building the scene in order at Galata

The positions of the people casting fishing lines, the buckets and the cat are kept fixed. We can watch the difference across the five stages from the same viewpoint. This is the shortest narration in the files.

**Sound and narration.** The voice comes in almost together with the first frame. The up-tempo instrumental music in the background is heard between words that are short and read as if counting. The "texturing", "light" and "rain" accents coincide with the orange headings. In the last stage an independent rain recording cannot be clearly made out.

**Comment and limits.** The description adds not moving on to the next stage until you are happy with each stage. Blender is on the label, Claude is in the audio. The PDF file shown is not in this archive. The method that can be learned is to keep the framing and evaluate a single variable each time.

| Time | Topic | Speech and paraphrase | Picture and technical comment |
| --- | --- | --- | --- |
| `00:00` | Two halves | Claude made all of it. | In the left half a block fisherman, on the right a wet bridge and a tower. The orange line in the middle is the boundary of the comparison. |
| `00:01` | First attempt | But if you write a single sentence you get a bad result like this. | Box heads, flat colours, a blue railing, a bucket and an orange cat. The figure at the bottom covers its face. |
| `00:03.4` | Method | The right way is to have the scene built in order. | Vertical strips bring several production stages of the same scene side by side. |
| `00:05.4` | 01 · Boxes | First the boxes. | Colourless basic volumes establish proportion and perspective. This rough layout is called a blockout. |
| `00:06.3` | 02 · Models | Then the models. | The figures, the fishing rod and the patterned railing take shape. Colour is still limited. |
| `00:07.3` | 03 · Texturing | Texturing. | The water, the shore buildings and the clothes take on colour. The materials separate from one another. |
| `00:08` | 04 · Light | Light. | The sky and the tower turn to evening tones. The lights on the shore become visible. |
| `00:08.9` | 05 · Rain | Rain last of all. | Puddles on the ground and lengthening reflections are distinct. The cue that tells of the rain best is the wet walkway. |
| `00:10` | Check | Ask for one thing at each step. | A figure pointing upwards with both hands accompanies the large orange "ONE THING" text. |
| `00:11.5` | Closing | A PDF is offered with the word "GALATA". | A figure with a megaphone, "GALATA Scene" on a phone and a comment field filling up are seen. |

### 03 · Five environments the fighter jet flies through

The jet, flying through canyon, forest, city, sea and clouds, shows 11 separate graphics concepts. The command in the description also specifies the Three.js, browser, rear camera and sunset conditions.

**Sound and narration.** A single narrator begins with the English term and links the result with a Turkish verb. Underneath there are a soft rhythm and melodic accompaniment, and short digital touches at the card entrances. A change of term is heard around 00:16, 00:30 and 00:41. The jet, gunfire and explosion sounds in the picture are not dominant in the way an independent game recording would be.

**Comment and limits.** The description says that the first version was deliberately exaggerated to strengthen the comparison. So this footage does not measure a typical first output. The "Claude Opus 5.6" label on screen and the Three.js in the description are information given by the creator. There is no code or run log.

| Time | Topic | Speech and paraphrase | Picture and technical comment |
| --- | --- | --- | --- |
| `00:00` | Opening | I asked the AI to make a fighter jet game. Something like this came out. | A pixel-look river, a geometric jet, triangle trees and a cube-shaped explosion are shown. |
| `00:04.4` | 11 terms | Then I tried 11 technical terms to make it look more realistic. | A black card, a yellow order marker and an 11-part progress bar organise the sections that follow. |
| `00:07.9` | 01 · PBR materials | First I added PBR materials for a detailed jet model. | Metallic paint and a tail marked "KAAN" appear. Because the silhouette changes too, the whole of the difference cannot be attributed to the material. |
| `00:12` | 02 · Ridged fractal terrain | I turned the canyons into realistic terrain. | The flat brown slopes break up into sharp ridges. Surface detail superimposed at several scales gives a rocky impression. |
| `00:15.8` | 03 · Procedural foliage | I created a huge forest. | Dense treetops of different colours and heights take the place of the triangles. The plants are distributed by rules. |
| `00:18.7` | 04 · Particle simulation | I added realistic fire and smoke effects. | The block explosion turns into a softer cloud of flame and smoke. The glowing exhaust is in the frame too. |
| `00:22.5` | 05 · Procedural city | I placed rooms behind the windows of the buildings. | The facades have floors and windows of different brightness. It cannot be told from the frame that there is a separate 3D room behind every window. |
| `00:26.7` | 06 · Screen-space reflections | I made the water reflect like a mirror. | The water carries the silhouettes of the bridge and the shore. Computation in screen space has limited access to information outside the frame. |
| `00:30.1` | 07 · Ocean wave spectrum | I added realistic waves to the sea. | The calm reflection breaks up. The small line on the card says "32 different waves on top of one another". The coefficients are not shown. |
| `00:33.2` | 08 · Ray-marched vapor | I created a cone-shaped vapour trail around the jet. | At 00:36.5 a white cone appears around the fuselage. Ray marching is a method of sampling density along a ray. |
| `00:37.6` | 09 · Volumetric clouds | I created a storm you can fly through. | A thick cloud layer in which the jet partly disappears takes the place of the cube clouds. |
| `00:41.1` | 10 · God rays | I added the sun rays filtering through the clouds. | Beams reaching down from the bright opening increase the depth between the clouds. |
| `00:44.7` | 11 · Anamorphic lens | Finally I gave the scene a film look. | Horizontal light streaks and black top and bottom bars come in. This look can also be produced digitally. |
| `00:48.6` | Comparison again | The same game became something completely different with just 11 technical terms. | It returns briefly to the first canyon. In the next pass water, rock and light are together. |
| `00:52.5` | Closing | The narrator asks for the example to be shared and the account to be followed. | As the jet descends over the river, bright trails and the account's follow card are seen. |

### 04 · An off-road vehicle on the Kackar road

The hill climb with the orange off-road vehicle is divided into 12 stages that range from the shape of the terrain to the movements of the spectators. The distance, slope and speed counters on the left give the footage the look of a game interface.

**Sound and narration.** Under the strong, emphatic narration there is up-tempo music. On new headings a short electronic sound that resembles a water drop repeats. Between 00:10 and 00:20 it fills the gap between the term and the Turkish result. In the closing the vocal layer of the music becomes more distinct.

**Comment and limits.** It uses the same "make it realistic" opening as post 01 and nine of the same headings. Here natural distribution, skeleton and replication come forward in place of city depth, curve and glow. It is not shown that the tracks really deform or that the forest holds the frame rate.

| Time | Topic | Speech and paraphrase | Picture and technical comment |
| --- | --- | --- | --- |
| `00:00` | Comparison | I told the AI to make this, and this came out. | It goes from a wet road and a detailed vehicle to a green plane and a box vehicle. The first frame reads "3.24 km to the Kackar summit". |
| `00:02.1` | Frame | Stop saying "make it realistic". Write these 12 terms. | An orange order label and a horizontal progress line show the place of each stage. |
| `00:05` | 01 · Displacement | The dead-flat plain turned into a steep mountain. | The flat green surface turns into an undulating grey slope. The first change is directly in the shape of the terrain. |
| `00:07.7` | 02 · Blender | The box became a latest-model off-road vehicle. | A rear spare wheel, windows and independent wheels appear. There is no Blender session that shows how the model was produced. |
| `00:10.7` | 03 · Procedural Noise | Rock and grass covered the mountain. | The road, the rocks and the plants form irregular clusters. A noise field can, for example, determine the distribution mask. |
| `00:13.1` | 04 · Normal Map | Tyre tracks came out in the mud. | The fine pattern of the two tracks on the road becomes distinct. Real depth and vehicle physics are separate problems. |
| `00:15.6` | 05 · PBR | The wet mud shone like a mirror. | Sunny and dark areas reflect differently on the same ground. Wetness can be represented by low roughness. |
| `00:18.1` | 06 · Shadow Map | The vehicle's shadow fell on the ground. | There is directional darkness under and behind the vehicle. The height of the body relative to the surface is easier to read. |
| `00:20.6` | 07 · Ambient Occlusion | The bases of the rocks darkened. | The places where rock and ground meet darken. Fine contact shadows help the objects sit on the ground. |
| `00:23.1` | 08 · Atmospheric Scattering | Fog settled on the summit. | The distant mountains fade. Contrast is kept in the front part of the road. |
| `00:25.8` | 09 · Skeletal Animation | The people at the roadside waved at me. | The arms of the figures on the right of the road are in the air. Skeletal animation moves joints that are connected to one another. |
| `00:28.4` | 10 · Particle System | Mud sprayed from the wheels. | Small dark pieces thrown behind the wheel make the acceleration visible. |
| `00:31.1` | 11 · Instancing | One tree became a whole forest. | Similar conifers spread along both sides of the road. The aim is for the same geometry to be drawn at different positions. |
| `00:33.8` | 12 · Color Grading | There is your game! | The contrast between shadow, sun and green tones grows stronger. The summit is seen through the trees. |
| `00:36.2` | Closing | After the 12 steps, the prompts are offered in exchange for "OFFROAD". | At 00:37.5 a vertical line joins the two versions. After the orange comment call the distance drops to about 3.04 km. |

### 13 · Finding models, sounds and game assets

The three sources meet different needs. Poly Haven is presented as an example for scene setup, Freesound for sound design and itch.io for game assets in pack form.

**Sound and narration.** There are calm, distinct speech, a light melodic rhythm underneath and a swipe sound on moving to a new site. These transitions are heard around 00:12 and 00:19. The "door, footstep, engine, ambience" sounds are spoken examples. There is no audition in which the four kinds are played separately.

**Comment and limits.** The description asks that the licences of individual assets be looked at. Poly Haven describes its own assets as CC0. On Freesound read the licence of the recording, and on itch.io that of the pack, separately. Because the footage also contains discount labels, it would not be right to count the whole itch.io list as free.

| Time | Topic | Speech and paraphrase | Picture and technical comment |
| --- | --- | --- | --- |
| `00:00` | Introduction | If you are developing a game, be sure to save these three sites. | A purple grid floor, large order numbers and tilted browser windows are used. |
| `00:02.6` | 01 · Poly Haven | First, Poly Haven. Here you can find free 3D models, HDRI files and high-quality textures. | There are small images of furniture and various objects. A model can provide the shape, a texture the surface and an HDRI the environment light. |
| `00:09.2` | Blender | It will be very useful to you especially when preparing a scene in Blender. | A model library is shown on a rotating browser screen. Bringing a model into Blender is not covered step by step. |
| `00:12.1` | 02 · Freesound | The second is Freesound. If you are looking for a door sound, a footstep sound, an engine sound or ambient sounds for your game, you can find thousands of sound effects here. | Coloured waveforms and four search types are seen. A footstep or door sound is associated with an event, an ambient sound with a place. |
| `00:19.1` | 03 · itch.io | Finally, itch.io. Here you can find, not only for publishing games, thousands of 2D, 3D, UI and sound effect assets that you can use in games. | There are thumbnails, packs and discount marks. The address goes directly to the game-assets section. |
| `00:27.1` | Closing | It is stated that the three addresses are in the description. | Three screens stack on top of one another. The "IN THE DESCRIPTION" text and a down arrow indicate where the links are. |

### 14 · Telling the sword blow through sound

The only video in the archive that contains no spoken narration. The snowy mountain, the icy ground, the attacker in a red cape and the armoured target stay in the same arrangement. On each repeat the next effect is added. The text in the table was read from the screen.

**Sound and narration.** In the preview the metal clash and the cracking are strong. After 00:02 deep, sparse beats come forward. From 00:11.4 on, sharp contact and breaking sounds that spread out behind it are added. In the later repeats a high metallic ringing, a thick impact and small scattering pieces are heard on top of one another. No speech is heard.

**Comment and limits.** The description ties the footage to their own game called "Ergenekon" and says that the AI wrote the code. The prompt asks for a 60 ms freeze. At 30 frames/s that makes about 1.8 frames. It cannot be verified from the edit that the game really stopped for 60 ms.

| Time | Topic | On-screen text | Picture and technical comment |
| --- | --- | --- | --- |
| `00:00` | Preview | The same sword, 10 words later. | A white divider and a yellow sword arc. The hard clash and metallic shattering sound in the first second give a short sample of the finished scene. |
| `00:02` | General command | "Make the hit epic" is struck through. "Write these 10 words." | The target reacts little. After the first sample the sound pulls back and low music beats remain. |
| `00:05.9` | 01 · Hit Reaction | The one who is hit knows it was hit. | The target's upper body and head lean back. The first thing that gives the contact information is the character's pose. |
| `00:08.6` | 02 · Knockback | The blow pushes the enemy back. | This time the target changes position. The bending of the torso and the pushing of the whole character are shown separately. |
| `00:11.3` | 03 · Impact Sound | Gives the hit weight. | After the fast swing a dull thud and a breaking tail are distinct. Around 00:12.2 the high-frequency component is strong. |
| `00:13.9` | 04 · Weapon Trail | Draws the sword's path. | A thin light-coloured arc follows the swing. At 00:14.8 a sound accent is heard together with this movement. |
| `00:16.4` | 05 · Spark Particles | Shows where the blow landed. | Small bright points scatter around the contact. The trail tells the sword's path, the spark the point of impact. |
| `00:19` | 06 · Hit Stop | Freezes the game for a moment. | The collision pose is held for a short time. Around 00:20 there is a thick accent, immediately followed by a metallic timbre. |
| `00:21.6` | 07 · Radial Blur | Draws the eye to the blow. | A temporary blur stretching outward from the centre provides a very brief emphasis. At 00:22.6 a new blow is heard. |
| `00:24.2` | 08 · Emissive Weapon | Sets the sword on fire. | The sword and its trail turn golden yellow. Pieces glow in front of the target. At about 00:25.2 the metal sound comes forward. |
| `00:26.8` | 09 · Slow Motion | Stretches out the final blow. | The sword arc and the sparks can be watched in the air for longer. The interval between hits widens and the tail of the sound lengthens. |
| `00:30.9` | 10 · Fracture Physics | Shatters the enemy. | The helmet, the armour and pieces of the body come apart. The cracking around 00:32.2 supports the scattering in the picture. |
| `00:34.7` | Repeat | The same sword, 10 words later. | The divider comes back. The bright arc and the fracture are replayed. The sound reaches its densest state in the last section. |
| `00:37.5` | Final card | You get on with your work. The rest is on us. | The attacker remains standing. The timbre of the scattering pieces and the music fade out. The call to save is in the description. |

### 15 · Six steps in a samurai fight

Two warriors meet on a small rock island in the rain. The main suggestion of the video is to bring the light, the sound and the motion, which are added separately, together at the same moment of contact. The final combo is tied to diminishing health.

**Sound and narration.** There are a single voice that reads the numbers forcefully and continuous rhythmic music. The "THUD!" text at 00:10 to 00:12 emphasises the place of the sound, but the narrator, who says "a solid impact", is more distinct than the music and the effects. At 00:27.6 the "Six! Combo!" emphasis rises. Around 00:30 the music, the voice and the fiery finish come together.

**Comment and limits.** In the opening it is not only the reaction of the hit that changes. The close-up, the purple ground, the fire, the light and the colour change together as well. No user data is offered for the phrase "gets it deleted in the first minute". The weapon glow in post 14 should be kept separate here from the white flash of the target.

| Time | Topic | Speech and paraphrase | Picture and technical comment |
| --- | --- | --- | --- |
| `00:00` | Before and after | What gets your game deleted in the first minute is not the graphics, it is the feel of the hits. Let's fix it in six steps. | It opens with a pale, distant shot. At about 00:02 a purple background and a wide orange sword trail appear. |
| `00:04.9` | 01 · Lights | The instant the sword touches, let the enemy turn pure white for a moment. | Around 00:07.1 and 00:08.1 the target turns into a white silhouette. The brief colour change announces the hit. |
| `00:08.8` | 02 · Sound | Put in a solid impact sound, but exactly at the moment of contact. If it is even a little late, the whole feel is gone. | At the top there are a "THUD!" mark and a moment-of-contact phrase. How many milliseconds the delay is, is not measured. |
| `00:14.2` | 03 · Sparks | Whichever way the sword is going, let the sparks fly that way too. | Bright points spread towards the side the sword was swung. Direction is a cue for reading where the force came from. |
| `00:18` | 04 · Recoil | Do not let the knight stay where he is. Let him stagger and take a step back. | After the white flash the target regains its balance. Here both a reaction pose and a change of position are asked for. |
| `00:21.9` | 05 · Freeze | At the moment of the hit let the game stop for the blink of an eye. Let the screen shake slightly. | Two separate requests are given together. The short pause affects character time, the shake affects the camera. |
| `00:26.9` | 06 · Combo | Has its health dropped? Then six! Combo! Strike the sword into the ground, leave it in the flames! | A close-up, a wide orange arc, a blow from above to the ground and a column of fire. The condition is in the audio; the health threshold is not on screen as a number. |
| `00:31.5` | Closing | Six prompts are promised with "SAMURAI". | The six marks are completed. The screen says "all 6 prompts". The combo is shown again. |

### 16 · Game engines, music and agents

The five suggestions are for different jobs. The first two connect to a game editor, the third concerns music and the fourth character motion. The last is a project template that organises agents around development roles.

**Sound and narration.** Close, fast narration with few pauses is heard from a hand-held microphone. In the background there are steady bass and rhythmic music. Around 00:29.5 the last tool is put off. Between 00:39 and 00:43 "graphics card" is emphasised with sound and with a yellow stamp. During the music introduction no separate, labelled sample of a generated song is played.

**Comment and limits.** The description adds the conditions of a good graphics card and a plan for Claude Code. The 10 second claim belongs to specific hardware. The figure of 49 agents in the template does not show that 49 jobs run at the same time. The file has each project's introduction screen; there is no game session carried out from start to finish.

| Time | Topic | Speech and paraphrase | Picture and technical comment |
| --- | --- | --- | --- |
| `00:00` | Opening | If you want to make games with AI, you absolutely need to use these five free GitHub repos. Because these GitHub repos can raise you to the level of a professional game developer. | A moving character scene at the top, the speaker with a microphone at the bottom. The word "professional" does not present a measured training outcome. |
| `00:08.6` | 01 · Godot MCP | You describe the scene. The AI builds the scene for you and starts testing the game. Afterwards it fixes the errors for you. | The Coding-Solo/godot-mcp card lists opening the editor, running the project and getting the debug output. The order "describe, it builds, it tests" is shown. |
| `00:16.8` | 02 · UnrealClaude | It brings Claude Code into the Unreal editor. That way it can place objects and open a new level. | The Natfii/UnrealClaude card has the labels Unreal Engine 5.7, CLI, C++, MCP and editor plugin. |
| `00:22.6` | 03 · ACE-Step 1.5 | You say the theme you want to use and it produces a song for your game in under 10 seconds. | The ACE-Music/ACE-Step-1.5 card and the duration text. 10 seconds is the time given to generation; the length of the resulting track is not stated. |
| `00:29.5` | Teaser break | Even if you do not know how to write code, the last repo is one you absolutely have to use. | The presenter brings the fifth suggestion forward before moving on to the fourth card. |
| `00:33` | 04 · MotionBricks | But just before it comes NVIDIA's MotionBricks, and it lets you create your character's movements. | The NVlabs · MotionBricks label. An example is given of character motion advancing across a stone courtyard, a gap and a plank. |
| `00:38.7` | Distinction | And these last two are not AI plugins, they are tools that need a graphics card. This part is important. | ACE-Step and MotionBricks are on the same line. This statement is the narrator's hardware warning; no device-by-device compatibility list is presented. |
| `00:43.2` | 05 · Claude Code Game Studios | It gives you a 49-agent game studio in a single session. You can start making games in the browser without needing to install any game engine. | On the Donchitos card 49 AI agents and 75 workflow skills can be read. The counter briefly passes through 47 and stops at 49. |
| `00:52.3` | Closing | The links are promised in exchange for "CONSOLE". | The speaker points down. The addresses can be read from the owner and project names on the five cards. |

## Audio measurements of the recordings

| No. | FPS | kHz | kb/s | LUFS | LRA · LU | dBTP | Most intense 100 ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | 30 | 44.1 | 65.3 | -14.16 | 1.6 | -0.52 | 00:38.3 |
| 02 | 24 | 44.1 | 59.2 | -14.27 | 2.8 | -1.00 | 00:00.5 |
| 03 | 30 | 48.0 | 48.1 | -14.06 | 3.0 | -0.64 | 00:16.6 |
| 04 | 30 | 44.1 | 64.0 | -14.36 | 3.6 | -0.73 | 00:34.9 |
| 13 | 30 | 44.1 | 57.3 | -14.29 | 1.5 | -0.27 | 00:16 |
| 14 | 30 | 44.1 | 75.0 | -14.17 | 7.6 | -1.01 | 00:37.1 |
| 15 | 30 | 44.1 | 63.4 | -14.32 | 3.5 | -0.27 | 00:30.6 |
| 16 | 30 | 48.0 | 58.3 | -14.19 | 2.8 | -1.80 | 00:09.2 |

FPS is the number of frames per second, kHz the sample rate, and kb/s the approximate bit rate of the audio stream. LUFS gives the perceived loudness of the whole recording, LRA the range over which the loudness varies, and dBTP the estimated true peak level. The last column is the start of the highest 100 millisecond RMS window. These values belong to the combined audio channel. They do not give the level of individual effects or of the speech.

The recordings contain H.264 video and two-channel AAC audio. [Whisper](https://github.com/openai/whisper) was used for speech alignment, [FFprobe](https://ffmpeg.org/ffprobe.html) for stream information and [FFmpeg loudnorm](https://www.ffmpeg.org/ffmpeg-filters.html#loudnorm) for audio measurement. For the RMS calculation the audio was converted to 24 kHz mono.

## Glossary of terms

### Geometry, surface and light

| Term | Explanation and use |
| --- | --- |
| Blockout | A draft in which the main masses are placed with simple boxes. In Galata the fishing rods and the railing provide a position check at this stage. |
| Blender | A 3D working environment for modelling, materials, animation and image production. It comes up in the content that features the car and the lighthouse. |
| Mesh · geometry | An object's network of vertices, edges and faces. Adding a spoiler to the car box changes the shape. |
| Displacement | Moving the points of a mesh according to a height value. The outlines of the slope change. Enough surface detail is needed. |
| Normal map | A texture that shows small relief by changing the surface direction in the light calculation. While the tyre track is visible, the wheel's interaction with the track can stay the same. |
| Texture | An image that carries information such as colour, roughness or direction on the surface. In Galata it helps tell stone from fabric. |
| PBR | Physically Based Rendering. It computes approximately the response of materials to light using physical principles. The jet paint and the wet mud are different examples. |
| Metalness / roughness | The first is the degree to which the surface behaves like metal, the second how much the reflection will spread. The shine of a wet road does not make it metal. |
| Shadow map | Computing which points are in shadow from the depth recorded from the light's angle. The direction of the vehicle's shadow depends on the light. |
| Ambient occlusion · AO | Shows approximately the reduction in access to ambient light near other surfaces. Distinct at the bases of rocks and in narrow corners. |
| HDRI | High Dynamic Range Image. An image that carries a wide brightness range. Its panoramic form can provide environment light and reflection for the scene. |
| Atmospheric scattering | The scattering of light in the air. It affects the colour of the sun and the sky and the appearance of the haze in the distance. |
| Aerial perspective | A depth cue formed by distant surfaces losing contrast and colour saturation. Look at the end of the street. |
| Screen-space reflections · SSR | Derives reflection from the colour and depth present in the frame. The reflection of an object that leaves the view can go missing. |
| Bloom | The operation of spreading a halo of light around very bright pixels. The yellow car's exhaust is an example. |
| Color grading | Adjusting the colour, tone and contrast of the finished image. It gives the same road a warmer or a cooler mood. |

### Nature, motion and camera

| Term | Explanation and use |
| --- | --- |
| Procedural · method-based generation | Creating content with rules and parameters instead of placing every object one by one. In post 03 the forest and the city need different rules. |
| Procedural noise | A numeric field that varies in space in a controlled way. For example it can be the mask that determines in which regions the grass gets denser. |
| Ridged fractal terrain | Terrain generation that combines irregularities at different scales so that they form sharp ridges. It affects the silhouette of the canyon. |
| Procedural foliage | Distributing plants by rules such as slope, height or density. The same method can mix different tree species. |
| Procedural city | Deriving parts such as roads, buildings, floors and windows by rules. A separate visual technique is needed for the impression of interiors. |
| Instancing | Drawing the same geometry and material many times with different transform information. It can reduce draw calls for similar trees. |
| Particle system / simulation | Managing elements such as smoke, mud or sparks by initial direction, speed, lifetime and size. The collective appearance matters rather than the single particle. |
| Ocean wave spectrum | The distribution of waves of different direction, amplitude and frequency. The reflection determines what is seen, the wave how the surface changes. |
| Ray marching | Advancing step by step along a ray and sampling the density in a volume. The white cone around the jet is attributed to this. |
| Volumetric clouds | Clouds that have density in space. They make the view close gradually when the camera enters the layer. |
| God rays | Distinct beams that appear when the light is partly blocked. The sun filtering through a cloud opening is the example. |
| Anamorphic lens | An optical arrangement in cinema that records the image by squeezing it horizontally. Here its look is imitated with horizontal light streaks. |
| Spline | A curve controlled by points. The dragon's path can be described by changing the position on this curve over time. |
| Skeletal animation / rigging | Rigging builds the control skeleton of the model. In animation the bones and joints move over time. The waving is the example. |
| Sprite stacking | Creating an appearance of volume by drawing a series of two-dimensional slices on top of one another at different heights. The rotating pixel house is the example. |
| Low poly / pixel art | In the first, form is built with a small number of polygons; in the second, drawing is done with a visible pixel grid. Both can be a deliberate style choice. |

### Hits, character and game audio

| Term | Explanation and use |
| --- | --- |
| Game feel | The effect that input, motion and audio-visual responses leave on the player. The shared concern of the two sword videos. |
| Hit reaction | The target showing the hit with a movement of the body or the head. It can be seen while the character stays in the same place too. |
| Knockback | The target being pushed back in the play area after contact. The step back in post 15 is designed together with the reaction animation. |
| Impact sound | A short impact sound that signals the moment of contact. A thin metal sound can suggest the surface type, a low, full-bodied hit weight. |
| Layered impact | Combining different sounds such as the first strike, a full-bodied accent and a lingering timbre. It is asked for explicitly in the description of post 14. |
| Weapon trail | Turning the recent past positions of the weapon into a visible trail. It makes it easier to follow the direction of a fast swing. |
| Spark particles | Scattering short-lived bright particles from the contact point. Post 15 specifically asks for the direction to match the sword's movement. |
| Hit stop | Stopping motion for a very short time so that the contact can be read. In post 14 the description says 60 ms; post 15 only gives the blink of an eye as an example. |
| Radial blur | Blur that spreads outward from a chosen centre. While emphasising the moment of impact it can cover the surrounding details for a short time. |
| Emissive weapon | Showing the weapon surface bright as if it were emitting light. Whether it really lights the other objects in the scene depends on the processing used. |
| Hit flash | The target that is hit changing colour or brightness for a short time. In the first step of post 15 the whole armour turns white. |
| Camera shake | A brief shaking of the camera to convey the intensity of the event. In post 15 it is said in the same step as the freeze. |
| Slow motion | Reducing the rate at which time flows. Unlike a freeze, the motion visibly continues. |
| Fracture physics | An object breaking into pieces and the motion of those pieces being computed. The picture alone does not rule out an animation prepared in advance. |
| Combo | Moves or attacks that link to one another. Post 15 ties the final hit to diminishing health, a blow to the ground and fire. |
| SFX / ambience | SFX refers to specific sound effects, ambience to the background of a place that gives a sense of continuity. The sword sound is an example of an event, the wind of an environment. |

### Editing, animation and files

| Term | Explanation and use |
| --- | --- |
| Render | Turning scene, code, audio and timing data into playable frames and output. |
| Three.js / React Three Fiber | Three.js is a library for creating 3D scenes in the browser. React Three Fiber makes it possible to use it with React components. |
| Motion transfer | Transferring the motion pattern in a reference video to another production. The motion plan, the character's appearance and the sound are separate layers. |
| H.264 / AAC / MP4 | The first two are the video and audio encoding respectively. MP4 is the container that stores these streams together. All the videos reviewed have the same trio. |
| FPS / sample rate | FPS is the number of image frames per second. The kHz value of the audio is the number of thousands of samples taken per channel per second. |

### Agents, software and licences

| Term | Explanation and use |
| --- | --- |
| Prompt | The job description given to a model. Post 03 gives the environment, the camera, the order and the check step together. |
| Skill | Reusable instructions that tell an agent how to carry out a job. The package can also contain helper files and executable code. |
| Plugin | A component that gives an application additional functionality. The posts also use this word for standalone applications and skill lists. |
| Agent | Software that can make decisions and call tools in pursuit of a goal. The number of roles does not have to be the same as the number of processes running concurrently. |
| MCP | Model Context Protocol. A standard connection between AI applications and external tools and data. The Blender and Godot examples are two separate integrations. |
| CLI / terminal | The command line interface refers to carrying out operations with written commands, and the terminal to the environment where these commands are entered and the output is seen. |
| Repo / README | A repository holds the project files together with the change history. The README is the introductory document in which the purpose, the installation and the conditions are explained. |
| UI / UX / SEO | User interface, user experience and search engine optimisation. Within a game the interface and the user experience are especially important. |
| Asset / game engine | A model, a texture, a sound or an interface piece is a game asset. Godot and Unreal Engine can manage the scene and the rules in which these pieces will run. |
| GPU | A graphics processor that can do parallel computation. It can affect the duration in music or motion generation. In post 16 the hardware condition is specifically emphasised. |
| CC0 / CC BY | CC0 is a tool by which the rights holder waives the relevant rights to the extent possible. Use under CC BY carries the conditions of appropriate attribution, a link to the licence and indicating the changes made. |

**Technical reference sources** · [Three.js materials](https://threejs.org/docs/pages/MeshStandardMaterial.html) · [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) · [SSRPass](https://threejs.org/docs/pages/SSRPass.html) · [MCP](https://modelcontextprotocol.io/docs/getting-started/intro) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
