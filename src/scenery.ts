// Everything that dresses the lot: trees, drifting clouds, the city skyline and the mountains beyond.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { WORLD_R, mat } from './world'

// deterministic random so the scenery is the same on every visit
function rng(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

// ── ground beyond the barrier ───────────────────────────────
export function buildOuterGround(scene: THREE.Scene) {
  const ring = (r0: number, r1: number, color: string, y: number) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 128, 1), mat(color, { flatShading: false }))
    m.rotation.x = -Math.PI / 2
    m.position.y = y
    m.receiveShadow = true
    scene.add(m)
  }
  ring(WORLD_R + 4.5, WORLD_R + 13, '#B5C3A5', 0.015) // grass verge just outside the fence
  ring(205, 560, '#C2CBB6', 0.015) // fields out to the hills
}

// ── trees ───────────────────────────────────────────────────
export interface TreeSpot { x: number; z: number; s: number; pine: boolean; collide: boolean }

/**
 * Low-poly trees as three instanced meshes. `ok` decides whether a spot inside the lot is free
 * (not on a road, pad or route). Trees inside the lot come back as colliders.
 */
export function buildTrees(scene: THREE.Scene, ok: (x: number, z: number, r: number) => boolean) {
  const rand = rng(4242)
  const spots: TreeSpot[] = []
  const free = (x: number, z: number, gap: number) => spots.every((t) => Math.hypot(t.x - x, t.z - z) > gap)
  const tryAdd = (r0: number, r1: number, want: number, collide: boolean, tries: number) => {
    let n = 0
    for (let k = 0; k < tries && n < want; k++) {
      const a = rand() * Math.PI * 2
      const r = r0 + rand() * (r1 - r0)
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      const s = 0.8 + rand() * 0.55
      if (!free(x, z, 3.2 * s)) continue
      if (collide && !ok(x, z, 1.2 * s)) continue
      spots.push({ x, z, s, pine: rand() < 0.38, collide })
      n++
    }
  }
  tryAdd(44.5, 50, 16, true, 900) // inner belt between the project yard and the ring road
  tryAdd(70, WORLD_R - 4, 54, true, 2400) // between the district buildings
  tryAdd(WORLD_R + 5.5, WORLD_R + 12, 120, false, 1500) // the verge outside the fence
  tryAdd(205, 240, 160, false, 2500) // woods at the foot of the hills

  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 1.7, 6).translate(0, 0.85, 0)
  const roundGeo = new THREE.IcosahedronGeometry(1.55, 0).translate(0, 2.9, 0)
  const pineGeo = mergeGeometries([
    new THREE.ConeGeometry(1.45, 2.6, 7).translate(0, 2.6, 0),
    new THREE.ConeGeometry(1.05, 2.1, 7).translate(0, 3.9, 0),
  ])!
  const rounds = spots.filter((t) => !t.pine)
  const pines = spots.filter((t) => t.pine)
  const trunks = new THREE.InstancedMesh(trunkGeo, mat('#7A5C45'), spots.length)
  const roundM = new THREE.InstancedMesh(roundGeo, mat('#ffffff'), rounds.length)
  const pineM = new THREE.InstancedMesh(pineGeo, mat('#ffffff'), pines.length)
  const greens = ['#7FA36B', '#6C9562', '#93AE6E', '#5F8A5C', '#A2B873'].map((c) => new THREE.Color(c))
  const pineGreens = ['#4F7A5A', '#5C8763', '#46705A'].map((c) => new THREE.Color(c))
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const up = new THREE.Vector3(0, 1, 0)
  const place = (mesh: THREE.InstancedMesh, list: TreeSpot[], palette: THREE.Color[], i0 = 0) => {
    list.forEach((t, i) => {
      q.setFromAxisAngle(up, rand() * Math.PI * 2)
      m.compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(t.s, t.s * (0.9 + rand() * 0.25), t.s))
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, palette[Math.floor(rand() * palette.length)])
      trunks.setMatrixAt(i0 + i, m)
    })
  }
  place(roundM, rounds, greens)
  place(pineM, pines, pineGreens, rounds.length)
  for (const mesh of [trunks, roundM, pineM]) {
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
  return spots.filter((t) => t.collide)
}

// ── city skyline ────────────────────────────────────────────
// one window cell, tiled per building in the shader so tall towers keep square windows
function facadeTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 64, 64)
  g.fillStyle = '#5f6e80'
  g.fillRect(14, 14, 36, 34)
  g.fillStyle = '#8796a8'
  g.fillRect(14, 14, 36, 6)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}
function tiledFacade(material: THREE.MeshStandardMaterial, cellW: number, cellH: number) {
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        if (abs(normal.y) > 0.5) vMapUv = vec2(0.03);
        else vMapUv = vec2(vMapUv.x * (abs(normal.x) > 0.5 ? sc.z : sc.x) / ${cellW.toFixed(1)}, vMapUv.y * sc.y / ${cellH.toFixed(1)});
      #endif`,
    )
  }
  return material
}

