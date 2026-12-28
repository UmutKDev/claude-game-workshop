# browser-game

Starts a browser game the way the source notes describe: one action, one goal, one fail condition and
a fast retry, built from primitives, with controls and camera working before anything visual. The
plugin ships a three.js slice with no build step whose rules are pure state that node can test, and
a playtest procedure that keeps real input, synthetic checks and unrun checks apart.

Install:

```
/plugin install browser-game --marketplace UmutKDev/oyun-atolyesi
```

Installing it installs `studio-core` too. Every skill here starts from that plugin's version check
and keeps its records in the `atolye/` folder that `studio-core` defines.

## Skills

Claude loads these on its own when the situation fits.

| Skill | What it does |
| --- | --- |
| `real-input-playtest` | The playtest method: start, fail on purpose and restart with real key or touch input, then score, control state and console errors. Keeps real input, synthetic checks and unrun checks apart, and lists the template's URL parameters. |
| `restart-and-state-reset` | Lists everything a restart must return to its initial value (score, timers, time scale, velocity, held and buffered input, spawned objects, listeners, the loop, audio, the random sequence), how to test it by comparing snapshots, and why a page reload is not a restart test. |
| `follow-camera-readability` | For any engine, not only the browser: tunes follow distance, height and look-ahead on plain volumes before any effect. Judged by two camera settings on the same turn at the same speed. |
| `web-version-facts` | Reads the installed three.js revision from the lockfile or the import map, keeps it, and checks every API taken from guidance for another revision before it is used. |

You start these. Claude cannot run them on its own.

| Action | What it does | Writes |
| --- | --- | --- |
| `/browser-game:new-slice [idea]` | Reduces the idea to one action, one goal, one fail condition and fast retry, copies the template, then settles controls and camera. Asks before copying over any file, before running a server, and before opening a page that downloads three.js. | the template files in the folder you choose |
| `/browser-game:playtest [url]` | Runs the `real-input-playtest` sequence on one build with the browser tool the session has. With none, it gives you the steps and reports the playtest as not performed. | nothing |

## The template

`skills/new-slice/template/` is a blockout-stage slice: a box on a strip, five markers to collect,
obstacles to avoid, a timer.

| File | Role |
| --- | --- |
| `index.html` | Page, touch buttons, and an import map that pins `three@0.188.0` from cdn.jsdelivr.net |
| `src/game.js` | Rules as pure state with no three.js import: seeded generator, fixed-step `update(state, input, dt)`, `reset(seed)`, `snapshot(state)` |
| `src/input.js` | Arrows and WASD, Enter or Space to start, R to restart, touch buttons. Held keys are dropped on restart and on window blur |
| `src/params.js` | The URL parameters, parsed by one pure function |
| `src/main.js` | Scene from primitives, follow camera with named constants, one directional light with a shadow, debug overlay, `window.__game` |
| `src/selftest.js` | `?selftest=1`: start, fail, restart, win with scripted input; result in `window.__selftest` and `<pre id="selftest">` |
| `tests/` | The rules and the URL parameters tested in node: `node --test`, 16 tests |

| URL parameter | Effect |
| --- | --- |
| `?seed=<n>` | Picks the level. The same seed gives the same level on every load. |
| `?selftest=1` | Runs the scripted check. A fast regression check with synthetic input, not a playtest. |
| `?shadows=0` | Turns shadow mapping off. It is on by default, so a frame without this parameter already contains a visual layer. |
| `?capture=<width>x<height>` | For before and after frames: fixes the canvas to that size at pixel ratio 1 and hides the message, the debug panel and the touch buttons. Record the size as `resolution` in `atolye/baseline.json`. |

- The overlay shows frame time, draw calls, seed, state, score and time. The frame figure is wrong
  while the tab is hidden or in the background, because the browser slows animation frames there.
- Restart builds a new state object and discards the old one, so nothing is carried over.
- `window.render_game_to_text` exposes the state snapshot for the runner of the linked
  `gamedev:web-game-playtest` skill.

## What was checked in a real browser

The template was loaded in a real browser once, after it was built and before `?shadows=0` and
`?capture=` were added.

