import * as THREE from 'three'
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import type { District } from './data'

export const INK = '#18212C'
export const SIGNAL = '#FFC21A'
export const GROUND = '#D3D8DD'
export const SKY = '#E4E9EE'

export const BLOCK = 3 // block footprint
export const FLOOR = 2.2 // block height
export const RING = 60 // ring road radius
export const PAD_R = 6.5
export const WORLD_R = 118

// ── small helpers ────────────────────────────────────────────
export const mat = (color: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.02, flatShading: true, ...extra })

function shadowy<T extends THREE.Object3D>(o: T, cast = true, receive = true): T {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast
      c.receiveShadow = receive
    }
  })
  return o
}

// window texture: white body (takes the instance colour) with darker glazing
function windowTexture(): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 128, 128)
  g.fillStyle = '#5d6672'
  for (const x of [18, 70]) g.fillRect(x, 30, 40, 64)
  g.fillStyle = '#8b95a1'
  for (const x of [18, 70]) g.fillRect(x, 30, 40, 8)
  g.fillStyle = '#d9dde2'
  g.fillRect(0, 118, 128, 10)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
let _win: THREE.Texture | null = null
const win = () => (_win ??= windowTexture())

// ── ground, roads, fences ───────────────────────────────────
export function buildGround(scene: THREE.Scene) {
  const ground = new THREE.Mesh(new THREE.CircleGeometry(560, 96), mat(GROUND, { flatShading: false }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  // survey grid, clipped to the lot so it stops at the fence
  const gp: number[] = []
  const GR = WORLD_R + 3
  for (let c = -GR + 2.5; c < GR; c += 2.5) {
    const h = Math.sqrt(GR * GR - c * c)
    gp.push(c, 0, -h, c, 0, h, -h, 0, c, h, 0, c)
  }
  const grid = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)),
    new THREE.LineBasicMaterial({ color: '#c3c9cf', transparent: true, opacity: 0.55 }),
  )
  grid.position.y = 0.01
  scene.add(grid)

  // ring road
  const road = new THREE.Mesh(new THREE.RingGeometry(RING - 5, RING + 5, 128), mat('#3B4552', { flatShading: false }))
  road.rotation.x = -Math.PI / 2
  road.position.y = 0.03
  road.receiveShadow = true
  scene.add(road)

  // dashed centre line
  const dashes = 90
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.35, 2.2), new THREE.MeshBasicMaterial({ color: '#f4f1e6' }), dashes)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  for (let i = 0; i < dashes; i++) {
    const a = (i / dashes) * Math.PI * 2
    q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, -a, 'YXZ'))
    m.compose(new THREE.Vector3(Math.cos(a) * RING, 0.05, Math.sin(a) * RING), q, new THREE.Vector3(1, 1, 1))
    dash.setMatrixAt(i, m)
  }
  scene.add(dash)

  // inner plaza around HQ
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(24, 64), mat('#C3C9CF', { flatShading: false }))
  plaza.rotation.x = -Math.PI / 2
  plaza.position.y = 0.02
  plaza.receiveShadow = true
  scene.add(plaza)

  // perimeter barriers, alternating stripes
  const n = 150
  const barrier = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1.1, 0.5), mat('#ffffff'), n)
  const col = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2)
    m.compose(new THREE.Vector3(Math.cos(a) * (WORLD_R + 2), 0.55, Math.sin(a) * (WORLD_R + 2)), q, new THREE.Vector3(1, 1, 1))
    barrier.setMatrixAt(i, m)
    barrier.setColorAt(i, col.set(i % 2 ? SIGNAL : INK))
  }
  shadowy(barrier)
  scene.add(barrier)
}

