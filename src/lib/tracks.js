import { W, H, CX, CY } from './constants.js'

// Catmull-Rom spline evaluation
function catmullRom(pts, steps = 16) {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      const t2 = t * t
      const t3 = t2 * t
      const x = 0.5 * (
        (2 * p1[0]) +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
      )
      const y = 0.5 * (
        (2 * p1[1]) +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
      )
      out.push([x, y])
    }
  }
  out.push(pts[pts.length - 1])
  return out
}

// Sector 1: Event Horizon Spiral (classic elliptical accretion spiral)
function buildEventHorizonPath() {
  const pts = []
  const count = 42
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const angle = Math.PI * 0.68 + t * Math.PI * 2 * 1.62
    const rx = 355 - t * 298
    const ry = 212 - t * 172
    pts.push([CX + Math.cos(angle) * rx, CY + Math.sin(angle) * ry])
  }
  return catmullRom(pts, 12)
}

// Sector 2: Binary Vortex (oscillating tidal waves)
function buildBinaryVortexPath() {
  const pts = []
  const count = 46
  for (let i = 0; i <= count; i++) {
    const t = i / count
    if (t < 0.72) {
      const u = t / 0.72
      const a = -Math.PI * 0.85 + u * Math.PI * 2 * 1.35
      const rMod = 1 + 0.16 * Math.sin(u * Math.PI * 4)
      const rx = (360 - u * 165) * rMod
      const ry = (205 - u * 85) * rMod
      pts.push([CX + Math.cos(a) * rx, CY + Math.sin(a) * ry])
    } else {
      const u = (t - 0.72) / 0.28
      const a = -Math.PI * 0.85 + 1.35 * Math.PI * 2 + u * Math.PI * 1.1
      const rx = 195 * (1 - u * 0.72)
      const ry = 120 * (1 - u * 0.68)
      pts.push([CX + Math.cos(a) * rx, CY + Math.sin(a) * ry])
    }
  }
  return catmullRom(pts, 12)
}

// Sector 3: Pulsar Helix (counter-rotating coil)
function buildPulsarHelixPath() {
  const pts = []
  const count = 48
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const angle = -Math.PI * 0.25 - t * Math.PI * 2 * 1.85
    const wobble = Math.sin(t * Math.PI * 6) * 18 * (1 - t)
    const rx = 368 - t * 312 + wobble
    const ry = 218 - t * 178 + wobble * 0.65
    pts.push([CX + Math.cos(angle) * rx, CY + Math.sin(angle) * ry])
  }
  return catmullRom(pts, 12)
}

// Sector 4: Quasar Ribbon (dual-lobe butterfly slingshot around the black hole)
function buildQuasarRibbonPath() {
  const pts = []
  const count = 54
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const a = -Math.PI + t * Math.PI * 2 * 1.75
    const lobe = 1 + 0.24 * Math.cos(a * 2)
    const shrink = 1 - t * 0.84
    const rx = 340 * shrink * lobe
    const ry = 205 * shrink * (1 - 0.14 * Math.cos(a * 2))
    pts.push([CX + Math.cos(a) * rx, CY + Math.sin(a) * ry])
  }
  return catmullRom(pts, 11)
}

// Sector 5: Nebula Gauntlet (4-petal star-diamond orbital canyon)
function buildNebulaGauntletPath() {
  const pts = []
  const count = 56
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const a = Math.PI * 0.25 + t * Math.PI * 2 * 1.9
    const petal = 1 + 0.19 * Math.cos(a * 4)
    const shrink = 1 - t * 0.83
    const rx = 345 * shrink * petal
    const ry = 200 * shrink * petal
    pts.push([CX + Math.cos(a) * rx, CY + Math.sin(a) * ry])
  }
  return catmullRom(pts, 11)
}

// Sector 6: Singularity Core (tight triple-coil gravitational collapse)
function buildSingularityCorePath() {
  const pts = []
  const count = 64
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const a = -Math.PI * 0.5 - t * Math.PI * 2 * 2.35
    const rx = 372 - t * 320
    const ry = 216 - t * 178
    pts.push([CX + Math.cos(a) * rx, CY + Math.sin(a) * ry])
  }
  return catmullRom(pts, 10)
}

