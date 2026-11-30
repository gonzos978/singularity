// Full HD Responsive Layout Engine
// Landscape: 1920x1080 native WebGL backing buffer (logical 1120x630, exact 12/7 ratio)
// Portrait:  1080x1920 native WebGL backing buffer (logical 630x1120, exact 12/7 ratio)

export const HD_RATIO = 12 / 7 // 1120 * 12/7 = 1920, 630 * 12/7 = 1080

export const LAYOUTS = {
  landscape: {
    mode: 'landscape',
    isPortrait: false,
    w: 1120,
    h: 630,
    hdW: 1920,
    hdH: 1080,
    cx: 560,
    cy: 315,
    railRx: 472,
    railRy: 278,
    bhRadius: 56,
    startRailAngle: Math.PI * 0.78,
  },
  portrait: {
    mode: 'portrait',
    isPortrait: true,
    w: 630,
    h: 1120,
    hdW: 1080,
    hdH: 1920,
    cx: 315,
    cy: 558,
    railRx: 278,
    railRy: 368,
    bhRadius: 52,
    startRailAngle: Math.PI * 0.5, // Bottom center for natural portrait aiming!
  },
}

export function getLayout(mode = 'landscape') {
  return mode === 'portrait' ? LAYOUTS.portrait : LAYOUTS.landscape
}

export function detectOrientationMode() {
  if (typeof window === 'undefined') return 'landscape'
  return window.innerHeight > window.innerWidth ? 'portrait' : 'landscape'
}

// Transform a landscape coordinate (x, y) into portrait arena coordinates
// Rotates the elliptical arena 90 degrees so wide spirals become tall vertical spirals!
export function mapPointToLayout(x, y, layout) {
  if (!layout || !layout.isPortrait) return [x, y]
  const L = LAYOUTS.landscape
  const nx = (x - L.cx) / L.railRx
  const ny = (y - L.cy) / L.railRy
  // Rotate 90 deg CCW so horizontal width maps to vertical height cleanly
  return [
    layout.cx - ny * layout.railRx * 0.96,
    layout.cy + nx * layout.railRy * 0.96,
  ]
}

export function mapBumperToLayout(bmp, layout) {
  if (!layout || !layout.isPortrait) return { ...bmp }
  if (bmp.type === 'plasma_wall') {
    const [x1, y1] = mapPointToLayout(bmp.x1, bmp.y1, layout)
    const [x2, y2] = mapPointToLayout(bmp.x2, bmp.y2, layout)
    return { ...bmp, x1, y1, x2, y2 }
  }
  const [x, y] = mapPointToLayout(bmp.x, bmp.y, layout)
  const driftX = bmp.driftY ? -bmp.driftY * 0.75 : 0
  const driftY = bmp.driftX ? bmp.driftX * 0.75 : 0
  return {
    ...bmp,
    x,
    y,
    r: Math.round(bmp.r * 0.92),
    driftX,
    driftY,
  }
}