// ── a tower crane: the site's landmark ──────────────────────
export function buildCrane(scene: THREE.Scene) {
  const crane = new THREE.Group()
  const steel = mat(SIGNAL)
  const dark = mat(INK)
  const H = 34
  // lattice mast: four legs plus cross braces
  for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, H, 0.22), steel)
    leg.position.set(x, H / 2, z)
    crane.add(leg)
  }
  for (let y = 1.5; y < H; y += 2.4) {
    for (let s = 0; s < 4; s++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.12), steel)
      b.position.y = y
      b.rotation.y = (s * Math.PI) / 2
      b.translateZ(0.7)
      b.rotation.z = 0.55 * (s % 2 ? 1 : -1)
      crane.add(b)
    }
  }
  const head = new THREE.Group()
  head.position.y = H
  const jib = new THREE.Mesh(new THREE.BoxGeometry(30, 0.9, 1.1), steel)
  jib.position.x = 9
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.6, 1.9), dark)
  cab.position.set(0, -1, 0)
  const weight = new THREE.Mesh(new THREE.BoxGeometry(3, 1.8, 1.8), mat('#8a939d'))
  weight.position.set(-5, -0.4, 0)
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4, 4), steel)
  top.position.y = 2.4
  const cable = new THREE.Mesh(new THREE.BoxGeometry(0.06, 12, 0.06), dark)
  cable.position.set(19, -6, 0)
  const hook = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.7, 2.3), mat('#2D5BFF'))
  hook.position.set(19, -12.8, 0)
  head.add(jib, cab, weight, top, cable, hook)
  crane.add(head)
  crane.position.set(-14, 0, -14)
  shadowy(crane)
  scene.add(crane)
  return { update: (t: number) => (head.rotation.y = Math.sin(t * 0.08) * 1.4 + 0.6) }
}

// ── buildings made of skill blocks ──────────────────────────
export interface Site {
  district: District | null // null = HQ
  index: number
  group: THREE.Group
  blocks: THREE.InstancedMesh
  skills: string[]
  scaffold: THREE.LineSegments
  marker: THREE.Mesh
  pad: THREE.Vector3
  center: THREE.Vector3
  radius: number
  built: boolean
  buildT: number // seconds since construction started, -1 if not started
  label: HTMLDivElement
  slots: THREE.Vector3[]
  baseColors: THREE.Color[]
  landed: boolean[]
  height: number
}

const hidden = new THREE.Matrix4().makeScale(0, 0, 0)

