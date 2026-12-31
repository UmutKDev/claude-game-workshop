# Audit checklist: seven dimensions

For each dimension: what to search or read, what counts as a finding, and how to confirm it. The
audit is read-only. "Confirm by a run" means the report names the run; the audit does not do it.

The API names in the patterns are long-standing ones (Godot 3 and 4, Unity, Unreal Engine 4 and 5,
browser APIs). They are leads for a search, not statements about the installed version. Add the
project's own names: its damage function, its event bus, its restart function. Skip `node_modules`,
`.git`, `.godot`, `Library`, `Temp`, `Intermediate`, `Binaries`, `Saved`, `dist` and `build`.
The records convention (`game-records/` and what each file holds) is defined in
`studio-core:one-variable-iteration`.

## 1. hit-contract

Search:

```text
contact, Godot    area_entered|body_entered|get_overlapping_(bodies|areas)
contact, Unity    On(Trigger|Collision)(Enter|Stay)(2D)?
contact, Unreal   OnComponentBeginOverlap|OnComponentHit|GetOverlappingActors
contact, web      intersects(Box|Sphere)|distanceTo\(      (plus the physics library's collision events)
damage, any       \w*[Dd]amage\w*\s*\(|([Hh]ealth\w*|[Hh][Pp])\s*-=
```

Finding when:

- Damage is applied in a path that runs every frame or physics step (`OnTriggerStay`,
  `get_overlapping_bodies` in a process function, an intersection test in the frame loop) and no
  per-attack record of targets already hit exists.
- Damage is applied from more than one callback for the same attack.
- Contact sound, sparks, flash or reaction are triggered from a different callback than the
  damage, or from the animation timeline, so they can play on a miss.
- Repeats are filtered by elapsed time instead of by attack, or the hit record is cleared every frame.

Confirm: read from contact to damage. `confirmed` when the unguarded per-frame path or the second
callback is in the code. `likely` when the callback is wired in a scene file that cannot be read.
`needs a run` for the counts: one swing held inside the target gives 1, two swings give 2, a miss
gives 0 and no contact sound. A deliberate damage-over-time zone is not a finding.

## 2. time-scale

Search:

```text
write, any    (Engine\.(time_scale|TimeScale)|\.timeScale|CustomTimeDilation)\s*[-+*/]?=[^=>]|SetGlobalTimeDilation
restore, any  create_timer|WaitForSeconds|SetTimer\(|setTimeout|unscaled|[Rr]ealtime|performance\.now
```

Finding when:

- A write below 1 has no restore at all, or the restore waits on scaled time. In Unity
  `WaitForSeconds` waits in scaled time and `WaitForSecondsRealtime` in real time. In Godot the
  `delta` passed to `_process` is scaled by `Engine.time_scale`. In a browser `setTimeout` and
  `performance.now()` run on real time, while a countdown fed by the game's own scaled `dt` stops
  at scale 0. For Unreal, check which clock the restoring timer uses in the installed version.
- The restart path and the scene-change path contain no reset of the scale.
- More than one place writes the scale, or an effect saves the old value and puts it back, so two
  overlapping requests can leave the wrong value.

Confirm: list every write with its restore and the clock that times it. `confirmed` for a missing
reset in a restart function that was read in full. `needs a run` for the leak itself: compare the
time scale after a normal hit, after the last hit and after a restart. A literal such as 60 ms with
no comparison of 0, 30 and 60 ms in `game-records/iterations.md` is a note, not a finding: 60 ms is only
the value in post 14's prompt.

## 3. restart-state

Search:

```text
restart, any   reload_current_scene|change_scene|LoadScene|OpenLevel|location\.reload|[Rr]estart|[Rr]etry|[Rr]eset
state, any     score|timer|elapsed|combo|lives|keys|pressed|buffer
survivors      autoload|static |DontDestroyOnLoad|GameInstance|addEventListener|setInterval|requestAnimationFrame|setAnimationLoop
```

Finding when the restart path leaves something from the previous run in place:

- Score, timers, time scale, velocity, held or buffered input that the restart function never
  assigns.
- Listeners or signal connections added per run and never removed, so their number grows with
  each restart.
- A second frame loop or interval started while the first still runs.
- State kept where a reload does not reach: Godot autoloads, Unity `static` fields and
  `DontDestroyOnLoad` objects, the Unreal `GameInstance`, module-level variables in a web game.

A page reload, or a full scene reload that recreates everything, is a valid reset. Say so when that
is what the project does.

Confirm: list the state written during play and tick off what the restart path resets. `confirmed`
for a variable that is written in play and absent from a restart function read in full. `needs a
run` for the behaviour: start with real key or touch input, fail, start again, then check score,
control state and the error console.

## 4. asset-records

Read `game-records/asset-ledger.json`: an object with an `assets` array; each entry has a `path` (a file
or a folder that covers everything under it) and a `license`. Then list the asset files. Leave out
everything under `game-records/`: the captures in `game-records/frames/` are records, not assets, and need no
licence entry.

