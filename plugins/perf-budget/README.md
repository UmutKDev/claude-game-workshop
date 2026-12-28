# perf-budget

Frame budgets, a repeatable benchmark run, and a before/after comparison that is refused when the
two runs were not taken under the same conditions.

The source document asks for one thing whenever a change can cost frame time: measure before and
after on the target device, at the same resolution, on the same route, with the same seed. This
plugin turns that into a record (`atolye/perf-log.jsonl` in the game project) and a tool that
compares two entries only when device, resolution, route and seed match, and the scene content too
when a run states it.

## Install

```
/plugin install perf-budget --marketplace UmutKDev/oyun-atolyesi
```

Installing this plugin installs `studio-core` too: every skill here starts from
`studio-core:engine-version-check`, and a run's conditions come from the baseline it describes.

## Skills

| Skill | Kind | What it does |
| --- | --- | --- |
| `frame-budget` | knowledge | Turns the project's target FPS into a budget per frame and judges a run on the 95th percentile, not the average. |
| `benchmark-route` | knowledge | Fixes start, route, camera, seed, resolution and device, then captures frame times and draw calls after a warm-up. One capture reference each for three.js, Godot, Unity and Unreal. |
| `draw-calls-and-instancing` | knowledge | Decides when many copies of one geometry and material justify instancing, and what instancing does not fix. |
| `/perf-budget:record-run <label>` | action, user-triggered | Captures a run under the baseline conditions and appends it to the log. Refuses to invent a missing condition or a target FPS. |
| `/perf-budget:compare-runs [before] [after]` | action, user-triggered | Compares two entries and explains the verdict. When conditions differ, names the field and says which run to repeat. |

Knowledge skills load when the conversation calls for them. The two actions run only when you type
them.

## Agent

| Agent | Tools | Use it for |
| --- | --- | --- |
| `perf-analyst` | Read, Grep, Glob, Bash, Edit, Write | Measuring one change before and after in its own context, and returning the comparison with its limits. It asks instead of guessing when a condition or the target FPS is missing. |

## Hook

| Event | Script | Behaviour |
| --- | --- | --- |
| SessionStart | `hooks/perf-status.mjs` | When `atolye/perf-log.jsonl` exists, adds two lines of context: the last run's label, its average and 95th percentile against its budget, its conditions, and the reminder that a new number is comparable only under the same device, resolution, route and seed. When the last run states `content`, both lines name it as a fifth condition. |

The hook prints nothing in a project without that file, and nothing when the file is malformed. It
has no settings.

## The tool

`scripts/perf-log.mjs` needs Node 18 or later and nothing else.

| Command | Does |
| --- | --- |
| `budget <fps>` | Prints the budget per frame, for example `16.7 ms per frame at 60 FPS`. |
| `record --label --device --resolution --route --seed --target-fps` with `--frame-ms` or `--frame-ms-file`, optional `--content`, `--draw-calls`, `--triangles`, `--notes`, `--file` | Appends one entry: frames, average, median, 95th percentile, maximum, budget, share of frames over budget. |
| `compare [--before <label>] [--after <label>] [--json] [--file]` | Compares two entries. Exit 3 when a condition differs. |

`--content "trees=5000"` records what the scene holds when that is the thing held constant. Once
either run of a pair states it, `compare` refuses the pair unless both state the same value. A flag
without its value, an unknown flag and a stray word (`compare a b`: labels follow `--before` and
`--after`) are refused with exit 2. `--draw-calls` and `--triangles` take whole numbers.

A frame counts as over budget when it exceeds the budget by more than 3 percent, and the 95th
percentile is judged the same way: a run that holds its target exactly measures a hair over
1000 / FPS on about half of its frames. The output lines say `(3% tolerance)`.

Write frame times in milliseconds with a decimal point. This is how the tool reads commas:

| Input | Read as |
| --- | --- |
| `16,7 16,6` (decimal commas, separated by spaces, semicolons or line breaks) | 16.7 and 16.6 |
| `16.1,16.9`, on one line or on several | a comma-separated list: 16.1 and 16.9 |
| `16,7,16,6` on one line | four frames: 16, 7, 16 and 6, with no error |
| a lone `16,7`; `16,7 16.6`; several lines that each hold `16,7,16,6` | refused as ambiguous, exit 1 |

