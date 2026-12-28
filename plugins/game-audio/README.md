# game-audio

Impact sound for games, with measurements that say what they are. This plugin helps Claude build a
contact sound from layers, bind it to the hit event, compare two versions at matched level, and
check that the sound lands on the contact. It ships a script that measures recordings with FFmpeg.

It is part of the `oyun-atolyesi` marketplace and follows that marketplace's method: start from
what the player notices, change one thing at a time, and report separately what was run and what
could not be checked.

## Install

```text
/plugin install game-audio --marketplace UmutKDev/oyun-atolyesi
```

Installing this plugin installs `studio-core` too: every skill here starts from
`studio-core:engine-version-check`, and iteration entries use the format of
`studio-core:one-variable-iteration`.

## What it needs

| Need | For | If it is missing |
| --- | --- | --- |
| FFmpeg and FFprobe on PATH | `measure-audio`, `ab-compare`, `contact-sync-check`, and every `audio-measure.mjs` command | The skills say so and stop. Nothing is estimated and nothing is installed. |
| Node.js 18 or newer | Running the script | The script does not start. |
| A person who can listen | `ab-listening`, `ab-compare` | The result is reported as "measured only, not listened". No decision is recorded until someone has listened. |
| A screen recording with game audio | `contact-sync-check`, `ab-compare` | Only the code and sound-file checks are done. |

The plugin reaches no network host, and its script needs no packages.

## Skills

| Skill | Kind | What it does |
| --- | --- | --- |
| `impact-sound-layers` | knowledge | Builds a contact sound from a short attack, a low body and a tail. The swing sound stays with the swing; the contact layers play only on the hit event. |
| `loudness-measurement` | knowledge | Measures a file with the script and explains LUFS, LRA, dBTP and RMS dBFS: how they are arrived at and what they cannot tell. Carries the source notes' tables as worked examples. |
| `ab-listening` | knowledge | The listening method: same animation, base hit against the added layer, close output levels, one pass on the sound and one on the screen. |
| `sfx-ambience-music` | knowledge | An effect belongs to an event, ambience to a place, music is a third need. Names where each can come from and sends every file to the licence ledger. |
| `contact-sync-check` | knowledge | Compares level jumps in a recording's audio with the contact frame in its video, and reports the offset with its resolution. |
| `measure-audio` | action, user-triggered | `/game-audio:measure-audio <file> [segments]` runs the measurement and explains it in plain words. |
| `ab-compare` | action, user-triggered | `/game-audio:ab-compare <a> <b>` gives the gain, writes a level-matched copy, guides the two listening passes and records the outcome in `atolye/iterations.md`. |

Knowledge skills load when Claude judges them relevant. Action skills run only when the user types
them.

## Agent

| Agent | Tools | Use it for |
| --- | --- | --- |
| `sound-designer` | Read, Grep, Glob, Bash, Edit, Write | Planning and wiring impact sound layers to the hit event, measuring captures, and reporting what was heard separately from what was measured. |

## Hooks and settings

None. The plugin has no hooks and no user settings.

## The script

`scripts/audio-measure.mjs` has three commands:

```text
audio-measure.mjs measure <file> [--segments 2-5.8,6-11.25] [--highpass 1800] [--json]
audio-measure.mjs onsets  <file> [--highpass 1800] [--rise 12] [--json]
audio-measure.mjs match   <a> <b> [--json]
```

`measure` prints integrated loudness, loudness range and true peak, the loudest 100 ms window, and
the RMS level of the whole file and of each segment, both full band and above the high-pass cutoff.
`onsets` lists the times where the level jumps. `match` gives the gain that brings B to A's
loudness. The script works on a 24 kHz mono copy for RMS and uses FFmpeg's `loudnorm` for loudness,
the way the source notes measured their recordings.

