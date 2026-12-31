# Checking a movement

Numbers first, then pictures of the places they name, then a person.

## The clips of a file

`motion-check.mjs clips` reads `.glb` and `.gltf` files with one buffer. It does not read packed files (meshopt, Draco): check the file from before.

| Column | Meaning |
| --- | --- |
| `loop` | `closes` when no joint is more than 5 degrees off between the last and the first pose. Walks, runs and idles of one pack closed within 1 degree, and so did blows that return to their stance; deaths, dodges and spawns stayed open by 64 or more |
| `root m` | how far the clip carries the figure. 0: it walks on the spot, and code moves the body |
| `m/s under the feet` | the speed at which a sole that lies flat goes back; in a run, which only touches with the toes, theirs. The body has to go exactly this fast at rate 1. The toe that pushes off at the end of a step may go faster: it is left out |
| `rate for ... m/s`, `steps/s` | what to set, and how hurried it will look. Up to about 5 steps a second (own judgement) a rate outside 0.75 to 1.25 is still better than sliding. Above that take another clip, or swing the thighs farther |
| `goes about 60 degrees to the left` | the way in which these feet hold the ground. A sidestep clip under a body that goes straight on slides, at every rate |

Distance for one round = metres a second under the feet x seconds. "Its speed cannot be told" is an answer: feet that go back unevenly have no single speed. Then try a few rates in the
game and take the one with the least slide in the log.
Limits: a jump in speed at the seam of a loop is not looked at, and a clip that is played too slowly cannot be known from the file. Compare its
seconds with what the maker says: a well-known library was once shipped at 24 instead of 30 frames a second.

## The log of the running game

One line of JSON for each figure and step, in a file `.jsonl`:

```json
{"step":120,"who":"imp-3","state":"walk","joints":{"hips":[0,0.9,4.2,0,0,0,1],"foot_l":[0.1,0.02,4.3,0,0,0,1]}}
```

| Field | Meaning |
| --- | --- |
| `step` | the number of the simulation step, not a time. Leave the steps of a freeze out, or every figure in it is called frozen. After a gap in the numbers nothing is compared, so begin a second run at a higher number |
| `who`, `kind` | the figure, and what it is. Without `kind` the number at the end of the name is cut off: `imp-3` is an `imp` |
| `state` | what the rules say it is doing. The changes of this word are what jumps are sorted by |
| `joints` | for each joint its place in the world (x, y up, z, in metres) and its rotation against its parent (quaternion x y z w). The first one named is taken for the body: write the root or the hips first. If the game turns a holder above it, give this one its rotation in the world, or a figure that snaps round goes unseen. Leave out joints that only steer the authoring rig |
| `ground` | the height of the ground under the figure, where it is not 0 |
| `weapon`, `hit` | both ends of the weapon in the world, and in the step of the blow the name of the one who is hit |

Read the joints after everything has moved them, just before the frame is drawn. Turn z-up engines into y up when writing, and centimetres into metres.
Drive the game by its own steps or a recorded list of presses, so that the second log shows the same run. Keep the code that writes the log out of the
build for players. A run of 72 seconds with up to five figures of 23 joints at a time made 18 MB, checked in under a second.

## What the lines mean

| Line | Cause | Trust it? |
| --- | --- | --- |
| `walk -> attack: 3 jumps, the largest 80 degrees` | no blend, or a blend that was broken off | yes. A blow that is sudden on purpose: name it with `--meant "windup -> strike"` |
| `walk -> attack, a moment later` | a jump within a quarter of a second after the change: a blend that ends before it has arrived | yes, unless the clip is that fast |
| `inside walk: ... jumps` | a knee that snaps, a clip that begins again, or a blow without a state of its own | from 45 degrees on a fault, below a note. Look at the sheet |
| `odd frames` | one step of a pose that belongs to neither side: the rest pose, or a state that lasted for one step | yes |
| `the pose stands still ... while the body moves` | a clip that ended and nobody left the state | yes |
| `a foot on the ground slides 12 cm` | rate, or two walks mixed out of step | as a size, see below. It reads joints and not soles, so a centimetre or two is nothing. Under about 20 footfalls the number jumps from run to run |
| `feet stay on the ground while the body goes` | thrown, or gliding in an idle clip | look which |
| `move as one` | the same clip begun at the same step | yes, for a group that is seen together |
| `weapon ... 1.3 m` | reach in the rules is longer than the weapon | look from the player's camera first: from behind nobody sees it |

A slide matters as far as it is seen. People told to look for it noticed 5 to 21 mm for a step in half of the trials on a floor with a grid of lines, and on a
plain floor 14 to 21 mm when feet slipped sideways or back, but 84 mm when the figure glided forwards ([study of 2011](https://diglib.eg.org/handle/10.2312/SCA.SCA11.287-294)).
So the floor and the camera decide. The limit of 5 cm is this script's own; set it with `--slide`.

Do not chase smoothness. On pairs of generated movements such measures agreed with what people preferred in
[54 to 72 percent](https://arxiv.org/html/2407.02272v2) of cases, and a coin in 50.

## The sheet

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/motion-check.mjs" sheet <file.glb> <clip> <out.png> --speed <metres a second of the body> --scale <its size in the game>
```

It draws 12 frames of one clip from the side, left limbs blue and right ones orange, with marks that lie on the ground. A planted foot stays at its mark. For a
change between two moves capture the running game instead: a fixed camera at the side, eight steps in a row round the step the log names, and something on the
ground that does not move.

Rules for a sheet that can be judged:

- Marks on the ground, or sliding cannot be seen at all.
- The fault has to be inside the frames: twelve frames spread over a clip miss a flash of one.
- Six columns at most, at least 200 pixels for each frame, the number of the frame in the picture. Of an animated picture only the first frame is read.
- A sheet of a sound walk beside it helps with small faults.
- Give it to somebody who has not built it. If the `render-pipeline` plugin is installed, its agent `render-pipeline:frame-reviewer` takes such sheets; if it
  is not, start a fresh agent, tell it what the marks are, and do not say what you expect.

## What was tried

On 2026-12-31 five fresh agents read such sheets of one figure without knowing what was planted.

| Planted | Found |
| --- | --- |
| body 70 percent faster than the feet, a jump between two clips, one frame of the rest pose, a frozen pose, a loop cut short | 5 of 5 by each of three |
| the same slide without marks on the ground | by none of three. All said that the picture does not show it |
| body 15 and 30 percent too fast, an arm off by 25 degrees, 6 cm in the air, 6 cm in the ground, a walk played backwards | 6 of 6 by each of two |
| nothing (four sheets) | no false alarm |

A sixth reader took the first set by the text of `render-pipeline:frame-reviewer`: again 5 of 5, and sliding left open where no marks were. In one of the sound sheets it
named a foot that is drawn along the ground while the figure comes to a stop. That is so: every blend into standing does it, and only the size decides whether anybody sees it.

They were of the same model as the one that made the sheets and could compare with sound sheets; the last two of the five also knew the scale and that a sheet holds at most one fault. One
figure, one side view, a plain background. In published tests models did far worse on timing: rebuilt web animations reached 0.84 for looks and
[0.32 for time](https://arxiv.org/html/2606.28593). So no sheet says whether a rhythm is right.

The script itself found real faults in the worked example of this marketplace, `examples/duskway`, as it stood on that day (commit `af9fc47`): an archer that jumps by 115 to 117
degrees in one step each of the six times it goes from reloading to aiming, three times for a single step of aiming, and 17 lunges that begin with a jump of 56 to 66.
