#!/usr/bin/env node
// Reads MagicaVoxel .vox files, says what is in them, and writes them as .glb for any engine.
//   node voxels.mjs info <file.vox> [--cube 0.1]
//   node voxels.mjs glb <file.vox> <out.glb> --cube 0.1 [--top arm_l,arm_r,leg_l,leg_r] [--bottom head]
import { readFileSync, writeFileSync, realpathSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const IDENTITY = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
const times = (a, b) => a.map((row) => [0, 1, 2].map((c) => row.reduce((sum, v, k) => sum + v * b[k][c], 0)))
const turn = (m, v) => m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2])

// The file packs a rotation into one byte: the column of the 1 in rows one and two, then three signs.
export function rotation(byte) {
  const first = byte & 3, second = (byte >> 2) & 3
  return [first, second, 3 - first - second].map((column, row) => [0, 1, 2].map((c) => (c === column ? ((byte >> (4 + row)) & 1 ? -1 : 1) : 0)))
}

export function readVox(buffer) {
  const bytes = Buffer.from(buffer)
  if (bytes.length < 20 || bytes.toString('latin1', 0, 4) !== 'VOX ') throw new Error('not a MagicaVoxel file: the first four letters are not "VOX "')
  const models = [], nodes = new Map(), layers = new Map()
  let palette = null, size = null, at = 0, end = 0, id = 'MAIN'
  // Every length in the file may lie: nothing is read past the end of its own part.
  const need = (n) => { if (!(n >= 0 && at + n <= end)) throw new Error(`the file is damaged or ends inside its ${id} part`) }
  const int = () => { need(4); const v = bytes.readInt32LE(at); at += 4; return v }
  const string = () => { const n = int(); need(n); at += n; return bytes.toString('utf8', at - n, at) }
  const dict = () => { const d = {}; for (let n = int(); n > 0; n--) { const key = string(); d[key] = string() } return d }
  // Main's own content is empty and its children follow it, so a flat walk over the chunks finds all of them.
  for (let next = 8; next + 12 <= bytes.length;) {
    id = bytes.toString('latin1', next, next + 4)
    at = next + 12; end = bytes.length
    const length = bytes.readInt32LE(next + 4)
    need(length); end = at + length
    if (id === 'SIZE') {
      size = [int(), int(), int()]
      if (size.some((n) => n < 1 || n > 256)) throw new Error(`a model of ${size.join(' x ')} cubes: the format allows 1 to 256 on each side`)
    } else if (id === 'XYZI') {
      if (!size) throw new Error('the file is damaged: cubes come before the size of their model')
      const cells = new Uint8Array(size[0] * size[1] * size[2]), count = int()
      need(count * 4)
      for (const last = at + count * 4; at < last; at += 4) {
        const x = bytes[at], y = bytes[at + 1], z = bytes[at + 2]
        if (x < size[0] && y < size[1] && z < size[2]) cells[x + size[0] * (y + size[1] * z)] = bytes[at + 3]
      }
      models.push({ size, cells })
    } else if (id === 'RGBA') {
      // Colour index 1 is the first entry of the table; index 0 means empty.
      need(1020)
      palette = new Uint8Array(1024)
      palette.set(bytes.subarray(at, at + 1020), 4)
    } else if (id === 'nTRN') {
      const node = int(), about = dict(), child = int()
      int()
      const layer = int(), frames = int(), first = frames > 0 ? dict() : {}
      // Newer files keep the resting pose of a moving object beside its frames.
      const pose = about._frm_t || about._frm_r ? { _t: about._frm_t, _r: about._frm_r } : first
      const move = (pose._t ?? '0 0 0').split(' ').map(Number)
      if (move.length !== 3 || !move.every(Number.isFinite)) throw new Error('the file is damaged: a place in its scene is not three numbers')
      nodes.set(node, { children: [child], frames, name: about._name, hidden: about._hidden === '1', layer, turn: pose._r ? rotation(Number(pose._r)) : IDENTITY, move })
    } else if (id === 'nGRP') {
      const node = int()
      dict()
      nodes.set(node, { children: Array.from({ length: int() }, int) })
    } else if (id === 'nSHP') {
      const node = int()
      dict()
      nodes.set(node, { models: Array.from({ length: int() }, () => { const model = int(); dict(); return model }) })
    } else if (id === 'LAYR') layers.set(int(), dict()._hidden === '1')
    next = end
  }
  if (!models.length) throw new Error('the file holds no model')

  const parts = []
  let steps = 0
  const walk = (id, matrix, move, name, hidden, depth, frames = 1) => {
    const node = nodes.get(id)
    if (!node || depth > 64) return
    if (++steps > 1e6) throw new Error('the file is damaged: its scene part runs in a circle')
    if (node.move) {
      move = turn(matrix, node.move).map((v, i) => v + move[i])
      matrix = times(matrix, node.turn)
      name = node.name ?? name
      hidden ||= node.hidden || layers.get(node.layer) === true
      frames = Math.max(frames, node.frames)
    }
    // A shape with several models is an animation; its first frame stands for it.
    if (node.models) parts.push({ name, model: node.models[0], frames: Math.max(frames, node.models.length), turn: matrix, move, hidden })
    for (const child of node.children ?? []) walk(child, matrix, move, name, hidden, depth + 1, frames)
  }
  walk(0, IDENTITY, [0, 0, 0], undefined, false, 0)
  // Without a scene part several models are the frames of one animation, as old files hold them.
  if (!parts.length) parts.push({ model: 0, frames: models.length, turn: IDENTITY, move: [0, 0, 0], hidden: false })
  return { models, parts, palette }
}

