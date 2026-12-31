# Which form carries the moment

Read this before a scene is planned. The cheapest form that lets the player know the `tells` sentence is the right one.
Hand animation is slow: one LucasArts team measured
[about 40 seconds](https://gamedeveloper.com/art/how-to-build-a-better-cutscene) of it per animator and week (a figure from
2003), and changes cost more at every later stage.

## From cheap to dear

| Form | Carries | Needs | Seen in |
| --- | --- | --- | --- |
| Play itself: a place, an object, an enemy that does something in view | a fact about the world, a threat | placing things; the player may look away | |
| Words while the player keeps moving: radio, a companion, text on the screen | who, why, where to | lines, perhaps a voice | [Oxenfree](https://mcvuk.com/business-news/i-thought-we-were-going-to-go-out-of-business-sean-krankel-on-the-development-of-oxenfree) never stops the player for talk |
| Portrait with text, with short voice sounds that fit the portrait's mood | a feeling, a joke, a quarrel | a few portraits, syllables | [Celeste](https://threadreaderapp.com/thread/1416483583053602816) |
| Panels with a voice | a turn of the story, a journey, the past | drawings that belong together | [Max Payne](https://www.gamesradar.com/making-of-max-payne-20th-anniversary): a picture took a day or two to redo, a filmed scene a week |
| One frozen moment the player can walk round, with sound | an event that has happened | poses, one good sound track | [Return of the Obra Dinn](https://automaton-media.com/articles/interviewsjp/20190719-97599/3/) |
| A few held shots in the engine, with the models and clips the game has | something arrives, opens, falls, wakes | cameras, two or three clips, sound | |
| A directed scene: acting, faces, hands on things, camera moves | what a person decides or feels | animation made for it, a person's eye for timing | |
| Video made beforehand | what the engine cannot draw | the picture has to match the game; every change is a new render | |

Move down a row only when the row above cannot carry the sentence, and write that reason into `form` of the scene file.

Video from a generative model is not a cheap last row. Vapor World replaced its scenes with it, was criticised for a
character that changed from shot to shot, and
[took it back within days](https://www.pcgamer.com/gaming-industry/steam-week-in-review-a-touch-of-ai-is-all-it-takes-to-trigger-backlash-as-a-promising-new-indie-falls-afoul-of-slop-skeptics/).
Steam also [asks for it to be declared](https://partner.steamgames.com/doc/gettingstarted/contentsurvey).

## How many

Count the directed scenes the project can afford before the first one is made, and name which go first when time runs
out. The user gives the number. BioWare counted its hand-directed conversations
[in the same way](https://pcgamer.com/were-running-at-a-f-ing-wall-and-were-gonna-crashcd-projekts-lead-quest-designer-on-big-budget-rpgs).

## Plan round what the game cannot show

Read `design/art-bible.md` when there is one, and look at the models. Then write the list down: a face that does not move,
hands that do not close, a figure that has no clip for sitting, two bodies that never touch, cloth that passes through.
Each of them has a shot that avoids it:

| It cannot | Show instead |
| --- | --- |
| speak with a moving mouth | the back of the head, a hat, a mask, the listener, the thing that is talked about |
| pick up, hand over, embrace | the hand going out, a cut, the thing already in place; the sound tells the rest |
| walk up steps, sit down, turn on the spot | the arrival, cut to the pose |
| act a feeling | what the character does next, the pause before it, the light |

If a mouth has to move all the same, [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) (MIT, the user installs it)
turns a recorded line into mouth shapes with their times, as JSON. Every language but English takes `-r phonetic`, which is less
precise, and two users report poor results with generated voices: try one line first.

A clip the game does not have can come from outside. Which sources of motion a sold game may use stands in
`asset-pipeline:asset-sourcing`, if installed; many tools that take motion from a video may not be used for one.

## What helps with little work

- **Sound first.** Record or write the lines, lay them out, and take the times from them. A mobile game with over 2,000
  scenes takes its timing [from the length of the voice files](https://www.gamespark.jp/article/2025/08/24/156410.html).
  Without a voice, read the line aloud and measure it.
- **Never silent.** A bed of the place's own ambience under the whole scene, also across the cuts.
- **Timing before pictures.** A drawn storyboard [says nothing about pacing](https://www.gcores.com/articles/147724). Grey
  volumes with the real times and a scratch voice do, and at that point a change costs minutes. For several cameras on one
  moment in Unity, Godot or three.js there is [GameDirector](https://github.com/Sttrevens/GameDirector) (MIT, one early release
  by one author): it films shots from a JSON file, outside the running game.
- **The cut from play into the scene is the hard one**, says [the same article](https://gamedeveloper.com/art/how-to-build-a-better-cutscene):
  nobody knows the player's pose and place at that moment. Open on a clearly different angle, a detail or a cutaway. End on
  a shot close to the play camera, with the figure where the scene left it.
- **Hold what moves by itself.** Enemies, weather, traffic and physics go on in the background of a scene unless someone
  lists and holds them.

## What the script and an agent cannot judge

The strongest models set up valid scenes and direct them weakly: in a test of 65 dialogue scenes the best one reached
[50.2 of 100](https://arxiv.org/html/2604.25318v1) for storytelling and camera, judged by another model. The best of 24 vision
models of 2024 and 2025 named the camera movement correctly in [48 percent](https://arxiv.org/html/2506.21356v2) of the
questions of another test; no newer one was found. So the camera is read from the scene file, faults are read from stills, and rhythm, acting and whether the scene is worth
its seconds belong to a person who watches it with sound.
