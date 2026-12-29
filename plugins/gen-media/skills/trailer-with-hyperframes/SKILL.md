---
name: trailer-with-hyperframes
description: >-
  Cuts a trailer or store video from real gameplay footage with HyperFrames, which renders an HTML
  page to video on the user's machine, and keeps every sound and font licensed. Use when a store
  page, a social clip or an intro needs a video. Not for capturing gameplay or for game music
  (gen-media:music-with-ace-step).
---

# Trailer with HyperFrames

**Runs on (no graphics card needed):** macOS 13 or newer, Windows, and Linux on a 64-bit Intel or AMD processor, with
Node.js 22.19 or newer and FFmpeg. Linux also needs Chrome's system libraries and a font package.

HyperFrames plays an HTML page frame by frame in a headless Chrome and encodes it with FFmpeg. The trailer stays
text that can be changed and rendered again. It records no gameplay and knows no engine, so the footage comes first.
The user installs it and runs the first command. Claude writes the page, checks it and shows it.

Source notes: none; added at the owner's request. Upstream facts: read on 2026-12-29 from `heygen-com/hyperframes`
(commit `805304e`, a few hours after version 0.10.81) and HeyGen's terms. Nothing was installed or run. Versions appear
almost daily, and a plain `npx hyperframes` fetches the newest on every run, so the same page can render differently
tomorrow. The steps therefore name one version, X.Y.Z; confirm each command with `--help`.

## The local tool and the hosted service

| | Local command line | HeyGen's hosted service on the Free plan |
| --- | --- | --- |
| Terms | Apache-2.0; commercial videos allowed, added media keeps its own licence | By heygen.com/terms HeyGen owns the output, licenses it for non-commercial use, and may train AI on uploaded footage and pass it on for training |
| Sign-in | none | needed for hosted voices, music, avatars, cloud rendering |

The free HyperFrames Studio desktop app belongs to the right column: it needs a HeyGen account, and HeyGen's terms name
it. A second text, hyperframes.studio/tos, words the ownership differently: read both. Paid plans have other terms; there too training is on until it is switched off. Stay on the local route without a
sign-in unless the user decides otherwise. Three more facts to say aloud:

- **Music chosen automatically is a trap.** Without a HeyGen login or a Gemini key the tool falls back to MusicGen, whose
  weights are CC BY-NC 4.0. The licence of HeyGen's own music catalogue for a sold game's trailer was not found.
- **Telemetry** is on after a first-run notice outside the EU, the EEA, the UK and Switzerland, and upstream's own skills
  ask the agent to send usage notes and feedback. Off: `npx hyperframes@X.Y.Z telemetry disable`.
- **GSAP**, the default animation library, is free for commercial use and not open source.

## Do this

1. Ask where the video is shown, how long, which shape and frame rate, in which language, and the one thing a viewer
   shall do. Ask which footage exists.
2. List the shots as actions of the player. The user records them from the current build at the final size and a steady
   frame rate, also once without the HUD. Never invent gameplay, a HUD or a store badge in HTML.
3. Write the shot list in words and get a yes: gameplay in the first two seconds, three to five beats that each show one
   thing the player does, an end card with the title, the platforms and the date.
4. Look up the current release with the user and keep that number for the whole trailer: it is the X.Y.Z below. The user
   installs Node and FFmpeg, decides about telemetry, and runs `npx hyperframes@X.Y.Z init <folder> --skip-skills`.
   Without that flag it also adds skills to their agent. Then they run `npx hyperframes@X.Y.Z browser ensure`, which fetches the
   headless Chrome; otherwise the first check downloads it by itself. `npx hyperframes@X.Y.Z doctor --json` shows what is missing.
5. Put footage, logo, fonts and sound into `assets/`, with a ledger entry each. Use the game's own music and effects first.
6. Build one scene per part. Motion is a function of time: no timers, no `Date.now()`, no unseeded random, because frames
   are asked for out of order.
7. Check, look, then show it: `npx hyperframes@X.Y.Z check --json`, `npx hyperframes@X.Y.Z snapshot --review`,
   `npx hyperframes@X.Y.Z preview --background`. Change one thing per round.
8. Render a draft (`npx hyperframes@X.Y.Z render --quality draft --output review.mp4`), and after the user's yes the final file
   with `--quality delivery`. In a sandboxed agent shell on a Mac, Chrome cannot start: there the user runs
   the check, the snapshot and the render.
9. Publish the credits that CC BY sounds ask for next to the video.

## Verify

| Check | Expected |
| --- | --- |
| `check --json` | ok, with `browserSkipped` false |
| `ffprobe` on the file | planned length, size, frame rate, and an audio stream |
| The final file | watched once with sound and once muted by a person, at phone size too |
| Every shot | from the current build, of something that is in the game |
| Every sound and font | has a ledger entry; none from MusicGen or a Free plan |
| Hits in the picture | land with their sound, looked at frame by frame in the rendered file |

Report which checks were run and who watched it.

## Common mistakes

- Taking the hosted connector for the open source tool.
- Rendering 4K or 60 frames per second from 1080p30 footage. It adds size, not detail.
- Calling the preview the delivery. Only the exported file counts.
- Leaving GSAP on a CDN in a project that must render again next year.
- Using catalogue blocks whose texture origin upstream's `CREDITS.md` marks as unconfirmed.
