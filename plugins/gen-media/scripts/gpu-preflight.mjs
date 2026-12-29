#!/usr/bin/env node
// Reports the OS, CPU architecture and GPUs of this machine and sets them beside what the GPU tools of this plugin
// document as requirements: ACE-Step 1.5, MotionBricks, TRELLIS.2 and UniRig. Read-only: it runs nvidia-smi and sysctl, nothing else.
// A documented minimum is not a performance promise. Upstream timings were measured on an A100,
// an H100, an RTX 3090 and an RTX 4090; none of them says how long anything takes on this machine.
import { realpathSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { totalmem } from 'node:os'
import { fileURLToPath } from 'node:url'

export const MEETS = 'meets documented minimum'
export const BELOW = 'below documented minimum'
export const UNSUPPORTED = 'not supported on this hardware'
export const UNKNOWN = 'unknown'

// Quoted from the upstream documents as read on 2026-12-28, the last two on 2026-12-29. Requirements change; re-read them before relying on a verdict.
export const REQUIREMENTS = {
  'ACE-Step 1.5': 'GPU: "CUDA GPU recommended; MPS / ROCm / Intel XPU / CPU also supported". VRAM: "≥4GB for DiT-only mode; ≥6GB for LLM+DiT". Disk: "~10GB for core models". (docs/en/INSTALL.md)',
  MotionBricks: '"The runtime uses TensorRT, which requires an NVIDIA GPU. The demos were tested on Windows and Linux (x86-64) with an NVIDIA GeForce RTX 4090." No VRAM minimum is documented. (README.md, Setup)',
  'TRELLIS.2': 'An NVIDIA GPU with at least 24GB of memory; tested only on Linux. (README.md)',
  UniRig: 'A CUDA-enabled GPU with at least 8GB of VRAM; the operating system is not stated. (README.md)',
}

// Output of: nvidia-smi --query-gpu=name,memory.total --format=csv,noheader,nounits
// One GPU per line, "name, MiB". Driver errors and "No devices were found" have no such line.
export function parseNvidiaSmi(text) {
  const gpus = []
  for (const line of String(text ?? '').split('\n')) {
    const comma = line.lastIndexOf(',')
    const name = line.slice(0, comma).trim()
    const memory = line.slice(comma + 1).trim()
    if (comma < 1 || !name) continue
    if (/^\d+$/.test(memory)) gpus.push({ name, vramMb: Number(memory) })
    else if (/N\/A/i.test(memory)) gpus.push({ name, vramMb: null })
  }
  return gpus
}

const gb = (mb) => `${(mb / 1024).toFixed(mb % 1024 ? 1 : 0)} GB`

function aceStep({ platform, arch, chip, memoryGb, nvidia }) {
  const gpus = nvidia ?? []
  if (gpus.length) {
    const best = gpus.filter((g) => g.vramMb !== null).sort((a, b) => b.vramMb - a.vramMb)[0]
    if (!best) return [UNKNOWN, 'nvidia-smi listed a GPU but not its memory, so the VRAM figure cannot be compared.']
    // nvidia-smi reports a little less than the size a card is sold as (12282 MiB for a 12 GB card), and upstream's "≥4GB" and "≥6GB" name card sizes.
    // shortcut: rounds to the nearest whole GB, so a 3.5 GB slice of a shared GPU counts as 4 GB; compare MiB with a stated tolerance when someone reports such a machine.
    const vramGb = Math.round(best.vramMb / 1024)
    const has = `${best.name} reports ${best.vramMb} MiB of VRAM, rounded to ${vramGb} GB`
    if (vramGb < 4) return [BELOW, `${has}; INSTALL.md asks for 4 GB for DiT-only mode. Upstream is not consistent here: the README also says "The model runs locally with less than 4GB of VRAM" and its GPU table has a "≤4GB" tier.`]
    return [MEETS, `${has}: ${vramGb < 6 ? 'enough for the documented DiT-only mode, below the 6 GB documented for LLM+DiT' : 'at or above the 6 GB documented for LLM+DiT'}. The XL models are documented separately: "≥12GB VRAM (with offload + quantization) or ≥20GB (without offload)".`]
  }
  if (platform === 'darwin' && (arch === 'arm64' || /^Apple\b/.test(chip ?? ''))) {
    return [MEETS, `Apple Silicon is a documented backend ("macOS scripts use the MLX backend for native Apple Silicon acceleration (M1/M2/M3/M4)"). The VRAM figures are written for GPU memory; no unified-memory minimum is documented, and the ${memoryGb} GB here is shared with the rest of the system.`]
  }
  return [UNKNOWN, 'No NVIDIA GPU was reported, and this script does not detect AMD (ROCm) or Intel GPUs. CPU inference is documented as supported, "but performance will be significantly slower".']
}

function motionBricks({ platform, arch, nvidia }) {
  if (platform === 'darwin') return [UNSUPPORTED, 'TensorRT needs an NVIDIA GPU, and upstream documents no macOS or Apple Silicon path for the bundled engines.']
  const gpus = nvidia ?? []
  if (!gpus.length) return [UNKNOWN, 'nvidia-smi reported no NVIDIA GPU, or is not installed. MotionBricks requires one; without the NVIDIA driver this cannot be confirmed either way.']
  const names = gpus.map((g) => g.name).join(', ')
  if (arch !== 'x64') return [UNKNOWN, `${names} is an NVIDIA GPU, but upstream tested only x86-64 and this machine is ${arch}.`]
  return [MEETS, `${names} is an NVIDIA GPU, which is the only documented requirement. No VRAM minimum is documented and upstream tested on an RTX 4090 only, so this says nothing about whether the model fits or how fast it runs.`]
}

// A tool that documents an NVIDIA GPU with a minimum of memory. `only` names the systems upstream tested, when it says so.
const nvidiaWith = (minimumGb, only) => ({ platform, nvidia }) => {
  if (platform === 'darwin') return [UNSUPPORTED, 'It needs an NVIDIA GPU with CUDA, and upstream documents no macOS path.']
  const known = (nvidia ?? []).filter((g) => g.vramMb !== null).sort((a, b) => b.vramMb - a.vramMb)
  if (!known.length) return [UNKNOWN, nvidia?.length ? 'nvidia-smi listed a GPU but not its memory, so the figure cannot be compared.' : 'nvidia-smi reported no NVIDIA GPU, or is not installed. The tool requires one.']
  const has = `${known[0].name} reports ${known[0].vramMb} MiB of VRAM`
  // A card reports less than the size it is sold as, most of all with error correction: 23028 MiB for a 24 GB A10G.
  if (known[0].vramMb < minimumGb * 1024 * 0.92) return [BELOW, `${has}; ${minimumGb} GB are documented.`]
  if (only && platform !== only) return [UNKNOWN, `${has}, which is enough, but upstream tested only on ${only} and this is ${platform}.`]
  return [MEETS, `${has}: a card of the ${minimumGb} GB documented, or larger.`]
}

// facts: { platform, arch, chip, memoryGb, nvidia: [{ name, vramMb }] | null }
export function assess(facts) {
  return [['ACE-Step 1.5', aceStep], ['MotionBricks', motionBricks], ['TRELLIS.2', nvidiaWith(24, 'linux')], ['UniRig', nvidiaWith(8)]].map(([tool, rule]) => {
    const [verdict, detail] = rule(facts)
    return { tool, verdict, requirement: REQUIREMENTS[tool], detail }
  })
}

const run = (command, args) => {
  try { return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10000 }) } catch { return null }
}