// 3 Bumper Types (+ optional orbitAmp / orbitSpd for dynamic moving asteroids in Sectors 4-6!)
export const TRACKS = [
  {
    id: 'event_horizon',
    name: 'Event Horizon',
    subtitle: 'Accretion Spiral',
    difficulty: 1,
    speedMult: 1.0,
    accent: '#00e5ff',
    hazard: 'Standard Gravity',
    desc: 'Classic elliptical gravity well flanked by angled plasma deflectors and asteroids.',
    path: buildEventHorizonPath(),
    bumpers: [
      { type: 'asteroid',    x: CX + 288, y: CY + 148, r: 25, seed: 1 },
      { type: 'asteroid',    x: CX + 356, y: CY - 96,  r: 22, seed: 2 },
      { type: 'asteroid',    x: CX - 378, y: CY - 56,  r: 23, seed: 3 },
      { type: 'amplifier',   x: CX - 318, y: CY + 172, r: 20, seed: 4 },
      { type: 'plasma_wall', x1: CX + 150, y1: 102, x2: CX + 275, y2: 145 },
      { type: 'plasma_wall', x1: CX - 275, y1: 145, x2: CX - 150, y2: 102 },
    ],
  },
  {
    id: 'binary_vortex',
    name: 'Binary Vortex',
    subtitle: 'Harmonic Slingshot',
    difficulty: 2,
    speedMult: 1.05,
    accent: '#e040fb',
    hazard: 'Twin Amplifiers',
    desc: 'Oscillating tidal gravity lanes with twin quantum amplifier crystals.',
    path: buildBinaryVortexPath(),
    bumpers: [
      { type: 'amplifier',   x: CX + 358, y: CY - 12,  r: 22, seed: 5 },
      { type: 'amplifier',   x: CX - 358, y: CY + 18,  r: 22, seed: 6 },
      { type: 'asteroid',    x: CX + 220, y: CY - 185, r: 23, seed: 7 },
      { type: 'asteroid',    x: CX - 220, y: CY + 185, r: 23, seed: 8 },
      { type: 'plasma_wall', x1: CX + 275, y1: CY + 165, x2: CX + 360, y2: CY + 92 },
      { type: 'plasma_wall', x1: CX - 360, y1: CY - 92,  x2: CX - 275, y2: CY - 165 },
    ],
  },
  {
    id: 'pulsar_helix',
    name: 'Pulsar Helix',
    subtitle: 'Counter-Spin Coil',
    difficulty: 3,
    speedMult: 1.1,
    accent: '#ffbe2e',
    hazard: 'Reverse Spin',
    desc: 'Counter-rotating tight pulsar coil with vertical plasma walls for crisp bank shots.',
    path: buildPulsarHelixPath(),
    bumpers: [
      { type: 'asteroid',    x: CX + 325, y: CY + 132, r: 25, seed: 9 },
      { type: 'asteroid',    x: CX - 325, y: CY - 132, r: 25, seed: 10 },
      { type: 'amplifier',   x: CX + 205, y: 112,      r: 20, seed: 11 },
      { type: 'amplifier',   x: CX - 205, y: H - 112,  r: 20, seed: 12 },
      { type: 'plasma_wall', x1: CX - 405, y1: CY - 55, x2: CX - 405, y2: CY + 75 },
      { type: 'plasma_wall', x1: CX + 405, y1: CY - 75, x2: CX + 405, y2: CY + 55 },
    ],
  },
  {
    id: 'quasar_ribbon',
    name: 'Quasar Ribbon',
    subtitle: 'Butterfly Slingshot',
    difficulty: 3,
    speedMult: 1.12,
    accent: '#32ff8a',
    hazard: 'Drifting Asteroids',
    desc: 'Dual-lobe quasar ribbon guarded by slowly drifting orbital asteroid deflectors.',
    path: buildQuasarRibbonPath(),
    bumpers: [
      { type: 'asteroid',    x: CX + 265, y: CY - 150, r: 24, seed: 13, driftX: 28, driftY: 16, driftSpd: 0.7 },
      { type: 'asteroid',    x: CX - 265, y: CY + 150, r: 24, seed: 14, driftX: -28, driftY: -16, driftSpd: 0.7 },
      { type: 'asteroid',    x: CX + 368, y: CY + 12,  r: 22, seed: 15, driftX: 0, driftY: 32, driftSpd: 0.9 },
      { type: 'amplifier',   x: CX - 368, y: CY - 12,  r: 21, seed: 16 },
      { type: 'plasma_wall', x1: CX - 260, y1: 108, x2: CX - 135, y2: 108 },
      { type: 'plasma_wall', x1: CX + 135, y1: H - 108, x2: CX + 260, y2: H - 108 },
    ],
  },
  {
    id: 'nebula_gauntlet',
    name: 'Nebula Gauntlet',
    subtitle: 'Star-Petal Canyon',
    difficulty: 4,
    speedMult: 1.18,
    accent: '#ff3b5c',
    hazard: 'Pinball Deflectors',
    desc: 'Sharp 4-petal gravitational canyon surrounded by 4 angled plasma bounce corridors.',
    path: buildNebulaGauntletPath(),
    bumpers: [
      { type: 'plasma_wall', x1: CX - 320, y1: CY - 150, x2: CX - 205, y2: CY - 195 },
      { type: 'plasma_wall', x1: CX + 205, y1: CY - 195, x2: CX + 320, y2: CY - 150 },
      { type: 'plasma_wall', x1: CX - 320, y1: CY + 150, x2: CX - 205, y2: CY + 195 },
      { type: 'plasma_wall', x1: CX + 205, y1: CY + 195, x2: CX + 320, y2: CY + 150 },
      { type: 'asteroid',    x: CX + 392, y: CY,       r: 24, seed: 17, driftX: 0, driftY: 42, driftSpd: 0.85 },
      { type: 'asteroid',    x: CX - 392, y: CY,       r: 24, seed: 18, driftX: 0, driftY: -42, driftSpd: 0.85 },
      { type: 'amplifier',   x: CX + 165, y: CY + 145, r: 19, seed: 19 },
    ],
  },
  {
    id: 'singularity_core',
    name: 'Singularity Core',
    subtitle: 'Triple Collapse',
    difficulty: 5,
    speedMult: 1.24,
    accent: '#b64aff',
    hazard: 'Extreme Gravity',
    desc: 'Tight triple-turn collapsing spiral ringed by moving rocks & quad amplifiers.',
    path: buildSingularityCorePath(),
    bumpers: [
      { type: 'amplifier',   x: CX + 295, y: CY - 152, r: 20, seed: 20 },
      { type: 'amplifier',   x: CX - 295, y: CY + 152, r: 20, seed: 21 },
      { type: 'amplifier',   x: CX - 295, y: CY - 152, r: 20, seed: 22 },
      { type: 'amplifier',   x: CX + 295, y: CY + 152, r: 20, seed: 23 },
      { type: 'asteroid',    x: CX + 398, y: CY - 10,  r: 23, seed: 24, driftX: 16, driftY: 48, driftSpd: 1.05 },
      { type: 'asteroid',    x: CX - 398, y: CY + 10,  r: 23, seed: 25, driftX: -16, driftY: -48, driftSpd: 1.05 },
    ],
  },
]

