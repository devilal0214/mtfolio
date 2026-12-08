import './style.css'
import * as THREE from 'three'
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import { districts, profile, projects, specializations, totalSkills, wordpressSites, resume, experience, education, certifications, resumeSkills, resumeProjects, type District } from './data'
import { Sound } from './audio'
import { icons } from './icons'

/** Icon buttons for email and profiles. The address is printed beside each icon in the PDF. */
function socials(extra = '') {
  const all = [{ label: 'Email', icon: 'email', href: `mailto:${profile.email}` }, ...profile.links]
  return `<ul class="socials ${extra}">${all.map((l) => {
    const ic = icons[l.icon]
    const text = l.icon === 'email' ? profile.email : prettyUrl(l.href)
    const ext = l.icon === 'email' ? '' : ' target="_blank" rel="noopener"'
    return `<li><a href="${esc(l.href)}"${ext} aria-label="${esc(l.label)}" data-tip="${esc(l.label)}" style="--brand:${ic.color}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ic.path}"/></svg><span class="print-only">${esc(text)}</span></a></li>`
  }).join('')}</ul>`
}
import {
  INK, SIGNAL, SKY, RING, PAD_R, WORLD_R,
  buildGround, buildCrane, buildSite, buildRover, buildCone, buildCrate, setBlock, Particles, buildRamp, rampHeight, RAMP,
  type Site, type Ramp, type Cone, type Crate,
} from './world'
import { buildOuterGround, buildTrees, buildCity, buildMountains, Clouds } from './scenery'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const touch = matchMedia('(pointer: coarse)').matches
const prettyUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

// ── renderer, scene, camera ─────────────────────────────────
const canvas = $<HTMLCanvasElement>('gl')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.setSize(innerWidth, innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.NeutralToneMapping
renderer.toneMappingExposure = 1.0

const labels = new CSS2DRenderer({ element: $('labels') })
labels.setSize(innerWidth, innerHeight)

const scene = new THREE.Scene()
scene.background = new THREE.Color(SKY)
scene.fog = new THREE.Fog(SKY, 150, 470)

const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.5, 900)
camera.position.set(90, 70, 90)

scene.add(new THREE.HemisphereLight('#ffffff', '#9aa5b1', 1.7))
const sun = new THREE.DirectionalLight('#fff4e6', 2.6)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 200 })
sun.shadow.bias = -0.0004
sun.shadow.normalBias = 0.03
scene.add(sun, sun.target)

// ── the site ────────────────────────────────────────────────
buildGround(scene)
const crane = buildCrane(scene)

const sites: Site[] = []
const hqPad = new THREE.Vector3(10, 0, 10)
const hq = buildSite(scene, {
  district: null, index: -1, skills: specializations, color: INK, cols: 2, rows: 2,
  center: new THREE.Vector3(0, 0, 0), pad: hqPad, title: 'Head office', prebuilt: true,
})
hq.label.classList.add('hq')
hq.label.querySelector('i')!.textContent = 'about Manish'

const START_ANGLE = Math.PI / 4 - (Math.PI * 2) / 14 * 0.5
districts.forEach((d, i) => {
  const a = START_ANGLE + (i / districts.length) * Math.PI * 2
  const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a))
  sites.push(buildSite(scene, {
    district: d, index: i, skills: d.skills, color: d.color, cols: d.cols, rows: d.rows,
    center: dir.clone().multiplyScalar(RING + 30), pad: dir.clone().multiplyScalar(RING + 14), title: d.title,
  }))
})
const allSites = [hq, ...sites]
for (const s of sites) if (s.district?.live) s.label.querySelector('i')!.textContent = `${s.skills.length} skills, ${s.district.live.length} live sites`

// static colliders: buildings + crane
const colliders = allSites.map((s) => ({ p: s.center, r: s.radius }))
colliders.push({ p: new THREE.Vector3(-14, 0, -14), r: 1.6 })

// project yard: one shipping container per project, between the plaza and the ring road
const crates: Crate[] = projects.map((pr, i) =>
  buildCrate(scene, { index: i, name: pr.name, kind: pr.kind, color: pr.color, angle: Math.PI / 4 + ((i + 0.5) / projects.length) * Math.PI * 2, radius: 36 }),
)
for (const c of crates) {
  const out = c.center.clone().normalize()
  for (const k of [-1.9, 0, 1.9]) colliders.push({ p: c.center.clone().addScaledVector(out, k), r: 1.45 })
}

// cones along the road edges and around the plaza
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const cones: Cone[] = []
for (let tries = 0; cones.length < 64 && tries < 600; tries++) {
  const a = rand() * Math.PI * 2
  const r = rand() < 0.7 ? RING + (rand() < 0.5 ? -6.2 : 6.2) : 24 + rand() * 4
  const p = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)
  if (allSites.some((s) => s.pad.distanceTo(p) < PAD_R + 3)) continue
  if (cones.some((c) => c.mesh.position.distanceTo(p) < 3)) continue
  const mesh = buildCone()
  mesh.position.copy(p)
  scene.add(mesh)
  cones.push({ mesh, vel: new THREE.Vector3(), spin: new THREE.Vector3(), hit: false })
}

// scenery: trees on the lot (kept off roads, pads and the routes in), city and mountains beyond the fence
buildOuterGround(scene)
const lanes: [THREE.Vector3, THREE.Vector3][] = []
const toRing = (p: THREE.Vector3) => p.clone().setLength(RING)
for (const s of allSites) lanes.push([s.pad, toRing(s.pad)])
for (const c of crates) lanes.push([c.spot, toRing(c.spot)])
lanes.push([new THREE.Vector3(20, 0, 20), toRing(new THREE.Vector3(20, 0, 20))])
// jump ramps on the ring road, each placed in the widest gap between the routes that lead off it
const ramps: Ramp[] = (() => {
  const exits = lanes.map(([, b]) => Math.atan2(b.z, b.x))
  const gap = (a: number) => Math.min(...exits.map((e) => Math.abs(Math.atan2(Math.sin(a - e), Math.cos(a - e)))))
  const out: Ramp[] = []
  for (let k = 0; k < 4; k++) {
    let best = 0
    let bestGap = -1
    for (let j = -30; j <= 30; j++) {
      const a = (k / 4) * Math.PI * 2 + 0.4 + j * 0.02
      const g = gap(a)
      if (g > bestGap) { bestGap = g; best = a }
    }
    out.push(buildRamp(scene, best, RING))
  }
  // a few more out in the open ground, clear of buildings, roads, routes in and each other
  const free = (p: THREE.Vector3, dir: THREE.Vector3) => {
    const r = Math.hypot(p.x, p.z)
    if (r < 30 || r > WORLD_R - 12 || Math.abs(r - RING) < 16) return false
    if (colliders.some((c) => c.p.distanceTo(p) < c.r + 11)) return false
    if (allSites.some((s) => s.pad.distanceTo(p) < PAD_R + 11)) return false
    if (crates.some((c) => c.spot.distanceTo(p) < 15)) return false
    if (lanes.some(([a, b]) => distToSeg(p, a, b) < 12)) return false
    if (cones.some((c) => c.mesh.position.distanceTo(p) < 9)) return false
    // the run-up and landing must be clear too
    const a = p.clone().addScaledVector(dir, -24)
    const b = p.clone().addScaledVector(dir, 24)
    if (Math.hypot(a.x, a.z) > WORLD_R - 4 || Math.hypot(b.x, b.z) > WORLD_R - 4) return false
    if (colliders.some((c) => distToSeg(c.p, a, b) < c.r + 6)) return false
    if (cones.some((c) => distToSeg(c.mesh.position, a, b) < 5)) return false
    return out.every((o) => o.p.distanceTo(p) > 30)
  }
  const want = [2, 3] // inside the ring road, outside it
  for (const [zone, n] of want.entries()) {
    let placed = 0
    for (let tries = 0; placed < n && tries < 500; tries++) {
      const a = rand() * Math.PI * 2
      const r = zone === 0 ? 30 + rand() * 14 : 76 + rand() * 30
      const p = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)
      const turn = rand() * Math.PI
      const dir = new THREE.Vector3(-Math.sin(a + turn), 0, Math.cos(a + turn))
      if (!free(p, dir)) continue
      out.push(buildRamp(scene, a, r, turn))
      placed++
    }
  }
  return out
})()
const groundAt = (x: number, z: number) => {
  let h = 0
  for (const r of ramps) h = Math.max(h, rampHeight(r, x, z))
  return h
}
const treeOk = (x: number, z: number, r: number) => {
  const p = new THREE.Vector3(x, 0, z)
  const rr = Math.hypot(x, z)
  if (Math.abs(rr - RING) < 8.5) return false
  if (colliders.some((c) => c.p.distanceTo(p) < c.r + r + 4)) return false
  if (allSites.some((s) => s.pad.distanceTo(p) < PAD_R + 5)) return false
  if (crates.some((c) => c.spot.distanceTo(p) < 8)) return false
  if (lanes.some(([a, b]) => distToSeg(p, a, b) < 5.5 + r)) return false
  // keep a clear run-up and landing in line with every ramp
  if (ramps.some((rp) => distToSeg(p, rp.p.clone().addScaledVector(rp.t, -24), rp.p.clone().addScaledVector(rp.t, 24)) < RAMP.w / 2 + 3 + r)) return false
  return cones.every((c) => c.mesh.position.distanceTo(p) > 2.5 + r)
}
const trees = buildTrees(scene, treeOk)
for (const t of trees) colliders.push({ p: new THREE.Vector3(t.x, 0, t.z), r: 0.75 * t.s })
buildCity(scene)
buildMountains(scene)
const clouds = new Clouds(scene)

