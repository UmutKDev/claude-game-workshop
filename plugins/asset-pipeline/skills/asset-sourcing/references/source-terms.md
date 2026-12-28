# Source terms: Poly Haven, Freesound, itch.io

Checked on 2026-12-28. Terms change. Before relying on a line here, read the linked page again and
write the day you read it in the ledger entry's `retrieved` field.

How each line is marked:

- **verified**: read in the primary source on the check date.
- **verified (weaker)**: read through a fetch tool that returns extracted text. The wording was not
  checked byte for byte.
- **unverified**: inference or memory. Confirm it before acting on it.

## Poly Haven

| Fact | Mark | Read at |
| --- | --- | --- |
| Every asset on the site (HDRIs, textures, 3D models) is licensed CC0 | verified | https://polyhaven.com/license |
| Use for any purpose, commercial work included. No credit is required, though it is appreciated. Assets may be redistributed, also inside a product that is sold | verified | same page |
| The site's own content is not CC0: logo, example renders, text | verified | same page, terms section 4.1 |
| Scraping the website or mining its data without permission is prohibited | verified | same page, terms section 3.2 |
| The public API at `api.polyhaven.com` is free for everyone, commercial use included, with no login and no API key on the default endpoints. Announced 18 July 2026 | verified | https://polyhaven.com/our-api and the API terms in `Poly-Haven/Public-API` (`ToS.md`) |
| Every API call must carry a Referer header or a User-Agent that names the calling software. A generic name such as `curl` does not identify the caller | verified | API terms 2.4, https://polyhaven.com/llms.txt |
| A product that shows Poly Haven content through the live API must make clear to its users where the content comes from. This applies to the live API only, not to CC0 files once downloaded | verified | API terms 2.5 |
| Endpoints: `/types`, `/assets` (with `type` = `hdris`, `textures`, `models` or `all`), `/search` (needs `q`), `/info/{id}`, `/files/{id}` (per file: `url`, `size`, `md5`) | verified | `https://api.polyhaven.com/api-docs/swagger.json` |
| An asset's page is `https://polyhaven.com/a/{slug}` | verified | https://polyhaven.com/llms.txt |
| HDRIs come as `hdr` and `exr`, 1k to 24k. Textures come as separate maps in `jpg`, `png` or `exr` at 1k, 2k, 4k and 8k, and packaged as `blend`, `gltf`, `mtlx`. Normal maps come in two conventions, `nor_dx` and `nor_gl`. Models come as `blend`, `gltf`, `fbx`, `usd` with maps at 1k to 8k | verified on two sampled assets only; the set of maps differs per asset | live `/files/{id}` responses |
| The site states that its assets are made by people, with no generative AI | verified | https://polyhaven.com/llms.txt |
| Rate limits of the API | unverified: not documented in the pages read | |

## Freesound

| Fact | Mark | Read at |
| --- | --- | --- |
| The licence is chosen per sound by its uploader: CC0, CC BY 4.0 (attribution) or CC BY-NC 4.0 (attribution non-commercial). An older fourth licence, Sampling Plus 1.0, remains on some uploads | verified | https://freesound.org/help/faq/ |
| Freesound's own summary, which it says is not legal advice. CC0: do nearly anything except claim to be the author. Attribution: always credit the creator. Non-commercial: as attribution, and the work it is used in may not earn money. Sampling Plus: as non-commercial, and no commercial advertising | verified | same page |
| The credit Freesound asks for: the sound's name in quotes, "by" and the username, the sound's own URL (`https://freesound.org/s/<id>/`), and the licence. A work short on space may link to a page that lists them | verified | same page |
| Remixes: a sound built from an attribution or non-commercial sound cannot be released as CC0, and one built from a non-commercial sound cannot be released as attribution. A later user credits both creators | verified | same page |
| A licence tag is not a guarantee of rights: sounds are uploaded by users, and the FAQ acknowledges that infringing uploads occur | verified | same page |
| An API exists (version 2). Every call needs an API credential, which requires a Freesound account | verified | https://freesound.org/docs/api/ |
| Downloading the original file needs OAuth2. Previews (`ogg`, `mp3`) do not, but the call still needs the API token | verified | same documentation |
| Limits: 60 requests a minute and 2000 a day; 30 a minute and 500 a day for downloads and uploads | verified | same documentation |
| The API returns a `license` value per sound | verified that the field exists; unverified whether the value is a URL or a label, because no call was made | same documentation |
| Commercial use of the API is negotiated case by case with UPF. A sound's licence is separate from the API terms | verified | https://freesound.org/help/tos_api/ |
| Older uploads may carry a 3.0 licence URL instead of 4.0 | unverified. Read the version from the licence link on the sound's page | |

