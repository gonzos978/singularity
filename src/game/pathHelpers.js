import { CX, CY, RAIL_RX, RAIL_RY } from '../lib/constants.js'

// Arc-length parameterized polyline wrapper for fast O(log N) lookup
export class ArcPath {
  constructor(pts) {
    this.pts = pts
    this.cum = new Float64Array(pts.length)
    let total = 0
    this.cum[0] = 0
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i][0] - pts[i - 1][0]
      const dy = pts[i][1] - pts[i - 1][1]
      total += Math.hypot(dx, dy)
      this.cum[i] = total
    }
    this.length = total
  }

  pointAt(dist) {
    const pts = this.pts
    if (dist <= 0) {
      const dx = pts[1][0] - pts[0][0]
      const dy = pts[1][1] - pts[0][1]
      return { x: pts[0][0], y: pts[0][1], angle: Math.atan2(dy, dx), past: false, pre: dist < 0 }
    }
    if (dist >= this.length) {
      const n = pts.length - 1
      const dx = pts[n][0] - pts[n - 1][0]
      const dy = pts[n][1] - pts[n - 1][1]
      return { x: pts[n][0], y: pts[n][1], angle: Math.atan2(dy, dx), past: true, pre: false }
    }
    // Binary search in cumulative arc lengths
    let lo = 0
    let hi = this.cum.length - 1
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1
      if (this.cum[mid] <= dist) lo = mid
      else hi = mid
    }
    const segLen = this.cum[hi] - this.cum[lo]
    const t = segLen > 0 ? (dist - this.cum[lo]) / segLen : 0
    const ax = pts[lo][0], ay = pts[lo][1]
    const bx = pts[hi][0], by = pts[hi][1]
    return {
      x: ax + (bx - ax) * t,
      y: ay + (by - ay) * t,
      angle: Math.atan2(by - ay, bx - ax),
      past: false,
      pre: false,
    }
  }

  projectDist(px, py) {
    const pts = this.pts
    let minD = Infinity
    let best = 0
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], ay = pts[i][1]
      const bx = pts[i + 1][0], by = pts[i + 1][1]
      const dx = bx - ax, dy = by - ay
      const lenSq = dx * dx + dy * dy
      if (lenSq === 0) continue
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq))
      const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
      if (d < minD) {
        minD = d
        best = this.cum[i] + t * Math.sqrt(lenSq)
      }
    }
    return best
  }
}

export function railPoint(angle, layout = null) {
  const cx = layout ? layout.cx : CX
  const cy = layout ? layout.cy : CY
  const rx = layout ? layout.railRx : RAIL_RX
  const ry = layout ? layout.railRy : RAIL_RY
  return {
    x: cx + Math.cos(angle) * rx,
    y: cy + Math.sin(angle) * ry,
  }
}

export function angleFromCenter(x, y, layout = null) {
  const cx = layout ? layout.cx : CX
  const cy = layout ? layout.cy : CY
  const rx = layout ? layout.railRx : RAIL_RX
  const ry = layout ? layout.railRy : RAIL_RY
  return Math.atan2((y - cy) / ry, (x - cx) / rx)
}

export function isNearRail(x, y, tolerance = 34, layout = null) {
  const cx = layout ? layout.cx : CX
  const cy = layout ? layout.cy : CY
  const rx = layout ? layout.railRx : RAIL_RX
  const ry = layout ? layout.railRy : RAIL_RY
  const nx = (x - cx) / rx
  const ny = (y - cy) / ry
  const r = Math.hypot(nx, ny)
  const avgR = (rx + ry) * 0.5
  return Math.abs(r - 1) * avgR <= tolerance
}

export function normalizeAngleDiff(target, current) {
  let d = (target - current) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}

// Ray vs circle intersection (returns smallest t > eps or null)
export function rayCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx
  const fy = oy - cy
  const b = 2 * (fx * dx + fy * dy)
  const c = fx * fx + fy * fy - r * r
  const disc = b * b - 4 * c
  if (disc < 0) return null
  const sq = Math.sqrt(disc)
  const t1 = (-b - sq) * 0.5
  if (t1 > 2) {
    const hx = ox + dx * t1
    const hy = oy + dy * t1
    const len = Math.hypot(hx - cx, hy - cy) || 1
    return { t: t1, x: hx, y: hy, nx: (hx - cx) / len, ny: (hy - cy) / len }
  }
  return null
}

// Ray vs capsule segment (for plasma wall deflectors)
export function raySegment(ox, oy, dx, dy, x1, y1, x2, y2, pad = 10) {
  const sx = x2 - x1
  const sy = y2 - y1
  const len = Math.hypot(sx, sy) || 1
  const ux = sx / len, uy = sy / len
  // Normal of segment
  let nx = -uy, ny = ux
  // Offset segment toward ray origin side
  const side = (ox - x1) * nx + (oy - y1) * ny
  if (side < 0) { nx = -nx; ny = -ny }

  const ax = x1 + nx * pad, ay = y1 + ny * pad
  const denom = dx * sy - dy * sx
  if (Math.abs(denom) > 1e-6) {
    const qpx = ax - ox
    const qpy = ay - oy
    const t = (qpx * sy - qpy * sx) / denom
    const u = (qpx * dy - qpy * dx) / denom
    if (t > 2 && u >= 0 && u <= 1) {
      return { t, x: ox + dx * t, y: oy + dy * t, nx, ny }
    }
  }
  // Check rounded endpoints
  const c1 = rayCircle(ox, oy, dx, dy, x1, y1, pad)
  const c2 = rayCircle(ox, oy, dx, dy, x2, y2, pad)
  if (c1 && c2) return c1.t < c2.t ? c1 : c2
  return c1 || c2
}
