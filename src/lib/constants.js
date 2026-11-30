// ── Viewport & Arena Geometry (16:9 widescreen) ──
export const W = 1120
export const H = 630
export const CX = W / 2
export const CY = H / 2

// Outer orbital rail (elliptical-circular ring around the black hole)
export const RAIL_RX = 472
export const RAIL_RY = 278

// Central black hole geometry
export const BH_RADIUS = 56

// Plasma orbs
export const BR = 15            // orb radius
export const BD = BR * 2 + 1    // uniform arc-length spacing
export const BSPEED = 16.5      // base projectile speed (px per 60fps tick)

// 5 high-contrast neon plasma orb colors matching ./assets/orbs/ sprites + accessibility glyphs
export const ORB_COLORS = [
  { name: 'Cyan',   hex: 0x00d8ff, dark: 0x005b99, glow: 0x72f4ff, css: '#00d8ff', shape: 'circle',   key: 'blue'   },
  { name: 'Crimson',hex: 0xff3647, dark: 0x8c0d1b, glow: 0xff9ea8, css: '#ff3647', shape: 'diamond',  key: 'red'    },
  { name: 'Emerald',hex: 0x2eff7a, dark: 0x0d7d3f, glow: 0x9effc0, css: '#2eff7a', shape: 'triangle', key: 'green'  },
  { name: 'Solar',  hex: 0xffbe2e, dark: 0x9c5a00, glow: 0xffe48c, css: '#ffbe2e', shape: 'star',     key: 'yellow' },
  { name: 'Violet', hex: 0xb64aff, dark: 0x4f179e, glow: 0xe3b8ff, css: '#b64aff', shape: 'hex',      key: 'purple' },
]

export const CLR     = ORB_COLORS.map(c => c.hex)
export const CLRD    = ORB_COLORS.map(c => c.dark)
export const CLR_CSS = ORB_COLORS.map(c => c.css)

// Run structure
export const TOTAL_WAVES = 10
export const BOSS_WAVES = [5, 10]
export const REROLL_BASE_COST = 50
