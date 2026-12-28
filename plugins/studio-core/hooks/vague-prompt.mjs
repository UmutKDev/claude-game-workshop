#!/usr/bin/env node
// UserPromptSubmit: "make it realistic" gives a generic result. Ask for named techniques instead.
import { run, addContext, option, isOff } from './lib/hook-io.mjs'
import { gameProject } from './lib/project.mjs'

// "Epic" with a capital is a product and a quality preset, and "looks good" or "daha iyi görünüyor"
// alone is approval, so they are matched only where they are a wish about the game.
const VAGUE = [
  /gerçekçi/i, /(?<![\p{L}])epik(?![\p{L}])/iu, /güzelleştir/i,
  /daha\s+(iyi|güzel|kaliteli|havalı|profesyonel)\s+(görün(sün|me)|dursun|olsun|olmalı|yap|hale|hisset(sin|me|tir(sin|me|\b)))/i,
  /\brealistic\b/i, /\bepic\b/, /\bjuic(y|ier)\b/i, /\b(more|looks?|feels?|be|it)\s+cinematic\b/i, /\bnext[- ]gen\b/i, /\bAAA\b/,
  /\b(make|makes|making|wants?|needs?|should)\b[^.!?\n]{0,60}\b(looks?|feels?)\s+(better|good|nicer?|cool|professional|amazing)\b/i,
  /\bmore\s+polish(ed)?\b/i,
]
const TECHNIQUE = /(pbr|normal map|displacement|shadow map|ambient occlusion|bloom|color grading|screen[- ]space|\bssr\b|god rays|volumetric|instancing|particle|hit[- ]?stop|knockback|hit reaction|weapon trail|camera shake|radial blur|slow motion|fracture|atmospheric scattering|aerial perspective|spline|skeletal|blockout|hdri|roughness|metalness|emissive)/gi

run((input) => {
  if (isOff(option('prompt_coach', 'true'))) return
  const prompt = String(input.prompt ?? '')
  // A pasted document or a long brief is not a one-line wish; leave it alone.
  if (!prompt || prompt.length > 600) return
  const hit = VAGUE.map((re) => prompt.match(re)).find(Boolean)
  if (!hit) return
  const named = new Set((prompt.match(TECHNIQUE) ?? []).map((t) => t.toLowerCase()))
  if (named.size >= 2) return
  if (!gameProject(input).isGame) return

  addContext('UserPromptSubmit', [
    `claude-game-workshop: the request uses a general quality word ("${hit[0].replace(/\s+/g, ' ').slice(0, 60)}"). General words give generic results.`,
    'Before editing: (1) restate the goal as what the player should notice; (2) choose two or three named techniques that serve it (technique-vocabulary skill) and say how each will be checked; (3) add them one at a time against the same camera, light and seed, looking at the frame after each step.',
    'If the goal itself is unclear, ask the single question whose answer changes the solution. Do not apply a whole technique list in one pass.',
  ].join('\n'))
})