The browser probe `skills/benchmark-route/probe/frame-probe.mjs` is a module without dependencies.
Copy it into a web game's dev build to capture frame times, and draw calls and triangles from a
three.js renderer.

## What it needs

- Node 18 or later on the machine that runs Claude Code.
- A game project. Conditions are read from `atolye/baseline.json`, which the `studio-core` plugin
  describes and creates.
- Optional: the linked `gamedev` and `threejs-skills` plugins. The skills point to
  `gamedev:performance-optimization` and `threejs-skills:threejs-performance` for engine detail and
  only name them as suggestions when they are not installed.

## What it deliberately does not do

- It does not set a target. 16.7 ms and 33.3 ms are the source document's examples for 60 and 30 FPS.
  The target comes from you and your target device.
- It does not profile. It records the gap between frames and the renderer's draw-call count; it
  does not say which function or shader is slow.
- It does not compare runs from different devices, resolutions, routes or seeds, or with a different
  stated scene content, and it does not estimate one device from another.
- It does not measure repeatability for you. The 3 percent band in the comparison is a fixed
  stand-in for run-to-run noise, and the 3 percent budget tolerance is a fixed value too.
- It does not install an engine, a browser or a package, and it reaches no network host.
- It does not treat a frame rate seen in a video as a measurement of any game.

## Tests

From the marketplace repository, on Node 18 or later (the tests are not part of the installed
plugin). `npm test` runs every test of the repository; the second line runs this plugin's files.

```
npm test
node --test tests/perf-budget/hooks.test.mjs tests/perf-budget/perf-log.test.mjs tests/perf-budget/frame-probe.test.mjs
```

The engine snippets in the capture references for Godot, Unity and Unreal were not run in those
engines. Each reference lists what to confirm against the installed version.

## Türkçe

perf-budget, bir değişikliğin kare süresine etkisini ölçer ve kaydeder. Kaynak belgenin kuralı şudur:
Ölçümü hedef cihazda, aynı çözünürlükte, aynı rotada ve aynı rastgelelik tohumuyla, değişiklikten
önce ve sonra yapın. Eklenti her ölçümü oyun projesindeki `atolye/perf-log.jsonl` dosyasına yazar.
Koşulları farklı olan iki ölçümü karşılaştırmaz. Bu eklentiyi kurduğunuzda `studio-core` da kurulur.

- `frame-budget`: Hedef FPS'i kare başına süre bütçesine çevirir. Sonucu ortalamaya değil, 95.
  yüzdeliğe göre değerlendirir.
- `benchmark-route`: Tekrarlanabilir bir ölçüm kurar. three.js, Godot, Unity ve Unreal için kare
  süresinin ve çizim çağrılarının nasıl ölçüleceğini anlatır.
- `draw-calls-and-instancing`: Instancing'in ne zaman işe yaradığını ve neyi çözmediğini açıklar.
- `/perf-budget:record-run <etiket>`: Bir ölçümü kaydeder. Eksik koşulu ya da hedef FPS'i uydurmaz, sorar.
- `/perf-budget:compare-runs [önce] [sonra]`: İki kaydı karşılaştırır. Koşullar farklıysa farklı alanı söyler.
- `perf-analyst` ajanı tek bir değişikliği önce ve sonra ölçer, sonucu sınırlarıyla birlikte raporlar.
- Hook, oturum başında son kaydı ve karşılaştırma koşullarını hatırlatır. Kayıt dosyası yoksa susar.

16,7 ms ve 33,3 ms, kaynak belgenin 60 ve 30 FPS için verdiği örnek bütçelerdir. Hedefi hedef
cihazınıza göre siz belirlersiniz. Bir videonun kare hızı oyunun çalışma hızını göstermez. Bir kare,
bütçeyi %3'ten fazla aştığında bütçe dışı sayılır. Sahnedeki nesne sayısını sabit tutuyorsanız
bu sayıyı `--content "trees=5000"` ile kaydedin. Bu değer iki ölçümde farklıysa ya da yalnız birinde
yazıyorsa araç karşılaştırmayı reddeder. Araca sayıları ondalık noktayla verin: `16.7`. Tek başına
`16,7` yazarsanız araç girdiyi belirsiz bulur ve kaydı reddeder.

Kurulum: `/plugin install perf-budget --marketplace UmutKDev/oyun-atolyesi`