| Checked there | Result |
| --- | --- |
| Loading, with real input | three.js 0.188.0 loads from the CDN, the scene renders, the console has no errors, a real Enter starts the run, real arrow keys move the box, a real R restarts to a fresh state |
| Only through the self-test (synthetic input) | all 8 steps pass, which is the only browser evidence for the fail path and the win path |
| Not checked in a browser | the on-screen touch buttons (the self-test writes the input object and never presses them; their wiring is tested in node against a fake page), `?shadows=0` and `?capture=` (tested in node against a stand-in for three.js), saving a captured frame, any second browser or a phone |

## Agent

| Agent | Tools | Give it | It returns |
| --- | --- | --- | --- |
| `web-playtester` | Read, Grep, Glob, Bash | project path, URL of a served build, seed | a fixed report: real-input rows, synthetic results, checks not run with reasons, console output |

It changes no file, installs nothing and starts no server. It can drive a browser only through an
automation library the project already has; without one it reports the browser checks as not run.

## Hooks and settings

None. This plugin adds no hook and has no settings.

## What it needs

- The `studio-core` plugin of this marketplace. It is declared as a dependency and installed with
  this plugin.
- A current browser, and a static file server to open the slice over http. A `file://` address does
  not load module scripts.
- Network access to `cdn.jsdelivr.net` when the page loads, because the template takes three.js from
  that CDN. This is the only host the plugin's files reach, and only from the user's browser. Claude
  asks before it opens the page.
- Node 18 or newer for `node --test`. Optional: the page runs without it.
- Optional: the `render-pipeline`, `perf-budget` and `hit-feel` plugins of this marketplace, and the
  linked `threejs-skills` and `gamedev` plugins. Without them Claude names their skills as
  suggestions and continues.

## What it deliberately does not do

- It does not add fog, particles, post-processing or models. Visual layers come after the loop
  works, one at a time.
- It does not change the three.js version a project already has. The pin in the template is for
  empty projects.
- It does not call the self-test a playtest, and it does not report a playtest it could not perform.
- It does not teach three.js. The linked catalogs do.
- It does not install a package, a browser or a plugin, and it does not start a server or fetch
  anything from the network without asking.
- It does not measure frame budgets. The `perf-budget` plugin of this marketplace does.

## Türkçe

`browser-game`, bir oyun fikrini tarayıcıda oynanabilen küçük bir bölüme çevirir. Bölümde tek oyuncu
eylemi, bir hedef, bir başarısızlık koşulu ve hızlı yeniden deneme bulunur. Kontroller ve kamera
çalışmadan görsel katman eklenmez. Eklentiyi kurduğunuzda `studio-core` da birlikte kurulur.

- `/browser-game:new-slice` komutunu siz başlatırsınız. Komut, build adımı gerektirmeyen bir three.js
  şablonunu seçtiğiniz klasöre kopyalar. Var olan bir dosyanın üzerine yazmadan önce size sorar.
- Oyun kuralları `src/game.js` dosyasında durur ve three.js'e bağlı değildir. Kuralları
  `node --test` ile tarayıcı açmadan sınayabilirsiniz.
- `/browser-game:playtest` oyunu gerçek tuş veya dokunma girdisiyle başlatır, bilerek başarısız olur
  ve yeniden başlatır. Yöntem `real-input-playtest` skill'inde yazılıdır.
- `?selftest=1` yapay girdiyle çalışır. Gerçek girdiyle yapılan playtest'in yerine geçmez.
- `?shadows=0` gölgeleri kapatır. `?capture=<genişlik>x<yükseklik>` tuvali o boyuta sabitler ve
  ekrandaki yazıları gizler. Böylece önceki ve sonraki kare aynı koşulda alınır.
- `follow-camera-readability` yalnızca tarayıcı için değildir, her oyun motorunda kullanılır.

Şablon gerçek bir tarayıcıda bir kez denendi. Yükleme, Enter, ok tuşları ve R gerçek girdiyle
çalıştı. Dokunma düğmeleri, `?shadows=0` ve `?capture=` tarayıcıda denenmedi. Şablon three.js'i
`cdn.jsdelivr.net` adresinden 0.188.0 sürümüyle yükler. Projenizde three.js zaten varsa eklenti o
sürümü korur. Eklenti hiçbir şey kurmaz ve hook içermez.