// The box round the filled cubes. The grid of an object is often larger than what is drawn in it.
export function filled({ size, cells }) {
  const low = [...size], high = [0, 0, 0]
  for (let z = 0, i = 0; z < size[2]; z++) for (let y = 0; y < size[1]; y++) for (let x = 0; x < size[0]; x++, i++) {
    if (!cells[i]) continue
    if (x < low[0]) low[0] = x
    if (y < low[1]) low[1] = y
    if (z < low[2]) low[2] = z
    if (x >= high[0]) high[0] = x + 1
    if (y >= high[1]) high[1] = y + 1
    if (z >= high[2]) high[2] = z + 1
  }
  return { low, high }
}

// Visible faces, merged into rectangles of one colour. One quad: { axis, sign, at: [x, y, z], w, h, colour }, w along the next axis, h along the one after.
export function quads({ size, cells }, merge = true) {
  const found = [], step = [1, size[0], size[0] * size[1]]
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3, mask = new Uint8Array(size[u] * size[v])
    for (const sign of [1, -1]) {
      for (let d = 0; d < size[axis]; d++) {
        const open = sign > 0 ? d === size[axis] - 1 : d === 0
        for (let b = 0, m = 0; b < size[v]; b++) for (let a = 0; a < size[u]; a++, m++) {
          const cell = d * step[axis] + a * step[u] + b * step[v]
          mask[m] = cells[cell] && (open || !cells[cell + sign * step[axis]]) ? cells[cell] : 0
        }
        for (let b = 0; b < size[v]; b++) for (let a = 0; a < size[u];) {
          const colour = mask[a + b * size[u]]
          if (!colour) { a++; continue }
          let w = 1, h = 1
          if (merge) {
            while (a + w < size[u] && mask[a + w + b * size[u]] === colour) w++
            const same = (row) => { for (let i = 0; i < w; i++) if (mask[a + i + row * size[u]] !== colour) return false; return true }
            while (b + h < size[v] && same(b + h)) h++
          }
          for (let j = 0; j < h; j++) mask.fill(0, a + (b + j) * size[u], a + w + (b + j) * size[u])
          const at = [0, 0, 0]
          at[axis] = d + (sign > 0 ? 1 : 0); at[u] = a; at[v] = b
          found.push({ axis, sign, at, w, h, colour })
          a += w
        }
      }
    }
  }
  return found
}

// Groups of cubes that touch by a face, largest first. More than one means that something floats.
export function pieces({ size, cells }) {
  const seen = new Uint8Array(cells.length), sizes = [], stack = [], plane = size[0] * size[1]
  for (let start = 0; start < cells.length; start++) {
    if (!cells[start] || seen[start]) continue
    let count = 0
    seen[start] = 1; stack.push(start)
    const visit = (cell) => { if (cells[cell] && !seen[cell]) { seen[cell] = 1; stack.push(cell) } }
    while (stack.length) {
      const cell = stack.pop(), x = cell % size[0], y = Math.floor(cell / size[0]) % size[1], z = Math.floor(cell / plane)
      count++
      if (x > 0) visit(cell - 1)
      if (x < size[0] - 1) visit(cell + 1)
      if (y > 0) visit(cell - size[0])
      if (y < size[1] - 1) visit(cell + size[0])
      if (z > 0) visit(cell - plane)
      if (z < size[2] - 1) visit(cell + plane)
    }
    sizes.push(count)
  }
  return sizes.sort((a, b) => b - a)
}

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
const crc = (data) => (data.reduce((c, byte) => CRC[(c ^ byte) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0
function png(rgba, width) {
  const chunk = (id, data) => {
    const body = Buffer.concat([Buffer.from(id, 'latin1'), data]), out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4)
    return out
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0); head.writeUInt32BE(1, 4); head.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat([Buffer.from([0]), rgba]))), chunk('IEND', Buffer.alloc(0))])
}

