# atolye

A bundle. It installs the seven core plugins of the oyun-atolyesi marketplace in one step and has no
skills, hooks or scripts of its own.

| Installed by this bundle | What it adds |
| --- | --- |
| `studio-core` | the working method, engine and version facts, the verification report check |
| `render-pipeline` | visual layers added one at a time |
| `hit-feel` | the hit-event contract and impact layers |
| `game-audio` | impact sound layering and loudness measurement |
| `asset-pipeline` | the licence ledger and its commit gate |
| `perf-budget` | frame-time records and like-for-like comparison |
| `browser-game` | a three.js playable slice and playtesting |

Install:

```
/plugin install atolye --marketplace UmutKDev/oyun-atolyesi
```

The editor bridges (`godot-bridge`, `unreal-bridge`, `blender-bridge`) and `gen-media` are not part of
this bundle, because each depends on software you install yourself. Install the ones you use.
For the linked skill catalogs as well, install `atolye-full` instead.

## Türkçe

Bu bir paket eklentidir. Pazaryerinin yedi çekirdek eklentisini tek adımda kurar. Kendi skill'i,
hook'u ya da betiği yoktur.

Editör köprüleri ve `gen-media` bu pakete dâhil değildir, çünkü her biri sizin kurduğunuz bir yazılıma
bağlıdır. Kullandığınız motorun köprüsünü ayrıca kurun. Bağlı skill kataloglarını da istiyorsanız
`atolye-full` paketini kurun.