## itch.io game assets

| Fact | Mark | Read at |
| --- | --- | --- |
| The licence is set per project by its creator. itch.io imposes none | verified (weaker) | https://itch.io/game-assets pages and a moderator's forum answer |
| Where it appears, in the order to check: the "More information" panel, row "Asset license"; then the prose of the page description | verified (weaker) | two pack pages read on the check date |
| A licence or readme file inside the downloaded archive may also state the terms | unverified | |
| The structured field is optional and defaults to "N/A". A licence that is not in the creator's list cannot be selected, so custom terms exist only in prose. The field and the description can disagree | verified (weaker), from forum posts of 2018 to 2023 that may be out of date | itch.io community forum |
| Browse pages keyed on that field exist: `https://itch.io/game-assets/assets-cc0` and `https://itch.io/game-assets/assets-cc4-by` | verified (weaker) | those pages |
| itch.io's own terms give users access to content. They grant no right to reuse it. Reuse rights come only from what the creator states | verified (weaker) | https://itch.io/docs/legal/terms (updated April 15 2023) |
| Not every listed pack is free. The listing shown in post 13 carries sale labels. Price and licence are separate matters | from the source document (post 13, notes on limits) | |
| The full list of licences a creator can select | unverified: not enumerated, and no official page documenting the field was found | |
| Paid packs commonly forbid redistributing the raw files | unverified. Read the pack's own terms | |

## Creative Commons terms these sites use

| Fact | Mark | Read at |
| --- | --- | --- |
| CC0 1.0: the creator waives all copyright and related rights as far as the law allows. The work may be copied, modified, distributed and performed, also commercially, without asking. Patent and trademark rights, and other people's publicity or privacy rights, are not affected. There is no warranty, and the user must not imply the author's endorsement | verified | https://creativecommons.org/publicdomain/zero/1.0/deed.en |
| CC BY 4.0: sharing and adapting are allowed for any purpose, commercial included. In return: give appropriate credit, provide a link to the licence, and indicate if changes were made, without suggesting the licensor endorses the use | verified | https://creativecommons.org/licenses/by/4.0/deed.en |
| What "appropriate credit" covers when the licensor supplies it: the creator's name, a copyright notice, a licence notice, a disclaimer notice and a link to the material. Credit may be given in any reasonable manner, for example by linking to a page that holds it | verified | https://creativecommons.org/licenses/by/4.0/legalcode.en, section 3(a) |
| Creative Commons recommends giving Title, Author, Source and Licence. The title is required by licence versions 3.0 and earlier and optional in 4.0 | verified | https://wiki.creativecommons.org/wiki/Recommended_practices_for_attribution |
| SPDX ids exist for `CC0-1.0`, `CC-BY-4.0`, `CC-BY-NC-4.0`, `CC-BY-3.0`, `MIT` and `Apache-2.0` | verified | SPDX licence list, release of 2026-12-27 |
| Sampling Plus has no SPDX id | verified | same list |
| A licence with no SPDX id is written as `LicenseRef-<name>` | unverified as an SPDX rule (from memory). The ledger script accepts this form in any case | |

## From source to ledger entry

| Where it came from | `license` | `source` | Read the licence at |
| --- | --- | --- | --- |
| Poly Haven | `CC0-1.0` | the asset's page | the site's licence page |
| Freesound, CC0 | `CC0-1.0` | the sound's page | the licence line on that page |
| Freesound, attribution | `CC-BY-4.0`, or the version its licence link shows | the sound's page | same |
| Freesound, attribution non-commercial | `CC-BY-NC-4.0`, or the version its link shows | the sound's page | same |
| Freesound, Sampling Plus | `LicenseRef-CC-Sampling-Plus-1.0` | the sound's page | same. Copy the terms into `notes` |
| itch.io, "Asset license" row present | the id of the licence the row names | the pack's project page | that row. Check that the description does not say otherwise |
| itch.io, terms only in prose or in the archive | `custom` | the pack's project page | the description or the file. Copy the terms into `notes` |

When the field and the description disagree, record `custom`, put both statements in `notes`, and
tell the user. Do not pick the more convenient one.