export function buildSite(
  scene: THREE.Scene,
  opts: { district: District | null; index: number; skills: string[]; color: string; cols: number; rows: number; center: THREE.Vector3; pad: THREE.Vector3; title: string; prebuilt?: boolean },
): Site {
  const { cols, rows, skills } = opts
  const group = new THREE.Group()
  group.position.copy(opts.center)
  // face the pad
  group.rotation.y = Math.atan2(opts.pad.x - opts.center.x, opts.pad.z - opts.center.z)
  scene.add(group)

  const per = cols * rows
  const floors = Math.ceil(skills.length / per)
  const geo = new THREE.BoxGeometry(BLOCK * 0.94, FLOOR * 0.94, BLOCK * 0.94)
  const glazed = mat('#ffffff', { map: win() })
  const plain = mat('#ffffff')
  const blocks = new THREE.InstancedMesh(geo, [glazed, glazed, plain, plain, glazed, glazed], skills.length)
  const slots: THREE.Vector3[] = []
  const baseColors: THREE.Color[] = []
  const base = new THREE.Color(opts.color)
  for (let k = 0; k < skills.length; k++) {
    const f = Math.floor(k / per)
    const cell = k % per
    const x = (cell % cols) - (cols - 1) / 2
    const z = Math.floor(cell / cols) - (rows - 1) / 2
    slots.push(new THREE.Vector3(x * BLOCK, 0.5 * FLOOR + f * FLOOR + 0.35, z * BLOCK))
    const c = base.clone().offsetHSL(0, 0, ((k * 37) % 7) * 0.012 - 0.03)
    baseColors.push(c)
    blocks.setColorAt(k, c)
    blocks.setMatrixAt(k, hidden)
  }
  blocks.castShadow = blocks.receiveShadow = true
  blocks.frustumCulled = false
  group.add(blocks)

  // concrete footing
  const footing = new THREE.Mesh(new THREE.BoxGeometry(cols * BLOCK + 1.2, 0.35, rows * BLOCK + 1.2), mat('#aeb5bd'))
  footing.position.y = 0.17
  shadowy(footing)
  group.add(footing)

  // scaffold: outline of every future block
  const pts: number[] = []
  const edge = new THREE.EdgesGeometry(new THREE.BoxGeometry(BLOCK * 0.94, FLOOR * 0.94, BLOCK * 0.94))
  const ep = edge.attributes.position.array as ArrayLike<number>
  for (const s of slots) for (let i = 0; i < ep.length; i += 3) pts.push(ep[i] + s.x, ep[i + 1] + s.y, ep[i + 2] + s.z)
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
  const scaffold = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: opts.color, transparent: true, opacity: 0.45 }))
  group.add(scaffold)

  // pad with hazard ring
  const padGroup = new THREE.Group()
  padGroup.position.copy(opts.pad)
  const disc = new THREE.Mesh(new THREE.CircleGeometry(PAD_R, 48), mat('#bfc5cc', { flatShading: false }))
  disc.rotation.x = -Math.PI / 2
  disc.position.y = 0.06
  disc.receiveShadow = true
  padGroup.add(disc)
  const segs = 28
  const stripe = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.12, 0.55), mat('#fff'), segs)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const col = new THREE.Color()
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2)
    m.compose(new THREE.Vector3(Math.cos(a) * PAD_R, 0.08, Math.sin(a) * PAD_R), q, new THREE.Vector3(1, 1, 1))
    stripe.setMatrixAt(i, m)
    stripe.setColorAt(i, col.set(i % 2 ? SIGNAL : INK))
  }
  stripe.receiveShadow = true
  padGroup.add(stripe)
  scene.add(padGroup)

  // floating marker block over unbuilt pads
  const marker = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), mat(opts.color, { emissive: opts.color, emissiveIntensity: 0.25 }))
  marker.position.copy(opts.pad).setY(3)
  marker.castShadow = true
  scene.add(marker)

  // label (HTML, crisp at any zoom)
  const label = document.createElement('div')
  label.className = 'site-label'
  label.innerHTML = `<span class="dot" style="background:${opts.color}"></span><b>${opts.title}</b><i>${skills.length} skills</i>`
  const lo = new CSS2DObject(label)
  lo.position.set(0, floors * FLOOR + 3, 0)
  group.add(lo)

  const site: Site = {
    district: opts.district,
    index: opts.index,
    group,
    blocks,
    skills,
    scaffold,
    marker,
    pad: opts.pad.clone(),
    center: opts.center.clone(),
    radius: (Math.max(cols, rows) * BLOCK) / 2 + 1.4,
    built: false,
    buildT: -1,
    label,
    slots,
    baseColors,
    landed: skills.map(() => false),
    height: floors * FLOOR,
  }
  if (opts.prebuilt) {
    site.built = true
    site.buildT = 999
    scaffold.visible = false
    marker.visible = false
    skills.forEach((_, k) => setBlock(site, k, 0))
    label.classList.add('built')
  }
  return site
}

const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _s = new THREE.Vector3()
const _p = new THREE.Vector3()
export function setBlock(site: Site, k: number, drop: number, squash = 1) {
  _p.copy(site.slots[k])
  _p.y += drop
  _s.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash))
  _q.identity()
  _m.compose(_p, _q, _s)
  site.blocks.setMatrixAt(k, _m)
  site.blocks.instanceMatrix.needsUpdate = true
}

