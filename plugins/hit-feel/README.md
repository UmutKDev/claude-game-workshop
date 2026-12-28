# hit-feel

Makes a hit read. With this plugin Claude first makes the hit correct: one swing damages one target
once, and damage, contact sound, sparks and the reaction pose all come from one hit event. Then it
adds impact layers one at a time, each with a test, and keeps hit stop and slow motion from leaking
into the rest of the game or swallowing the player's next command.

Install:

```
/plugin install hit-feel --marketplace UmutKDev/oyun-atolyesi
```

Installing it also installs `studio-core`, which it depends on: every skill here starts by reading
the engine version with `studio-core:engine-version-check`, and the records under `atolye/` follow
`studio-core:one-variable-iteration`.

## Skills

Claude loads these on its own when the situation fits.

| Skill | What it does |
| --- | --- |
| `hit-event-contract` | One attack, one target, one damage. Everything the player perceives about a hit subscribes to one event. Engine patterns for Godot, Unity, Unreal and three.js in `references/`. |
| `impact-layers` | Twelve layers (hit flash, reaction, knockback, impact sound, weapon trail, sparks, hit stop, camera shake, radial blur, emissive weapon, slow motion, fracture), each with what the player notices, how to apply it and how to test it. |
| `hitstop-and-time` | One owner of the time scale. A freeze ends on real time, restart and scene change reset the scale, overlapping requests resolve to the slowest. |
| `input-through-freeze` | Decides once what happens to a press made before, during and after a freeze, and tests that each is handled exactly once. |
| `finisher-conditions` | Slow motion, fracture and combo finishers fire only on the chosen end condition, and leave nothing behind after a restart. |
| `melee-hit-test` | Turns the five-row melee hit table into automated tests in the project's own runner. `references/test-table.md` holds the table with assertions. |

You start these. Claude does not run them on its own.

| Action | What it does | Writes |
| --- | --- | --- |
| `/hit-feel:hit-audit [path]` | Searches for every place damage is applied or hit feedback is played, every time-scale write and every input read a freeze could swallow. Reports file, line and the rule each breaks. | nothing |
| `/hit-feel:add-juice [layer]` | Adds exactly one impact layer to a hit event that is already correct, with the same checks before and after. Refuses to start when the hit contract is not in place, and says what is missing. | game files, one entry in `atolye/iterations.md`, captures in `atolye/frames/` |

## The kit

`skills/hit-event-contract/kit/hit-kit.mjs` is an engine-neutral reference with no dependencies.
It reads no clock: the caller passes time in, so every behaviour can be tested frame by frame.

| Export | What it models |
| --- | --- |
| `HitLedger` | A per-attack set of targets already hit, and the one hit event |
| `TimeScale` | Named requests that expire on real time; the slowest live request applies. `request` throws a `RangeError` for a scale outside 0 to 1, a time that is not a finite number, or a duration that is not a number of 0 or more. `value` throws one for a time that is not a finite number |
| `InputBuffer` | The policy for presses around a freeze: `latest`, `all` or `drop`. `clear()` drops pending presses on death, pause, restart and scene change |
| `framesFor` | How many frames a duration lasts at a frame rate |

A JavaScript game can copy the file into its source tree and import it. Other engines port the idea.
Its tests assert four of the five rows of the melee hit table. The knockback-beside-a-wall row
needs the engine's physics and has no kit test. Run them with
`node --test skills/hit-event-contract/kit/hit-kit.test.mjs`.

## Agents

| Agent | Tools | Give it | It returns |
| --- | --- | --- | --- |
| `combat-feel-engineer` | Read, Grep, Glob, Edit, Write, Bash | a project and one pass: `contract`, or one layer | the files changed, the counts before and after, and the checks it ran and did not run |
| `hit-contract-auditor` | Read, Grep, Glob, Bash | a path | findings with file, line and rule; it changes nothing |

## Hook

| Hook | Event | What it does |
| --- | --- | --- |
| `feel-lint` | PostToolUse on Edit, Write, MultiEdit | Speaks only in a game project. Reads only the text the edit adds. For a Write that is the new text minus the lines the file held before, taken from the tool result; a new file adds all of its text, and when the tool result does not say what was replaced the hook stays silent. If the added text writes a time scale (`Time.timeScale =`, `Engine.time_scale =`, `SetGlobalTimeDilation(`, `CustomTimeDilation =`, or in JavaScript and TypeScript a `timeScale` on the clock the game runs on, such as `game.timeScale =`), it reminds Claude of the three leaks: expiry on real time, reset on restart and scene change, overlapping requests. If it changes health or applies damage next to a per-frame overlap check (`OnTriggerStay`, `OnCollisionStay`, `get_overlapping_bodies`, `get_overlapping_areas`, `intersectsBox`, `intersectsSphere`), it reminds Claude of the once-per-swing rule. |