// .vox: x right, y away, z up. glTF: x right, y up, z towards the viewer, metres.
const toGltf = ([x, y, z]) => [x, z, -y]

// One node for each visible part, so arms and legs drawn as objects stay apart and can be turned by code.
// A part turns about its middle; `hinges` moves that point to its upper or lower end: { arm_l: 'top', head: 'bottom' }.
export function toGlb({ models, parts, palette }, cube, hinges = {}) {
  if (!palette) throw new Error('the file has no colour table of its own: save it once in MagicaVoxel')
  const unknown = Object.keys(hinges).filter((name) => !parts.some((part) => part.name === name))
  if (unknown.length) throw new Error(`no part is named ${unknown.join(', ')}`)
  const blobs = [], views = [], accessors = [], meshes = [], nodes = []
  let length = 0
  const view = (data, target) => {
    const bytes = Buffer.from(data.buffer ?? data, data.byteOffset ?? 0, data.byteLength), padded = Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)])
    views.push({ buffer: 0, byteOffset: length, byteLength: bytes.length, ...(target && { target }) })
    blobs.push(padded); length += padded.length
    return views.length - 1
  }
  const accessor = (data, componentType, type, count, target, extra) => accessors.push({ bufferView: view(data, target), componentType, count, type, ...extra }) - 1
  for (const part of parts) {
    const model = models[part.model]
    if (part.hidden || !model) continue
    const faces = quads(model)
    if (!faces.length) continue
    const position = new Float32Array(faces.length * 12), normal = new Float32Array(faces.length * 12), uv = new Float32Array(faces.length * 8), index = new Uint32Array(faces.length * 6)
    const middle = model.size.map((n) => Math.floor(n / 2)), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
    const { low, high } = filled(model), upright = middle.map((n, i) => [low[i] - n, high[i] - n].map((v) => part.turn[2][i] * v))
    const heights = [Math.min, Math.max].map((pick) => upright.reduce((sum, ends) => sum + pick(...ends), 0))
    const hinge = { top: heights[1], bottom: heights[0] }[hinges[part.name]] ?? 0
    // A mirrored part turns its faces inside out unless the winding is turned back.
    const m = part.turn, mirrored = m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]) < 0
    faces.forEach(({ axis, sign, at, w, h, colour }, f) => {
      const u = (axis + 1) % 3, v = (axis + 2) % 3, out = [0, 0, 0]
      out[axis] = sign
      ;[[0, 0], [w, 0], [w, h], [0, h]].forEach(([a, b], corner) => {
        const p = [...at]
        p[u] += a; p[v] += b
        const placed = toGltf(turn(m, p.map((n, i) => n - middle[i]))).map((n, i) => (i === 1 ? n - hinge : n) * cube), k = f * 12 + corner * 3
        position.set(placed, k)
        normal.set(toGltf(turn(m, out)), k)
        uv.set([(colour + 0.5) / 256, 0.5], f * 8 + corner * 2)
        placed.forEach((n, i) => { n = Math.fround(n); min[i] = Math.min(min[i], n); max[i] = Math.max(max[i], n) })
      })
      const first = f * 4
      index.set((sign > 0) !== mirrored ? [first, first + 1, first + 2, first, first + 2, first + 3] : [first, first + 2, first + 1, first, first + 3, first + 2], f * 6)
    })
    const attributes = { POSITION: accessor(position, 5126, 'VEC3', faces.length * 4, 34962, { min, max }), NORMAL: accessor(normal, 5126, 'VEC3', faces.length * 4, 34962), TEXCOORD_0: accessor(uv, 5126, 'VEC2', faces.length * 4, 34962) }
    const name = part.name ?? `part ${nodes.length + 1}`
    meshes.push({ name, primitives: [{ attributes, indices: accessor(index, 5125, 'SCALAR', index.length, 34963), material: 0 }] })
    nodes.push({ name, mesh: meshes.length - 1, translation: toGltf(part.move).map((n, i) => (i === 1 ? n + hinge : n) * cube) })
  }
  if (!nodes.length) throw new Error('nothing visible to write')
  const image = view(png(palette, 256))
  const json = Buffer.from(JSON.stringify({
    asset: { version: '2.0', generator: 'voxels.mjs' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, accessors, bufferViews: views, buffers: [{ byteLength: length }],
    images: [{ bufferView: image, mimeType: 'image/png' }], samplers: [{ magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 }], textures: [{ source: 0, sampler: 0 }],
    materials: [{ name: 'palette', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 1 } }],
  }))
  const text = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]), body = Buffer.concat(blobs), head = Buffer.alloc(20), mid = Buffer.alloc(8)
  head.write('glTF', 0, 'latin1'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + body.length, 8); head.writeUInt32LE(text.length, 12); head.write('JSON', 16, 'latin1')
  mid.writeUInt32LE(body.length, 0); mid.write('BIN\0', 4, 'latin1')
  return Buffer.concat([head, text, mid, body])
}