// ── the rover ───────────────────────────────────────────────
export function buildRover() {
  // A low mid-engine supercar: smooth extruded body, black glass canopy, rear wing, alloy wheels.
  const root = new THREE.Group()
  root.rotation.order = 'YXZ'
  const body = new THREE.Group()
  root.add(body)
  const paint = new THREE.MeshPhysicalMaterial({ color: SIGNAL, roughness: 0.28, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 })
  const carbon = new THREE.MeshStandardMaterial({ color: '#15191f', roughness: 0.5, metalness: 0.3 })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0d1420', roughness: 0.08, metalness: 0.6, clearcoat: 1 })

  // side profile (x = along the car, nose at +x), extruded across its width
  const extrude = (pts: [number, number][], width: number, bevel: number) => {
    const sh = new THREE.Shape()
    sh.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1])
    sh.closePath()
    const g = new THREE.ExtrudeGeometry(sh, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 8 })
    g.translate(0, 0, -(width - bevel * 2) / 2)
    g.rotateY(-Math.PI / 2) // shape x -> car z (forward)
    g.computeVertexNormals()
    return g
  }
  const shell = new THREE.Mesh(extrude([
    [-1.98, 0.34], [-2.02, 0.74], [-1.94, 0.98], [-1.2, 1.04], [0.2, 1.02], [0.95, 0.98],
    [1.55, 0.84], [1.95, 0.66], [2.08, 0.48], [2.02, 0.32], [1.4, 0.3], [-1.4, 0.3],
  ], 2.12, 0.16), paint)
  const canopy = new THREE.Mesh(extrude([
    [-1.35, 0.98], [-0.75, 1.38], [-0.1, 1.5], [0.35, 1.47], [1.05, 1.0],
  ], 1.58, 0.12), glass)
  // carbon skirt and diffuser
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.14, 3.7), carbon)
  skirt.position.y = 0.3
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.35), carbon)
  splitter.position.set(0, 0.24, 2.2)
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 0.2), carbon)
  diffuser.position.set(0, 0.36, -2.13)
  // side air intakes behind the doors
  const intakes = [-1, 1].map((sx) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.75), carbon)
    m.position.set(sx * 1.08, 0.66, -0.55)
    m.rotation.y = sx * 0.12
    return m
  })
  // twin black racing stripes over the hood and the rear deck
  const stripes = [-0.22, 0.22].flatMap((x) => {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 1.15), carbon)
    hood.position.set(x, 0.93, 1.45)
    hood.rotation.x = 0.27
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.8), carbon)
    deck.position.set(x, 1.05, -1.55)
    return [hood, deck]
  })
  // rear wing
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.06, 0.42), carbon)
  wing.position.set(0, 1.36, -1.78)
  wing.rotation.x = -0.08
  const struts = [-0.6, 0.6].map((x) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.16), carbon)
    m.position.set(x, 1.18, -1.74)
    return m
  })
  const endplates = [-1, 1].map((sx) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.48), carbon)
    m.position.set(sx * 1.03, 1.38, -1.78)
    return m
  })
  // lights: slim headlight blades and a full-width tail light bar
  const head = mat('#ffffff', { emissive: '#e8f3ff', emissiveIntensity: 1.4 })
  const lights = [-1, 1].map((sx) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.1), head)
    l.position.set(sx * 0.66, 0.76, 2.02)
    l.rotation.set(-0.45, sx * 0.35, 0)
    return l
  })
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.08), mat('#ff2a2a', { emissive: '#ff1010', emissiveIntensity: 0.9 }))
  beacon.position.set(0, 0.86, -2.16)
  const exhausts = [-0.18, 0.18].map((x) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 12), new THREE.MeshStandardMaterial({ color: '#9aa3ad', metalness: 0.9, roughness: 0.3 }))
    m.rotation.x = Math.PI / 2
    m.position.set(x, 0.5, -2.2)
    return m
  })
  const mirrors = [-1, 1].map((sx) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.16), paint)
    m.position.set(sx * 0.92, 1.08, 0.65)
    return m
  })
  body.add(shell, canopy, skirt, splitter, diffuser, wing, beacon, ...intakes, ...stripes, ...struts, ...endplates, ...lights, ...exhausts, ...mirrors)

  // wheels: tyre, multi-spoke alloy, yellow brake caliper (the caliper doesn't spin)
  const wheels: THREE.Mesh[] = []
  const R = 0.5
  const tyreGeo = new THREE.CylinderGeometry(R, R, 0.42, 24)
  tyreGeo.rotateZ(Math.PI / 2)
  const tyre = new THREE.MeshStandardMaterial({ color: '#1a1d22', roughness: 0.9 })
  const alloy = new THREE.MeshStandardMaterial({ color: '#2b3038', metalness: 0.85, roughness: 0.3 })
  const rimGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.44, 24)
  rimGeo.rotateZ(Math.PI / 2)
  const spokeGeo = new THREE.BoxGeometry(0.46, 0.6, 0.07)
  const caliperMat = mat(SIGNAL, { flatShading: false })
  for (const [x, z] of [[-1.1, 1.28], [1.1, 1.28], [-1.1, -1.25], [1.1, -1.25]]) {
    const w = new THREE.Mesh(tyreGeo, tyre)
    w.position.set(x, R, z)
    w.add(new THREE.Mesh(rimGeo, alloy))
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.Mesh(spokeGeo, alloy)
      sp.rotation.x = (k / 5) * Math.PI
      w.add(sp)
    }
    wheels.push(w)
    root.add(w)
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.2), caliperMat)
    caliper.position.set(x * 0.93, R + 0.12, z - 0.12)
    root.add(caliper)
  }
  shadowy(root)
  return { root, body, wheels, beacon }
}

