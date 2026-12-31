// Stage 1: blockout. Row 1 of the layer table in design/art-bible.md: gray volumes on the value
// ladder under a plain white light with no shadow, with the kerbs, the stone blocks, the staff
// pose, the marks, the fallen pose and the gate. It makes every object, material and light the later stages change, and
// hands them out by role in ctx.objects, ctx.materials and ctx.lights (contract: src/stages.js).
// It holds no rule and no state: update() copies ctx.state onto the scene every tick.

export const name = 'blockout'

// The grays of stages 1 and 2 (design/art-bible-first-build.md, Palette), darkest role first.
const GRAY = { enemy: 0x1c1c1c, verge: 0x3a3a3a, road: 0x777777, sky: 0x9c9c9c, stone: 0xc4c4c4, runner: 0xe4e4e4, staff: 0xffffff, mark: 0xffffff }

// Sizes in metres (design/art-bible-first-build.md, Shape language).
const ROAD_BEFORE = 40 // road drawn behind the start, for the camera's first frames
const ROAD_AFTER = 80 // and beyond the gate
const KERB = { width: 0.35, height: 0.14, dash: 1.6, period: 3.2 }
const BLOCK_HEIGHT = 0.9 // a stone block is wider than tall and lower than a husk's shoulder; the rules give its width and depth
const GATE = { height: 5, pillar: 1.2, clear: 0.8, lintel: 0.9 } // pillars stand `clear` outside the road
const RUNNER = { height: 1.8, radius: 0.5, head: 0.2 }
const STAFF = { length: 2.4, radius: 0.04, grip: 0.5 } // the hand holds it `grip` from the butt
const HAND = { x: 0.28, y: 1.05 }
const HUSK = { height: 1.7, shoulder: 0.8, foot: 0.45, depth: 0.4, head: 0.3, markSize: 0.24, marks: [1.1] }
const STALKER = { ...HUSK, height: 1.55, shoulder: 0.6, foot: 0.3 } // thinner than a husk
const KEEPER = { height: 2.6, shoulder: 2.4, foot: 1.35, depth: 0.7, head: 0.45, markSize: 0.3, marks: [0.85, 1.25, 1.65, 2.05], bar: { width: 3.2, height: 0.3, depth: 0.5 } }
const BOLT = { height: 1.15, length: 1.3, width: 0.09, pool: 4 }
const AIM = { pool: 3, parts: 20, height: 0.05, thin: 0.05, wide: 0.17 } // the line an archer aims along, drawn on the road
const LEAN = 0.12 // radians: an enemy leans towards the runner
const VERGE_SIZE = 6000 // wider than the camera sees

// The light of the blockout: flat fill plus one white light from behind the start, no shadow. The
// two add up to about 1 on a face that looks up, so the road shows its palette value.
const FILL = 0.55 * Math.PI
const KEY = 0.55 * Math.PI
const KEY_FROM = [2, 10, 6]

// The staff pose through a swing, as [age in steps, pitch, roll, how far the hand reaches forward].
// Pitch 0 is upright and a quarter turn points along the road; roll leans the tip to the left.
// The staff is drawn back in the windup and is at full extension in the first step of the active
// window, the first step that can strike: what looks in reach is in reach.
const REST = [0.35, 0.6, 0.1]
function staffPose(swing, tuning) {
  if (!swing) return REST
  const { swingWindup: windup, swingActive: active, swingRecovery: recovery, swingReach } = tuning
  const reach = swingReach - (STAFF.length - STAFF.grip) // at full extension the tip is swingReach ahead of the runner
  const keys = [[0, ...REST], [windup - 1, -0.5, 0.2, -0.1], [windup, Math.PI / 2 - 0.1, 0, reach], [windup + active, Math.PI / 2 + 0.25, -0.15, reach], [windup + active + recovery, ...REST]]
  const next = keys.findIndex((key) => key[0] > swing.age)
  if (next < 1) return REST
  const [a, b] = [keys[next - 1], keys[next]]
  const t = (swing.age - a[0]) / (b[0] - a[0])
  return [1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * t)
}