export function about({ models, parts, palette }, cube) {
  const shown = parts.filter((p) => !p.hidden && models[p.model])
  const rows = shown.map((part) => {
    const model = models[part.model], used = new Set(model.cells)
    used.delete(0)
    const cubes = model.cells.reduce((n, c) => n + (c ? 1 : 0), 0), { low, high } = filled(model)
    return { name: part.name ?? '(no name)', size: model.size.map((_, axis) => part.turn[axis].reduce((n, v, k) => n + Math.abs(v) * Math.max(0, high[k] - low[k]), 0)), cubes, colours: used.size, one_cube_each: cubes * 12, visible_faces: quads(model, false).length * 2, merged: quads(model).length * 2, pieces: pieces(model), frames: part.frames }
  })
  const lines = [`${models.length} model(s), ${shown.length} visible part(s), ${parts.length - shown.length} hidden`]
  for (const r of rows) {
    lines.push(`${r.name}: ${r.size.join(' x ')} cubes (wide x deep x high)${cube ? `, ${r.size.map((n) => +(n * cube).toFixed(3)).join(' x ')} m` : ''}, ${r.cubes} filled, ${r.colours} colours`)
    lines.push(`  triangles: ${r.one_cube_each} as single cubes, ${r.visible_faces} visible faces only, ${r.merged} merged`)
    if (r.pieces.length > 1) lines.push(`  ${r.pieces.length} pieces that do not touch by a face; cubes in the smaller ones: ${r.pieces.slice(1, 9).join(', ')}${r.pieces.length > 9 ? ', ...' : ''}`)
    if (r.frames > 1) lines.push(`  ${r.frames} animation frames; only one pose is read`)
  }
  const names = rows.map((r) => r.name)
  if (rows.length > 1 && (names.includes('(no name)') || new Set(names).size < names.length)) lines.push('Some parts have no name or share one: code cannot find them after the import. Name them in the editor.')
  if (!palette) lines.push('The file has no colour table of its own: save it once in MagicaVoxel before the export.')
  return { rows, text: lines.join('\n') }
}

function main(args) {
  const [command, file, ...rest] = args
  const given = (name) => { const i = rest.indexOf(name); return i < 0 ? undefined : rest[i + 1] ?? '' }
  const cube = given('--cube') === undefined ? undefined : Number(given('--cube'))
  if (!['info', 'glb'].includes(command) || !file || (cube !== undefined && !(cube > 0))) throw new Error('usage: voxels.mjs info <file.vox> [--cube <metres>] | glb <file.vox> <out.glb> --cube <metres> [--top <parts>] [--bottom <parts>]')
  const vox = readVox(readFileSync(file))
  if (command === 'info') return console.log(about(vox, cube).text)
  if (!cube || !rest[0]?.endsWith('.glb')) throw new Error('glb needs an output name ending in .glb and --cube, the edge of one cube in metres')
  const hinges = Object.fromEntries(['top', 'bottom'].flatMap((end) => (given(`--${end}`)?.split(',') ?? []).map((name) => [name, end])))
  const out = toGlb(vox, cube, hinges)
  writeFileSync(rest[0], out)
  console.log(`${rest[0]}: ${out.length} bytes\n${about(vox, cube).text}`)
}

const startedDirectly = () => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)) } catch { return false } }
if (startedDirectly()) try { main(process.argv.slice(2)) } catch (error) { console.error(`voxels: ${error.message}`); process.exitCode = 1 }