Each reminder is given once per file per session. The hook never blocks an edit, makes no network
request and always exits 0. It reads game source files only (`.gd`, `.cs`, `.cpp`, `.h`, `.hpp`,
JavaScript and TypeScript) and skips comment lines (`//`, and `# ` in GDScript). Outside a game
project it is silent, for both reminders and every file type. A game project has `atolye/`, or, in
its root or one folder below, an engine's project file (`project.godot`, `*.uproject`, Unity's
`ProjectSettings/ProjectVersion.txt`), a `package.json` that depends on a game library such as three
or phaser, or an `.html` file that pins three.js in an import map or CDN URL. Only a "yes" is
remembered for the session, because the session may be the one that creates the game.

It matches text and cannot tell whether code runs every frame, so each reminder ends with a way out:
a deliberate damage-over-time zone, or the speed of one animation, is named as such and left alone.
In JavaScript and TypeScript an animation action, mixer, tween or sprite has a `timeScale` of its
own, a playback speed and not the game's clock. A write counts only on an object whose name ends in
game, time, clock, world, app, engine, timing or debug (`this.time.timeScale`). An animation's
`walk.timeScale = 1.4` gets no note, and neither does a game clock kept under another name.

## Settings

Set it when installing with `--config key=value`. Later, pipe a JSON object to
`claude plugin configure hit-feel --values-stdin`; without the flag the command only lists the options.

| Setting | Values | Default | Effect |
| --- | --- | --- | --- |
| `feel_lint` | `true`, `false` | `true` | Turns the `feel-lint` reminders on or off. |

## What it needs

- Node 18 or newer on PATH, for the hook and the kit's tests.
- The `studio-core` plugin of this marketplace, installed with this plugin as its dependency.
- No packages and no network access.
- Optional, from this marketplace: `game-audio` for building and comparing the impact sound,
  `perf-budget` for measuring the cost of heavier layers, and `godot-bridge` or `unreal-bridge` for
  counting hits through the editor. Without them Claude names their skills as suggestions,
  continues, and reports the cost as not measured.
- Optional: the linked `gamedev` plugin for engine API detail (`game-feel`, `input-systems`,
  `godot-physics`, `unity-physics`, `unreal-niagara`). Without it Claude names those skills as
  suggestions and continues.

## What it deliberately does not do

- It does not give numbers to copy. 60 ms is the value one post's prompt asked for, and at 30 FPS it
  is about 1.8 frames. The duration is chosen by comparing 0, 30 and 60 ms in the project.
- It does not add a layer to a hit that double-fires. The contract comes first.
- It does not apply a list of effects in one pass.
- It does not prove a freeze length from a video. The game's own clock does that.
- It does not teach engine physics or input APIs. The linked catalog does.
- Its skills and agents never install a test runner, an engine, a package or a plugin. Only
  `studio-core` arrives with it, as the declared dependency.
- It does not mix or measure sound. The `game-audio` plugin of this marketplace does.

## Türkçe

`hit-feel`, oyuncunun vuruşu açıkça fark etmesini sağlar. Önce isabeti doğru hâle getirir: tek
savuruş, tek hedefe bir kez hasar verir. Hasarı, temas sesini, kıvılcımı ve tepki pozunu aynı isabet
olayına bağlar. Iskada temas sesi çıkmaz.

- Skill'ler isabet sözleşmesini, on iki darbe katmanını ve zaman ölçeğinin tek sahibini anlatır.
  Donma sırasındaki girdi, bitirici vuruş koşulu ve isabet testleri de buradadır.
- İki komutu siz başlatırsınız. `/hit-feel:hit-audit` kodu yalnızca okur ve bulguları dosya ile
  satır numarasıyla bildirir. `/hit-feel:add-juice` tek bir katman ekler, adımı
  `atolye/iterations.md` dosyasına, görüntüleri `atolye/frames/` klasörüne yazar. İsabet sözleşmesi
  yerinde değilse başlamaz ve neyin eksik olduğunu söyler.
- `combat-feel-engineer` önce sözleşmeyi, sonra her geçişte tek katmanı uygular.
  `hit-contract-auditor` dosya değiştirmez.
- `feel-lint` hook'u yalnızca oyun projesinde çalışır, başka klasörlerde sessiz kalır. Düzenlemenin
  eklediği satırlar zaman ölçeğini değiştiriyorsa ya da her karede çalışan bir temas kontrolünde
  hasar uyguluyorsa Claude'a ilgili kuralı hatırlatır. Her dosya için oturumda bir kez hatırlatır
  ve hiçbir düzenlemeyi engellemez. `feel_lint` ayarıyla kapatabilirsiniz.
- Bu eklentiyi kurduğunuzda `studio-core` da kurulur. Skill'ler başka hiçbir şey kurmaz.

Kaynaktaki 60 ms bir örnektir, hedef değildir. Süreyi aynı saldırıda 0, 30 ve 60 ms değerlerini
karşılaştırarak seçersiniz. Eklenti dışarıya veri göndermez. Çalışması için PATH üzerinde Node 18
veya daha yeni bir sürüm gerekir.
