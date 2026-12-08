// Synthesised sound: no audio files to download.
// Engine = a high-revving V10 supercar: the firing note (rpm / 60 x 5 cylinders) with its octave
// and half-order, pushed through a soft clipper and two resonant peaks that give the metallic scream.
// Quick revs, sharp upshifts with a pop, and exhaust crackle when you lift off.

const GEARS = [0, 6, 11, 17, 23, 29, 36] // speed bands per gear
const IDLE = 1100
const REDLINE = 9000

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))

export class Sound {
  ctx: AudioContext | null = null
  master!: GainNode
  muted = localStorage.getItem('folio-muted') === '1'
  private oscs: OscillatorNode[] = []
  private oscGains: GainNode[] = []
  private drive!: WaveShaperNode
  private filter!: BiquadFilterNode
  private peakLo!: BiquadFilterNode
  private peakHi!: BiquadFilterNode
  private engine!: GainNode
  private shift!: GainNode
  private road!: GainNode
  private noise!: AudioBuffer
  private rpm = 0
  private gear = 1
  private lastThrottle = 0
  private onChange: ((m: boolean) => void)[] = []

  /** Must be called from a user gesture (click / key). */
  start() {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = (this.ctx = new AC())
    this.master = ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 0.9
    const comp = ctx.createDynamicsCompressor()
    this.master.connect(comp).connect(ctx.destination)

    // noise buffer, shared
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

    // engine: firing note, its octave (the scream) and the half-order (the growl)
    const mix = ctx.createGain()
    mix.gain.value = 0.2
    const voices: [OscillatorType, number][] = [['sawtooth', 0.55], ['sawtooth', 0.35], ['square', 0.18], ['triangle', 0.3]]
    for (const [type, vol] of voices) {
      const o = ctx.createOscillator()
      o.type = type
      const g = ctx.createGain()
      g.gain.value = vol
      o.connect(g).connect(mix)
      o.start()
      this.oscs.push(o)
      this.oscGains.push(g)
    }
    this.drive = ctx.createWaveShaper()
    const curve = new Float32Array(2048)
    for (let i = 0; i < 2048; i++) {
      const x = (i / 2047) * 2 - 1
      curve[i] = Math.tanh(x * 3.2) * 0.9 + x * 0.1
    }
    this.drive.curve = curve
    this.drive.oversample = '2x'
    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.Q.value = 1.4
    this.peakLo = ctx.createBiquadFilter()
    this.peakLo.type = 'peaking'
    this.peakLo.Q.value = 2.2
    this.peakLo.gain.value = 7
    this.peakHi = ctx.createBiquadFilter()
    this.peakHi.type = 'peaking'
    this.peakHi.Q.value = 3
    this.peakHi.gain.value = 6
    this.shift = ctx.createGain()
    this.shift.gain.value = 1
    this.engine = ctx.createGain()
    this.engine.gain.value = 0
    mix.connect(this.drive).connect(this.peakLo).connect(this.peakHi).connect(this.filter).connect(this.shift).connect(this.engine).connect(this.master)

    // tyre / gravel noise
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 900
    bp.Q.value = 0.6
    this.road = ctx.createGain()
    this.road.gain.value = 0
    src.connect(bp).connect(this.road).connect(this.master)
    src.start()
    this.setRpm(IDLE, 0)
  }

  private setRpm(rpm: number, t: number) {
    const f = (rpm / 60) * 5 * 0.5 // the firing note, an octave down so it sits well on small speakers
    const [a, b, c, d] = this.oscs
    a.frequency.setTargetAtTime(f, t, 0.025)
    b.frequency.setTargetAtTime(f * 2.004, t, 0.025)
    c.frequency.setTargetAtTime(f * 0.5, t, 0.025)
    d.frequency.setTargetAtTime(f * 3.01, t, 0.025)
    const n = (rpm - IDLE) / (REDLINE - IDLE)
    // the higher it revs, the more the octave screams and the less the growl
    this.oscGains[1].gain.setTargetAtTime(0.2 + n * 0.45, t, 0.05)
    this.oscGains[2].gain.setTargetAtTime(0.28 - n * 0.2, t, 0.05)
    this.oscGains[3].gain.setTargetAtTime(n * 0.25, t, 0.05)
    this.peakLo.frequency.setTargetAtTime(700 + n * 900, t, 0.05)
    this.peakHi.frequency.setTargetAtTime(1900 + n * 1700, t, 0.05)
  }