Times are on the recording's clock: a video's late audio stream is padded with silence, so no
`start_time` correction applies. An attack at the very start of a file is listed as `0.000`.
`--highpass` and `--rise` take a number with a decimal point; a decimal comma, a non-number or a
cutoff outside 0 to 12000 Hz is refused with exit code 1. An option the command does not have, or a
mistyped one (`--rize 3`), is a usage error with exit code 2. The script never prints `NaN`.

Known limits: a file with less than about 0.4 s of signal has no loudness figure; `measure` says so
and still prints the RMS figures, and `match` exits with code 1. A sound shorter than a 50 ms or
100 ms window is measured whole. A steady music bed can hide hits from `onsets`.

## Records in the game project

| File | Written by | Content |
| --- | --- | --- |
| `atolye/iterations.md` | `ab-compare`, `sound-designer` | One entry per change, in the five-line format of `studio-core:one-variable-iteration`. Measured figures and the listener's words go inside `Check` and `Result`; `Decision` is `keep` or `revert`. |
| `atolye/baseline.json` | read only | The fixed test conditions a comparison reuses. |
| `atolye/asset-ledger.json` | read only | Source and licence of each sound file. The `asset-pipeline` plugin owns it. |

Everything under `atolye/` is a record. A capture kept there is not an asset and needs no licence
entry.

## What it deliberately does not do

- It does not set loudness targets, bus layouts or ducking. That is engine mixing; the upstream
  `gamedev:audio-design` skill covers it.
- It does not claim to hear. Listening results come from a person.
- It does not state a threshold in milliseconds for a late sound. The source gives none.
- It does not measure hit-stop time. An audio measurement of a mixed recording cannot do that.
- It does not copy a reference video's loudness into a game.
- It does not search the web, download sounds, create accounts or install FFmpeg.
- It does not record a decision nobody made. Without a listener there is no `keep` and no entry.
- It does not generate audio. ACE-Step, which generates music and not sound effects, belongs to the
  `gen-media` plugin.

## Türkçe

Bu eklenti oyundaki darbe sesini kurmak, ölçmek ve karşılaştırmak için hazırlandı. Temas sesi kısa
bir vuruş, alçak bir gövde ve uzayan bir kuyruktan oluşur. Savuruş sesi savuruşa, temas sesi ise
yalnızca isabet olayına bağlanır. Bu yüzden ıskada temas sesi çalmaz. Eklenti kurulurken
`studio-core` da kurulur.

Eklentide beş bilgi skill'i ve kullanıcının çağırdığı iki komut var. `/game-audio:measure-audio`
bir dosyayı ölçer ve sonucu sade bir dille açıklar. `/game-audio:ab-compare` iki kaydın seviyesini
eşitler, dinleme adımlarını yönetir ve sonucu `atolye/iterations.md` dosyasına `studio-core`
biçiminde yazar. Kimse dinlemediyse karar yazılmaz. `sound-designer` ajanı ses katmanlarını isabet
olayına bağlar ve ölçer. Eklentinin hook'u ve ayarı yok. Ağa da bağlanmaz.

Ölçüm komutları için FFmpeg kurulu olmalı. FFmpeg yoksa skill bunu söyler ve durur. Tahmini sayı
vermez, kurulum da yapmaz. Ölçülen sayılar birleştirilmiş ses kanalına aittir. Tek bir ses
katmanının seviyesini vermez ve oyun motorunun durma süresini ölçmez. Claude sesi duyamaz. Dinleme
sonucunu bir insan söyler, Claude yalnızca ölçer ve kaydeder.

Kaynak videonun ses yüksekliği oyuna taşınmaz, çünkü o kayıtta müzik ve anlatıcı da var. Sesin
temasa geç kalması için milisaniye cinsinden bir eşik de yok, çünkü kaynak böyle bir sayı vermiyor.
30 FPS'lik bir kayıtta bir kare 33 ms sürer ve karşılaştırma ancak bu çözünürlükte yapılabilir.
Ses dosyalarının kaynağı ve lisansı `asset-pipeline` eklentisindeki kayda işlenir.