const particles = new Particles(scene, 700)

// ── rover ───────────────────────────────────────────────────
const rover = buildRover()
scene.add(rover.root)
const car = {
  pos: new THREE.Vector3(20, 0, 20),
  heading: -Math.PI * 0.75,
  speed: 0,
  steer: 0,
  accel: 0,
  odo: 0,
  y: 0, // height above the ground (ramps)
  vy: 0,
  air: false,
  pitch: 0,
}
rover.wheels.forEach((w) => (w.rotation.order = 'YXZ'))

// guide arrow on the ground
const arrowShape = new THREE.Shape()
arrowShape.moveTo(0, 1.3)
arrowShape.lineTo(1.1, -0.4)
arrowShape.lineTo(0, 0.15)
arrowShape.lineTo(-1.1, -0.4)
arrowShape.closePath()
const arrowGeo = new THREE.ShapeGeometry(arrowShape)
arrowGeo.rotateX(-Math.PI / 2)
const arrow = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.95 }))
const arrowHolder = new THREE.Group()
arrow.position.z = 0
arrow.rotation.y = Math.PI // shape points -z after rotateX; flip to +z
arrowHolder.add(arrow)
scene.add(arrowHolder)

// ── state ───────────────────────────────────────────────────
type Mode = 'intro' | 'play'
let mode: Mode = 'intro'
let zoom = touch ? 54 : 44
let panelSite: Site | null = null
let panelPinned = false
let panelCrate: Crate | null = null
let dismissed: Site | Crate | null = null // closed by the user while parked on its pad
const sound = new Sound()
let shake = 0
// big jumps play in slow motion while the camera circles the car once
const slow = { on: false, scale: 1, yaw0: 0 }
let finished = false
const keys = new Set<string>()
const joy = { x: 0, y: 0, active: false }

// screen axes on the ground for an iso camera sitting at +x,+z
const SCREEN_UP = new THREE.Vector3(-1, 0, -1).normalize()
const SCREEN_RIGHT = new THREE.Vector3(1, 0, -1).normalize()
// orbit: drag to rotate. yaw around the rover, pitch = camera elevation
const VIEW = { yaw: Math.PI / 4, pitch: 0.695 }
let yaw = VIEW.yaw, yawTarget = VIEW.yaw, pitch = VIEW.pitch, pitchTarget = VIEW.pitch
const ZOOM_MIN = 22, ZOOM_MAX = 95
const setZoom = (z: number) => (zoom = THREE.MathUtils.clamp(z, ZOOM_MIN, ZOOM_MAX))

// ── UI: static text from data ───────────────────────────────
document.title = `${profile.fullName}, ${profile.role.toLowerCase()}`
$('brandName').textContent = profile.name
$('brandRole').textContent = profile.role
$('introName').innerHTML = [...profile.name].map((c, i) => `<span class="ch" style="animation-delay:${0.05 + i * 0.05}s">${esc(c)}</span>`).join('')
$('introLede').textContent = `${profile.years} years in, ${totalSkills} skills across ${districts.length} disciplines.`
$('totalCount').textContent = String(districts.length)
$('projCount').textContent = String(projects.length)
document.querySelectorAll<HTMLButtonElement>('.dock .primary').forEach((b) => (b.textContent = `Hire ${profile.name}`))
const segs = $('segments')
segs.innerHTML = districts.map((d) => `<span title="${esc(d.title)}" data-c="${d.color}"></span>`).join('')

// ── UI: toast ───────────────────────────────────────────────
let toastTimer = 0
function toast(msg: string, ms = 2600) {
  const t = $('toast')
  t.textContent = msg
  t.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => t.classList.remove('on'), ms)
}

// ── UI: panel ───────────────────────────────────────────────
const panel = $('panel')
const STAGGER = reduced ? 0.02 : 0.085

function nextUnbuilt(from = car.pos): Site | null {
  let best: Site | null = null
  let bd = Infinity
  for (const s of sites) {
    if (s.built || s.buildT >= 0) continue
    const d = s.pad.distanceTo(from)
    if (d < bd) { bd = d; best = s }
  }
  return best
}