// ── jump ramps on the ring road ─────────────────────────────
// A tabletop: climb, short flat deck, run-out down the other side, so it works from either direction.
export const RAMP = { up: 5.5, top: 2, h: 1.7, w: 7 }
export interface Ramp { p: THREE.Vector3; t: THREE.Vector3; n: THREE.Vector3; mesh: THREE.Group }
/** Height of a ramp's surface at a point (0 when off it). */
export function rampHeight(r: Ramp, x: number, z: number) {
  const dx = x - r.p.x
  const dz = z - r.p.z
  const v = dx * r.n.x + dz * r.n.z
  if (Math.abs(v) > RAMP.w / 2) return 0
  const u = Math.abs(dx * r.t.x + dz * r.t.z) // same both ways
  const half = RAMP.top / 2
  if (u <= half) return RAMP.h
  if (u >= half + RAMP.up) return 0
  return RAMP.h * (1 - (u - half) / RAMP.up)
}
function chevronTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')!
  x.fillStyle = SIGNAL
  x.fillRect(0, 0, 64, 64)
  x.fillStyle = INK
  for (let i = -64; i < 128; i += 32) {
    x.beginPath()
    x.moveTo(i, 64)
    x.lineTo(i + 16, 64)
    x.lineTo(i + 80, 0)
    x.lineTo(i + 64, 0)
    x.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(0.6, 0.6)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
/** A ramp at a polar position; `turn` rotates it away from running along the circle. */
export function buildRamp(scene: THREE.Scene, angle: number, radius: number, turn = 0): Ramp {
  const { up, top, h, w } = RAMP
  const sh = new THREE.Shape()
  sh.moveTo(-top / 2 - up, 0)
  sh.lineTo(-top / 2, h)
  sh.lineTo(top / 2, h)
  sh.lineTo(top / 2 + up, 0)
  sh.closePath()
  const geo = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false })
  geo.translate(0, 0, -w / 2)
  const sides = new THREE.MeshStandardMaterial({ map: chevronTexture(), roughness: 0.7 })
  const deck = new THREE.MeshStandardMaterial({ color: '#4a5563', roughness: 0.85 })
  const mesh = new THREE.Group()
  mesh.add(new THREE.Mesh(geo, [sides, deck]))
  // yellow edge lines along the driving surface
  const edgeMat = new THREE.MeshBasicMaterial({ color: SIGNAL })
  const slope = Math.atan2(h, up)
  const len = Math.hypot(up, h)
  for (const z of [-w / 2 + 0.25, w / 2 - 0.25]) {
    for (const [l, cx, cy, rot] of [[len, -top / 2 - up / 2, h / 2, slope], [top, 0, h, 0], [len, top / 2 + up / 2, h / 2, -slope]]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(l, 0.03, 0.22), edgeMat)
      e.position.set(cx, cy + 0.02, z)
      e.rotation.z = rot
      mesh.add(e)
    }
  }
  const p = new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
  const t = new THREE.Vector3(-Math.sin(angle + turn), 0, Math.cos(angle + turn))
  const n = new THREE.Vector3(Math.cos(angle + turn), 0, Math.sin(angle + turn))
  mesh.position.copy(p)
  mesh.rotation.y = Math.atan2(-t.z, t.x) // the shape's x axis runs along the road
  shadowy(mesh)
  scene.add(mesh)
  return { p, t, n, mesh }
}