// The road as one strip that follows the centre line: a top face and two side faces. The top's uv
// is (across from 0 to 1, distance in metres), for the joints of stage 3.
function roadGeometry(ctx, from, to) {
  const { THREE, tuning } = ctx
  const half = tuning.roadWidth / 2 // the slab ends where the road-edge rule ends the run
  const positions = []
  const normals = []
  const uvs = []
  const index = []
  const left = new THREE.Vector3()
  const right = new THREE.Vector3()
  for (let d = from, row = 0; d <= to; d++, row++) {
    ctx.worldPosition(d, -half, left)
    ctx.worldPosition(d, half, right)
    const out = right.clone().sub(left).normalize()
    // Six vertices a row: left side (bottom, top), top (left, right), right side (top, bottom).
    const top = ctx.roadHeight // the slab stands this far above the verge: the level step at the road edge
    const row6 = [[left, 0, out.clone().negate(), 0], [left, top, out.clone().negate(), 0], [left, top, null, 0], [right, top, null, 1], [right, top, out, 1], [right, 0, out, 1]]
    for (const [at, y, normal, u] of row6) {
      positions.push(at.x, y, at.z)
      normals.push(...(normal ? [normal.x, 0, normal.z] : [0, 1, 0]))
      uvs.push(u, d)
    }
    if (!row) continue
    const a = (row - 1) * 6
    const b = row * 6
    for (const [near0, near1] of [[0, 1], [2, 3], [4, 5]]) index.push(a + near0, a + near1, b + near1, a + near0, b + near1, b + near0)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  return geometry
}

function build(ctx) {
  const { THREE, route, tuning } = ctx
  const root = new THREE.Group()
  root.name = 'blockout'
  const material = (role, color) => (ctx.materials[role] = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0 }))
  for (const [role, color] of [['verge', GRAY.verge], ['road', GRAY.road], ['kerb', GRAY.stone], ['block', GRAY.stone], ['gate', GRAY.stone], ['runner', GRAY.runner], ['staff', GRAY.staff], ['enemy', GRAY.enemy], ['iron', GRAY.enemy], ['mark', GRAY.mark]]) material(role, color)
  const m = ctx.materials
  const mesh = (geometry, mat, parent = root) => { const made = new THREE.Mesh(geometry, mat); parent.add(made); return made }

  ctx.lights.fill = new THREE.AmbientLight(0xffffff, FILL)
  ctx.lights.key = new THREE.DirectionalLight(0xffffff, KEY)
  ctx.lights.key.position.set(...KEY_FROM)
  root.add(ctx.lights.fill, ctx.lights.key, ctx.lights.key.target)

  const o = ctx.objects
  o.verge = mesh(new THREE.PlaneGeometry(VERGE_SIZE, VERGE_SIZE).rotateX(-Math.PI / 2), m.verge)
  ctx.worldPosition(route.length / 2, 0, o.verge.position).y = 0
  o.road = mesh(roadGeometry(ctx, -ROAD_BEFORE, route.length + ROAD_AFTER), m.road)

  // Kerb: pale dashes on both edges of the slab, one instanced mesh.
  const dashes = Math.floor((ROAD_BEFORE + route.length + ROAD_AFTER) / KERB.period) + 1
  o.kerbs = new THREE.InstancedMesh(new THREE.BoxGeometry(KERB.width, KERB.height, KERB.dash), m.kerb, dashes * 2)
  const dash = new THREE.Object3D()
  for (let i = 0; i < dashes * 2; i++) {
    const side = i % 2 ? 1 : -1
    ctx.place(dash, -ROAD_BEFORE + Math.floor(i / 2) * KERB.period, side * (tuning.roadWidth / 2 - KERB.width / 2), KERB.height / 2)
    dash.updateMatrix()
    o.kerbs.setMatrixAt(i, dash.matrix)
  }
  root.add(o.kerbs)

  // Stone blocks: pale boxes square to the road, flat on top, with no mark. They never move, so
  // they are placed once, here. o.blocks[i] is the box of route.blocks[i].
  const blockGeometry = new THREE.BoxGeometry(tuning.blockWidth, BLOCK_HEIGHT, tuning.blockDepth)
  o.blocks = route.blocks.map((block) => ctx.place(mesh(blockGeometry, m.block), block.distance, block.offset, BLOCK_HEIGHT / 2))

  // Gate: two pillars outside the road width and a lintel, the only shape that spans the road.
  o.gate = ctx.place(new THREE.Group(), route.length, 0, -ctx.roadHeight) // the pillars stand on the verge
  const pillarAt = tuning.roadWidth / 2 + GATE.clear + GATE.pillar / 2
  for (const side of [-1, 1]) mesh(new THREE.BoxGeometry(GATE.pillar, GATE.height, GATE.pillar), m.gate, o.gate).position.set(side * pillarAt, GATE.height / 2, 0)
  mesh(new THREE.BoxGeometry(pillarAt * 2 + GATE.pillar, GATE.lintel, GATE.pillar), m.gate, o.gate).position.y = GATE.height - GATE.lintel / 2
  root.add(o.gate)

  // Runner: a cone-shaped cloak under a small head. The staff turns about the hand.
  o.runner = new THREE.Group()
  const cloak = RUNNER.height - RUNNER.head * 1.5
  mesh(new THREE.ConeGeometry(RUNNER.radius, cloak, 20), m.runner, o.runner).position.y = cloak / 2
  mesh(new THREE.SphereGeometry(RUNNER.head, 16, 12), m.runner, o.runner).position.y = RUNNER.height - RUNNER.head
  o.staff = new THREE.Group()
  mesh(new THREE.CylinderGeometry(STAFF.radius, STAFF.radius, STAFF.length, 8), m.staff, o.staff).position.y = STAFF.length / 2 - STAFF.grip
  o.runner.add(o.staff)
  root.add(o.runner)

  // Enemies: a husk is a narrow upright slab, widest at the shoulders, with one mark at chest
  // height. The keeper is the same shape, larger, with an iron bar across the shoulders and three
  // marks in a column. The marks face the runner, which is local +Z.
  const torso = (d) => new THREE.CylinderGeometry((d.shoulder / 2) * Math.SQRT2, (d.foot / 2) * Math.SQRT2, d.height - d.head * 0.8, 4).rotateY(Math.PI / 4).scale(1, 1, d.depth / d.shoulder).translate(0, (d.height - d.head * 0.8) / 2, 0)
  const shapes = { husk: { ...HUSK, torso: torso(HUSK) }, archer: { ...STALKER, torso: torso(STALKER) }, stalker: { ...STALKER, torso: torso(STALKER) }, keeper: { ...KEEPER, torso: torso(KEEPER) } }
  for (const d of Object.values(shapes)) {
    d.headGeometry = new THREE.BoxGeometry(d.head, d.head, d.head)
    d.markGeometry = new THREE.BoxGeometry(d.markSize, d.markSize, 0.06)
  }
  o.enemies = {}
  o.husks = {}
  for (const enemy of route.enemies) {
    const d = shapes[enemy.kind]
    const figure = { root: new THREE.Group(), body: new THREE.Group(), marks: [], bar: null, contactHeight: ctx.roadHeight + d.marks[Math.floor(d.marks.length / 2)], restHeight: d.depth / 2 }
    figure.root.add(figure.body)
    figure.torso = mesh(d.torso, m.enemy, figure.body)
    figure.head = mesh(d.headGeometry, m.enemy, figure.body)
    figure.head.position.set(0, d.height - d.head / 2, d.depth * 0.3) // sunk into the shoulders, towards the runner
    for (const y of d.marks) {
      const mark = mesh(d.markGeometry, m.mark, figure.body)
      const front = ((d.foot + (d.shoulder - d.foot) * (y / (d.height - d.head * 0.8))) / 2) * (d.depth / d.shoulder)
      mark.position.set(0, y, front + 0.02)
      figure.marks.push(mark)
    }
    if (d.bar) {
      figure.bar = mesh(new THREE.BoxGeometry(d.bar.width, d.bar.height, d.bar.depth), m.iron, figure.body)
      figure.bar.position.y = d.height - d.head * 0.8 - d.bar.height / 2
    }
    o.enemies[enemy.id] = figure
    if (enemy.kind === 'keeper') o.keeper = figure
    else o.husks[enemy.id] = figure
    root.add(figure.root)
  }
  // The bolts in the air, and for each archer that aims the line its bolt will take: thin while the
  // aim still follows the runner, wide and bright once it is held.
  o.bolts = Array.from({ length: BOLT.pool }, () => {
    const bolt = new THREE.Group()
    bolt.streak = mesh(new THREE.BoxGeometry(BOLT.width, BOLT.width, BOLT.length), m.mark, bolt)
    root.add(bolt)
    return bolt
  })
  o.aims = Array.from({ length: AIM.pool }, () => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((AIM.parts + 1) * 6), 3))
    geometry.setIndex(Array.from({ length: AIM.parts }, (_, i) => [0, 1, 2, 2, 1, 3].map((v) => i * 2 + v)).flat())
    const strip = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0xff8a4c, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
    strip.frustumCulled = false // rewritten every tick
    root.add(strip)
    return strip
  })
  return root
}