function openPanel(site: Site, pinned = false) {
  panelSite = site
  panelCrate = null
  panelPinned = pinned
  const animate = !site.built
  const delay = (k: number) => (animate ? k * STAGGER + 0.25 : k * 0.02)
  const next = nextUnbuilt(site.pad)
  const hint = touch ? 'Tap a block on the building to see its skill.' : 'Hover a block on the building to see which skill it is.'
  if (!site.district) {
    panel.innerHTML = `
      <button class="close" aria-label="Close panel">×</button>
      <div class="bar" style="background:${SIGNAL}"></div>
      <h2>${esc(profile.fullName)}</h2>
      <p class="line">${esc(profile.summary)}</p>
      <p class="count">Core specializations: the ${specializations.length} floors of this tower</p>
      <ol>${specializations.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <div class="row">
        <button class="btn primary small" data-open="contact">Hire ${esc(profile.name)}</button>
        <button class="btn light small" data-open="resume">Read the résumé</button>
      </div>
      ${socials('in-panel')}`
  } else {
    const d = site.district as District
    panel.innerHTML = `
      <button class="close" aria-label="Close panel">×</button>
      <div class="bar" style="background:${d.color}"></div>
      <h2>${esc(d.title)}</h2>
      <p class="line">${esc(d.line)}</p>
      <p class="count">${d.skills.length} skills, one block each</p>
      <ul class="chips">${d.skills.map((s, k) => `<li data-k="${k}" style="animation-delay:${delay(k).toFixed(2)}s">${esc(s)}</li>`).join('')}</ul>
      ${d.live ? `<p class="count">Live WordPress sites I built</p>
      <ul class="live-list">${d.live.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><b>${esc(l.name)}</b><span>${esc(prettyUrl(l.url))}</span></a></li>`).join('')}</ul>` : ''}
      <p class="hint">${hint}</p>
      <div class="row">
        ${next ? `<button class="btn primary small" data-goto="${next.index}">Next site: ${esc(next.district!.title)}</button>` : `<button class="btn primary small" data-open="contact">Hire ${esc(profile.name)}</button>`}
        <button class="btn light small" data-open="map">Site map</button>
      </div>`
  }
  panel.classList.add('open')
  panel.setAttribute('aria-hidden', 'false')
  document.body.classList.add('panel-open')
}
function nextCrate(from = car.pos, skip: Crate | null = null): Crate | null {
  let best: Crate | null = null
  let bd = Infinity
  for (const c of crates) {
    if (c.opened || c === skip) continue
    const d = c.spot.distanceTo(from)
    if (d < bd) { bd = d; best = c }
  }
  return best
}

function openCrate(c: Crate, pinned = false) {
  panelCrate = c
  panelSite = null
  panelPinned = pinned
  const pr = projects[c.index]
  const next = nextCrate(c.spot, c)
  panel.innerHTML = `
    <button class="close" aria-label="Close panel">×</button>
    <div class="bar" style="background:${pr.color}"></div>
    <p class="count">${esc(pr.kind)}</p>
    <h2>${esc(pr.name)}</h2>
    <p class="line">${esc(pr.line)}</p>
    <ul class="points">${pr.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <ul class="chips">${pr.stack.map((x, k) => `<li style="animation-delay:${(0.15 + k * 0.05).toFixed(2)}s">${esc(x)}</li>`).join('')}</ul>
    <div class="row">
      ${pr.live ? `<a class="btn primary small" href="${esc(pr.live)}" target="_blank" rel="noopener">Visit the live site</a>` : ''}
      <a class="btn ${pr.live ? 'light' : 'primary'} small" href="${esc(pr.repo)}" target="_blank" rel="noopener">View code on GitHub</a>
      ${next ? `<button class="btn light small" data-goto-crate="${next.index}">Next project</button>` : ''}
    </div>`
  panel.classList.add('open')
  panel.setAttribute('aria-hidden', 'false')
  document.body.classList.add('panel-open')
  if (!c.opened) {
    c.opened = true
    c.label.classList.add('built')
    sound.clank()
    const n = crates.filter((x) => x.opened).length
    $('openCount').textContent = String(n)
    if (n === crates.length) { sound.chime(true); toast(`You have opened all ${crates.length} project containers.`) }
  }
}

function closePanel(byUser = false) {
  if (byUser && (panelSite || panelCrate)) dismissed = panelSite ?? panelCrate
  panel.classList.remove('open')
  panel.setAttribute('aria-hidden', 'true')
  document.body.classList.remove('panel-open')
  panelSite = null
  panelCrate = null
  panelPinned = false
}
let panelHover = false
panel.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') panelHover = true })
panel.addEventListener('pointerleave', () => (panelHover = false))
panel.addEventListener('click', (e) => {
  const t = e.target as HTMLElement
  if (t.closest('.close')) { closePanel(true); if (tour) pauseTour(true) }
  const go = t.closest<HTMLElement>('[data-goto]')
  if (go) driveTo(sites[Number(go.dataset.goto)])
  const gc = t.closest<HTMLElement>('[data-goto-crate]')
  if (gc) driveTo(crates[Number(gc.dataset.gotoCrate)])
})

// ── UI: sheets ──────────────────────────────────────────────
const sheetIds = ['resume', 'map', 'contact'] as const
type SheetId = (typeof sheetIds)[number]
let lastFocus: HTMLElement | null = null

/**
 * Plain, single-column résumé that applicant tracking systems parse cleanly:
 * standard section headings, real text (no icons or tags), links written out, no tables or columns.
 */
function renderResume() {
  const link = (href: string, text = prettyUrl(href)) => `<a href="${esc(href)}"${href.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"'}>${esc(text)}</a>`
  const contact = [
    resume.location && esc(resume.location),
    resume.phone && `<a href="tel:${esc(resume.phone.replace(/[^+\d]/g, ''))}">${esc(resume.phone)}</a>`,
    link(`mailto:${profile.email}`, profile.email),
    ...profile.links.map((l) => link(l.href)),
  ].filter(Boolean)
  const section = (title: string, body: string) => (body ? `<section class="ats-sec"><h2>${title}</h2>${body}</section>` : '')
  const bullets = (items: string[]) => `<ul>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
  return `<div class="paper resume-paper ats">
    <div class="r-actions no-print">
      <button class="btn primary small" data-print>Save as PDF</button>
      <button class="btn light small" data-close>Close</button>
    </div>
    <header class="ats-head">
      <h1>${esc(profile.fullName)}</h1>
      <p class="ats-headline">${esc(resume.headline)}</p>
      <p class="ats-contact">${contact.join('<span class="sep" aria-hidden="true"> | </span>')}</p>
    </header>

    ${section('Professional Summary', `<p>${esc(resume.summary)}</p>`)}

    ${section('Technical Skills', `<ul class="ats-skills">${resumeSkills.map((g) => `<li><strong>${esc(g.group)}:</strong> ${g.items.map(esc).join(', ')}</li>`).join('')}</ul>`)}

    ${section('Professional Experience', experience.map((j) => `<div class="ats-item">
      <h3>${esc(j.title)}, ${esc(j.company)}</h3>
      <p class="ats-meta">${[j.location, `${j.start} - ${j.end}`].filter(Boolean).map((x) => esc(x!)).join(' | ')}</p>
      ${bullets(j.points)}
    </div>`).join(''))}

    ${section('Key Projects', `<ul class="ats-projects">${resumeProjects.map((r) => {
      const pr = projects.find((x) => x.id === r.id)!
      return `<li><strong>${esc(pr.name)}</strong> (${pr.stack.map(esc).join(', ')}): ${esc(r.text)} ${link(pr.live ?? pr.repo)}</li>`
    }).join('')}</ul>
      <p class="ats-more">More projects: ${link(profile.links.find((l) => l.icon === 'github')!.href)}</p>`)}

    ${section('WordPress Websites Delivered', `<p>${wordpressSites.map((l) => `${esc(l.name)} (${link(l.url)})`).join(', ')}</p>`)}

    ${section('Education', education.map((e) => `<p><strong>${esc(e.degree)}</strong>, ${esc(e.school)}${e.year ? `, ${esc(e.year)}` : ''}</p>`).join(''))}

    ${section('Certifications', certifications.length ? bullets(certifications) : '')}
  </div>`
}
function renderMap() {
  const row = (s: Site) => {
    const title = s.district ? s.district.title : 'Head office'
    const color = s.district ? s.district.color : INK
    const status = !s.district ? 'about + specializations' : s.built ? 'built' : `${s.skills.length} blocks to raise`
    return `<li class="${s.built && s.district ? 'done' : ''}"><button data-goto-site="${s.index}"><span class="sw" style="background:${color}"></span>${esc(title)}<small>${status}</small></button></li>`
  }
  return `<div class="paper">
    <button class="btn light small close" data-close>Close</button>
    <h2>Site map</h2>
    <p class="sub">Pick a stop and the rover drives itself there.</p>
    <ul class="map-list">${row(hq)}${sites.map(row).join('')}</ul>
    <h3 class="map-h">Project yard</h3>
    <ul class="map-list">${crates.map((c) => {
      const pr = projects[c.index]
      return `<li class="${c.opened ? 'done' : ''}"><button data-goto-crate="${c.index}"><span class="sw" style="background:${pr.color}"></span>${esc(pr.name)}<small>${c.opened ? 'opened' : esc(pr.kind)}</small></button></li>`
    }).join('')}</ul>
  </div>`
}
function renderContact() {
  return `<div class="paper">
    <button class="btn light small close" data-close>Close</button>
    <h2>Let's build yours.</h2>
    <p class="sub">${finished ? `You have seen all ${districts.length} buildings. ` : ''}Freelance, contract or full-time: send a few lines about the project and I will reply.</p>
    <a class="contact-mail" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>
    <div class="contact-row">
      <button class="btn primary small" data-copy>Copy email</button>
      ${socials()}
    </div>
  </div>`
}

function openSheet(id: SheetId) {
  closeSheets()
  const el = $(id)
  el.innerHTML = id === 'resume' ? renderResume() : id === 'map' ? renderMap() : renderContact()
  el.hidden = false
  lastFocus = document.activeElement as HTMLElement
  el.querySelector<HTMLElement>('[data-close]')?.focus()
  keys.clear()
}
function closeSheets() {
  let any = false
  for (const id of sheetIds) {
    if (!$(id).hidden) any = true
    $(id).hidden = true
  }
  if (any) lastFocus?.focus?.()
  return any
}
const sheetOpen = () => sheetIds.some((id) => !$(id).hidden)
let screenTitle = document.title
addEventListener('beforeprint', () => {
  if ($('resume').hidden) openSheet('resume')
  screenTitle = document.title
  document.title = `${profile.fullName} Resume` // becomes the PDF file name
})
addEventListener('afterprint', () => (document.title = screenTitle))

for (const id of sheetIds) {
  $(id).addEventListener('click', (e) => {
    const t = e.target as HTMLElement
    if (t === e.currentTarget || t.closest('[data-close]')) return void closeSheets()
    const g = t.closest<HTMLElement>('[data-goto-site]')
    if (g) {
      const i = Number(g.dataset.gotoSite)
      closeSheets()
      if (mode === 'intro') start()
      driveTo(i < 0 ? hq : sites[i])
    }
    const gc = t.closest<HTMLElement>('[data-goto-crate]')
    if (gc) {
      closeSheets()
      if (mode === 'intro') start()
      driveTo(crates[Number(gc.dataset.gotoCrate)])
    }
    if (t.closest('[data-print]')) { e.preventDefault(); print() }
    if (t.closest('[data-copy]')) {
      navigator.clipboard?.writeText(profile.email).then(() => toast('Email copied'))
    }
  })
}
document.addEventListener('click', (e) => {
  const o = (e.target as HTMLElement).closest<HTMLElement>('[data-open]')
  if (o) openSheet(o.dataset.open as SheetId)
})
$('brandBtn').addEventListener('click', () => driveTo(hq))
$('zoomIn').addEventListener('click', () => setZoom(zoom * 0.8))
$('zoomOut').addEventListener('click', () => setZoom(zoom * 1.25))
$('viewReset').addEventListener('click', resetView)
const muteBtn = $('muteBtn')
muteBtn.addEventListener('click', () => sound.toggle())
sound.subscribe((m) => {
  muteBtn.setAttribute('aria-pressed', String(m))
  muteBtn.classList.toggle('is-muted', m)
  muteBtn.querySelector('.mute-label')!.textContent = m ? 'Muted' : 'Sound on'
})

// ── intro → play ────────────────────────────────────────────
function start(viaTour = false) {
  sound.start()
  if (mode === 'play') return
  mode = 'play'
  $('intro').classList.add('gone')
  setTimeout(() => ($('intro').hidden = true), 900)
  for (const id of ['hud', 'minimap', 'dock', 'viewCtrl']) $(id).hidden = false
  if (touch) $('joy').hidden = false
  else $('keys').hidden = false
  document.body.classList.add('playing')
  if (!viaTour) setTimeout(() => toast(touch ? 'Tap any building to drive there, or steer with the stick. Drag to rotate, pinch to zoom.' : 'Click any building to drive there, or steer with W A S D. Drag to rotate.', 5000), 900)
}
$('startBtn').addEventListener('click', () => start())
$('resumeBtn').addEventListener('click', () => openSheet('resume'))

// ── autopilot: pick a destination and the rover drives itself there ──
interface Auto { pts: THREE.Vector3[]; i: number; stuck: number; reverse: number; goal: THREE.Vector3; dest: Site | Crate | null }
let auto: Auto | null = null
function distToSeg(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) {
  const abx = b.x - a.x, abz = b.z - a.z
  const t = THREE.MathUtils.clamp(((p.x - a.x) * abx + (p.z - a.z) * abz) / (abx * abx + abz * abz || 1), 0, 1)
  return Math.hypot(a.x + abx * t - p.x, a.z + abz * t - p.z)
}
const segClear = (a: THREE.Vector3, b: THREE.Vector3) => colliders.every((c) => distToSeg(c.p, a, b) > c.r + 3.4)
const polar = (a: number, r: number) => new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)
/** Straight line when nothing is in the way, otherwise out to the ring road, around it, and in. */
function plan(from: THREE.Vector3, to: THREE.Vector3) {
  if (segClear(from, to)) return [to.clone()]
  const a1 = Math.atan2(from.z, from.x)
  const a2 = Math.atan2(to.z, to.x)
  const pts: THREE.Vector3[] = []
  if (Math.abs(Math.hypot(from.x, from.z) - RING) > 3) pts.push(polar(a1, RING))
  const d = wrap(a2 - a1)
  const n = Math.max(1, Math.ceil(Math.abs(d) / (Math.PI / 12)))
  for (let i = 1; i <= n; i++) pts.push(polar(a1 + (d * i) / n, RING))
  pts.push(to.clone())
  return pts
}
function driveTo(target: Site | Crate | THREE.Vector3, fromTour = false) {
  if (!fromTour && tour) endTour()
  if (mode === 'intro') start()
  sound.start()
  const dest = target instanceof THREE.Vector3 ? target.clone().setY(0) : 'spot' in target ? target.spot : target.pad
  if (panelSite || panelCrate) closePanel(true)
  if (dismissed === target) dismissed = null
  auto = { pts: plan(car.pos, dest), i: 0, stuck: 0, reverse: 0, goal: dest.clone(), dest: target instanceof THREE.Vector3 ? null : target }
}
function cancelAuto() {
  auto = null
}

/** Throttle and steer for the autopilot, or null when it has nothing to do. */
function autopilot(dt: number): [number, number] | null {
  if (!auto) return null
  // backing out of a bump
  if (auto.reverse > 0) {
    auto.reverse -= dt
    if (auto.reverse <= 0) { auto.pts = plan(car.pos, auto.goal); auto.i = 0 }
    return [-1, 0.8]
  }
  // take any shortcut that is now in plain sight
  while (auto.i < auto.pts.length - 1 && segClear(car.pos, auto.pts[auto.i + 1])) auto.i++
  const wp = auto.pts[auto.i]
  const last = auto.i === auto.pts.length - 1
  const dx = wp.x - car.pos.x
  const dz = wp.z - car.pos.z
  const dist = Math.hypot(dx, dz)
  if (!last && dist < 5.5) { auto.i++; return autopilot(dt) }
  if (last && dist < 1.4) { auto = null; return [0, 0] }
  // steer toward the waypoint, pushed away from anything close in front
  let vx = dx / dist
  let vz = dz / dist
  for (const c of colliders) {
    const ex = car.pos.x - c.p.x
    const ez = car.pos.z - c.p.z
    const d = Math.hypot(ex, ez) || 1
    const clear = d - c.r - 1.7
    if (clear > 5 || ex * vx + ez * vz > 0) continue // far away, or already behind us
    const w = ((5 - clear) / 5) * 1.8
    vx += (ex / d) * w
    vz += (ez / d) * w
  }
  const diff = wrap(Math.atan2(vx, vz) - car.heading)
  const steer = THREE.MathUtils.clamp(diff * 2.6, -1, 1)
  let cap = 21
  if (last) cap = Math.min(cap, dist * 1.5 + 2)
  else if (dist < 14) {
    const nx = auto.pts[auto.i + 1].x - wp.x
    const nz = auto.pts[auto.i + 1].z - wp.z
    const turn = Math.abs(wrap(Math.atan2(nx, nz) - Math.atan2(dx, dz)))
    cap = Math.max(8, 21 - turn * 9)
  }
  if (Math.abs(diff) > 1) cap = Math.min(cap, 6)
  const throttle = car.speed < cap ? 1 : car.speed > cap + 1.5 ? -0.7 : 0
  auto.stuck = Math.abs(car.speed) < 1 ? auto.stuck + dt : 0
  if (auto.stuck > 0.6) {
    auto.stuck = 0
    if (last && dist < 4) { auto = null; return [0, 0] }
    auto.reverse = 0.7
  }
  return [throttle, steer]
}

// route drawn on the ground as marching dots, plus a ring at the destination
const DOTS = 180
const dots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 10), new THREE.MeshBasicMaterial({ color: SIGNAL }), DOTS)
dots.count = 0
dots.frustumCulled = false
scene.add(dots)
const destMark = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 40), new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0.9, side: THREE.DoubleSide }))
destMark.rotation.x = -Math.PI / 2
destMark.visible = false
scene.add(destMark)
const _dm = new THREE.Matrix4()
function drawRoute(t: number) {
  if (!auto) {
    dots.count = 0
    destMark.visible = false
    return
  }
  const STEP = 2.2
  let n = 0
  let prev = car.pos
  let carry = 2.6 + ((t * 5) % STEP)
  for (let j = auto.i; j < auto.pts.length && n < DOTS; j++) {
    const p = auto.pts[j]
    const len = Math.hypot(p.x - prev.x, p.z - prev.z)
    let d = carry
    for (; d < len && n < DOTS; d += STEP) {
      const k = d / len
      _dm.makeTranslation(prev.x + (p.x - prev.x) * k, 0.09, prev.z + (p.z - prev.z) * k)
      dots.setMatrixAt(n++, _dm)
    }
    carry = d - len
    prev = p
  }
  dots.count = n
  dots.instanceMatrix.needsUpdate = true
  const end = auto.pts[auto.pts.length - 1]
  destMark.visible = true
  destMark.position.set(end.x, 0.1, end.z)
  destMark.scale.setScalar(1 + Math.sin(t * 6) * 0.12)
}

function resetView() {
  yawTarget = VIEW.yaw + Math.round((yaw - VIEW.yaw) / (Math.PI * 2)) * Math.PI * 2
  pitchTarget = VIEW.pitch
  setZoom(touch ? 54 : 44)
}

// ── input ───────────────────────────────────────────────────
addEventListener('keydown', (e) => {
  if (mode === 'play') sound.start()
  if (e.key === 'Escape') {
    if (closeSheets()) return
    if (panelSite || panelCrate) {
      closePanel(true)
      if (tour) pauseTour(true)
    } else if (tour) endTour()
    return
  }
  if (sheetOpen()) return
  const k = e.key.toLowerCase()
  if (mode === 'intro' && (k === 'enter' || k === ' ') && document.activeElement === document.body) { start(); return }
  if (mode !== 'play') return
  if (k === 'm') return openSheet('map')
  if (k === 'r') return openSheet('resume')
  if (k === 'c') return openSheet('contact')
  if (k === 'h') return driveTo(hq)
  if (k === '+' || k === '=') return void setZoom(zoom * 0.8)
  if (k === '-' || k === '_') return void setZoom(zoom * 1.25)
  if (k === '0') return resetView()
  if (k === 'n') return sound.toggle()
  if (k === 't') return void (tour ? endTour() : startTour())
  if (tour && k === 'p') return pauseTour(!tour.paused)
  if (tour && (k === '.' || k === ']')) return void tourNext()
  if (tour && (k === ',' || k === '[')) return void tourPrev()
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault()
  keys.add(k)
})
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
addEventListener('blur', () => keys.clear())
addEventListener('wheel', (e) => {
  if (mode !== 'play' || sheetOpen() || (e.target as Element | null)?.closest?.('.panel, .sheet')) return
  setZoom(zoom + e.deltaY * 0.03)
}, { passive: true })

// joystick
const joyEl = $('joy')
const knob = $('joyKnob')
let joyId = -1
function joyMove(e: PointerEvent) {
  const r = joyEl.getBoundingClientRect()
  let x = e.clientX - (r.left + r.width / 2)
  let y = e.clientY - (r.top + r.height / 2)
  const m = Math.hypot(x, y)
  const max = 46
  if (m > max) { x = (x / m) * max; y = (y / m) * max }
  knob.style.transform = `translate(${x}px, ${y}px)`
  joy.x = x / max
  joy.y = -y / max
}
joyEl.addEventListener('pointerdown', (e) => {
  sound.start()
  if (panelSite || panelCrate) closePanel(true)
   joyId = e.pointerId; joy.active = true; joyEl.setPointerCapture(e.pointerId); joyMove(e) })
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e) })
const joyEnd = () => { joyId = -1; joy.active = false; joy.x = joy.y = 0; knob.style.transform = '' }
joyEl.addEventListener('pointerup', joyEnd)
joyEl.addEventListener('pointercancel', joyEnd)

// hover / click on blocks
const ray = new THREE.Raycaster()
const ndc = new THREE.Vector2(9, 9)
const mouse = { x: 0, y: 0 }
let hover: { site: Site; k: number } | null = null
let hoverCrate: Crate | null = null
const tip = $('tip')
// click = drive there, drag = rotate the view, two fingers = pinch zoom
const drag = { id: -1, x: 0, y: 0, lastX: 0, lastY: 0, lastT: 0, vx: 0, moved: false }
const pointers = new Map<number, { x: number; y: number }>()
let pinchDist = 0
const pinchSpan = () => {
  const [a, b] = [...pointers.values()]
  return Math.hypot(a.x - b.x, a.y - b.y)
}
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'play') return
  sound.start()
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size === 2) {
    pinchDist = pinchSpan()
    drag.moved = true // a pinch is never a click
    return
  }
  Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, lastT: performance.now(), vx: 0, moved: false })
})
canvas.addEventListener('pointermove', (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1)
  mouse.x = e.clientX
  mouse.y = e.clientY
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size === 2) {
    const d = pinchSpan()
    if (pinchDist > 0 && d > 0) setZoom(zoom * (pinchDist / d))
    pinchDist = d
    return
  }
  if (e.pointerId !== drag.id) return
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
    drag.moved = true
    document.body.classList.add('grabbing')
    tip.classList.remove('on')
  }
  if (drag.moved) {
    const dx = e.clientX - drag.lastX
    const dy = e.clientY - drag.lastY
    const now = performance.now()
    yawTarget -= dx * 0.0065
    pitchTarget = THREE.MathUtils.clamp(pitchTarget + dy * 0.004, 0.16, 1.32)
    drag.vx = dx / Math.max(1, now - drag.lastT)
    drag.lastT = now
  }
  drag.lastX = e.clientX
  drag.lastY = e.clientY
})
function endPointer(e: PointerEvent) {
  pointers.delete(e.pointerId)
  if (pointers.size < 2) pinchDist = 0
  if (e.pointerId !== drag.id) return
  if (!drag.moved && e.type === 'pointerup') clickAt(e)
  else if (performance.now() - drag.lastT < 80) yawTarget -= drag.vx * 0.0065 * 140 // a little fling
  drag.id = -1
  drag.moved = false
  document.body.classList.remove('grabbing')
}
canvas.addEventListener('pointerup', endPointer)
canvas.addEventListener('pointercancel', endPointer)
canvas.addEventListener('pointerleave', () => { if (drag.id < 0) ndc.set(9, 9) })

const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
function clickAt(e: PointerEvent) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1)
  mouse.x = e.clientX
  mouse.y = e.clientY
  pick()
  if (hover) {
    if (touch) showTip()
    driveTo(hover.site)
  } else if (hoverCrate) {
    if (touch) showTip()
    driveTo(hoverCrate)
  } else {
    // a pad or plain ground
    ray.setFromCamera(ndc, camera)
    const p = ray.ray.intersectPlane(ground, new THREE.Vector3())
    if (!p) return
    const pad = allSites.find((s) => s.pad.distanceTo(p) < PAD_R) ?? crates.find((c) => c.spot.distanceTo(p) < 3.4)
    if (pad) driveTo(pad)
    else if (Math.hypot(p.x, p.z) < WORLD_R - 3) driveTo(p)
  }
}
const highlight = new THREE.Color(SIGNAL)
function pick() {
  const meshes: THREE.Object3D[] = allSites.filter((s) => s.built).map((s) => s.blocks)
  for (const c of crates) meshes.push(...c.hit)
  ray.setFromCamera(ndc, camera)
  const hit = ray.intersectObjects(meshes, false)[0]
  const prev = hover
  hover = null
  hoverCrate = null
  if (hit && hit.instanceId !== undefined) {
    const site = allSites.find((s) => s.blocks === hit.object)
    if (site) hover = { site, k: hit.instanceId }
  } else if (hit) {
    hoverCrate = crates.find((c) => c.hit.includes(hit.object as THREE.Mesh)) ?? null
  }
  if (prev && (!hover || prev.site !== hover.site || prev.k !== hover.k)) {
    prev.site.blocks.setColorAt(prev.k, prev.site.baseColors[prev.k])
    prev.site.blocks.instanceColor!.needsUpdate = true
  }
  if (hover) {
    hover.site.blocks.setColorAt(hover.k, highlight)
    hover.site.blocks.instanceColor!.needsUpdate = true
    showTip()
  } else if (hoverCrate) showTip()
  else tip.classList.remove('on')
  canvas.style.cursor = hover || hoverCrate ? 'pointer' : ''
}
function showTip() {
  if (!hover && !hoverCrate) return
  const name = hover ? hover.site.skills[hover.k] : projects[hoverCrate!.index].name
  const where = hover ? (hover.site.district ? hover.site.district.title : 'Core specialization') : `Project, ${projects[hoverCrate!.index].kind}`
  tip.innerHTML = `${esc(name)}<small>${esc(where)}</small>`
  tip.style.left = mouse.x + 'px'
  tip.style.top = mouse.y + 'px'
  tip.classList.add('on')
}

// ── construction ────────────────────────────────────────────
const _v = new THREE.Vector3()
function updateSite(s: Site, dt: number) {
  if (s.buildT < 0 || s.buildT > 900) return
  s.buildT += dt
  const fall = reduced ? 0.25 : 0.55
  let allDone = true
  for (let k = 0; k < s.skills.length; k++) {
    const t0 = k * STAGGER + 0.25
    const lt = (s.buildT - t0) / fall
    if (lt < 0) { allDone = false; continue }
    if (lt < 1) {
      allDone = false
      const drop = 18 * (1 - lt) * (1 - lt)
      setBlock(s, k, drop, 1)
      continue
    }
    if (!s.landed[k]) {
      s.landed[k] = true
      _v.copy(s.slots[k]).setY(s.slots[k].y - 0.8)
      s.group.localToWorld(_v)
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * Math.PI * 2
        particles.emit(_v, new THREE.Vector3(Math.cos(a) * 4, 1 + Math.random() * 2, Math.sin(a) * 4), '#e9ecef', 0.35 + Math.random() * 0.3, 0.7)
      }
      if (!reduced) shake = Math.min(0.6, shake + 0.18)
      sound.thump(0.45)
      const chip = panelSite === s ? panel.querySelector(`li[data-k="${k}"]`) : null
      if (chip) {
        chip.classList.add('hot')
        setTimeout(() => chip.classList.remove('hot'), 650)
      }
    }
    const st = (s.buildT - t0 - fall) / 0.22
    if (st < 1) {
      allDone = false
      setBlock(s, k, 0, 1 - 0.22 * Math.sin(Math.PI * st))
    } else setBlock(s, k, 0, 1)
  }
  const sm = s.scaffold.material as THREE.LineBasicMaterial
  if (allDone) {
    s.buildT = 999
    s.built = true
    s.scaffold.visible = false
    s.label.classList.add('built')
    onBuilt(s)
  } else sm.opacity = Math.max(0.12, 0.45 - s.buildT * 0.08)
}

function onBuilt(s: Site) {
  // the hit-test volume was measured while every block was still hidden; measure it again
  s.blocks.computeBoundingSphere()
  s.blocks.computeBoundingBox()
  sound.chime()
  const built = sites.filter((x) => x.built)
  $('builtCount').textContent = String(built.length)
  const seg = segs.children[s.index] as HTMLElement
  seg.style.background = s.district!.color
  seg.classList.add('on')
  setTimeout(() => seg.classList.remove('on'), 400)
  // confetti from the roof
  _v.set(0, s.height + 1, 0)
  s.group.localToWorld(_v)
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2
    const sp = 3 + Math.random() * 6
    particles.emit(_v, new THREE.Vector3(Math.cos(a) * sp, 8 + Math.random() * 8, Math.sin(a) * sp), i % 3 ? s.district!.color : SIGNAL, 0.45, 2.2, 22)
  }
  if (built.length === sites.length && !finished) {
    finished = true
    toast(`Every building is up: ${totalSkills} skills across ${districts.length} disciplines.`, 5000)
    finale()
    if (!tour) setTimeout(() => openSheet('contact'), 3200)
  } else {
    toast(`${s.district!.title} is up. ${sites.length - built.length} to go.`)
  }
  if (panelSite === s) openPanel(s, panelPinned) // refresh "next site" button
}

function finale() {
  let n = 0
  const iv = setInterval(() => {
    for (const s of sites) {
      _v.set(0, s.height + 1, 0)
      s.group.localToWorld(_v)
      const a = Math.random() * Math.PI * 2
      particles.emit(_v, new THREE.Vector3(Math.cos(a) * 5, 14 + Math.random() * 6, Math.sin(a) * 5), Math.random() < 0.5 ? SIGNAL : s.district!.color, 0.5, 2.6, 22)
    }
    if (++n > 18) clearInterval(iv)
  }, 90)
}

// ── driving ─────────────────────────────────────────────────
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const fwd = new THREE.Vector3()
let dustT = 0
let keysHidden = false

function drive(dt: number) {
  let throttle = 0
  let steer = 0
  const k = (a: string, b: string) => keys.has(a) || keys.has(b)
  if (mode === 'play' && !sheetOpen()) {
    if (k('w', 'arrowup')) throttle += 1
    if (k('s', 'arrowdown')) throttle -= 1
    if (k('a', 'arrowleft')) steer += 1
    if (k('d', 'arrowright')) steer -= 1
    if (joy.active && Math.hypot(joy.x, joy.y) > 0.15) {
      const want = SCREEN_UP.clone().multiplyScalar(joy.y).addScaledVector(SCREEN_RIGHT, joy.x)
      const diff = wrap(Math.atan2(want.x, want.z) - car.heading)
      steer = THREE.MathUtils.clamp(diff * 2.2, -1, 1)
      throttle = Math.min(1, Math.hypot(joy.x, joy.y)) * (Math.abs(diff) > 2.3 ? 0.35 : 1)
    }
    if (throttle !== 0 || steer !== 0) {
      cancelAuto()
      if (tour && !tour.paused) pauseTour(true)
    } else {
      const ap = tour?.paused ? null : autopilot(dt)
      if (ap) [throttle, steer] = ap
    }
    // Q / E rotate the view
    if (keys.has('q')) yawTarget += 1.8 * dt
    if (keys.has('e')) yawTarget -= 1.8 * dt
  }
  const boost = keys.has('shift')
  const max = boost ? 34 : 21
  const prev = car.speed
  if (throttle !== 0) {
    const braking = Math.sign(throttle) !== Math.sign(car.speed) && Math.abs(car.speed) > 0.5
    car.speed += throttle * (braking ? 60 : boost ? 40 : 28) * dt
  } else {
    car.speed -= car.speed * Math.min(1, 2.2 * dt)
  }
  if (keys.has(' ')) car.speed -= car.speed * Math.min(1, 6 * dt)
  car.speed = THREE.MathUtils.clamp(car.speed, -10, max)
  car.accel = THREE.MathUtils.lerp(car.accel, (car.speed - prev) / Math.max(dt, 1e-4), 0.1)
  car.steer = THREE.MathUtils.lerp(car.steer, steer, Math.min(1, dt * 10))
  sound.update(car.speed, throttle, boost && throttle > 0, dt)
  const grip = Math.min(1, Math.abs(car.speed) / 6) * Math.sign(car.speed || 1) * (car.air ? 0.3 : 1)
  car.heading += car.steer * 2.4 * grip * dt

  fwd.set(Math.sin(car.heading), 0, Math.cos(car.heading))
  const prevX = car.pos.x
  const prevZ = car.pos.z
  car.pos.addScaledVector(fwd, car.speed * dt)
  // ramps: a side wall too tall to drive up stops the car
  if (!car.air && groundAt(car.pos.x, car.pos.z) - car.y > 0.7) {
    car.pos.x = prevX
    car.pos.z = prevZ
    if (Math.abs(car.speed) > 5) sound.thump(Math.min(1, Math.abs(car.speed) / 22))
    car.speed *= -0.3
  }
  car.odo += Math.abs(car.speed * dt)

  // collisions
  for (const c of colliders) {
    const dx = car.pos.x - c.p.x
    const dz = car.pos.z - c.p.z
    const d = Math.hypot(dx, dz)
    const min = c.r + 1.7
    if (d < min) {
      car.pos.x = c.p.x + (dx / d) * min
      car.pos.z = c.p.z + (dz / d) * min
      if (Math.abs(car.speed) > 8 && !reduced) shake = Math.min(1, shake + Math.abs(car.speed) * 0.03)
      if (Math.abs(car.speed) > 5) sound.thump(Math.min(1, Math.abs(car.speed) / 22))
      car.speed *= 0.45
    }
  }
  const r = Math.hypot(car.pos.x, car.pos.z)
  if (r > WORLD_R - 1.5) {
    car.pos.multiplyScalar((WORLD_R - 1.5) / r)
    car.speed *= 0.4
  }

  // cones
  for (const c of cones) {
    const p = c.mesh.position
    if (!c.hit && Math.hypot(p.x - car.pos.x, p.z - car.pos.z) < 2.1 && Math.abs(car.speed) > 1) {
      c.hit = true
      sound.thump(0.3)
      const away = p.clone().sub(car.pos).setY(0).normalize()
      c.vel.copy(away.multiplyScalar(Math.abs(car.speed) * 0.7 + 3)).setY(5 + Math.random() * 3)
      c.spin.set(Math.random() * 8 - 4, Math.random() * 6 - 3, Math.random() * 8 - 4)
    }
    if (c.hit && c.vel.lengthSq() > 0.01) {
      c.vel.y -= 26 * dt
      p.addScaledVector(c.vel, dt)
      c.mesh.rotation.x += c.spin.x * dt
      c.mesh.rotation.y += c.spin.y * dt
      c.mesh.rotation.z += c.spin.z * dt
      if (p.y <= 0) {
        p.y = 0
        c.vel.y = Math.abs(c.vel.y) * 0.3
        c.vel.x *= 0.6
        c.vel.z *= 0.6
        c.spin.multiplyScalar(0.6)
        if (c.vel.lengthSq() < 1) {
          c.vel.set(0, 0, 0)
          c.mesh.rotation.set(Math.PI / 2, c.mesh.rotation.y, 0)
          p.y = 0.4
          c.hit = false // can be knocked again
        }
      }
    }
  }

  // height: follow the ramp surface, leave it when it falls away faster than gravity, land with a bump
  const GRAV = 24
  const hf = groundAt(car.pos.x + fwd.x * 1.5, car.pos.z + fwd.z * 1.5)
  const hr = groundAt(car.pos.x - fwd.x * 1.5, car.pos.z - fwd.z * 1.5)
  const ground = (hf + hr + 2 * groundAt(car.pos.x, car.pos.z)) / 4
  if (!car.air) {
    const vy = (ground - car.y) / Math.max(dt, 1e-4)
    if (car.vy > 1.5 && (vy - car.vy) / Math.max(dt, 1e-4) < -GRAV * 1.4) {
      car.air = true // launched
      if (car.vy > 5 && !tour && !reduced) {
        slow.on = true
        slow.yaw0 = yawTarget
      }
      car.vy += Math.abs(car.speed) * 0.04
      sound.whoosh()
    } else {
      car.y = ground
      car.vy = vy
      car.pitch = THREE.MathUtils.lerp(car.pitch, Math.atan2(hf - hr, 3), Math.min(1, dt * 14))
    }
  }
  if (car.air) {
    car.vy -= GRAV * dt
    car.y += car.vy * dt
    car.pitch = THREE.MathUtils.lerp(car.pitch, Math.atan2(car.vy, Math.abs(car.speed) + 4) * 0.7, Math.min(1, dt * 3))
    if (car.y <= ground) {
      const hit = -car.vy
      car.y = ground
      car.vy = 0
      car.air = false
      if (slow.on) {
        slow.on = false
        // finish the circle so the view ends where it started
        yawTarget = slow.yaw0 + Math.PI * 2 * Math.ceil((yawTarget - slow.yaw0) / (Math.PI * 2) - 0.05)
      }
      if (hit > 4) {
        sound.thump(Math.min(1, hit / 12))
        if (!reduced) shake = Math.min(1, shake + hit * 0.05)
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2
          _v.set(car.pos.x + Math.cos(a) * 1.6, ground + 0.2, car.pos.z + Math.sin(a) * 1.6)
          particles.emit(_v, new THREE.Vector3(Math.cos(a) * 3, 1.5 + Math.random() * 2, Math.sin(a) * 3), '#cfd4da', 0.35 + Math.random() * 0.4, 0.8)
        }
      }
    }
  }

  // visuals
  rover.root.position.copy(car.pos)
  rover.root.position.y = car.y
  rover.root.rotation.x = -car.pitch
  rover.root.rotation.y = car.heading
  rover.body.rotation.x = THREE.MathUtils.clamp(-car.accel * 0.004, -0.08, 0.08)
  rover.body.rotation.z = THREE.MathUtils.clamp(-car.steer * car.speed * 0.004, -0.07, 0.07)
  rover.body.position.y = Math.abs(car.speed) > 2 ? Math.sin(car.odo * 2.2) * 0.03 : 0
  rover.wheels.forEach((w, i) => {
    w.rotation.x += (car.speed * dt) / 0.58
    if (i < 2) w.rotation.y = car.steer * 0.45
  })

  dustT -= dt
  if (Math.abs(car.speed) > 7 && dustT <= 0 && !car.air) {
    dustT = boost ? 0.02 : 0.04
    for (const side of [-1.2, 1.2]) {
      _v.set(side, 0.3, -1.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.heading).add(car.pos)
      particles.emit(_v, new THREE.Vector3(Math.random() - 0.5, 1 + Math.random(), Math.random() - 0.5), '#cfd4da', 0.3 + Math.random() * 0.35, 0.7)
    }
  }

  if (!keysHidden && car.odo > 60) {
    keysHidden = true
    $('keys').classList.add('faded')
  }
}

// ── pads ────────────────────────────────────────────────────
function checkPads() {
  let on: Site | Crate | null = null
  for (const s of allSites) if (Math.hypot(car.pos.x - s.pad.x, car.pos.z - s.pad.z) < PAD_R) on = s
  for (const c of crates) if (Math.hypot(car.pos.x - c.spot.x, car.pos.z - c.spot.z) < 3.4) on = c
  if (auto && on && on !== auto.dest) on = null // just driving past
  if (dismissed && dismissed !== on) dismissed = null
  if (on && on === dismissed) return on
  if (on && 'spot' in on) {
    if (panelCrate !== on) openCrate(on)
    return on
  }
  if (on && panelSite !== on) {
    openPanel(on)
    if (on.district && on.buildT < 0) {
      on.buildT = 0
      on.marker.visible = false
      toast(`Raising ${on.district.title}: ${on.skills.length} blocks`)
    }
  } else if (!on && panelSite && !panelPinned) {
    const d = Math.hypot(car.pos.x - panelSite.pad.x, car.pos.z - panelSite.pad.z)
    if (d > PAD_R + 2) closePanel()
  } else if (!on && panelCrate && !panelPinned) {
    if (Math.hypot(car.pos.x - panelCrate.spot.x, car.pos.z - panelCrate.spot.z) > 6) closePanel()
  }
  return on
}

// ── minimap ─────────────────────────────────────────────────
const mm = $<HTMLCanvasElement>('minimap')
const mctx = mm.getContext('2d')!
const MMD = Math.min(devicePixelRatio, 2)
mm.width = mm.height = 180 * MMD
function toMap(x: number, z: number, R: number) {
  const s = R / (WORLD_R + 6)
  const u = x * SCREEN_RIGHT.x + z * SCREEN_RIGHT.z
  const v = x * SCREEN_UP.x + z * SCREEN_UP.z
  return [R + u * s, R - v * s]
}
function drawMinimap() {
  const W = mm.width
  const R = W / 2
  mctx.clearRect(0, 0, W, W)
  mctx.save()
  mctx.beginPath()
  mctx.arc(R, R, R - 2, 0, Math.PI * 2)
  mctx.clip()
  mctx.strokeStyle = '#3B4552'
  mctx.lineWidth = 10 * (R / (WORLD_R + 6)) * 1.0
  mctx.beginPath()
  mctx.arc(R, R, RING * (R / (WORLD_R + 6)), 0, Math.PI * 2)
  mctx.stroke()
  const u = MMD
  mctx.strokeStyle = SIGNAL
  mctx.lineWidth = 5 * u
  for (const rp of ramps) {
    const [x1, y1] = toMap(rp.p.x - rp.t.x * 6, rp.p.z - rp.t.z * 6, R)
    const [x2, y2] = toMap(rp.p.x + rp.t.x * 6, rp.p.z + rp.t.z * 6, R)
    mctx.beginPath()
    mctx.moveTo(x1, y1)
    mctx.lineTo(x2, y2)
    mctx.stroke()
  }
  mctx.fillStyle = '#9db58c'
  for (const tr of trees) {
    const [x, y] = toMap(tr.x, tr.z, R)
    mctx.beginPath()
    mctx.arc(x, y, 1.6 * u, 0, Math.PI * 2)
    mctx.fill()
  }
  for (const s of allSites) {
    const [x, y] = toMap(s.center.x, s.center.z, R)
    const col = s.district ? s.district.color : INK
    const sz = (s.district ? 9 : 10) * u
    mctx.lineWidth = 2 * u
    if (s.built) {
      mctx.fillStyle = col
      mctx.fillRect(x - sz / 2, y - sz / 2, sz, sz)
    } else {
      mctx.strokeStyle = col
      mctx.strokeRect(x - sz / 2 + u, y - sz / 2 + u, sz - 2 * u, sz - 2 * u)
    }
  }
  for (const c of crates) {
    const [x, y] = toMap(c.center.x, c.center.z, R)
    mctx.fillStyle = c.opened ? projects[c.index].color : '#9aa4af'
    mctx.fillRect(x - 2.5 * u, y - 2.5 * u, 5 * u, 5 * u)
  }
  if (auto) {
    const end = auto.pts[auto.pts.length - 1]
    const [x, y] = toMap(end.x, end.z, R)
    mctx.strokeStyle = '#d99a00'
    mctx.lineWidth = 2.5 * u
    mctx.beginPath()
    mctx.arc(x, y, 5 * u, 0, Math.PI * 2)
    mctx.stroke()
  }
  const [px, py] = toMap(car.pos.x, car.pos.z, R)
  // heading in map space
  const hx = Math.sin(car.heading)
  const hz = Math.cos(car.heading)
  const ang = Math.atan2(-(hx * SCREEN_UP.x + hz * SCREEN_UP.z), hx * SCREEN_RIGHT.x + hz * SCREEN_RIGHT.z)
  mctx.translate(px, py)
  mctx.rotate(ang)
  mctx.fillStyle = INK
  mctx.beginPath()
  mctx.moveTo(8 * u, 0)
  mctx.lineTo(-5 * u, 5.5 * u)
  mctx.lineTo(-5 * u, -5.5 * u)
  mctx.closePath()
  mctx.fill()
  mctx.fillStyle = SIGNAL
  mctx.beginPath()
  mctx.arc(0, 0, 2.2 * u, 0, Math.PI * 2)
  mctx.fill()
  mctx.restore()
}

// ── camera ──────────────────────────────────────────────────
const camTarget = new THREE.Vector3()
const camWant = new THREE.Vector3()
const CAM_DIR = new THREE.Vector3(1, 1.18, 1).normalize()
let camDist = zoom
let playT = 0
function updateCamera(dt: number, t: number) {
  if (mode === 'play') {
    playT += dt
    yaw += (yawTarget - yaw) * (1 - Math.exp(-dt * 7))
    pitch += (pitchTarget - pitch) * (1 - Math.exp(-dt * 7))
    CAM_DIR.set(Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw))
    SCREEN_UP.set(-Math.sin(yaw), 0, -Math.cos(yaw))
    SCREEN_RIGHT.set(Math.cos(yaw), 0, -Math.sin(yaw))
  }
  if (mode === 'intro') {
    const a = t * 0.05 + 0.6
    camWant.set(Math.cos(a) * 118, 62, Math.sin(a) * 118)
    camTarget.lerp(new THREE.Vector3(innerWidth > 760 ? -18 : 0, 2, 0), 0.05)
    camera.position.lerp(camWant, 1 - Math.exp(-dt * 1.5))
  } else {
    fwd.set(Math.sin(car.heading), 0, Math.cos(car.heading))
    const look = car.pos.clone().addScaledVector(fwd, car.speed * 0.35).setY(1.5 + car.y * 0.6)
    let dist = zoom
    // on a pad: frame the rover and its building together, clear of the side panel
    if (panelSite && !panelPinned) {
      look.lerp(panelSite.center, 0.45).setY(panelSite.height * 0.45)
      dist = Math.max(zoom, 46 + panelSite.height * 1.4)
    }
    if (panelCrate && !panelPinned) {
      look.lerp(panelCrate.center, 0.4).setY(1.5)
      dist = Math.max(zoom, 38)
    }
    const framed = panelSite || panelCrate
    if (framed && innerWidth > 760) look.addScaledVector(SCREEN_RIGHT, dist * 0.2)
    if (framed && innerWidth <= 760) look.addScaledVector(SCREEN_UP, -dist * 0.32)
    camTarget.lerp(look, 1 - Math.exp(-dt * 3))
    camDist = THREE.MathUtils.lerp(camDist, dist, 1 - Math.exp(-dt * 2.5))
    camWant.copy(camTarget).addScaledVector(CAM_DIR, camDist)
    // slow swoop in from the intro, then stay locked to the orbit so rotation feels direct
    camera.position.lerp(camWant, 1 - Math.exp(-dt * (playT < 2.5 ? 3 : 14)))
  }
  if (shake > 0.001) {
    camera.position.x += (Math.random() - 0.5) * shake * 0.5
    camera.position.y += (Math.random() - 0.5) * shake * 0.5
    shake *= Math.exp(-dt * 9)
  }
  camera.lookAt(camTarget)
  sun.position.copy(camTarget).add(new THREE.Vector3(30, 60, 14))
  sun.target.position.copy(camTarget)
}

// ── loop ────────────────────────────────────────────────────
const clock = new THREE.Clock()
let mmT = 0
let pickT = 0
function frame() {
  const raw = Math.min(clock.getDelta(), 1 / 30)
  slow.scale += ((slow.on && car.air ? 0.3 : 1) - slow.scale) * Math.min(1, raw * (slow.on ? 8 : 4))
  if (slow.on && car.air) yawTarget += raw * 1.7
  const dt = raw * slow.scale
  const t = clock.elapsedTime

  drive(dt)
  const on = mode === 'play' ? checkPads() : null
  updateTour(dt)
  for (const s of sites) updateSite(s, dt)
  particles.update(dt)
  crane.update(t)

  // pad markers
  for (const s of sites) {
    if (!s.marker.visible) continue
    s.marker.position.y = 3 + Math.sin(t * 2 + s.index) * 0.4
    s.marker.rotation.y = t * 0.9 + s.index
    s.marker.rotation.x = 0.6
  }
  // container doors swing open once visited
  for (const c of crates) {
    const want = c.opened ? 1 : 0
    c.open += (want - c.open) * Math.min(1, dt * 2.5)
    const e = 1 - Math.pow(1 - c.open, 3)
    c.doorL.rotation.y = -1.95 * e
    c.doorR.rotation.y = 1.95 * e
    if (mode === 'play') c.label.classList.toggle('far', Math.hypot(car.pos.x - c.center.x, car.pos.z - c.center.z) > zoom * 1.1 + 6)
  }
  // tail lights brighten under braking
  const bm = rover.beacon.material as THREE.MeshStandardMaterial
  bm.emissiveIntensity = THREE.MathUtils.lerp(bm.emissiveIntensity, car.accel < -4 || keys.has(' ') ? 3 : 0.9, Math.min(1, dt * 12))

  // guide arrow
  let target: THREE.Vector3 | null = null
  if (mode === 'play' && !on && !tour) {
    const a = nextUnbuilt()?.pad
    const b = nextCrate()?.spot
    target = a && b ? (a.distanceTo(car.pos) < b.distanceTo(car.pos) ? a : b) : (a ?? b ?? null)
  }
  arrowHolder.visible = !!target
  if (target) {
    const dx = target.x - car.pos.x
    const dz = target.z - car.pos.z
    const a = Math.atan2(dx, dz)
    arrowHolder.position.set(car.pos.x + Math.sin(a) * 4.6, 0.09, car.pos.z + Math.cos(a) * 4.6)
    arrowHolder.rotation.y = a
    arrow.position.z = Math.sin(t * 5) * 0.25
  }

  // label fade by distance
  if (mode === 'play') {
    for (const s of allSites) {
      const d = Math.hypot(car.pos.x - s.center.x, car.pos.z - s.center.z)
      s.label.classList.toggle('far', d > zoom * 1.35 + 10)
    }
  }

  updateCamera(raw, t)
  drawRoute(t)
  clouds.update(dt, camera, mode === 'play' ? car.pos : camTarget)

  pickT -= dt
  if (mode === 'play' && !touch && pickT <= 0 && !drag.moved) {
    pickT = 0.05
    pick()
  }
  if ((hover || hoverCrate) && !touch) {
    tip.style.left = mouse.x + 'px'
    tip.style.top = mouse.y + 'px'
  }

  mmT -= dt
  if (mode === 'play' && mmT <= 0) {
    mmT = 1 / 20
    drawMinimap()
  }

  renderer.render(scene, camera)
  labels.render(scene, camera)
  requestAnimationFrame(frame)
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  labels.setSize(innerWidth, innerHeight)
})


// ── guided tour: the rover visits every stop on its own, holds so you can read, then moves on ──
type Stop = Site | Crate
const isCrate = (s: Stop): s is Crate => 'spot' in s
// head office, then round the project yard, then round the districts starting from the nearest one
const tourStops: Stop[] = (() => {
  const last = crates[crates.length - 1].spot
  const a = Math.atan2(last.z, last.x)
  let first = 0
  let best = Infinity
  sites.forEach((s, i) => {
    const d = Math.abs(wrap(Math.atan2(s.pad.z, s.pad.x) - a))
    if (d < best) { best = d; first = i }
  })
  return [hq, ...crates, ...sites.slice(first), ...sites.slice(0, first)]
})()
const stopName = (s: Stop) => (isCrate(s) ? projects[s.index].name : s.district ? s.district.title : 'Head office')
/** Seconds to leave a stop on screen: enough to read what the panel shows. */
function holdFor(s: Stop) {
  if (isCrate(s)) {
    const pr = projects[s.index]
    const words = [pr.line, ...pr.points].join(' ').split(/\s+/).length
    return THREE.MathUtils.clamp(4 + words / 5, 8, 15)
  }
  if (!s.district) return 11
  return THREE.MathUtils.clamp(5 + s.skills.length * 0.3 + (s.district.live ? 6 : 0), 8, 16)
}

interface Tour { i: number; phase: 'drive' | 'wait' | 'hold'; hold: number; holdMax: number; paused: boolean; tries: number }
let tour: Tour | null = null
const tourEl = $('tour')

function startTour(from = 0) {
  if (mode === 'intro') start(true)
  closeSheets()
  tour = { i: from, phase: 'drive', hold: 0, holdMax: 1, paused: false, tries: 0 }
  document.body.classList.add('touring')
  tourEl.hidden = false
  goStop(from)
}
function goStop(i: number) {
  if (!tour) return
  tour.i = THREE.MathUtils.clamp(i, 0, tourStops.length - 1)
  tour.phase = 'drive'
  tour.tries = 0
  tour.hold = tour.holdMax = holdFor(tourStops[tour.i])
  tour.paused = false
  driveTo(tourStops[tour.i], true)
  renderTour()
}
function endTour(done = false) {
  if (!tour) return
  tour = null
  document.body.classList.remove('touring')
  tourEl.hidden = true
  cancelAuto()
  if (done) {
    toast('That is the whole site. Thanks for taking the tour.', 4000)
    setTimeout(() => openSheet('contact'), 1400)
  }
}
function pauseTour(paused: boolean) {
  if (!tour) return
  tour.paused = paused
  if (!paused) {
    // picked up again somewhere else: go back to this stop
    const s = tourStops[tour.i]
    if (panelSite !== s && panelCrate !== s) {
      tour.phase = 'drive'
      tour.tries = 0
      driveTo(s, true)
    }
  }
  renderTour()
}
const tourNext = () => tour && (tour.i >= tourStops.length - 1 ? endTour(true) : goStop(tour.i + 1))
const tourPrev = () => tour && goStop(tour.i - 1)

function updateTour(dt: number) {
  if (!tour || mode !== 'play') return
  const s = tourStops[tour.i]
  if (tour.paused || sheetOpen()) return renderTour()
  if (tour.phase === 'drive' && !auto) {
    if (panelSite === s || panelCrate === s) tour.phase = 'wait'
    else if (++tour.tries <= 3) driveTo(s, true) // the autopilot stopped short: try again
    else {
      // still not there: show the stop anyway
      if (isCrate(s)) openCrate(s, true)
      else {
        openPanel(s, true)
        if (s.district && s.buildT < 0) { s.buildT = 0; s.marker.visible = false }
      }
      tour.phase = 'wait'
    }
  }
  if (tour.phase === 'wait' && (isCrate(s) || !s.district || s.built)) tour.phase = 'hold'
  if (tour.phase === 'hold') {
    if (!panelHover) tour.hold -= dt
    if (tour.hold <= 0) return void tourNext()
  }
  renderTour()
}

let tourShown = ''
function renderTour() {
  if (!tour) return
  const s = tourStops[tour.i]
  const last = tour.i === tourStops.length - 1
  const left = Math.ceil(Math.max(0, tour.hold))
  const status = tour.paused || sheetOpen() ? 'Paused'
    : tour.phase === 'drive' ? 'On the way'
    : tour.phase === 'wait' ? 'Raising the building'
    : panelHover ? 'Held while you read'
    : last ? `Tour ends in ${left}s` : `Next stop in ${left}s`
  const key = `${tour.i}|${status}|${tour.paused}`
  if (key !== tourShown) {
    tourShown = key
    $('tourStep').textContent = `Stop ${tour.i + 1} of ${tourStops.length}`
    $('tourStatus').textContent = status
    $('tourTitle').textContent = stopName(s)
    const play = $('tourPlay')
    play.classList.toggle('is-paused', tour.paused)
    play.setAttribute('aria-label', tour.paused ? 'Resume tour' : 'Pause tour')
    ;($('tourPrev') as HTMLButtonElement).disabled = tour.i === 0
  }
  const k = tour.phase === 'hold' ? 1 - tour.hold / tour.holdMax : 0
  $('tourFill').style.transform = `scaleX(${k.toFixed(3)})`
}

$('tourPlay').addEventListener('click', () => tour && pauseTour(!tour.paused))
$('tourNext').addEventListener('click', () => tourNext())
$('tourPrev').addEventListener('click', () => tourPrev())
$('tourEnd').addEventListener('click', () => endTour())
$('tourBtn').addEventListener('click', () => (tour ? endTour() : startTour()))
$('tourIntroBtn').addEventListener('click', () => startTour())

// initial pose
camTarget.set(0, 2, 0)
rover.root.position.copy(car.pos)
rover.root.rotation.y = car.heading
frame()
if (import.meta.env.DEV) Object.assign(window, { __g: { ramps, camera, allSites, ray, ndc, scene, sound, car, driveTo: (i: number) => driveTo(sites[i]), getAuto: () => auto, getTour: () => tour, tourStops, view: (p: number, z: number) => { pitchTarget = p; setZoom(z) } } })