export function buildCity(scene: THREE.Scene) {
  const rand = rng(97)
  const palette = ['#AEB9C6', '#C4CCD5', '#98A6B6', '#B9C2BE', '#D1D6DC', '#A3B0C2', '#C9C2B8', '#8E9DB0'].map((c) => new THREE.Color(c))
  type B = { x: number; z: number; w: number; d: number; h: number; rot: number }
  const list: B[] = []
  const roofs: B[] = []
  // three downtown clusters with low-rise blocks and parks between, so the mountains show through
  const downtown = (a: number) => Math.pow(Math.max(0, Math.cos(1.5 * (a - 0.5))), 2.2)
  for (let layer = 0; layer < 6; layer++) {
    const r = 137 + layer * 10.5
    const step = 10 + layer * 0.6
    const n = Math.floor((Math.PI * 2 * r) / step)
    const off = rand() * Math.PI * 2
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.02
      const dn = downtown(a * 2) // 0 out in the suburbs, 1 in the middle of a downtown
      if (rand() < 0.12 + (1 - dn) * (0.25 + layer * 0.1)) continue // a park or a cross street
      const rr = r + (rand() - 0.5) * 3
      const tall = rand() < (0.04 + layer * 0.03) * dn * 2.2
      const h = (5 + rand() * 6 + dn * (layer * 5 + rand() * (14 + layer * 7))) * (tall ? 1.8 : 1)
      const w = 5 + rand() * 3.2
      const d = 5 + rand() * 3.5
      const b = { x: Math.cos(a) * rr, z: Math.sin(a) * rr, w, d, h, rot: -a + Math.PI / 2 }
      list.push(b)
      if (rand() < 0.45) roofs.push({ ...b, w: w * (0.35 + rand() * 0.3), d: d * (0.35 + rand() * 0.3), h: 1 + rand() * 2.4 })
    }
  }
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const bodyMat = tiledFacade(mat('#ffffff', { map: facadeTexture(), flatShading: false }), 2.4, 3)
  const bodies = new THREE.InstancedMesh(box, bodyMat, list.length)
  const tops = new THREE.InstancedMesh(box, mat('#7d8896'), roofs.length)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const up = new THREE.Vector3(0, 1, 0)
  list.forEach((b, i) => {
    q.setFromAxisAngle(up, b.rot)
    m.compose(new THREE.Vector3(b.x, 0, b.z), q, new THREE.Vector3(b.w, b.h, b.d))
    bodies.setMatrixAt(i, m)
    bodies.setColorAt(i, palette[Math.floor(rand() * palette.length)])
  })
  roofs.forEach((b, i) => {
    const base = list.find((x) => x.x === b.x && x.z === b.z)!
    q.setFromAxisAngle(up, b.rot)
    m.compose(new THREE.Vector3(b.x, base.h, b.z), q, new THREE.Vector3(b.w, b.h, b.d))
    tops.setMatrixAt(i, m)
  })
  // a few landmark spires on the tallest towers
  const tallest = [...list].sort((a, b) => b.h - a.h).slice(0, 7)
  const spires = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.35, 1, 5).translate(0, 0.5, 0), mat('#5a6573'), tallest.length)
  tallest.forEach((b, i) => {
    m.compose(new THREE.Vector3(b.x, b.h, b.z), q.identity(), new THREE.Vector3(1, 6 + rand() * 6, 1))
    spires.setMatrixAt(i, m)
  })
  for (const mesh of [bodies, tops, spires]) {
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
}

// ── hills and mountains ─────────────────────────────────────
function peak(rand: () => number, x: number, z: number, radius: number, height: number, snow: boolean, palette: string[]) {
  const g = new THREE.ConeGeometry(radius, height, 9, 4, true).toNonIndexed()
  g.translate(0, height / 2, 0)
  const pos = g.attributes.position as THREE.BufferAttribute
  // jitter each shared corner the same way so faces stay closed
  const seen = new Map<string, [number, number, number]>()
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i)
    const key = `${px.toFixed(2)},${py.toFixed(2)},${pz.toFixed(2)}`
    let j = seen.get(key)
    if (!j) {
      const top = py > height - 0.01
      const base = py < 0.01
      j = top ? [(rand() - 0.5) * radius * 0.15, 0, (rand() - 0.5) * radius * 0.15]
        : [(rand() - 0.5) * radius * 0.28, base ? 0 : (rand() - 0.5) * height * 0.16, (rand() - 0.5) * radius * 0.28]
      seen.set(key, j)
    }
    pos.setXYZ(i, px + j[0] + x, py + j[1], pz + j[2] + z)
  }
  const colors = new Float32Array(pos.count * 3)
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i += 3) {
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3
    const k = y / height
    if (snow && k > 0.66 + rand() * 0.08) c.set('#F2F5F8')
    else c.set(palette[Math.floor(rand() * palette.length)]).offsetHSL(0, 0, (k - 0.5) * 0.06)
    for (let v = 0; v < 3; v++) c.toArray(colors, (i + v) * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

export function buildMountains(scene: THREE.Scene) {
  const rand = rng(1234)
  const parts: THREE.BufferGeometry[] = []
  // rolling green hills first, then rock and snow behind them
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rand() * 0.15
    const r = 245 + rand() * 25
    parts.push(peak(rand, Math.cos(a) * r, Math.sin(a) * r, 34 + rand() * 22, 16 + rand() * 18, false, ['#8FA582', '#9AAE88', '#83997A']))
  }
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rand() * 0.2
    const r = 300 + rand() * 50
    const h = 55 + rand() * 75
    parts.push(peak(rand, Math.cos(a) * r, Math.sin(a) * r, 50 + rand() * 35, h, h > 75, ['#8E9AA6', '#7F8D9A', '#97A3AE', '#86939B']))
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts)!, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide }))
  scene.add(mesh)
}

