import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parseNvidiaSmi, assess, report, REQUIREMENTS, MEETS, BELOW, UNSUPPORTED, UNKNOWN } from '../../plugins/gen-media/scripts/gpu-preflight.mjs'

const cli = fileURLToPath(new URL('../../plugins/gen-media/scripts/gpu-preflight.mjs', import.meta.url))
const linux = (nvidia, arch = 'x64') => ({ platform: 'linux', arch, chip: null, memoryGb: 64, nvidia })
const mac = { platform: 'darwin', arch: 'arm64', chip: 'Apple M4 Pro', memoryGb: 48, nvidia: null }
const verdicts = (facts) => Object.fromEntries(assess(facts).map((r) => [r.tool, r.verdict]))
const older = (facts) => { const { 'TRELLIS.2': _t, UniRig: _u, ...rest } = verdicts(facts); return rest }
const detail = (facts, tool) => assess(facts).find((r) => r.tool === tool).detail

test('nvidia-smi csv parses into name and MiB, one GPU per line', () => {
  assert.deepEqual(parseNvidiaSmi('NVIDIA GeForce RTX 3090, 24576\nNVIDIA GeForce GTX 1650, 4096\n'), [
    { name: 'NVIDIA GeForce RTX 3090', vramMb: 24576 },
    { name: 'NVIDIA GeForce GTX 1650', vramMb: 4096 },
  ])
  assert.deepEqual(parseNvidiaSmi('Tesla T4,15360\r\n'), [{ name: 'Tesla T4', vramMb: 15360 }])
})

test('a GPU whose memory is not reported is kept with unknown memory', () => {
  assert.deepEqual(parseNvidiaSmi('NVIDIA Orin (nvgpu), [N/A]\n'), [{ name: 'NVIDIA Orin (nvgpu)', vramMb: null }])
})

test('driver errors, "no devices" and empty output yield no GPUs', () => {
  for (const text of ['', '\n', 'No devices were found\n', "NVIDIA-SMI has failed because it couldn't communicate with the NVIDIA driver.\n", 'name, memory.total [MiB]\n', undefined]) {
    assert.deepEqual(parseNvidiaSmi(text), [], JSON.stringify(text))
  }
})

test('a 24 GB NVIDIA card on x86-64 Linux meets both documented minimums', () => {
  const facts = linux([{ name: 'NVIDIA GeForce RTX 3090', vramMb: 24576 }])
  assert.deepEqual(verdicts(facts), { 'ACE-Step 1.5': MEETS, MotionBricks: MEETS, 'TRELLIS.2': MEETS, UniRig: MEETS })
  assert.match(detail(facts, 'ACE-Step 1.5'), /at or above the 6 GB/)
})

test('ACE-Step: 4 GB meets DiT-only, under 4 GB is below, and the best of several GPUs counts', () => {
  const four = linux([{ name: 'GTX 1650', vramMb: 4096 }])
  assert.equal(verdicts(four)['ACE-Step 1.5'], MEETS)
  assert.match(detail(four, 'ACE-Step 1.5'), /below the 6 GB documented for LLM\+DiT/)
  const two = linux([{ name: 'GTX 1050', vramMb: 2048 }])
  assert.equal(verdicts(two)['ACE-Step 1.5'], BELOW)
  assert.match(detail(two, 'ACE-Step 1.5'), /less than 4GB/, 'the upstream contradiction is reported, not hidden')
  assert.equal(verdicts(linux([{ name: 'GTX 1050', vramMb: 2048 }, { name: 'RTX 4070', vramMb: 12282 }]))['ACE-Step 1.5'], MEETS)
})

test('ACE-Step: a card that reports slightly under its nominal size is judged by that size', () => {
  const ace = (vramMb) => assess(linux([{ name: 'card', vramMb }])).find((r) => r.tool === 'ACE-Step 1.5')
  // A little under 4, 4, 6, 6 and 12 GB: the kind of figure nvidia-smi prints for cards sold at those sizes.
  for (const mb of [3911, 4040, 5934, 6141, 12282]) assert.equal(ace(mb).verdict, MEETS, `${mb} MiB`)
  for (const mb of [3911, 4040]) assert.match(ace(mb).detail, /rounded to 4 GB: enough for the documented DiT-only mode, below the 6 GB/, `${mb} MiB`)
  for (const mb of [5934, 6141]) assert.match(ace(mb).detail, /rounded to 6 GB: at or above the 6 GB/, `${mb} MiB`)
  assert.match(ace(12282).detail, /reports 12282 MiB of VRAM, rounded to 12 GB: at or above the 6 GB/)
  assert.equal(ace(3019).verdict, BELOW, 'a 3 GB card stays below the 4 GB figure')
  assert.match(ace(3019).detail, /rounded to 3 GB; INSTALL\.md asks for 4 GB/)
})

test('MotionBricks has no documented VRAM minimum, so a small NVIDIA card still meets it and the detail says what that does not prove', () => {
  const facts = linux([{ name: 'GTX 1050', vramMb: 2048 }])
  assert.equal(verdicts(facts).MotionBricks, MEETS)
  assert.match(detail(facts, 'MotionBricks'), /says nothing about whether the model fits or how fast it runs/)
})

