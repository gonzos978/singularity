// Dynamic Deep-Space Web Audio Synthesizer
// Combos climb a lush C-major/minor pentatonic synth scale!

let ctx = null
let muted = false
let platformMuted = false
let master = null
const muteListeners = new Set()
const effectiveMute = () => muted || platformMuted
function updateMute() {
  if (master && ctx) master.gain.setValueAtTime(effectiveMute() ? 0 : 1, ctx.currentTime)
  for (const listener of muteListeners) listener(effectiveMute())
}
function output(c) {
  if (!master) { master = c.createGain(); master.gain.value = effectiveMute() ? 0 : 1; master.connect(c.destination) }
  return master
}

const getCtx = () => {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {})
  return ctx
}

// Pentatonic synth scale (Hz): C5, D5, E5, G5, A5, C6, D6, E6, G6, A6, C7
const PENTATONIC = [
  523.25, 587.33, 659.25, 783.99, 880.00,
  1046.50, 1174.66, 1318.51, 1567.98, 1760.00, 2093.00,
]

function tone({
  type = 'sine',
  freq = 440,
  freq2 = freq,
  duration = 0.2,
  vol = 0.2,
  attack = 0.006,
  delay = 0,
  filterFreq = 0,
}) {
  if (effectiveMute()) return
  try {
    const c = getCtx()
    const t0 = c.currentTime + delay
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.linearRampToValueAtTime(vol, t0 + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)

    const o = c.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(Math.max(20, freq), t0)
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t0 + duration)

    if (filterFreq > 0) {
      const f = c.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.setValueAtTime(filterFreq, t0)
      o.connect(f)
      f.connect(g)
    } else {
      o.connect(g)
    }
    g.connect(output(c))
    o.start(t0)
    o.stop(t0 + duration + 0.02)
  } catch {}
}

function noise({ duration = 0.1, vol = 0.16, freq = 1000, q = 1, delay = 0 }) {
  if (effectiveMute()) return
  try {
    const c = getCtx()
    const t0 = c.currentTime + delay
    const len = Math.max(1, Math.floor(c.sampleRate * duration))
    const buf = c.createBuffer(1, len, c.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1

    const src = c.createBufferSource()
    src.buffer = buf
    const flt = c.createBiquadFilter()
    flt.type = 'bandpass'
    flt.frequency.value = freq
    flt.Q.value = q

    const g = c.createGain()
    g.gain.setValueAtTime(vol, t0)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)

    src.connect(flt)
    flt.connect(g)
    g.connect(output(c))
    src.start(t0)
    src.stop(t0 + duration + 0.02)
  } catch {}
}