// Wave configuration generator (supports 10-wave standard AND Endless Overdrive waves 11+!)
export function getWaveConfig(waveNum, trackSpeedMult = 1.0, mutators = {}) {
  const isBoss = waveNum % 5 === 0
  const colorCount = waveNum <= 2 ? 4 : 5
  const orbCount = Math.round(24 + waveNum * 4.6 + (isBoss ? 8 : 0))
  let baseSpeed = (0.56 + (waveNum - 1) * 0.082 + (isBoss ? 0.06 : 0)) * trackSpeedMult
  if (mutators.hyperGravity) baseSpeed *= 1.28

  let armorCount = waveNum === 5 ? 3 : waveNum === 10 ? 5 : waveNum >= 6 ? 2 : 0
  if (waveNum > 10) armorCount = 4 + Math.floor((waveNum - 10) / 2)
  if (mutators.armoredVanguard) armorCount += 3

  let darkMatterCount = waveNum === 5 ? 2 : waveNum === 10 ? 4 : waveNum >= 7 ? 2 : 0
  if (waveNum > 10) darkMatterCount = 3 + Math.floor((waveNum - 10) / 3)

  let bossTitle = null
  if (isBoss) {
    if (waveNum === 5) bossTitle = 'SECTOR WARDEN CORE'
    else if (waveNum === 10) bossTitle = 'SINGULARITY OVERLORD'
    else bossTitle = `VOID TITAN MK-${Math.floor(waveNum / 5)}`
  }

  return {
    waveNum,
    isBoss,
    bossTitle,
    colorCount,
    orbCount,
    baseSpeed,
    armorCount: Math.min(Math.floor(orbCount * 0.35), armorCount),
    darkMatterCount: Math.min(Math.floor(orbCount * 0.25), darkMatterCount),
  }
}