test('Apple Silicon: ACE-Step is a documented backend, MotionBricks is not supported', () => {
  assert.deepEqual(older(mac), { 'ACE-Step 1.5': MEETS, MotionBricks: UNSUPPORTED })
  assert.match(detail(mac, 'ACE-Step 1.5'), /48 GB here is shared/)
  const rosetta = { ...mac, arch: 'x64' }
  assert.equal(verdicts(rosetta)['ACE-Step 1.5'], MEETS, 'an x64 Node under Rosetta still sees the Apple chip')
})

test('an Intel Mac and a machine with no NVIDIA GPU are unknown for ACE-Step, never a guess', () => {
  assert.equal(verdicts({ platform: 'darwin', arch: 'x64', chip: 'Intel(R) Core(TM) i9-9980HK CPU @ 2.40GHz', memoryGb: 32, nvidia: null })['ACE-Step 1.5'], UNKNOWN)
  assert.deepEqual(older(linux(null)), { 'ACE-Step 1.5': UNKNOWN, MotionBricks: UNKNOWN })
  assert.deepEqual(older(linux([])), { 'ACE-Step 1.5': UNKNOWN, MotionBricks: UNKNOWN })
  assert.equal(verdicts({ platform: 'win32', arch: 'x64', chip: null, memoryGb: 16, nvidia: null }).MotionBricks, UNKNOWN)
})

test('unknown memory and an untested architecture are unknown', () => {
  assert.equal(verdicts(linux([{ name: 'NVIDIA Orin (nvgpu)', vramMb: null }]))['ACE-Step 1.5'], UNKNOWN)
  assert.equal(verdicts(linux([{ name: 'NVIDIA Orin (nvgpu)', vramMb: null }], 'arm64')).MotionBricks, UNKNOWN)
})

test('every result quotes the documented requirement and uses one of the four verdicts', () => {
  for (const facts of [mac, linux(null), linux([{ name: 'RTX 3090', vramMb: 24576 }]), linux([{ name: 'GTX 1050', vramMb: 2048 }])]) {
    for (const r of assess(facts)) {
      assert.ok([MEETS, BELOW, UNSUPPORTED, UNKNOWN].includes(r.verdict), r.verdict)
      assert.equal(r.requirement, REQUIREMENTS[r.tool])
      assert.ok(r.detail.length > 20)
    }
  }
  assert.match(REQUIREMENTS['ACE-Step 1.5'], /≥4GB for DiT-only mode; ≥6GB for LLM\+DiT/)
  assert.match(REQUIREMENTS.MotionBricks, /requires an NVIDIA GPU/)
})

test('the report states the limit of what a preflight proves', () => {
  const facts = linux([{ name: 'RTX 3090', vramMb: 24576 }])
  const text = report(facts, assess(facts))
  assert.match(text, /NVIDIA GPUs: RTX 3090 \(24 GB\)/)
  assert.match(text, /not a performance promise/)
  assert.match(report(mac, assess(mac)), /nvidia-smi not found or failed/)
})

test('command line: prints both tools on any machine, and rejects arguments', () => {
  const ok = spawnSync(process.execPath, [cli], { encoding: 'utf8' })
  assert.equal(ok.status, 0)
  assert.match(ok.stdout, /^System: /)
  assert.match(ok.stdout, /ACE-Step 1\.5: /)
  assert.match(ok.stdout, /MotionBricks: /)
  const bad = spawnSync(process.execPath, [cli, '--fast'], { encoding: 'utf8' })
  assert.equal(bad.status, 2)
  assert.match(bad.stderr, /Usage/)
})

test('TRELLIS.2 and UniRig: the documented memory, the tested system and a Mac', () => {
  const card = (vramMb) => [{ name: 'card', vramMb }]
  const of = (facts) => { const v = verdicts(facts); return [v['TRELLIS.2'], v.UniRig] }
  assert.deepEqual(of(linux(card(24564))), [MEETS, MEETS], 'a 24 GB card reports a little less')
  assert.deepEqual(of(linux(card(23028))), [MEETS, MEETS], 'a 24 GB data-centre card with error correction')
  assert.deepEqual(of(linux(card(20475))), [BELOW, MEETS], 'a 20 GB card')
  assert.deepEqual(of(linux(card(16376))), [BELOW, MEETS])
  assert.deepEqual(of(linux(card(6141))), [BELOW, BELOW])
  assert.deepEqual(of({ ...linux(card(24564)), platform: 'win32' }), [UNKNOWN, MEETS], 'upstream tested TRELLIS.2 on Linux only')
  assert.deepEqual(of(mac), [UNSUPPORTED, UNSUPPORTED])
  assert.deepEqual(of(linux(null)), [UNKNOWN, UNKNOWN])
  assert.deepEqual(of(linux([{ name: 'card', vramMb: null }])), [UNKNOWN, UNKNOWN])
})