const SFX = {
  // Called directly from user gestures, including the first gesture after iOS interruptions.
  unlock: () => { if (!effectiveMute()) { try { getCtx() } catch {} } },
  suspend: () => { if (ctx?.state === 'running') ctx.suspend().catch(() => {}) },
  isMuted: effectiveMute,
  setPlatformMuted: (value) => { platformMuted = !!value; updateMute() },
  subscribeMute: (listener) => { muteListeners.add(listener); return () => muteListeners.delete(listener) },
  toggleMute: () => { if (!platformMuted) muted = !muted; updateMute(); return effectiveMute() },

  shoot: () => {
    tone({ type: 'triangle', freq: 680, freq2: 240, duration: 0.11, vol: 0.15, attack: 0.003 })
    tone({ type: 'sine', freq: 1120, freq2: 520, duration: 0.07, vol: 0.07, attack: 0.002 })
  },

  ricochet: (bounces = 1) => {
    const base = 740 + Math.min(4, bounces) * 180
    tone({ type: 'sine', freq: base, freq2: base * 1.45, duration: 0.12, vol: 0.18, attack: 0.002 })
    tone({ type: 'triangle', freq: base * 0.5, freq2: base * 0.75, duration: 0.08, vol: 0.09, attack: 0.002 })
  },

  ampBounce: () => {
    tone({ type: 'sawtooth', freq: 520, freq2: 1240, duration: 0.18, vol: 0.14, filterFreq: 2600 })
    tone({ type: 'sine', freq: 1046, freq2: 1568, duration: 0.22, vol: 0.16, delay: 0.03 })
  },

  pop: (comboStep = 1) => {
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, comboStep - 1))
    const f = PENTATONIC[idx]
    noise({ duration: 0.08, vol: 0.14, freq: 1400 + idx * 140, q: 1.1 })
    tone({ type: 'sine', freq: f, freq2: f * 1.02, duration: 0.26, vol: 0.2, attack: 0.005 })
    tone({ type: 'triangle', freq: f * 0.5, freq2: f * 0.5, duration: 0.22, vol: 0.1, attack: 0.008 })
    if (comboStep >= 3) {
      // Shimmer fifth harmonic on 3x+ cascades
      tone({ type: 'sine', freq: f * 1.5, freq2: f * 1.5, duration: 0.32, vol: 0.13, delay: 0.035 })
    }
  },

  combo: (n) => {
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, n - 1))
    const f = PENTATONIC[idx]
    tone({ type: 'sawtooth', freq: f, freq2: f * 1.25, duration: 0.28, vol: 0.12, filterFreq: 2400 })
    tone({ type: 'sine', freq: f * 2, freq2: f * 2, duration: 0.34, vol: 0.11, delay: 0.04 })
  },

  snapBack: () => {
    tone({ type: 'sine', freq: 180, freq2: 460, duration: 0.18, vol: 0.18, attack: 0.005 })
  },

  explosion: () => {
    noise({ duration: 0.28, vol: 0.24, freq: 340, q: 0.7 })
    tone({ type: 'sine', freq: 145, freq2: 38, duration: 0.34, vol: 0.26, attack: 0.004 })
    tone({ type: 'sawtooth', freq: 240, freq2: 65, duration: 0.24, vol: 0.11, filterFreq: 700 })
  },

  armorHit: (broken = false) => {
    if (broken) {
      noise({ duration: 0.18, vol: 0.2, freq: 1800, q: 1.5 })
      tone({ type: 'triangle', freq: 880, freq2: 320, duration: 0.2, vol: 0.18 })
    } else {
      tone({ type: 'square', freq: 260, freq2: 190, duration: 0.09, vol: 0.12, filterFreq: 900 })
    }
  },

  homing: () => {
    tone({ type: 'sine', freq: 420, freq2: 1180, duration: 0.22, vol: 0.14 })
  },

  swap: () => {
    tone({ type: 'sine', freq: 380, freq2: 560, duration: 0.08, vol: 0.11 })
  },

  perkPick: () => {
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((n, i) => {
      tone({ type: 'sine', freq: n, freq2: n, duration: 0.26, vol: 0.15, delay: i * 0.055 })
    })
  },

  waveClear: () => {
    const notes = [392.0, 523.25, 659.25, 783.99]
    notes.forEach((n, i) => {
      tone({ type: 'triangle', freq: n, freq2: n * 1.01, duration: 0.32, vol: 0.16, delay: i * 0.075 })
    })
  },

  bossWarn: () => {
    tone({ type: 'sawtooth', freq: 110, freq2: 82, duration: 0.55, vol: 0.18, filterFreq: 550 })
    tone({ type: 'sawtooth', freq: 110, freq2: 82, duration: 0.55, vol: 0.18, filterFreq: 550, delay: 0.42 })
  },

  pause:  () => tone({ type: 'sine', freq: 587, freq2: 392, duration: 0.14, vol: 0.13 }),
  resume: () => tone({ type: 'sine', freq: 392, freq2: 587, duration: 0.14, vol: 0.13 }),
  menu:   () => tone({ type: 'sine', freq: 340, freq2: 220, duration: 0.18, vol: 0.12 }),

  win: () => {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51]
    chord.forEach((f, i) => {
      tone({ type: 'sine', freq: f, freq2: f, duration: 0.5, vol: 0.16, delay: i * 0.09 })
    })
  },

  lose: () => {
    tone({ type: 'sawtooth', freq: 196, freq2: 73, duration: 0.65, vol: 0.18, filterFreq: 680 })
    tone({ type: 'sine', freq: 130, freq2: 46, duration: 0.8, vol: 0.22, delay: 0.1 })
  },
}

export default SFX
