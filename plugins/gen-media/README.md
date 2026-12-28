# gen-media

Working notes and a hardware preflight for the two GPU tools the source document names: ACE-Step
1.5 for music and MotionBricks for character motion. The narrator of post 16 says of them that they
are not AI plugins but tools that need a graphics card (00:38,7). The source document reports this
as the narrator's hardware warning and notes that no per-device list is given.

This plugin follows that. It installs neither tool, downloads no model and reaches no network
host. It tells you what each tool does and does not do, checks your hardware against what upstream
documents, and makes sure anything you generate is recorded as generated.

```
/plugin install gen-media --marketplace UmutKDev/oyun-atolyesi
```

Installing this plugin installs `studio-core` too. Every skill here starts from
`studio-core:engine-version-check`, and the tries are logged in the format `studio-core` gives.

## What is not installed

| Not installed by this plugin | What you do yourself |
| --- | --- |
| ACE-Step 1.5, its Python environment and its models (about 10 GB of core models) | Install it from `github.com/ACE-Music/ACE-Step-1.5` and start its local API server |
| MotionBricks, its checkpoints and TensorRT | Install it from `github.com/NVlabs/motionbricks` on a machine with an NVIDIA GPU |
| GPU drivers, CUDA, Python, `uv` | Whatever each upstream asks for |
| An MCP server | ACE-Step has none and is driven through its local REST API. None was seen in the MotionBricks files read; that repository was not searched for one |

Claude is told not to run install or download commands for these tools. If you ask for the
commands, it quotes upstream and you run them.

## Skills

| Skill | Triggered by | What it does |
| --- | --- | --- |
| `gpu-preflight` | you (`/gen-media:gpu-preflight`) | Runs the read-only hardware script and explains the result against both tools' documented requirements. |
| `music-with-ace-step` | Claude or you | What ACE-Step generates (music, not sound effects), the timing claims with the hardware each belongs to, the localhost REST flow, the cloud-address warning, and the ledger record for every kept file. |
| `motion-with-motionbricks` | Claude or you | What MotionBricks is (pose-to-pose in-betweening for one fixed skeleton), its four licences, and the three small trials: target skeleton, export, hardware fit. |

Agents: none. Hooks: none. Settings: none. MCP servers: none.

## The preflight script

```bash
node scripts/gpu-preflight.mjs    # from this plugin's folder
```

It reports the operating system, the architecture and the GPUs. NVIDIA cards are read through
`nvidia-smi`; on macOS it reads the chip name through `sysctl` and total memory. It makes no
network request and changes nothing. For each tool it prints one of four verdicts with the
documented requirement quoted beside it:

| Verdict | Meaning |
| --- | --- |
| meets documented minimum | The hardware is inside what upstream writes down as required |
| below documented minimum | A documented figure is not met |
| not supported on this hardware | Upstream documents no path for this kind of machine |
| unknown | The script could not read what it needs |

A documented minimum is not a performance promise. The script never says a tool will run well.
It detects NVIDIA GPUs and Apple Silicon only; AMD and Intel GPUs come out as `unknown`.
`nvidia-smi` reports a little less than the size a card is sold as (12282 MiB for a 12 GB card), so
VRAM is rounded to the nearest whole GB before it is compared with ACE-Step's 4 GB and 6 GB figures.
The output shows the reported MiB and the size it was counted as.

## Facts worth knowing before you install either tool

Read from upstream on 2026-12-28. Nothing was installed or run.

| | ACE-Step 1.5 | MotionBricks |
| --- | --- | --- |
| Generates | Music, 10 seconds to 10 minutes. Not sound effects | Motion between given poses, about 0.6 to 1.9 s per generation. Not text-to-motion |
| Hardware | CUDA GPU recommended; Apple Silicon, AMD, Intel and CPU paths documented. VRAM: 4 GB or more for DiT-only mode, 6 GB or more with the language model | NVIDIA GPU with TensorRT only. No VRAM minimum documented. No macOS path |
| Output | Audio files: `flac`, `mp3`, `opus`, `aac`, `wav`, `wav32` | An in-memory buffer for one fixed 30-joint skeleton. No BVH, FBX or glTF writer for human motion |
| Licence | Code and weights MIT | Code Apache-2.0, docs CC-BY-4.0, models under the NVIDIA Open Model Agreement, sample clips evaluation-only |
| Trap | Upstream's example config points at a cloud API, so prompts would leave your machine | The demos read the evaluation-only sample clips; motion for a shipped game needs other source poses |

