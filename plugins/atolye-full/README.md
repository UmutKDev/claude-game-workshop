# atolye-full

A bundle. It installs everything `atolye` installs, plus the two skill catalogs this marketplace links
from other repositories. It has no skills, hooks or scripts of its own.

| Installed by this bundle | Source |
| --- | --- |
| `atolye` (seven core plugins) | this repository |
| `gamedev` (router and 82 skills for 12 engines) | gamedev-skills/awesome-gamedev-agent-skills, Apache-2.0 |
| `threejs-skills` (18 three.js skills for r188) | CloudAI-X/threejs-skills, MIT |

Install:

```
/plugin install atolye-full --marketplace UmutKDev/oyun-atolyesi
```

Two things to know before choosing this bundle over `atolye`:

- `gamedev` adds 83 skill descriptions to every session's skill listing. If that is more than you need,
  install `atolye` and add a smaller upstream bundle from the upstream marketplace instead.
- The linked catalogs are pinned to a reviewed commit, so they do not follow upstream automatically.
  `references/registry.json` records the pins.

## Türkçe

Bu bir paket eklentidir. `atolye` paketinin kurduğu her şeyi ve başka depolardan bağlanan iki skill
kataloğunu kurar: `gamedev` ve `threejs-skills`.

`gamedev` her oturumun skill listesine 83 açıklama ekler. Bu size fazla geliyorsa `atolye` paketini
kurun ve ihtiyacınız olan küçük paketi kaynak pazaryerinden ayrıca ekleyin. Bağlı kataloglar
incelenmiş bir commit'e sabitlidir, kaynak depoyu kendiliğinden izlemez.