// ── cones you can knock over ────────────────────────────────
export interface Cone { mesh: THREE.Group; vel: THREE.Vector3; spin: THREE.Vector3; hit: boolean }
export function buildCone(): THREE.Group {
  const g = new THREE.Group()
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.2, 10), mat('#ff6a1a'))
  c.position.y = 0.7
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.32, 0.18, 10), mat('#ffffff'))
  band.position.y = 0.8
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.95), mat('#ff6a1a'))
  base.position.y = 0.06
  g.add(c, band, base)
  return shadowy(g)
}

// ── particles: dust and celebration blocks ─────────────────
export class Particles {
  mesh: THREE.InstancedMesh
  life: Float32Array
  pos: THREE.Vector3[]
  vel: THREE.Vector3[]
  size: Float32Array
  gravity: Float32Array
  next = 0
  constructor(scene: THREE.Scene, public count = 500) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat('#ffffff'), count)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = true
    this.life = new Float32Array(count)
    this.size = new Float32Array(count)
    this.gravity = new Float32Array(count)
    this.pos = Array.from({ length: count }, () => new THREE.Vector3())
    this.vel = Array.from({ length: count }, () => new THREE.Vector3())
    const c = new THREE.Color('#fff')
    for (let i = 0; i < count; i++) {
      this.mesh.setMatrixAt(i, hidden)
      this.mesh.setColorAt(i, c)
    }
    scene.add(this.mesh)
  }
  emit(p: THREE.Vector3, v: THREE.Vector3, color: THREE.ColorRepresentation, size: number, life: number, gravity = 0) {
    const i = this.next
    this.next = (this.next + 1) % this.count
    this.pos[i].copy(p)
    this.vel[i].copy(v)
    this.life[i] = life
    this.size[i] = size
    this.gravity[i] = gravity
    this.mesh.setColorAt(i, new THREE.Color(color))
    this.mesh.instanceColor!.needsUpdate = true
  }
  update(dt: number) {
    for (let i = 0; i < this.count; i++) {
      if (this.life[i] <= 0) continue
      this.life[i] -= dt
      if (this.life[i] <= 0) {
        this.mesh.setMatrixAt(i, hidden)
        continue
      }
      this.vel[i].y -= this.gravity[i] * dt
      this.vel[i].multiplyScalar(1 - Math.min(1, dt * (this.gravity[i] ? 0.4 : 2.2)))
      this.pos[i].addScaledVector(this.vel[i], dt)
      if (this.pos[i].y < 0.1) {
        this.pos[i].y = 0.1
        this.vel[i].y *= -0.35
        this.vel[i].x *= 0.7
        this.vel[i].z *= 0.7
      }
      const s = this.size[i] * Math.min(1, this.life[i] * 2.5)
      _q.setFromEuler(new THREE.Euler(this.life[i] * 3, this.life[i] * 2, 0))
      _m.compose(this.pos[i], _q, _s.set(s, s, s))
      this.mesh.setMatrixAt(i, _m)
    }
    this.mesh.instanceMatrix.needsUpdate = true
  }
}

