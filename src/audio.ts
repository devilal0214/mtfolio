// Synthesised sound: no audio files to download.
// Engine = detuned saws + sub square, roughened by amplitude modulation at the firing rate,
// shaped through a waveshaper and a low-pass that opens with revs. Gears make the "vroom".

const GEARS = [0, 7, 13, 20, 28, 40] // speed bands per gear

export class Sound {
  ctx: AudioContext | null = null
  master!: GainNode
  muted = localStorage.getItem('folio-muted') === '1'
  private oscs: OscillatorNode[] = []
  private am!: GainNode
  private lfo!: OscillatorNode
  private filter!: BiquadFilterNode
  private engine!: GainNode
  private road!: GainNode
  private noise!: AudioBuffer
  private rpm = 0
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

    // engine
    const mix = ctx.createGain()
    mix.gain.value = 0.22
    const types: [OscillatorType, number][] = [['sawtooth', 1], ['sawtooth', 1.012], ['square', 0.5]]
    for (const [type] of types) {
      const o = ctx.createOscillator()
      o.type = type
      o.connect(mix)
      o.start()
      this.oscs.push(o)
    }
    this.am = ctx.createGain()
    this.am.gain.value = 0.6
    this.lfo = ctx.createOscillator()
    this.lfo.type = 'square'
    const depth = ctx.createGain()
    depth.gain.value = 0.4
    this.lfo.connect(depth).connect(this.am.gain)
    this.lfo.start()
    const shaper = ctx.createWaveShaper()
    const curve = new Float32Array(1024)
    for (let i = 0; i < 1024; i++) {
      const x = (i / 1023) * 2 - 1
      curve[i] = Math.tanh(x * 2.4)
    }
    shaper.curve = curve
    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.Q.value = 3
    this.engine = ctx.createGain()
    this.engine.gain.value = 0
    mix.connect(this.am).connect(shaper).connect(this.filter).connect(this.engine).connect(this.master)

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
    this.setFreqs(0, 0)
  }

  private setFreqs(f: number, t: number) {
    const base = 38 + f
    this.oscs[0].frequency.setTargetAtTime(base, t, 0.04)
    this.oscs[1].frequency.setTargetAtTime(base * 1.012, t, 0.04)
    this.oscs[2].frequency.setTargetAtTime(base * 0.5, t, 0.04)
    this.lfo.frequency.setTargetAtTime(base * 0.5, t, 0.04)
  }

  /** Called every frame. speed in world units/s (signed), throttle -1..1 */
  update(speed: number, throttle: number, boost: boolean, dt: number) {
    if (!this.ctx || this.ctx.state !== 'running') return
    const s = Math.abs(speed)
    let g = 1
    while (g < GEARS.length - 1 && s > GEARS[g]) g++
    const lo = GEARS[g - 1]
    const hi = GEARS[g]
    const inGear = Math.min(1, (s - lo) / (hi - lo))
    const target = s < 0.3 ? 0.08 : 0.25 + inGear * 0.75 + (throttle !== 0 ? 0.08 : 0)
    this.rpm += (target - this.rpm) * Math.min(1, dt * (target > this.rpm ? 7 : 4))
    const t = this.ctx.currentTime
    this.setFreqs(this.rpm * (boost ? 150 : 120), t)
    this.filter.frequency.setTargetAtTime(260 + this.rpm * (boost ? 2600 : 1900), t, 0.05)
    const moving = Math.min(1, s / 4)
    const vol = 0.04 + moving * (throttle !== 0 ? 0.42 : 0.26)
    this.engine.gain.setTargetAtTime(vol, t, 0.08)
    this.road.gain.setTargetAtTime(Math.min(0.12, (s / 34) ** 2 * 0.14), t, 0.1)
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