// shortcut: only NVIDIA (nvidia-smi) and Apple Silicon are detected; AMD and Intel GPUs come out as "unknown". Add detection when someone needs a verdict for those.
export function gather() {
  const smi = run('nvidia-smi', ['--query-gpu=name,memory.total', '--format=csv,noheader,nounits'])
  return {
    platform: process.platform,
    arch: process.arch,
    chip: process.platform === 'darwin' ? run('sysctl', ['-n', 'machdep.cpu.brand_string'])?.trim() || null : null,
    memoryGb: Math.round(totalmem() / 2 ** 30),
    nvidia: smi === null ? null : parseNvidiaSmi(smi),
  }
}

export function report(facts, results) {
  const gpus = facts.nvidia === null
    ? 'nvidia-smi not found or failed'
    : facts.nvidia.length ? facts.nvidia.map((g) => `${g.name} (${g.vramMb === null ? 'memory not reported' : gb(g.vramMb)})`).join(', ') : 'none reported'
  return [
    `System: ${facts.platform} ${facts.arch}${facts.chip ? `, ${facts.chip}` : ''}, ${facts.memoryGb} GB system memory`,
    `NVIDIA GPUs: ${gpus}`,
    '',
    ...results.flatMap((r) => [`${r.tool}: ${r.verdict}`, `  documented: ${r.requirement}`, `  here: ${r.detail}`, '']),
    'A documented minimum is not a performance promise. Nothing was generated and nothing was installed;',
    'the only timing that applies to this machine is one you measure on it.',
  ].join('\n')
}

// Node resolves symlinks for import.meta.url but not for argv[1]. Comparing real paths keeps the
// script from silently doing nothing when it is started through a symlinked folder.
const startedDirectly = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]) } catch { return false } }
if (startedDirectly()) {
  if (process.argv.length > 2) {
    console.error('Usage: gpu-preflight.mjs   (takes no arguments)')
    process.exitCode = 2
  } else {
    const facts = gather()
    console.log(report(facts, assess(facts)))
  }
}
