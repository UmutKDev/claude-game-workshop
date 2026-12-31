import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import { boxMask, decodePng, encodePng, figuresOf, lightness, measure, parse, report, run, sheet } from '../../plugins/render-pipeline/scripts/frame-values.mjs'

const script = fileURLToPath(new URL('../../plugins/render-pipeline/scripts/frame-values.mjs', import.meta.url))
const W = 80
const H = 60
// paint(x, y) returns a grey byte
const png = (paint, w = W, h = H) => { const b = Buffer.alloc(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b.fill(paint(x, y), (y * w + x) * 3, (y * w + x) * 3 + 3); return encodePng(w, h, 3, b) }
const inFigure = (x, y) => x >= 30 && x < 45 && y >= 20 && y < 45
const mask = decodePng(png((x, y) => (inFigure(x, y) ? 255 : 0)))
const one = (paint, options) => measure(decodePng(png(paint)), figuresOf(mask), options)[0]
const stones = (x, y) => ((x >> 2) + (y >> 2)) % 2 ? 60 : 180

test('lightness follows CIELAB: black 0, white 100, sRGB 119 close to 50', () => {
  assert.equal(lightness(0), 0)
  assert.ok(Math.abs(lightness(1) - 100) < 1e-9)
  assert.ok(Math.abs(lightness(decodePng(png(() => 119)).light[0]) - 50) < 0.3)
})

test('all five row filters are undone, for RGB and RGBA', () => {
  for (const bpp of [3, 4]) {
    const [w, h] = [7, 10]
    const pixels = Buffer.from(Array.from({ length: w * h * bpp }, (_, i) => (i * 37 + (i >> 3) * 11) & 255))
    const stride = w * bpp
    const raw = Buffer.alloc((stride + 1) * h)
    for (let y = 0; y < h; y++) {
      raw[y * (stride + 1)] = y % 5
      for (let x = 0; x < stride; x++) {
        const v = (dx, dy) => (x - dx < 0 || y - dy < 0 ? 0 : pixels[(y - dy) * stride + x - dx])
        const [a, b, c] = [v(bpp, 0), v(0, 1), v(bpp, 1)]
        const p = a + b - c
        const paeth = [a, b, c].reduce((best, q) => (Math.abs(p - q) < Math.abs(p - best) ? q : best))
        raw[y * (stride + 1) + 1 + x] = pixels[y * stride + x] - [0, a, b, (a + b) >> 1, paeth][y % 5]
      }
    }
    const file = encodePng(w, h, 3, Buffer.alloc(w * h * 3))
    file[25] = bpp === 4 ? 6 : 2
    const idat = deflateSync(raw)
    const size = Buffer.alloc(4)
    size.writeUInt32BE(idat.length)
    const got = decodePng(Buffer.concat([file.subarray(0, 33), size, Buffer.from('IDAT'), idat, Buffer.alloc(4)]))
    const want = decodePng(encodePng(w, h, 3, Buffer.from(Array.from({ length: w * h }, (_, i) => [...pixels.subarray(i * bpp, i * bpp + 3)]).flat())))
    assert.deepEqual([...got.light], [...want.light], `${bpp} bytes a pixel`)
  }
})

test('what it cannot read is refused with a reason, a damaged file too', () => {
  const good = png(() => 10)
  const changed = (at, value) => { const b = Buffer.from(good); b[at] = value; return b }
  assert.throws(() => decodePng(Buffer.from('GIF89a, and some more text to be long enough')), /not a PNG/)
  assert.throws(() => decodePng(changed(24, 16)), /bit depth 16/)
  assert.throws(() => decodePng(changed(25, 3)), /colour type 3/)
  assert.throws(() => decodePng(changed(28, 1)), /interlaced/)
  assert.throws(() => decodePng(changed(16, 127)), /pixels; at most/)
  assert.throws(() => decodePng(good.subarray(0, good.length - 40)), /cut off/)
  assert.throws(() => decodePng(changed(23, H + 1)), /incomplete/)
})

test('a dark figure on calm ground gets no remark, the same figure on stones gets one', () => {
  const calm = one((x, y) => (inFigure(x, y) ? 30 : 120))
  assert.deepEqual(calm.look, [])
  assert.deepEqual(calm.box, [30, 20, 15, 25])
  assert.equal(calm.lighter, 0)
  assert.ok(calm.step.middle > 30)
  const lost = one((x, y) => (inFigure(x, y) ? 130 : stones(x, y)))
  assert.equal(lost.look.length, 1)
  assert.match(lost.look[0], /less than the ground beside it varies by itself/)
})

test('a rim that sets the outline off counts, although the averages are equal', () => {
  const rim = (x, y) => inFigure(x, y) && (x < 33 || x >= 42 || y < 23 || y >= 42)
  assert.ok(one((x, y) => (rim(x, y) ? 250 : 120)).step.middle > 30)
  const even = one(() => 120, { expect: 'darker' })
  assert.match(even.look[0], /the same in light and dark/)
  assert.match(even.look[1], /^darker than its ground on less than half/)
})

test('the step and the direction of the art bible are compared only when they are given', () => {
  const paint = (x, y) => (inFigure(x, y) ? 90 : 120)
  assert.deepEqual(one(paint).look, [])
  assert.match(one(paint, { step: 20 }).look[0], /the art bible asks for 20/)
  assert.match(one(paint, { expect: 'lighter' }).look[0], /^lighter than its ground on less than half/)
  assert.deepEqual(one(paint, { expect: 'darker', step: 5 }).look, [])
})

test('each white area is one figure, other figures are not ground, tiny spots are counted', () => {
  const second = (x, y) => x >= 47 && x < 60 && y >= 20 && y < 45
  const found = figuresOf(decodePng(png((x, y) => (inFigure(x, y) || second(x, y) || (x === 2 && y === 2) ? 255 : 0))))
  assert.equal(found.figures.length, 2)
  assert.equal(found.small, 1)
  const [a] = measure(decodePng(png((x, y) => (inFigure(x, y) ? 30 : second(x, y) ? 255 : 120))), found)
  assert.ok(a.ground.high < 60, 'the white neighbour is left out')
})

test('a grey area is neither measured nor taken as ground', () => {
  const grey = (x, y) => x >= 45 && x < 60 && y >= 20 && y < 45
  const found = figuresOf(decodePng(png((x, y) => (inFigure(x, y) ? 255 : grey(x, y) ? 128 : 0))))
  assert.equal(found.figures.length, 1)
  const [r] = measure(decodePng(png((x, y) => (inFigure(x, y) ? 30 : grey(x, y) ? 255 : 120))), found)
  assert.ok(r.ground.high < 60)
  assert.deepEqual(r.look, [])
})

test('a figure that fills the frame or touches its border does not break the measurement', () => {
  const all = figuresOf(boxMask(W, H, [[0, 0, W, 30]]))
  const [r] = measure(decodePng(png((x, y) => (y < 30 ? 20 : 200))), all)
  assert.ok(r.step.middle > 50)
  assert.throws(() => boxMask(W, H, [[70, 0, 20, 5]]), /does not lie inside/)
  const frame = decodePng(png(stones))
  assert.deepEqual(measure(frame, figuresOf(boxMask(W, H, [[0, 0, W, H]]))), [], 'no ground at all')
  const ringed = figuresOf(decodePng(png((x, y) => (inFigure(x, y) ? 255 : x >= 20 && x < 55 && y >= 10 && y < 55 ? 128 : 0))))
  assert.equal(ringed.figures.length, 1)
  assert.deepEqual(measure(frame, ringed), [], 'seen only inside a grey figure')
})

test('the sheet holds the grey picture and a blurred one of the same size', () => {
  const out = decodePng(png(stones))
  const file = sheet(out)
  assert.equal(file.readUInt32BE(16), W * 2)
  assert.equal(file.readUInt32BE(20), H)
  assert.equal(file[25], 0)
})

test('the command line names what is missing and never fails a frame', () => {
  assert.throws(() => parse([]), /at least one frame/)
  assert.throws(() => parse(['a.png', '--box', '1,2,3']), /four whole numbers/)
  assert.throws(() => parse(['a.png', '--expect', 'nicer']), /darker or lighter/)
  assert.throws(() => parse(['a.png', 'b.png', '--mask', 'm.png']), /take one frame/)
  assert.throws(() => parse(['a.png', '--step']), /needs a value/)
  const dir = mkdtempSync(join(tmpdir(), 'frame-values-'))
  try {
    const shot = (name, paint) => writeFileSync(join(dir, name), png(paint))
    shot('calm.png', (x, y) => (inFigure(x, y) ? 30 : 120))
    shot('stones.png', (x, y) => (inFigure(x, y) ? 130 : stones(x, y)))
    for (const name of ['calm.mask.png', 'stones.mask.png']) shot(name, (x, y) => (inFigure(x, y) ? 255 : 0))
    symlinkSync(script, join(dir, 'linked.mjs'))
    const text = execFileSync('node', [join(dir, 'linked.mjs'), join(dir, 'calm.png'), join(dir, 'stones.png')], { encoding: 'utf8' })
    assert.match(text, /1 of 2 figures ask for a look\. Weakest: .*stones\.png/)
    assert.match(text, /A person decides by playing\./)
    assert.doesNotMatch(text, /pass|fail|invisible|not visible/i)
    execFileSync('node', [script, join(dir, 'calm.png'), '--box', '30,20,15,25', '--sheet', join(dir, 'grey.png')])
    assert.equal(readFileSync(join(dir, 'grey.png')).readUInt32BE(16), W * 2)
    shot('alone.png', () => 10)
    const missing = spawnSync('node', [script, join(dir, 'alone.png')], { encoding: 'utf8' })
    assert.equal(missing.status, 2)
    assert.match(missing.stderr, /no mask .*alone\.mask\.png/)
    assert.match(report(run(parse([join(dir, 'alone.png'), '--sheet', join(dir, 'sheet.png')]))), /only the grey sheet was written/)
    assert.throws(() => run(parse([join(dir, 'calm.png'), '--sheet', join(dir, 'calm.png')])), /would overwrite an input file/)
    shot('full.mask.png', () => 255)
    shot('full.png', stones)
    assert.match(report(run(parse([join(dir, 'calm.png'), join(dir, 'full.png')]))), /1 with no ground beside it, not measured/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
