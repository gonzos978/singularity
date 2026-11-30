import { W, H } from './constants.js'

const MX = 45, MY = 45

function makePath(idx) {
  const family = idx % 8
  const v = Math.floor(idx / 8)
  const cx = W / 2, cy = H / 2
  const amp = 70 + (v % 6) * 22
  const clamp = ([x, y]) => [Math.max(MX, Math.min(W - MX, x)), Math.max(MY, Math.min(H - MY, y))]

  switch (family) {
    case 0: { // S-curve
      const pts = []
      for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([MX + t * (W - 2 * MX), cy + Math.sin(t * Math.PI * 2 + v * 0.45) * amp]) }
      return pts.map(clamp)
    }
    case 1: { // Inward spiral
      const pts = [], turns = 2 + ((v + 1) % 4) * 0.6
      for (let i = 0; i <= 28; i++) { const t = i / 28, r = 240 - t * 195, a = t * Math.PI * 2 * turns + v * 0.28; pts.push(clamp([cx + Math.cos(a) * r, cy + Math.sin(a) * r])) }
      return pts
    }
    case 2: { // Zigzag
      const steps = 5 + (v % 5), pts = [[MX, MY + (v % 4) * 40]]
      for (let i = 0; i < steps; i++) { const x = MX + (i + 1) * (W - 2 * MX) / (steps + 1); pts.push(clamp([x, i % 2 === 0 ? H - MY - (v % 3) * 25 : MY + (v % 3) * 25])) }
      pts.push([W - MX, cy]); return pts
    }
    case 3: { // Outward coil
      const pts = []
      for (let i = 0; i <= 30; i++) { const t = i / 30, r = 50 + t * 210, a = t * Math.PI * 2 * 2.8 - Math.PI / 2 + v * 0.2; pts.push(clamp([cx + Math.cos(a) * r, cy + Math.sin(a) * r])) }
      return pts
    }
    case 4: { // Figure-8
      const pts = [], rx = 160 + (v % 4) * 15, ry = 100 + (v % 3) * 18
      for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(clamp([cx - rx / 2 + Math.cos(a) * rx * 0.55, cy + Math.sin(a) * ry])) }
      for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 2 + Math.PI; pts.push(clamp([cx + rx / 2 + Math.cos(a) * rx * 0.55, cy + Math.sin(a) * ry])) }
      return pts
    }
    case 5: { // Vertical wave
      const pts = []
      for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([cx + Math.sin(t * Math.PI * 2.5 + v * 0.5) * amp * 1.5, MY + t * (H - 2 * MY)]) }
      return pts.map(clamp)
    }
    case 6: { // Dense canyon
      const steps = 7 + (v % 5), pts = [[MX, cy]]
      for (let i = 0; i < steps; i++) { const x = MX + (i + 1) * (W - 2 * MX) / (steps + 1); pts.push(clamp([x, i % 2 === 0 ? MY + (v % 5) * 18 : H - MY - (v % 5) * 18])) }
      pts.push([W - MX, cy]); return pts
    }
    case 7: { // Mountain
      const peaks = 2 + (v % 4), pts = [[MX, H - MY]]
      for (let i = 0; i < peaks * 2; i++) { const x = MX + (i + 1) * (W - 2 * MX) / (peaks * 2 + 1); pts.push(clamp([x, i % 2 === 0 ? MY + (v % 4) * 20 : H - MY - (v % 4) * 20])) }
      pts.push([W - MX, H - MY]); return pts
    }
    default: return [[MX, cy], [W - MX, cy]]
  }
}

function catmullRom(pts, steps = 14) {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
      out.push([x, y])
    }
  }
  out.push(pts[pts.length - 1])
  return out
}

const LEVEL_WORDS = [
  ['Ancient','Temple'],['Dark','Ruins'],['Lost','Cavern'],['Mystic','Abyss'],
  ['Shadow','Sanctum'],['Cursed','Nexus'],['Sacred','Vortex'],['Hidden','Citadel'],
  ['Eternal','Labyrinth'],['Forgotten','Inferno'],['Sunken','Fortress'],['Blazing','Descent'],
  ['Frozen','Passage'],['Crimson','Tower'],['Ashen','Hollow'],['Golden','Shrine'],
  ['Crimson','Depths'],['Iron','Serpent'],['Stone','Coil'],['Void','Gate'],
]

export const LEVELS = Array.from({ length: 200 }, (_, i) => {
  const t = i / 199
  const [pre, suf] = LEVEL_WORDS[i % LEVEL_WORDS.length]
  const num = Math.floor(i / LEVEL_WORDS.length) + 1
  return {
    name:       `${pre} ${suf} ${num}`,
    colorCount: Math.min(6, 2 + Math.floor(i / 40)),
    ballCount:  Math.round(15 + t * 85),
    speed:      0.12 + t * 0.73,
    difficulty: Math.min(5, 1 + Math.floor(i / 40)),
    path:       catmullRom(makePath(i), 14),
  }
})