function showAim(ctx, strip, archer) {
  const { view: state, tuning } = ctx
  strip.visible = Boolean(archer)
  if (!archer) return
  const steps = state.step - archer.since
  const held = steps > tuning.archerAim - tuning.archerLock
  const half = (held ? AIM.wide : AIM.thin) / 2
  strip.material.opacity = held ? 0.95 : 0.2 + 0.3 * (steps / tuning.archerAim)
  const at = strip.geometry.attributes.position
  const [from, to] = [archer.distance - 0.6, state.runner.distance + 0.8]
  const point = new ctx.THREE.Vector3()
  for (let i = 0; i <= AIM.parts; i++) {
    const gone = ((from - to) * i) / AIM.parts
    const across = archer.line - archer.offset
    const offset = archer.offset + Math.sign(across) * Math.min(Math.abs(across), (gone * tuning.boltTurn) / tuning.boltSpeed)
    for (const side of [0, 1]) {
      ctx.worldPosition(from - gone, offset + (side * 2 - 1) * half, point)
      at.setXYZ(i * 2 + side, point.x, ctx.roadHeight + AIM.height, point.z)
    }
  }
  at.needsUpdate = true
}

// Copies the state onto the scene. Nothing here is remembered between ticks.
function show(ctx) {
  const { view: state, objects: o, tuning } = ctx
  ctx.place(o.runner, state.runner.distance, state.runner.offset)
  const [pitch, roll, forward] = staffPose(state.swing, ctx.tuning)
  o.staff.position.set(HAND.x, HAND.y, -forward)
  o.staff.rotation.set(-pitch, 0, roll)
  for (const figure of Object.values(o.enemies)) figure.root.visible = false // one behind the checkpoint is not part of this run
  for (const enemy of state.enemies) {
    const figure = o.enemies[enemy.id]
    figure.root.visible = true
    const fallen = enemy.hp === 0
    ctx.place(figure.root, enemy.distance, enemy.offset)
    // The fallen pose: the same volume lying flat along the road, away from the runner, marks out.
    const down = fallen || !enemy.wokeAt // a sleeper lies as a fallen one does, with its marks lit
    figure.body.rotation.x = down ? -Math.PI / 2 : LEAN
    figure.body.position.y = down ? figure.restHeight : 0
    figure.marks.forEach((mark, i) => { mark.visible = i < enemy.hp }) // one mark for each hit point left
    if (figure.bar) figure.bar.position.z = enemy.mode === 'guard' ? 0.9 : 0 // the keeper's shield, up
  }
  o.bolts.forEach((bolt, i) => {
    const flying = state.bolts[i]
    bolt.visible = Boolean(flying)
    if (flying) ctx.place(bolt, flying.distance, flying.offset, BOLT.height)
  })
  const aiming = state.phase === 'running' ? state.enemies.filter((enemy) => enemy.mode === 'aim' && enemy.distance - state.runner.distance > tuning.archerNear) : []
  o.aims.forEach((strip, i) => showAim(ctx, strip, aiming[i]))
}

let root = null
let backgroundBefore = null

export const layers = [{
  id: '1',
  enter(ctx) {
    backgroundBefore = ctx.scene.background
    ctx.scene.background = new ctx.THREE.Color(GRAY.sky)
    root = build(ctx)
    ctx.scene.add(root)
    show(ctx)
  },
  update: show,
  exit(ctx) {
    ctx.scene.remove(root)
    root.traverse((object) => object.geometry?.dispose())
    for (const strip of ctx.objects.aims) strip.material.dispose()
    for (const made of Object.values(ctx.materials)) made.dispose()
    for (const bag of [ctx.objects, ctx.materials, ctx.lights]) for (const role of Object.keys(bag)) delete bag[role]
    ctx.scene.background = backgroundBefore
    root = null
  },
}]
