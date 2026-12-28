#!/usr/bin/env node
// PostToolUse: when one edit names several visual layers that the text it replaced did not have, none of
// them can be judged on its own. Say so once per file, so the layers get split and the frame is checked between them.
import { basename } from 'node:path'
import { run, addContext, option, isOff, projectDir, sessionState } from './lib/hook-io.mjs'
import { isGameProject } from './lib/project.mjs'

// One entry per technique family. Every alternative is an identifier of three.js (or a common add-on),
// Godot 4, Unity or Unreal, in that engine's own spelling and case. Plain words (bloom, fog, particle,
// blur, ssr) are left out on purpose: simulations, photo filters, style sheets and menu labels use them too.
const FAMILIES = [
  ['bloom', /Bloom(?:Pass|Effect|Node|Intensity|Threshold|Method)\b|\bglow_enabled\b|<Bloom>|\bout Bloom\b/],
  ['screen-space reflections', /\bSSR(?:Pass|Effect|Node)\b|\bssr_enabled\b|ScreenSpaceReflection/],
  ['ambient occlusion', /\b(?:SSAO|SAO|GTAO|N8AO)(?:Pass|Effect|Node)\b|\bssao_enabled\b|AmbientOcclusion|\baoMap\b/],
  ['god rays', /GodRays|LightShaft/],
  ['colour grading', /[tT]oneMapping|\bTonemapping\b|\btonemap_mode\b|\badjustment_enabled\b|\bLUTPass\b|\bColorAdjustments\b|ColorGrading/],
  ['fog', /\.fog\s*=(?!=)|\bFogExp2\b|\bnew (?:THREE\.)?Fog\(|\b(?:volumetric_)?fog_enabled\b|\bFogVolume\b|<Fog>|HeightFog|VolumetricFog/],
  ['shadow mapping', /\bshadowMap\b|[cC]astShadow|\breceiveShadows?\b|\bshadow_enabled\b|\bcast_shadow\b|\bshadowCastingMode\b|\bLightShadows\./],
  ['particles', /\b[GC]PUParticles[23]D\b|ParticleSystem|ParticleEmitter|Niagara|\bPointsMaterial\b/],
  ['depth of field or blur', /\bBokeh(?:Pass|Shader)\b|DepthOfField|\bdof_blur_\w+|MotionBlur|RadialBlur/],
  ['lens effects', /ChromaticAberration|Lens[Ff]lare|LensDistortion|SceneFringe|Anamorphic/],
]
const DOCUMENT = /\.(md|mdx|txt|rst)$/i

// A comment, or a line that switches something off, puts nothing in the frame.
// shortcut: block comments are recognised by their leading "*" only; parse the language if that proves too loose.
const TRAILING_COMMENT = /\s(?:\/\/|#)\s.*$/
const COMMENT_LINE = /^\s*(?:\/\/|#|--|;|\/?\*)/
const SWITCH_OFF = /(?:[=:]\s*(?:["']?(?:false|False|null|nil|off|0(?:\.0+)?f?)["']?|(?:\w+\.)*(?:None|Off))|\(\s*false\s*\))\s*[;,]?\s*$/
const live = (text) => text.split('\n').map((line) => line.replace(TRAILING_COMMENT, '')).filter((line) => !COMMENT_LINE.test(line) && !SWITCH_OFF.test(line)).join('\n')

// Returns [text before, text after] for the edit, or null when the text before is unknown.
function texts(input) {
  const t = input.tool_input ?? {}
  if (input.tool_name !== 'Write') {
    const edits = Array.isArray(t.edits) ? t.edits : [t]
    // All pairs of a MultiEdit are read together, so code moved from one place to another is not counted as new.
    return [edits.map((e) => e.old_string ?? '').join('\n'), edits.map((e) => e.new_string ?? '').join('\n')]
  }
  // This hook runs after the write, so the file on disk already holds the new text.
  // The text it replaced is in the tool result; a created file replaced nothing.
  const r = input.tool_response ?? {}
  if (typeof r.originalFile === 'string') return [r.originalFile, t.content]
  return r.type === 'create' ? ['', t.content] : null
}

run((input) => {
  if (isOff(option('layer_guard', 'true'))) return
  const file = input.tool_input?.file_path
  // A plan or a README that lists techniques puts nothing in the frame.
  if (typeof file !== 'string' || DOCUMENT.test(file)) return
  const [before, after] = texts(input) ?? []
  if (typeof after !== 'string') return
  const current = live(after)
  // The replaced text is read whole: a layer it already named, even switched off, is not new to this edit.
  const named = FAMILIES.filter(([, re]) => re.test(current) && !re.test(before)).map(([name]) => name)
  if (named.length < 3) return

  const state = sessionState(input, 'render-pipeline')
  if (state.data.warned?.includes(file)) return
  // Only a yes is remembered. After a no the folder is read again, because this session may be the one that creates the game.
  if (state.data.game !== true && !isGameProject(projectDir(input))) return
  state.data.game = true
  state.data.warned = [...(state.data.warned ?? []), file]
  state.save()

  addContext('PostToolUse', [
    `claude-game-workshop: this edit to ${basename(file)} names ${named.length} visual layers that were not in the text it replaced (${named.join(', ')}). If they all reach the frame in one step, no single one of them can be judged.`,
    'Split them: keep one layer, check the frame from the fixed baseline view (same camera, light and seed), then add the next one. The method is in render-pipeline:staged-scene-build. The user can run /render-pipeline:add-layer to add and record a single layer.',
    'If the user asked for all of them in one step, keep the work and say in the report that the layers were not checked one at a time. If the edit only lists the names and switches nothing on, say so and continue.',
  ].join('\n'))
})