// ── project containers ──────────────────────────────────────
function ribTexture(): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 16
  const g = c.getContext('2d')!
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 256, 16)
  for (let x = 0; x < 256; x += 16) {
    g.fillStyle = '#c9cfd6'
    g.fillRect(x, 0, 4, 16)
    g.fillStyle = '#eef1f4'
    g.fillRect(x + 4, 0, 3, 16)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
let _rib: THREE.Texture | null = null

export interface Crate {
  index: number
  group: THREE.Group
  doorL: THREE.Group
  doorR: THREE.Group
  hit: THREE.Mesh[] // meshes used for hover picking
  spot: THREE.Vector3 // where the rover parks to open it
  center: THREE.Vector3
  label: HTMLDivElement
  opened: boolean
  open: number // 0..1 door animation
}

export function buildCrate(scene: THREE.Scene, opts: { index: number; name: string; kind: string; color: string; angle: number; radius: number }): Crate {
  _rib ??= ribTexture()
  const L = 6.6, W = 2.7, H = 2.8, T = 0.14
  const body = mat(opts.color, { map: _rib })
  const trim = mat(INK)
  const group = new THREE.Group()
  const dir = new THREE.Vector3(Math.cos(opts.angle), 0, Math.sin(opts.angle))
  group.position.copy(dir).multiplyScalar(opts.radius)
  group.rotation.y = Math.atan2(dir.x, dir.z) // +z faces outward, toward the road
  scene.add(group)

  const parts: [number, number, number, number, number, number, THREE.Material][] = [
    [W, T, L, 0, H, 0, body], // roof
    [W, T, L, 0, T / 2 + 0.25, 0, trim], // floor
    [T, H, L, -W / 2, H / 2 + 0.07, 0, body],
    [T, H, L, W / 2, H / 2 + 0.07, 0, body],
    [W, H, T, 0, H / 2 + 0.07, -L / 2, body],
  ]
  const hit: THREE.Mesh[] = []
  for (const [w, h, d, x, y, z, m] of parts) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
    p.position.set(x, y, z)
    group.add(p)
    hit.push(p)
  }
  // corner posts + feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, H + 0.1, 0.22), trim)
    post.position.set(sx * (W / 2), H / 2 + 0.1, sz * (L / 2))
    group.add(post)
  }
  // interior poster with the project name
  const pc = document.createElement('canvas')
  pc.width = 512
  pc.height = 512
  const poster = new THREE.CanvasTexture(pc)
  poster.colorSpace = THREE.SRGBColorSpace
  const draw = () => {
    const g = pc.getContext('2d')!
    g.fillStyle = INK
    g.fillRect(0, 0, 512, 512)
    g.fillStyle = opts.color
    g.fillRect(0, 0, 512, 22)
    g.fillStyle = SIGNAL
    g.font = '600 30px "JetBrains Mono", monospace'
    g.fillText(opts.kind, 34, 90)
    g.fillStyle = '#ffffff'
    g.font = '900 70px Archivo, sans-serif'
    const words = opts.name.split(' ')
    let line = ''
    let y = 190
    for (const w of words) {
      const test = line ? line + ' ' + w : w
      if (g.measureText(test).width > 450 && line) {
        g.fillText(line, 34, y)
        y += 74
        line = w
      } else line = test
    }
    g.fillText(line, 34, y)
    poster.needsUpdate = true
  }
  draw()
  document.fonts?.ready.then(draw)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.3, H - 0.3), new THREE.MeshBasicMaterial({ map: poster }))
  back.position.set(0, H / 2 + 0.1, -L / 2 + T)
  group.add(back)

  // doors hinge on the outward end
  const doorGeo = new THREE.BoxGeometry(W / 2 - 0.02, H - 0.05, 0.1)
  const mkDoor = (side: -1 | 1) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * (W / 2), 0, L / 2)
    const d = new THREE.Mesh(doorGeo, body)
    d.position.set(-side * (W / 4), H / 2 + 0.1, 0)
    for (const bx of [-0.22, 0.22]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, H - 0.3, 0.08), trim)
      bar.position.set(bx, 0, 0.08)
      d.add(bar)
    }
    pivot.add(d)
    group.add(pivot)
    hit.push(d)
    return pivot
  }
  const doorL = mkDoor(-1)
  const doorR = mkDoor(1)
  shadowy(group)
  back.castShadow = false

  // parking box painted in front of the doors
  const spot = dir.clone().multiplyScalar(opts.radius + L / 2 + 4.2)
  const paint = new THREE.Group()
  paint.position.copy(spot).setY(0.06)
  paint.rotation.y = group.rotation.y
  const lineMat = new THREE.MeshBasicMaterial({ color: SIGNAL })
  for (const [w, d, x, z] of [[5, 0.25, 0, 2.6], [5, 0.25, 0, -2.6], [0.25, 5.4, 2.5, 0], [0.25, 5.4, -2.5, 0]]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat)
    l.rotation.x = -Math.PI / 2
    l.position.set(x, 0, z)
    paint.add(l)
  }
  scene.add(paint)

  const label = document.createElement('div')
  label.className = 'site-label proj'
  label.innerHTML = `<span class="dot" style="background:${opts.color}"></span><b>${opts.name}</b><i>project</i>`
  const lo = new CSS2DObject(label)
  lo.position.set(0, H + 2.2, 0)
  group.add(lo)

  return { index: opts.index, group, doorL, doorR, hit, spot, center: group.position.clone(), label, opened: false, open: 0 }
}