  /** Called every frame. speed in world units/s (signed), throttle -1..1 */
  update(speed: number, throttle: number, boost: boolean, dt: number) {
    if (!this.ctx || this.ctx.state !== 'running') return
    const t = this.ctx.currentTime
    const s = Math.abs(speed)
    let g = 1
    while (g < GEARS.length - 1 && s > GEARS[g]) g++
    const lo = GEARS[g - 1]
    const hi = GEARS[g]
    const inGear = clamp01((s - lo) / (hi - lo))
    const on = throttle !== 0
    // upshift under power: a short cut and a pop, like a paddle shift
    if (g > this.gear && on && s > 3) {
      this.shift.gain.cancelScheduledValues(t)
      this.shift.gain.setValueAtTime(0.25, t)
      this.shift.gain.setTargetAtTime(1, t + 0.06, 0.04)
      this.burst(0.12, 1800, 0.05)
    }
    this.gear = g
    // lift off at high revs: exhaust crackle
    if (this.lastThrottle !== 0 && !on && this.rpm > 0.45) this.crackle(4 + Math.floor(this.rpm * 5))
    this.lastThrottle = throttle

    const low = g === 1 ? 0 : 0.42 // after a shift the revs drop to ~4,400
    const target = s < 0.3 ? (on ? 0.35 : 0) : low + inGear * (1 - low) * (on ? 1 : 0.85)
    this.rpm += (target - this.rpm) * Math.min(1, dt * (target > this.rpm ? 9 : 5))
    const rpm = IDLE + this.rpm * (REDLINE - IDLE) * (boost ? 1 : 0.92)
    this.setRpm(rpm, t)
    this.filter.frequency.setTargetAtTime(900 + this.rpm * (on ? 6500 : 3200), t, 0.05)
    const moving = Math.min(1, s / 4)
    const vol = 0.06 + moving * (on ? 0.4 : 0.2) + (boost && on ? 0.06 : 0)
    this.engine.gain.setTargetAtTime(vol, t, 0.06)
    this.road.gain.setTargetAtTime(Math.min(0.1, (s / 34) ** 2 * 0.12), t, 0.1)
  }

  /** Exhaust pops and crackles on the overrun. */
  private crackle(n: number) {
    if (!this.ctx || this.muted) return
    const ctx = this.ctx
    for (let i = 0; i < n; i++) {
      const at = ctx.currentTime + 0.05 + Math.random() * 0.7
      const src = ctx.createBufferSource()
      src.buffer = this.noise
      const f = ctx.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = 600 + Math.random() * 1600
      f.Q.value = 1.5
      const g = ctx.createGain()
      const v = 0.18 + Math.random() * 0.25
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(v, at + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.03 + Math.random() * 0.05)
      src.connect(f).connect(g).connect(this.master)
      src.start(at, Math.random() * 1.5)
      src.stop(at + 0.1)
    }
  }

  /** Short percussive hit: block landing, collision. */
  thump(strength = 1) {
    if (!this.ctx || this.muted) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(130, t)
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.35 * strength, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
    o.connect(g).connect(this.master)
    o.start(t)
    o.stop(t + 0.3)
    this.burst(0.08 * strength, 1400, 0.12)
  }

  clank() {
    if (!this.ctx || this.muted) return
    const ctx = this.ctx
    const t = ctx.currentTime
    for (const f of [420, 637]) {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.value = f
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.12, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
      o.connect(g).connect(this.master)
      o.start(t)
      o.stop(t + 0.26)
    }
  }

  /** Two-note confirmation, e.g. a building finished. */
  chime(high = false) {
    if (!this.ctx || this.muted) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const notes = high ? [784, 1175] : [523, 784]
    notes.forEach((f, i) => {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.value = f
      const g = ctx.createGain()
      const s = t + i * 0.11
      g.gain.setValueAtTime(0.0001, s)
      g.gain.exponentialRampToValueAtTime(0.16, s + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.6)
      o.connect(g).connect(this.master)
      o.start(s)
      o.stop(s + 0.62)
    })
  }

  whoosh() {
    if (!this.ctx || this.muted) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = 1.2
    f.frequency.setValueAtTime(300, t)
    f.frequency.exponentialRampToValueAtTime(3000, t + 0.35)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.1)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45)
    src.connect(f).connect(g).connect(this.master)
    src.start(t)
    src.stop(t + 0.5)
  }

  private burst(vol: number, freq: number, dur: number) {
    const ctx = this.ctx!
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = freq
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(this.master)
    src.start(t, Math.random())
    src.stop(t + dur)
  }

  setMuted(m: boolean) {
    this.muted = m
    localStorage.setItem('folio-muted', m ? '1' : '0')
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05)
    this.onChange.forEach((f) => f(m))
  }
  toggle() {
    this.start()
    this.setMuted(!this.muted)
  }
  subscribe(f: (m: boolean) => void) {
    this.onChange.push(f)
    f(this.muted)
  }
}
