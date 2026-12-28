# Glossary: files, agents, software and licences

Sixteen terms from the source document's last two glossary groups, merged: five about recordings
and file formats, eleven about agents, software and licences. These are not visual techniques, so
the third column says what the term decides in a project when the player notices nothing directly.
The definition column is quoted from the source document's glossary.

Use this file to explain a term, or to check a claim before repeating it. The limit column carries
the document's own corrections to what the posts say.

| Term | Definition (source document) | What the player notices, or what it decides | Limit or misreading |
| --- | --- | --- | --- |
| Render | Turning scene, code, audio and timing data into playable frames and output. | The frames themselves. | The frame rate of a source video does not show the speed the game runs at. For post 14, the edit cannot confirm that the game really stopped for 60 ms. |
| Three.js / React Three Fiber | Three.js is a library for creating 3D scenes in the browser. React Three Fiber makes it possible to use it with React components. | Nothing directly. It decides which APIs and which version rules apply to a browser game. | Post 03's example uses Three.js; that says nothing about the user's project. Check the installed Three.js version. Judge the skill pack and the library separately. Posts 08 and 11 show the same Three.js Skills repository: do not count two tools. |
| Motion transfer | Transferring the motion pattern in a reference video to another production. | A motion pattern carried from a reference video into another piece of output. | Motion plan, character appearance and sound are separate layers. Post 08's example does not show a direct fit to a game character's skeleton. |
| H.264 / AAC / MP4 | The first two are the video and audio encoding respectively. MP4 is the container that stores these streams together. | Nothing. It describes the reviewed recordings, all of which use this trio. | It is not a statement about game asset formats. For an asset, choose the file type the project needs and try one example in the current engine first. |
| FPS / sample rate | FPS is the number of image frames per second. The kHz value of the audio is the number of thousands of samples taken per channel per second. | How many frames are shown each second. | The recordings run at 30 or 24 frames per second; that is the video, not the game. 16.7 ms at 60 FPS and 33.3 ms at 30 FPS are example budgets. The target is the project's own decision. |
| Prompt | The job description given to a model. | Nothing directly. | Post 03's prompt gives environment, camera, order and a check step together. The quoted prompts are source material and are not run unless the user picks one. The prompts and PDF that posts 01, 02, 04 and 15 promise by private message are not in the archive. |
| Skill | Reusable instructions that tell an agent how to carry out a job. | Nothing directly. A package may also hold helper files and runnable code. | Uploading a Markdown file does not install skills. Separate the skills reachable in this session from the ones only recommended (`studio-core:skill-routing`). |
| Plugin | A component that gives an application additional functionality. | Nothing directly. | The posts also use the word for standalone applications and for skill lists. Post 16 says ACE-Step and MotionBricks are not AI plugins but tools that need a graphics card (00:38.7). |
| Agent | Software that can make decisions and call tools in pursuit of a goal. | Nothing directly. | The number of roles need not equal the number of processes running at once. 49 agents in a template does not show 49 jobs running or finished (`studio-core:studio-roles`). |
| MCP | Model Context Protocol. A standard connection between AI applications and external tools and data. | Nothing directly. It decides whether Claude can drive an editor. | The Blender and Godot examples are two separate integrations. Before relying on one, establish the project's engine version, the editor and which operations can be called. |
| CLI / terminal | The command line interface refers to carrying out operations with written commands, and the terminal to the environment where these commands are entered and the output is seen. | Nothing directly. | Which commands are available depends on how something was installed. |
| Repo / README | A repository holds the project files together with the change history. The README is the introductory document in which the purpose, the installation and the conditions are explained. | Nothing directly. | The repository addresses in the document are review sources. Not all of them were installed and run. Version, price, hardware, licence and access terms can change. |
| UI / UX / SEO | User interface, user experience and search engine optimisation. | The interface and the experience of using it. The document calls both especially important inside a game. | Counters on screen change how footage is judged: in 01 the rank and speed counters add to the excitement, and in 04 the distance, slope and speed counters give the footage a game-interface look. Do not credit that to a rendering technique. |
| Asset / game engine | A model, a texture, a sound or an interface piece is a game asset. Godot and Unreal Engine can manage the scene and the rules in which these pieces will run. | Every model, texture, sound and interface part the player meets. | The same licence cannot be assumed across three sites. Record scale, orientation, sound level and terms of use for each asset. |
| GPU | A graphics processor that can do parallel computation. | Nothing directly. It can affect how long music or motion generation takes. | Generation time depends on hardware. The source document reports under 10 seconds on an RTX 3090 and under 2 seconds on an A100 from the ACE-Step 1.5 documentation; those are not fixed times for another computer. Ten seconds is generation time; the length of the track is not stated. Post 16 gives no per-device compatibility list. |
| CC0 / CC BY | CC0 is a tool by which the rights holder waives the relevant rights to the extent possible. Use under CC BY carries the conditions of appropriate attribution, a link to the licence and indicating the changes made. | Nothing in play. It decides whether the game can ship with the asset and what the credits must say. | Poly Haven offers its own assets under CC0. On Freesound check the terms of the individual recording; on itch.io check the licence of the chosen pack. Discount labels in post 13's footage mean the itch.io list cannot be treated as all free. |

## Three claims the source document checked

| Claim in a post | What the document found |
| --- | --- |
| 13: three sites for free assets | The same licence cannot be assumed across them. Poly Haven: CC0 for its own assets. Freesound: per recording. itch.io: per pack. CC BY 4.0 material needs proper attribution and a note of changes. |
| 16: a song in under 10 seconds | The time depends on the hardware used. The document cites the ACE-Step 1.5 documentation: under 10 s on an RTX 3090, under 2 s on an A100. For the current upstream wording see `gen-media:music-with-ace-step`. |
| 16: a 49-agent studio in one session | The repository counts 49 roles and 75 workflow skills. That inventory does not show how many tasks were completed, or completed at the same time. |

## Things that look like one and are two

- Skill pack and library: Three.js Skills is a set of instructions; Three.js is the library with
  its own installed version.
- Music and sound effects: ACE-Step is about music. In-game effects are a separate need.
- Blender MCP and Godot MCP: two integrations, each with its own editor and version to check.
- A file being present and a capability being installed: a Markdown file in the conversation
  installs nothing.

## Where each term is acted on in this marketplace

| Term | Where to go |
| --- | --- |
| Three.js version, any engine version | `studio-core:engine-version-check` |
| Skill, plugin, bundle choice | `studio-core:skill-routing` |
| Agent roles and their design documents | `studio-team:team-roster`, `studio-team:design-documents` |
| The Game Studios template | `studio-core:studio-roles` |
| Claims about speed, hardware or head counts | `studio-core:claim-check` |
| Asset, CC0 / CC BY, credits | `asset-pipeline:license-ledger` (`game-records/asset-ledger.json`) |
| FPS and frame budgets | `perf-budget:frame-budget` (`game-records/perf-log.jsonl`) |
| GPU requirements for generation | `gen-media:music-with-ace-step`, `gen-media:motion-with-motionbricks`; the user runs `/gen-media:gpu-preflight` |
| MCP editor bridges | `engine-godot:godot-run-fix-loop`, `engine-unity:unity-editor-loop`, `engine-unreal:unreal-editor-loop`, `blender-bridge:blender-mcp-options`; for setup the user runs `/engine-godot:godot-mcp-setup`, `/engine-unity:unity-mcp-setup` or `/engine-unreal:unrealclaude-setup` |

A skill of another plugin is loaded only when it is in this session's skill list; otherwise name it
as a suggestion. A name with a leading slash is a command the user runs.