The "song in under 10 seconds" figure belongs to an RTX 3090, and upstream does not say how long
the song is. The only length given with a time is 240 seconds in 1 second on an NVIDIA A100.

## Works with

| Plugin | Used for |
| --- | --- |
| `studio-core` (installed with this plugin) | reading the project's engine, one change per try, reading the scope of a claim |
| `asset-pipeline` | the ledger entry for every generated file (`license-ledger`; you can run `/asset-pipeline:record-asset`) |
| `game-audio` | sound effects and ambience, and measuring music against effects |
| `gamedev`, `threejs-skills` (linked upstream plugins) | audio mixing and animation playback in the engine |

Apart from `studio-core`, each of these is used only when it is installed; otherwise the skill
names it as a suggestion and continues.

## What it deliberately does not do

- It does not install, download, start or update either tool.
- It does not send a prompt anywhere except to the localhost address you confirm, and it searches
  and downloads nothing on its own.
- It does not estimate generation time. It reports upstream's figures with their hardware and asks
  for a measurement on your machine.
- It does not give legal advice. It states which licence covers which part and what was not read.
- It does not generate sound effects. That is a different need; see `game-audio`.

## Not verified

- No generation was run, so no time or memory figure for any hardware comes from this plugin.
- The song length behind the RTX 3090 claim; MotionBricks' VRAM need; the TensorRT runtime licence.
- Whether motion generated from MotionBricks' sample clips counts as a derivative of them.
- ACE-Step API field names were read from its documentation, not sent to a running server.
- The script's `nvidia-smi` path was tested with fixture text, not on a machine with an NVIDIA GPU.

## Basis

Source document: post 16 rows 03 (ACE-Step 1.5) and 04 (MotionBricks), the "Ayrım" row, the
section "16 · Üretim süresi kullanılan donanıma bağlı", and the tools-table rows for both tools.

## Türkçe

Bu eklenti iki araç için çalışma notları ve bir donanım ön denetimi sunar. Araçlar müzik için
ACE-Step 1.5, karakter hareketi için MotionBricks'tir. 16 numaralı gönderinin anlatıcısı bu ikisi
için "yapay zekâ eklentileri değil, ekran kartı isteyen araçlar" diyor. Kaynak belge bunu anlatıcının
donanım uyarısı olarak aktarır.

Eklenti bu araçların hiçbirini kurmaz, model indirmez ve ağa çıkmaz. Kurulumu ve çalıştırmayı siz
yaparsınız. Claude kurulum komutlarını sizin yerinize çalıştırmaz.

Üç skill vardır. `/gen-media:gpu-preflight` komutunu siz başlatırsınız. Komut işletim sistemini,
mimariyi ve ekran kartlarını okur, sonra her araç için dört sonuçtan birini verir: belgelenen en
düşük gereksinimi karşılıyor, altında kalıyor, bu donanımda desteklenmiyor ya da bilinmiyor.
Belgelenen en düşük gereksinim bir performans sözü değildir.

`music-with-ace-step`, ACE-Step'in müzik ürettiğini, ses efekti üretmediğini anlatır. Süre
iddialarını ait oldukları donanımla birlikte verir. "10 saniyenin altında" iddiası RTX 3090
içindir ve şarkının uzunluğu belirtilmemiştir. İstekler yalnızca kendi makinenizdeki adrese gider.

`motion-with-motionbricks`, aracın metinden hareket üretmediğini, verilen pozlar arasını
doldurduğunu anlatır. Dört ayrı lisansı ve örnek kliplerin yalnızca değerlendirme için olduğunu
belirtir. Hedef iskeleti, dışa aktarımı ve donanım uyumunu önce küçük bir örnekle denersiniz.

Üretilen her dosya, araç, model ve tohum bilgisiyle birlikte lisans kaydına "generated" diye yazılır.
Bu eklentiyi kurduğunuzda `studio-core` da kurulur.