// ── clouds and their shadows ────────────────────────────────
function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.55, 'rgba(255,255,255,0.65)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

interface Cloud { mesh: THREE.Mesh; shadow: THREE.Mesh | null; size: number; speed: number; opacity: number }
const WIND = new THREE.Vector3(1, 0, 0.42).normalize()
const SPAN = 340

export class Clouds {
  private list: Cloud[] = []
  private sunSlope = new THREE.Vector2(30 / 60, 14 / 60) // ground shift per unit of height, from the sun angle

  constructor(scene: THREE.Scene) {
    const rand = rng(77)
    const puff = new THREE.IcosahedronGeometry(1, 2)
    const shadowTex = shadowTexture()
    const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    for (let i = 0; i < 26; i++) {
      const low = i < 14 // the low ones drift over the lot and throw shadows
      const size = low ? 2.2 + rand() * 1.6 : 5 + rand() * 5
      const n = 4 + Math.floor(rand() * 4)
      const parts: THREE.BufferGeometry[] = []
      for (let k = 0; k < n; k++) {
        const s = (0.55 + rand() * 0.55) * (k === 0 ? 1.25 : 1)
        const g = puff.clone().scale(s * 1.2, s * 0.62, s * 0.95)
        g.translate((k - (n - 1) / 2) * 0.9 + (rand() - 0.5) * 0.4, Math.abs(k - (n - 1) / 2) < 1 ? 0.18 : 0, (rand() - 0.5) * 0.8)
        parts.push(g)
      }
      const geo = mergeGeometries(parts)!
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        color: '#ffffff', emissive: '#e3eaf1', emissiveIntensity: 0.45, roughness: 1, flatShading: false, transparent: true, opacity: 0.92,
      }))
      mesh.scale.setScalar(size)
      const a = rand() * Math.PI * 2
      const r = low ? rand() * 150 : 140 + rand() * 190
      mesh.position.set(Math.cos(a) * r, low ? 32 + rand() * 12 : 50 + rand() * 30, Math.sin(a) * r)
      mesh.rotation.y = rand() * Math.PI
      mesh.renderOrder = 2
      scene.add(mesh)
      let shadow: THREE.Mesh | null = null
      if (low) {
        shadow = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ map: shadowTex, color: '#1f2a36', transparent: true, opacity: 0.16, depthWrite: false }))
        shadow.scale.set(size * n * 1.1, 1, size * 2.6)
        shadow.rotation.y = mesh.rotation.y
        shadow.renderOrder = 1
        scene.add(shadow)
      }
      this.list.push({ mesh, shadow, size, speed: low ? 2.2 + rand() * 1.2 : 1.2 + rand() * 0.8, opacity: 0.92 })
    }
  }

  private seg = new THREE.Line3()
  private tmp = new THREE.Vector3()
  /** Drift with the wind, and fade any cloud that would sit between the camera and the rover. */
  update(dt: number, camera: THREE.Camera, focus: THREE.Vector3) {
    this.seg.set(camera.position, focus)
    for (const c of this.list) {
      const p = c.mesh.position
      p.addScaledVector(WIND, c.speed * dt)
      if (p.x * WIND.x + p.z * WIND.z > SPAN) p.addScaledVector(WIND, -SPAN * 2) // wrap round to the upwind side
      const radius = c.size * 3
      const nearCam = camera.position.distanceTo(p) - radius
      let want = 0.92 * THREE.MathUtils.smoothstep(nearCam, 6, 26)
      this.seg.closestPointToPoint(p, true, this.tmp)
      if (this.tmp.distanceTo(p) < radius + 2) want = Math.min(want, 0.18)
      c.opacity += (want - c.opacity) * Math.min(1, dt * 3)
      const m = c.mesh.material as THREE.MeshStandardMaterial
      m.opacity = c.opacity
      c.mesh.visible = c.opacity > 0.02
      if (c.shadow) c.shadow.position.set(p.x - p.y * this.sunSlope.x, 0.07, p.z - p.y * this.sunSlope.y)
    }
  }
}
