---
name: claim-check
description: >-
  Reads a claim about a tool, repository, model or video with its scope: who stated it, on which
  hardware or version, and what was shown as opposed to said. Use when a post, README or card
  promises a speed, an agent count or a "professional" result, or before repeating a number. Türkçe:
  gerçekten 10 saniyede mi üretiyor, 49 ajan ne demek. Not for the project's own engine version
  (engine-version-check).
---

# Claim check

A claim is repeated only with its scope: its source, its conditions, and whether it was observed or
only stated. Nothing a post shows is carried into a project as a fact about that project.

Source notes: post 01, post 03 (00:07,9; 00:22,5; 00:30,1) and its caption, post 04 (00:07,7), posts 08
and 11, post 13, post 14, post 15 (00:00; 00:08,8), post 16 (00:00; 00:16,8; 00:22,6; 00:38,7; 00:43,2),
the document's reading note and its section on the scope of claims.

## Five patterns

| Pattern | What the source gives | What it does not give | How to state it |
| --- | --- | --- | --- |
| Timing bound to hardware | Post 16 (00:22,6) says a song is made in under 10 seconds. The ACE-Step 1.5 documentation gives under 10 s for an RTX 3090 and under 2 s for an A100. | The time on any other machine. The length of the track produced is not stated either. | "Under 10 s is the documented figure for an RTX 3090. On your machine the time is unknown until it is measured." |
| Role count versus throughput | Post 16 (00:43,2) speaks of a 49-agent studio. The repository counts 49 roles and 75 workflow skills. | How many tasks finish successfully, or run at the same time. | "The template lists 49 roles. That is an inventory, not a measure of work done." |
| A term on screen versus the code | The reading note: a technique name on screen does not prove that the source code uses it. Post 03 (00:22,5): rooms behind every window cannot be confirmed from the frame. Post 04 (00:07,7): no Blender session is shown. | The implementation. | "The video labels this step 'screen-space reflections'. There is no code or run log, so the technique used is not confirmed." |
| A version on a card versus the project | Post 16 (00:16,8): the UnrealClaude card shows Unreal Engine 5.7. Post 08's Three.js Skills image shows r186. The upstream version guide gives 5.9 and r188 for new projects. | Which version this project has, or that it should change. | "The card shows 5.7. Your project's version is read from its `*.uproject` file. The difference alone is not a reason to upgrade." |
| An exaggerated "before" | Post 03's caption says the first state was exaggerated on purpose so the difference shows more clearly. | A typical first result. | "The author exaggerated the 'before', so the size of the jump does not measure what the terms add." |

## More scope notes from the source

- Several things change together. In post 03 (00:07,9) the jet's silhouette changes with its material.
  Post 15's opening changes framing, ground colour, fire, light and colour along with the hit
  reaction. Post 01's position and speed counters add to the excitement of the footage.
- A value in a prompt is a request, not a measurement. Post 14's prompt asks for a 60 ms hit stop,
  about 1,8 frames at 30 frames per second. An edited video cannot confirm it, and the audio
  measurements of that video do not measure an engine's stop time.
- The frame rate of a source video does not show the speed the game runs at.
- "Free" differs per item. Post 13: Poly Haven offers its own assets under CC0, Freesound sets terms
  per recording, itch.io per pack, and the itch.io listing shows discount labels. Record the licence
  per item (`asset-pipeline:license-ledger`, when that plugin is installed).
- The same repository shown in two posts is one tool (posts 08 and 11).
- "Professional level" in post 16 (00:00) and "deleted in the first minute" in post 15 (00:00) come
  with no data. The delay that "ruins the feel" in post 15 (00:08,8) is not measured.
- "Needs a graphics card" in post 16 (00:38,7) is the narrator's warning. No per-device list is given.
- In post 03 (00:30,1) the card says 32 waves are layered. The coefficients are not shown.
- Versions, prices, hardware needs, licences and access terms change. The document's authors did not
  install and run every repository they list.

## Do this

1. Quote the claim and name its source: a post, a README, a card, the narrator.
2. Sort it: shown in the footage or file, stated by the author, measured with conditions, or inferred
   by you.
3. Find the condition it depends on: hardware, version, input, licence, date.
4. For a version claim, read the project's own version (`studio-core:engine-version-check`). Keep the
   installed version.
5. Say what would confirm the claim in this project: a small trial on the user's hardware, the
   repository's own documentation, a test.
6. State the claim with its scope, using a pattern above. If it cannot be checked now, add "not
   verified here".
7. Do not install or run a tool to test its claim, and do not search the web or fetch a page for it
   unless the user asked for that step. Reading a page the user named is fine. Name the trial and
   let the user decide. For ACE-Step and MotionBricks the hardware check comes first: with the
   gen-media plugin installed, the user can run `/gen-media:gpu-preflight`.

## Verify

- Every number repeated to the user carries its source and its condition in the same sentence.
- No sentence turns "the author says" into "it does".
- A statement about the project's version names the project file it was read from.
- Anything not checked is labelled "not verified here".

Report which claims you checked against a primary source in this session and which you passed on as
stated.

## Common mistakes

- "It generates a song in 10 seconds", with no hardware named.
- "49 agents work in parallel", from a count of role files.
- Choosing or changing an engine version because a card names one.
- Explaining how a video's effect was built from its on-screen label.
- Carrying the loudness of a narrated video into the game. In post 15 the narrator's emphasis is mixed
  into the recording.
- Rejecting a tool because its promotion is loud. Scope is not a verdict: try one small sample in the
  current engine first.
