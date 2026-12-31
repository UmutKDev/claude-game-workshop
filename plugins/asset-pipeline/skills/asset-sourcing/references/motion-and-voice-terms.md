# Terms for motion and voices

Checked on 2026-12-31. Terms change: before relying on a line, read the linked page again and write that day into `retrieved`. This
is a reading of licence texts, not legal advice.

- **verified**: read in the primary source on the check date.
- **verified (weaker)**: read in a copy, a forum post or a report, because the source did not open.
- **unverified**: inference. Confirm it before acting on it.

The second column is about a game that is sold worldwide, by a small studio. Where it says no, one clip in the build is enough to
make the finished scene unusable, so settle it before anything is animated.

## Motion

| Source | In a sold game | What binds | Mark and source |
| --- | --- | --- | --- |
| Quaternius, Universal Animation Library [1](https://quaternius.itch.io/universal-animation-library) and [2](https://quaternius.itch.io/universal-animation-library-2) | yes | CC0, also for the raw files. The free part of each holds about 42 clips: library 1 a talking idle and four sitting clips, library 2 a phone idle, a yes and a no, and no sitting. One humanoid rig, FBX and GLB. Library 1 stands at 3.0 and library 2 at 2.2; both carry clips with and without root motion. Version 2.0 of library 1 renamed the bones and played too slowly (24 instead of 30 frames a second, mended in 2.1), so write the version down. Most other packs of the author are CC0 too; some newer ones stand under [a licence of their own](https://quaternius.com/license.html), which forbids passing the files on: read the licence line of each pack | verified; the number of clips weaker, counted on the pack's picture |
| CMU motion capture | yes, as part of a product | The data may not be resold, converted or not. CMU asks for a line in the credits that names mocap.cs.cmu.edu. No fingers were recorded. A converted copy can have stricter terms: the FBX set [on 4TU](https://data.4tu.nl/datasets/0448aab2-3332-449f-a8e2-d208cb58c7df) is CC BY-NC, not for a sold game | weaker: the notice was read on the 4TU page. [A BVH conversion](https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt) quotes an older one without the ban on resale: follow the stricter. CMU's page did not open |
| Mixamo | yes, inside the game | The files go to nobody outside the product, not even free: keep them out of a public repository. [Adobe's terms](https://www.adobe.com/legal/terms.html) (3 October 2025, section 3.6) say so for its content files without naming Mixamo, and section 17 forbids training a model on them. [Additional terms of 2021](https://wwwimages2.adobe.com/content/dam/cc/en/legal/servicetou/Mixamo-Addl-Terms-en_US-20210623.pdf) name Mixamo and forbid using it, or anything made from it, to create, train, test or improve an AI system. Whether a browser game that serves plain GLB files passes them on is an open question | verified for the terms; weaker for Mixamo itself, from [a forum FAQ](https://community.adobe.com/questions-696/mixamo-faq-licensing-royalties-ownership-eula-and-tos-589400), because Adobe's help page refused |
| [NVIDIA Kimodo](https://github.com/nv-tlabs/kimodo): motion from text and key poses | yes, with the Kimodo-SOMA models | Code Apache-2.0, models under the NVIDIA Open Model License. The SMPL-X variant is for internal research only. Needs an **NVIDIA** card, about 17 GB, or under 3 GB with the text encoder on the processor, and access to a gated Llama 3 model. Newest models: SOMA-RP 1.2. Writes NPZ, and BVH only with `--bvh`; at most 10 seconds for each prompt. Unreal 5.9 carries it as an experimental plugin (about 18.5 GB on first use) | verified |
| [BONES-SEED](https://bones.studio/info/seed-license) | only below 1,000,000 USD of revenue a year | Visible credit in a fixed wording with a link (section 8), and the raw motion must not be extractable from the game. The text names rendered animation and not baked clips: ask in writing first. Above the limit, or when the company is sold or changes control, tell the licensor within 30 days; the free licence ends 30 days after the event, also for clips already in the game | verified |
| [GVHMR](https://github.com/zju3dv/GVHMR/blob/main/LICENSE): motion from video | no | Commercial animation for entertainment is not licensed since 14 December 2026, and older versions were non-commercial. A tool built on it inherits that | verified |
| Any tool that loads [SMPL](https://smpl.is.tue.mpg.de/modellicense.html) or [SMPL-X](https://smpl-x.is.tue.mpg.de/modellicense.html) | no, without a commercial licence from its makers | The free licences allow non-commercial research, education and art, and forbid making anything else for commercial purposes. [SMPL-Body](https://smpl.is.tue.mpg.de/bodylicense.html) alone, one mesh with its rig, is CC BY 4.0; it does not clean motion that the full model made | verified |
| [HY-Motion 1.0](https://github.com/Tencent-Hunyuan/HY-Motion-1.0/blob/master/License.txt) | no | The licence leaves out the European Union, the United Kingdom and South Korea, for the generated motion too | verified |

Ask of every tool that turns video into motion which model runs inside it, and read that licence as well. The wrapper's own licence
says nothing about it.

### More ready clips

Three questions, because each has caught somebody: may they go into a sold game, may the raw files lie in a public repository, and may an AI work with them.

| Source | Sold game | Raw files in a public repository | With AI | What binds, and source |
| --- | --- | --- | --- | --- |
| [KayKit Character Animations](https://kaylousberg.itch.io/kaykit-character-animations) | yes | yes | nothing against it | CC0. 161 clips for people, on a middle and a large rig, FBX and glTF. The Blender files cost money. Verified |
| [Quaternius animals](https://quaternius.com/packs/ultimateanimatedanimals.html) | yes | yes | nothing against it | CC0. 12 animals with more than 12 clips each. Verified |
| [Mesh2Motion's clips](https://mesh2motion.org/) | yes | yes | nothing against it | CC0, over 170 clips for people, birds, horses, foxes, fish, spiders and more. Verified |
| [100STYLE](https://www.ianxmason.com/100style/) | yes, with credit | yes, with credit | not named | CC BY 4.0. Walking and running in 100 manners, BVH, 60 frames a second. Clips begin and end in a T-pose: cut them by the table that comes with it. Verified |
| [LaFAN1](https://github.com/ubisoft/ubisoft-laforge-animation-dataset/blob/master/license.txt), [Bandai Namco](https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset) | no | not asked | not asked | non-commercial licences. Verified |
| [Unity Asset Store](https://unity.com/legal/as-terms) | yes, built in; other engines too, by Unity's support | no | not as input without consent | players must not be able to take the files out. Verified |
| [Synty](https://syntystore.com/pages/one-time-purchase-licence) | yes, every engine | no | not for data sets or making generative AI | not for products that are themselves a kit for games, for worlds of the metaverse kind, NFT or blockchain. Verified |
| [MoCap Online](https://mocaponline.com/pages/standard-license) | yes, so that clips cannot be taken out | no | only with written permission, private use too | Verified |
| [Fab, standard licence](https://www.fab.com/eula) | yes, every engine | no; a private one is allowed | each page says "Allows usage with AI" | Verified |
| Epic's Game Animation Sample (Fab) | yes in Unreal; elsewhere not settled | no | **No** | [the question what that means for a coding assistant](https://forums.unrealengine.com/t/noai-content-inputs-or-training-inputs/2838630) had no answer on the check date. That it is for Unreal only is a report of 2024: weaker |

"No AI" was written about training and generating. Whether it also means an assistant that opens the project is open. Tell the user before you read such a file, and let them decide.

### Without an NVIDIA card

| Wish | Tool | Know |
| --- | --- | --- |
| A skeleton and clips for a model that has none | [Mesh2Motion](https://mesh2motion.org/), in the browser or as a program | free, MIT. Reads GLB, glTF, FBX and DAE, writes GLB and FBX. Mixamo does people only and takes no GLB, by [the maker of a competing tool](https://voyager.so/blog/mixamo-alternative) (weaker) |
| Motion from a video | [Kinesia](https://github.com/flyaurelien/kinesia) | runs on Apple chips with 32 GB, slower and not measured there. It holds planted feet and brings skills for Claude Code. Inside runs Meta's SAM 3D Body, whose [licence](https://github.com/facebookresearch/sam-3d-body/blob/main/LICENSE) allows sold products and forbids military use |
| Motion from words | [ARDY on a Mac](https://github.com/trev222/ardy-macos-tools) | an M5 Max with 128 GB: 2 to 4 s for 4 seconds of motion, minutes for the first. Writes JSON, no GLB or FBX. The model stands under NVIDIA's open model terms |
| The same in a cloud | [Animatica](https://animatica.ai/legal/terms), [Rokoko](https://www.rokoko.com/terms-of-use) | 10 generations a month free through a Blender add-on, sold games allowed; 5 text clips and 30 s of video a month free, best for idles and plain walking |
| Posing by hand with help | [Cascadeur](https://cascadeur.com/plans) | the free plan is non-commercial and saves only its own files. The Indie plan writes FBX and glTF below 100,000 USD a year |

None of these was run. The user installs what they choose and enters their own accounts.

## Voices

| Source | In a sold game | What binds | Mark and source |
| --- | --- | --- | --- |
| The user's or a team member's own voice | yes | Record it as `own`. The words can be somebody else's: a translated or quoted line has an author too | unverified |
| An actor or a friend | as agreed in writing | Write down the game, sequels, advertising, and whether a machine may copy or change the voice. The actors' association NAVA offers [a one-page rider](https://navavoices.org/ai-rider/) that forbids cloning and training. The [union agreement of 2025](https://www.sagaftra.org/sites/default/files/2022-2028%20SAG-AFTRA%20IMA%20MOA%20FINAL%2020251218.pdf) asks for conspicuous written consent to a digital copy; it binds its signatories, not everybody | verified |
| [Kokoro](https://github.com/hexgrad/kokoro) | yes, by its licence, as audio files | Apache-2.0; the installation brings GPL code, which files do not carry. No Turkish and no German | verified for the licence; upstream does not spell out terms for the sound itself |
| [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) | yes, by its licence | Apache-2.0. Ten languages, German among them, Turkish not. One model makes a voice from a description; the base models copy a voice from a few seconds of sound, and the consent for that is the user's to get | verified for the licence; nothing was read on the sound itself |
| [VoxCPM2](https://github.com/OpenBMB/VoxCPM) | yes, by its licence | Apache-2.0 for code and weights. 30 languages, Turkish and German among them. Makes a voice from a description. Its card forbids impersonation, asks that the sound be labelled as generated, and does not name the licences of its training speech | verified |
| [Chatterbox Multilingual](https://github.com/resemble-ai/chatterbox) | yes, by its licence | MIT. 23 languages, Turkish and German among them. Its makers call it retired since August 2026. Every file carries an inaudible watermark. The built-in voice belongs to nobody named: give it a recording of a person who agreed | verified |
| [Kitten TTS 2 Mini](https://huggingface.co/KittenML/kitten-tts-2-mini) | yes, by its licence | Apache-2.0. 16 languages, two Turkish voices, both of women. 48 or 83 MB. Its card says that it runs on the processor | verified on 2026-12-31 |
| [Antalia-2 Mini](https://huggingface.co/cloud0day3/antalia-mini) | yes, by its licence | Apache-2.0 for code and weights. Turkish only, one man's voice that belongs to no real person, about 31 MB. Its Python package brings a dictionary package marked GPL-3.0-or-later: ship the sound files and not the program | verified on 2026-12-31 |
| [Piper](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md) | voice by voice | The engine is GPL-3.0. Its list of voices cleared for commercial use has German ones and no Turkish one: [the only Turkish voice](https://huggingface.co/rhasspy/piper-voices/blob/main/tr/tr_TR/dfki/medium/MODEL_CARD) rests on CC BY-NC-SA recordings | verified |
| [XTTS-v2](https://huggingface.co/coqui/XTTS-v2/blob/main/LICENSE.txt), [MMS-TTS](https://huggingface.co/facebook/mms-tts-tur) | no | Non-commercial; for XTTS-v2 the text names the generated sound as well | verified |

None of these was installed, and nobody has listened to one. A language on a list says nothing about how it sounds: have a native
speaker hear three lines before a table of lines is spoken.

## What the stores ask

| Store | Asks | Mark and source |
| --- | --- | --- |
| Steam | A description of what was made with the help of AI, ships with the game and is met by players: pictures, sound, story and translation are its examples, edited by hand or not. Content generated while the game runs is asked about separately, with the guards against illegal content. Help from AI in the development tools is not what it is after. By [a press report of January 2026](https://www.pcgamer.com/software/ai/steam-updates-ai-disclosure-form-to-specify-that-its-focused-on-ai-generated-content-that-is-consumed-by-players-not-efficiency-tools-used-behind-the-scenes/) the form asks about marketing material too: trailers, store pictures | the report weaker; the rest verified, in the [public page on the content survey](https://partner.steamgames.com/doc/gettingstarted/contentsurvey); the form itself is behind a login |
| itch.io | The AI disclosure on the project's edit page, by kind: graphics, sound, text, code. Enforced strictly on pages for assets, soundtracks, physical games, comics and books | verified, in the [quality guidelines](https://itch.io/docs/creators/quality-guidelines#ai-disclosure); the names of the kinds weaker |

Every `generated` entry of the ledger that reaches a player, the store page or a trailer belongs into these answers. The user gives them.

## From source to ledger entry

| Where it came from | `license` | Into `notes` |
| --- | --- | --- |
| Quaternius animation library | `CC0-1.0` | library, version, free or paid part |
| CMU motion capture | `custom` | subject and trial number, which conversion and its own licence, the usage words with the day they were read |
| Mixamo | `custom` | name of the clip, the version of Adobe's terms, "raw file not in a public repository, no AI training" |
| KayKit, Mesh2Motion | `CC0-1.0` | pack or clip, version or day |
| 100STYLE | `CC-BY-4.0` | manner and take, where it was cut, the credit line |
| BONES-SEED | `custom` | day of access, revenue on that day, names of the clips, the credit line, the written answer about baked clips |
| Kimodo, Qwen3-TTS, VoxCPM2, Chatterbox, Kokoro, Kitten TTS, Antalia | `generated` | exact model and version, prompt or text, the licence of the model with its date; for a copied voice, who agreed to it and where that is written |
| An actor | `custom` | what the contract allows and where it lies, not its text |