```text
models   .glb .gltf .fbx .obj .blend .dae .usdz .vox .bvh
images   .png .jpg .jpeg .webp .tga .bmp .exr .hdr .ktx2 .dds .psd .aseprite
audio    .wav .ogg .mp3 .flac .aif .aiff .m4a
fonts    .ttf .otf .woff .woff2          video   .mp4 .webm
```

Finding when:

- An asset file is covered by no ledger entry, or the ledger does not exist.
- An entry has no `license`, or lacks what its licence requires. For example `CC-BY` entries need
  `title`, `author`, `source`, `licenseUrl` and `changes`; `CC0-1.0` needs `source`; `own` needs
  `author`; `generated` needs `source` and `notes`.
- An entry points at a path that no longer exists.

Report as a warning, not a finding: an entry with a non-commercial (`-NC`) or no-derivatives
(`-ND`) licence, with what it restricts.

Confirm: this dimension is static, so an uncovered file is `confirmed` once both lists were read.
A `CREDITS` or licence file beside the assets is worth one line ("recorded elsewhere, not in the
ledger"). Never guess a licence from a file name or a site: Poly Haven's own assets are CC0, while
Freesound sets terms per recording and itch.io per pack. Whether a record is true cannot be checked
here. The authoritative check is `/asset-pipeline:ledger-check`, which the user runs.

## 5. perf-claims

Search commit messages (`git log --oneline -n 200`), README, docs and comments:

```text
claim   faster|speed.?up|optimi[sz]|\bfps\b|frame ?time|draw ?calls?|for performance
```

Read `game-records/perf-log.jsonl`: one JSON object per line. Its fields include `label`, `at`, `commit`,
`device`, `resolution`, `route`, `seed`, `content` (optional: what the scene holds, such as
`trees=5000`), `targetFps`, `avgMs`, `p95Ms` and `drawCalls`.

Finding when:

- A claim has no pair of entries around the change it describes (match by `commit`, date or label).
- The two entries differ in `device`, `resolution`, `route` or `seed`, or in `content` when either
  states it. They are not comparable.
- A technique was introduced "for performance" (instancing, pooling, level of detail, culling)
  with no before and after numbers.
- A frame rate is quoted from a video or an example. A source video's frame rate does not show how
  fast the game runs, and 16.7 ms and 33.3 ms are example budgets.

Confirm: `confirmed` for a claim with no matching entry, once the log was read in full. `needs a
run` for whether the speed-up is real: same device, resolution, route and seed, before and after
(`perf-budget:benchmark-route`).

## 6. version-pins

Run the detector with `--json` for the pinned versions and the file that proves each. Then search
comments, docs, CI files and HTML:

```text
named   \br1\d\d\b|three@v?0\.\d+|Godot\s+\d\.\d|Unity\s+(6|20\d\d)|Unreal(\s+Engine)?\s+\d\.\d|\bUE\s?\d\.\d|Bevy\s+0\.\d+
```

Finding when:

- A comment, doc or CDN URL names a version other than the one the project files pin.
- The same library appears at two versions in one repository (a `package.json` entry and a CDN
  URL, two lockfiles).
- A declared range has no lockfile entry, so the installed version is unknown.
- Two engines are found and nothing says which one the game ships with.

Confirm: quote both lines; that is `confirmed`. An API that belongs to another version is `likely`
unless the installed package was read. A newer version existing upstream is not a finding, and the
audit never recommends an upgrade.

## 7. stacked-effects

Read `game-records/baseline.json` and `game-records/iterations.md` if they exist. Search for active techniques:

```text
any     bloom|ssao|ambient.?occlusion|ssr|screen.?space|god.?rays|volumetric|fog|color.?grad|tone.?mapping|depth.?of.?field|vignette|radial.?blur
web     EffectComposer|Pass\(|castShadow|receiveShadow|InstancedMesh
Godot   \w+_enabled\s*=\s*true      (inside environment resources: .tres, .tscn)
```

Unity volume profiles and Unreal post-process settings mostly live in asset files. Search them
only when they are text; otherwise list them under "Not checked".

Finding when several visual techniques are active (three or more is this checklist's working
threshold, not a number from the source document) and:

- no `game-records/baseline.json` exists, so no fixed frame was recorded to compare against;
- `game-records/iterations.md` has no entry for them, or one entry covers several;
- one commit or one function switched several on together (`git log --stat` shows it);
- an effect has no switch, so the same frame cannot be compared with it off and on.

Confirm: `confirmed` for the missing records and for a single commit that adds several, with the
list of techniques and their lines. `needs a run` for whether each effect earns its place: switch
it off against the baseline frame and check that the road edge and the target's silhouette stay
visible. The fix is one layer per step (`render-pipeline:staged-scene-build`; the user runs
`/render-pipeline:add-layer` for a single layer).
