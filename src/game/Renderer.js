import { advanceSimulation } from './advanceSimulation.js'
import * as PIXI from 'pixi.js'
import { BR, ORB_COLORS } from '../lib/constants.js'
import { HD_RATIO } from '../lib/viewport.js'
import { GState } from './GState.js'

// Radial gravitational lensing shaders (zero shared uniforms -> 100% WebGL1/WebGL2 safe)
const LENS_VERT = `
attribute vec2 aVertexPosition;
uniform mat3 projectionMatrix;
uniform vec4 inputSize;
uniform vec4 outputFrame;
varying vec2 vTextureCoord;
varying vec2 vScreenUv;
varying vec2 vTexMax;

void main(void) {
  vec2 position = aVertexPosition * max(outputFrame.zw, vec2(0.0)) + outputFrame.xy;
  gl_Position = vec4((projectionMatrix * vec3(position, 1.0)).xy, 0.0, 1.0);
  vTexMax = outputFrame.zw * inputSize.zw;
  vTextureCoord = aVertexPosition * vTexMax;
  vScreenUv = aVertexPosition;
}
`

const LENS_FRAG = `
precision mediump float;
varying vec2 vTextureCoord;
varying vec2 vScreenUv;
varying vec2 vTexMax;
uniform sampler2D uSampler;
uniform vec2 uCenter;
uniform float uTime;
uniform float uStrength;
uniform float uAspect;

void main(void) {
  vec2 center = uCenter;
  vec2 delta = vScreenUv - center;
  vec2 scaled = vec2(delta.x * uAspect, delta.y);
  float dist = length(scaled);

  float lensRadius = 0.28;
  vec2 sampleScreenUv = vScreenUv;
  if (dist > 0.002 && dist < lensRadius) {
    float falloff = 1.0 - smoothstep(0.055, lensRadius, dist);
    float bend = uStrength * falloff * (0.042 / (dist + 0.075));
    float angle = falloff * 0.16 * sin(uTime * 0.85 + dist * 18.0);
    float ca = cos(angle);
    float sa = sin(angle);
    vec2 dir = delta / max(dist, 0.002);
    vec2 warped = delta - dir * bend;
    warped = vec2(warped.x * ca - warped.y * sa, warped.x * sa + warped.y * ca);
    sampleScreenUv = clamp(center + warped, vec2(0.002), vec2(0.998));
  }

  vec2 sampleUv = sampleScreenUv * vTexMax;
  vec4 col = texture2D(uSampler, sampleUv);

  float rDiff = (dist - 0.115) * 13.0;
  float ring = exp(-(rDiff * rDiff)) * 0.24 * uStrength;
  col.rgb += vec3(0.45, 0.22, 0.85) * ring;

  gl_FragColor = col;
}
`

// Preload and cache texture handles from ./assets/*
function loadTex(path) {
  return PIXI.Texture.from(path)
}

export class Renderer {
  constructor(hostEl, options, callbacks = {}) {
    this.callbacks = callbacks
    this.gs = new GState(options)
    this.notifiedOver = false
    this.notifiedWave = false
    this.hostEl = hostEl

    this.layout = this.gs.layout
    this.W = this.layout.w
    this.H = this.layout.h
    this.CX = this.layout.cx
    this.CY = this.layout.cy

    // Fresh canvas per mount rendered at TRUE FULL HD (1920x1080 Landscape / 1080x1920 Portrait)
    const canvas = document.createElement('canvas')
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    canvas.style.display = 'block'
    hostEl.innerHTML = ''
    hostEl.appendChild(canvas)
    this.canvas = canvas

    this.app = new PIXI.Application({
      view: canvas,
      width: this.W,
      height: this.H,
      backgroundColor: 0x030610,
      antialias: true,
      resolution: HD_RATIO, // exact 12/7 -> 1920x1080 (landscape) or 1080x1920 (portrait)
      autoDensity: false,
    })

    // ── Load custom sprite textures from ./assets/ ──
    this.tex = {
      background: loadTex('./assets/background/background.png'),
      rings: loadTex('./assets/background/rings.png'),
      blackHole: loadTex('./assets/ships/black_hole.png'),
      ship: loadTex(this.gs.ship.sprite || './assets/ships/ship_cyan.png'),
      orbs: ORB_COLORS.map(c => [
        loadTex(`./assets/orbs/orb_${c.key}_1.png`),
        loadTex(`./assets/orbs/orb_${c.key}_2.png`),
      ]),
      asteroids: Array.from({ length: 8 }, (_, i) => loadTex(`./assets/asteroids/asteroid_${i + 1}.png`)),
      crosshairSolid: loadTex('./assets/fx/crosshair_solid.png'),
      crosshairDashed: loadTex('./assets/fx/crosshair_dashed.png'),
      orbit1: loadTex('./assets/fx/orbit_1.png'),
      orbit2: loadTex('./assets/fx/orbit_2.png'),
      particlesBlue: loadTex('./assets/fx/particles_blue.png'),
      particlesOrange: loadTex('./assets/fx/particles_orange.png'),
      spark1: loadTex('./assets/fx/spark_1.png'),
      spark2: loadTex('./assets/fx/spark_2.png'),
    }

    // Root world container (for micro screen-shake)
    this.world = new PIXI.Container()
    this.app.stage.addChild(this.world)

    // Layer 0: Custom background.png + twinkling stars + subtle drifting rocks (with lensing shader)
    this.spaceContainer = new PIXI.Container()
    this.bgG = new PIXI.Graphics()
    this.bgSp = new PIXI.Sprite(this.tex.background)
    this.bgSp.anchor.set(0.5)
    this.bgSp.position.set(this.W / 2, this.H / 2)
    this.starG = new PIXI.Graphics()
    this.bgRocks = new PIXI.Container()
    this.spaceContainer.addChild(this.bgG, this.bgSp, this.starG, this.bgRocks)
    this.spaceContainer.filterArea = new PIXI.Rectangle(0, 0, this.W, this.H)

    this.lensFilter = null
    try {
      this.lensFilter = new PIXI.Filter(LENS_VERT, LENS_FRAG, {
        uCenter: [this.CX / this.W, this.CY / this.H],
        uTime: 0,
        uStrength: 1.0,
        uAspect: this.layout.isPortrait ? (this.W / this.H) : (this.W / this.H),
      })
      this.spaceContainer.filters = [this.lensFilter]
    } catch {
      this.lensFilter = null
    }
    this.world.addChild(this.spaceContainer)

    // Layer 1: Black hole sprite stack + danger arcs + track + orbital rail
    this.bhContainer = new PIXI.Container()
    this.bhOuterSp = new PIXI.Sprite(this.tex.blackHole)
    this.bhOuterSp.anchor.set(0.5)
    this.bhOuterSp.position.set(this.CX, this.CY)
    this.bhOuterSp.blendMode = PIXI.BLEND_MODES.ADD
    this.bhOuterSp.alpha = 0.42

    this.bhMainSp = new PIXI.Sprite(this.tex.blackHole)
    this.bhMainSp.anchor.set(0.5)
    this.bhMainSp.position.set(this.CX, this.CY)

    this.bhFxG = new PIXI.Graphics()
    this.bhFxG.blendMode = PIXI.BLEND_MODES.ADD
    this.bhContainer.addChild(this.bhOuterSp, this.bhMainSp, this.bhFxG)

    this.trackG = new PIXI.Graphics()
    this.portalOrbitSp = new PIXI.Sprite(this.tex.orbit2)
    this.portalOrbitSp.anchor.set(0.5)
    this.portalOrbitSp.blendMode = PIXI.BLEND_MODES.ADD
    this.portalOrbitSp.alpha = 0.75

    this.railG = new PIXI.Graphics()
    this.ringsSp = new PIXI.Sprite(this.tex.rings)
    this.ringsSp.anchor.set(0.5)
    this.ringsSp.position.set(this.CX, this.CY)
    this.ringsSp.alpha = 0.72
    this.ringsSp.blendMode = PIXI.BLEND_MODES.ADD

    // Layer 2: Bumpers (Asteroid sprites + Plasma Walls + Amplifier Crystals)
    this.bumperGlowG = new PIXI.Graphics()
    this.bumperGlowG.blendMode = PIXI.BLEND_MODES.ADD
    this.bumperG = new PIXI.Graphics()
    this.bumperSprites = new PIXI.Container()
    this.bumperSpMap = new Map()

    // Layer 3: Trajectory dotted line + target reticle sprites
    this.aimG = new PIXI.Graphics()
    this.aimG.blendMode = PIXI.BLEND_MODES.ADD
    this.reticleSp = new PIXI.Sprite(this.tex.crosshairSolid)
    this.reticleSp.anchor.set(0.5)
    this.reticleSp.blendMode = PIXI.BLEND_MODES.ADD
    this.reticleSp.alpha = 0.72
    this.bounceSpPool = []
    this.bounceSpContainer = new PIXI.Container()

    // Layer 4: Orbs (pooled sprites + crisp accessibility/armor/dark-matter overlay)
    this.orbGlowG = new PIXI.Graphics()
    this.orbGlowG.blendMode = PIXI.BLEND_MODES.ADD
    this.orbSpriteContainer = new PIXI.Container()
    this.orbSpritePool = []
    this.orbOverlayG = new PIXI.Graphics()

    // Layer 5: Bullets & Homing Bolts
    this.bulletGlowG = new PIXI.Graphics()
    this.bulletGlowG.blendMode = PIXI.BLEND_MODES.ADD
    this.bulletSpriteContainer = new PIXI.Container()
    this.bulletSpritePool = []
    this.bulletOverlayG = new PIXI.Graphics()

    // Layer 6: Orbital Cannon Ship sprite + docking crosshair ring + loaded/queued orb sprites
    this.shipContainer = new PIXI.Container()
    this.shipRingSp = new PIXI.Sprite(this.tex.crosshairDashed)
    this.shipRingSp.anchor.set(0.5)
    this.shipRingSp.blendMode = PIXI.BLEND_MODES.ADD
    this.shipRingSp.alpha = 0.55

    this.shipThrusterG = new PIXI.Graphics()
    this.shipThrusterG.blendMode = PIXI.BLEND_MODES.ADD

    this.shipSp = new PIXI.Sprite(this.tex.ship)
    this.shipSp.anchor.set(0.45, 0.5)
    this.shipSp.tint = this.gs.ship.tint ?? 0xffffff

    this.nextOrbSp = new PIXI.Sprite(this.tex.orbs[0][0])
    this.nextOrbSp.anchor.set(0.5)
    this.queueOrbSp = new PIXI.Sprite(this.tex.orbs[0][0])
    this.queueOrbSp.anchor.set(0.5)

    this.shipContainer.addChild(
      this.shipRingSp,
      this.shipThrusterG,
      this.shipSp,
      this.nextOrbSp,
      this.queueOrbSp
    )

    // Layer 7: Additive FX (shockwaves, lightning, sparks + sprite burst pool!)
    this.fxG = new PIXI.Graphics()
    this.fxG.blendMode = PIXI.BLEND_MODES.ADD
    this.fxSpriteContainer = new PIXI.Container()
    this.fxBursts = []
    this.fxSpritePool = []
    this.lastShockwaveCount = 0

    // Layer 8: Floating combat text
    this.textContainer = new PIXI.Container()
    this.textPool = []

    this.world.addChild(
      this.ringsSp,
      this.bhContainer,
      this.trackG,
      this.portalOrbitSp,
      this.railG,
      this.bumperGlowG,
      this.bumperG,
      this.bumperSprites,
      this.aimG,
      this.bounceSpContainer,
      this.reticleSp,
      this.orbGlowG,
      this.orbSpriteContainer,
      this.orbOverlayG,
      this.bulletGlowG,
      this.bulletSpriteContainer,
      this.bulletOverlayG,
      this.shipContainer,
      this.fxG,
      this.fxSpriteContainer,
      this.textContainer
    )

    this.stars = this.createStars()
    this.setupBgRocks()
    this.setupBumperSprites()
    this.drawStaticSpace()
    this.drawStaticTrack()
    this.drawStaticRail()

    this._onTick = this.frame.bind(this)
    this.app.ticker.add(this._onTick)
  }

  createStars() {
    const stars = []
    let s = 1337
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
    for (let i = 0; i < 170; i++) {
      const palette = [0xffffff, 0xbbe8ff, 0xffdfb8, 0xd8b8ff, 0x74f3ff]
      stars.push({
        x: rnd() * this.W,
        y: rnd() * this.H,
        r: 0.6 + rnd() * 1.9,
        a: 0.22 + rnd() * 0.68,
        phase: rnd() * Math.PI * 2,
        speed: 0.8 + rnd() * 2.4,
        col: palette[Math.floor(rnd() * palette.length)],
      })
    }
    return stars
  }

  setupBgRocks() {
    // Subtle decorative distant asteroid clusters scaled proportionally to active viewport
    const spots = [
      { idx: 4, fx: 0.10, fy: 0.18, s: 0.42, rotSpd: 0.002 },
      { idx: 5, fx: 0.90, fy: 0.82, s: 0.48, rotSpd: -0.0018 },
      { idx: 6, fx: 0.88, fy: 0.18, s: 0.40, rotSpd: 0.0022 },
      { idx: 4, fx: 0.12, fy: 0.82, s: 0.36, rotSpd: -0.0025 },
    ]
    this.bgRockItems = spots.map(cfg => {
      const sp = new PIXI.Sprite(this.tex.asteroids[cfg.idx])
      sp.anchor.set(0.5)
      sp.position.set(this.W * cfg.fx, this.H * cfg.fy)
      sp.alpha = 0.28
      sp.tint = 0x7a8db5
      this.bgRocks.addChild(sp)
      return { sp, scale: cfg.s, rotSpd: cfg.rotSpd }
    })
  }

  setupBumperSprites() {
    for (const bmp of this.gs.bumpers) {
      if (bmp.type === 'asteroid') {
        // Use the solid single-rock sprites (asteroid_1, 2, 3, 4, 8) for crisp collision readability
        const solidIndices = [0, 2, 7, 1, 3]
        const texIdx = solidIndices[(bmp.seed || 0) % solidIndices.length]
        const sp = new PIXI.Sprite(this.tex.asteroids[texIdx])
        sp.anchor.set(0.5)
        sp.position.set(bmp.x, bmp.y)
        this.bumperSprites.addChild(sp)
        this.bumperSpMap.set(bmp, { sp, rotSpd: ((bmp.seed || 1) % 2 === 0 ? 1 : -1) * 0.004 })
      } else if (bmp.type === 'amplifier') {
        const sp = new PIXI.Sprite(this.tex.orbit1)
        sp.anchor.set(0.5)
        sp.position.set(bmp.x, bmp.y)
        sp.blendMode = PIXI.BLEND_MODES.ADD
        sp.tint = 0xff4df8
        this.bumperSprites.addChild(sp)
        this.bumperSpMap.set(bmp, { sp, rotSpd: 0.032 })
      }
    }
  }

  drawStaticSpace() {
    const g = this.bgG
    g.clear()
    g.beginFill(0x030610)
    g.drawRect(0, 0, this.W, this.H)
    g.endFill()
  }

  drawStaticTrack() {
    const g = this.trackG
    g.clear()
    const pts = this.gs.arcPath.pts

    g.lineStyle(18, 0x0a1c36, 0.28)
    g.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])

    g.lineStyle(4, 0x00e5ff, 0.14)
    g.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])

    g.lineStyle(1.2, 0x74f3ff, 0.28)
    g.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])
    g.lineStyle(0)

    // Entry Warp Portal
    const [sx, sy] = pts[0]
    this.portalOrbitSp.position.set(sx, sy)
    g.beginFill(0x00e5ff, 0.22)
    g.drawCircle(sx, sy, 16)
    g.endFill()
    g.beginFill(0xffffff, 0.85)
    g.drawCircle(sx, sy, 5)
    g.endFill()
  }

  drawStaticRail() {
    const g = this.railG
    const { cx, cy, railRx, railRy } = this.layout
    g.clear()

    g.lineStyle(10, 0x00aaff, 0.08)
    g.drawEllipse(cx, cy, railRx, railRy)
    g.lineStyle(4, 0x00e5ff, 0.24)
    g.drawEllipse(cx, cy, railRx, railRy)
    g.lineStyle(1.5, 0x99f6ff, 0.78)
    g.drawEllipse(cx, cy, railRx, railRy)

    g.lineStyle(1, 0x00e5ff, 0.22)
    g.drawEllipse(cx, cy, railRx - 10, railRy - 6)
    g.drawEllipse(cx, cy, railRx + 10, railRy + 6)

    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2
      const major = i % 3 === 0
      const r1x = railRx + (major ? 6 : 4), r1y = railRy + (major ? 4 : 2.5)
      const r2x = railRx + (major ? 14 : 9), r2y = railRy + (major ? 9 : 5.5)
      g.lineStyle(major ? 1.5 : 1, 0x00e5ff, major ? 0.45 : 0.2)
      g.moveTo(cx + Math.cos(a) * r1x, cy + Math.sin(a) * r1y)
      g.lineTo(cx + Math.cos(a) * r2x, cy + Math.sin(a) * r2y)
    }
    g.lineStyle(0)
  }

  drawStars(dt) {
    // Aspect-fill (cover) background.png cleanly so portrait never stretches stars/nebula
    if (this.tex.background.width > 1) {
      const bw = this.tex.background.width
      const bh = this.tex.background.height
      const scale = Math.max(this.W / bw, this.H / bh)
      this.bgSp.width = bw * scale
      this.bgSp.height = bh * scale
      this.bgSp.position.set(this.W / 2, this.H / 2)
    }
    if (this.tex.rings.width > 1) {
      if (this.layout.isPortrait) {
        this.ringsSp.rotation = Math.PI / 2
        this.ringsSp.width = this.layout.railRy * 2.28
        this.ringsSp.height = this.layout.railRx * 2.28
      } else {
        this.ringsSp.rotation = 0
        this.ringsSp.width = this.W
        this.ringsSp.height = this.H
      }
      this.ringsSp.position.set(this.CX, this.CY)
    }

    const g = this.starG
    g.clear()
    const t = this.gs.time
    for (let i = 0; i < 65; i++) {
      const st = this.stars[i]
      const twinkle = 0.4 + 0.6 * Math.sin(t * st.speed + st.phase)
      g.beginFill(st.col, st.a * twinkle * 0.65)
      g.drawCircle(st.x, st.y, st.r)
      g.endFill()
    }
    for (const r of this.bgRockItems) {
      r.sp.rotation += r.rotSpd * dt
      if (r.sp.texture.width > 1) {
        const target = 62 * r.scale
        const sc = target / Math.max(r.sp.texture.width, r.sp.texture.height)
        r.sp.scale.set(sc)
      }
    }
  }

  drawBlackHole(dt) {
    const t = this.gs.time
    const danger = this.gs.dangerLevel
    const pulse = 0.5 + 0.5 * Math.sin(t * (3.2 + danger * 7))

    if (this.lensFilter) {
      this.lensFilter.uniforms.uTime = t
      this.lensFilter.uniforms.uStrength = 1.0 + danger * 0.75 + pulse * 0.12
    }

    // Animate custom Black Hole vortex sprite stack
    const texW = Math.max(1, this.tex.blackHole.width)
    const bhBase = this.layout.isPortrait ? 210 : 236
    const mainDia = bhBase + pulse * (8 + danger * 14)
    const outerDia = (bhBase + 48) + pulse * (14 + danger * 16)
    const sx = this.layout.isPortrait ? 0.98 : 1.18
    const sy = this.layout.isPortrait ? 1.06 : 0.92

    this.bhMainSp.rotation += (0.011 + danger * 0.022) * dt
    this.bhMainSp.scale.set((mainDia / texW) * sx, (mainDia / texW) * sy)
    this.bhMainSp.tint = danger > 0.7 ? 0xff6677 : 0xffffff

    this.bhOuterSp.rotation -= (0.007 + danger * 0.014) * dt
    this.bhOuterSp.scale.set((outerDia / texW) * (sx * 1.04), (outerDia / texW) * (sy * 0.96))
    this.bhOuterSp.tint = danger > 0.7 ? 0xff2b4a : 0xb388ff
    this.bhOuterSp.alpha = 0.34 + danger * 0.3 + pulse * 0.1

    // Spin entry warp portal ring
    const pTexW = Math.max(1, this.tex.orbit2.width)
    this.portalOrbitSp.scale.set(52 / pTexW)
    this.portalOrbitSp.rotation += 0.025 * dt

    // Overlay danger warning arcs & Chrono Stasis ring
    const gg = this.bhFxG
    const bhR = this.layout.bhRadius
    gg.clear()
    if (danger > 0.45) {
      const warnAlpha = Math.min(0.95, (danger - 0.45) * 1.8) * (0.65 + 0.35 * pulse)
      const warnR = bhR + 34
      gg.lineStyle(4, 0xff2b4a, warnAlpha)
      const arcs = [[-2.55, -1.95], [-1.18, -0.58], [0.58, 1.18], [1.95, 2.55]]
      for (const [a1, a2] of arcs) {
        gg.moveTo(this.CX + Math.cos(a1) * warnR, this.CY + Math.sin(a1) * warnR)
        gg.arc(this.CX, this.CY, warnR, a1, a2)
      }
      gg.lineStyle(0)
    }

    if (this.gs.stasisTimer > 0) {
      gg.lineStyle(2.5, 0x00e5ff, 0.75)
      gg.drawCircle(this.CX, this.CY, bhR + 42 + Math.sin(t * 8) * 3)
      gg.lineStyle(0)
    }
  }

  drawBumpers(dt) {
    const g = this.bumperG
    const gg = this.bumperGlowG
    g.clear()
    gg.clear()
    const t = this.gs.time

    for (const bmp of this.gs.bumpers) {
      const fl = bmp.flash || 0

      if (bmp.type === 'asteroid') {
        const entry = this.bumperSpMap.get(bmp)
        if (entry) {
          const sp = entry.sp
          sp.position.set(bmp.x, bmp.y)
          sp.rotation += entry.rotSpd * dt
          const maxDim = Math.max(1, sp.texture.width, sp.texture.height)
          const targetDia = bmp.r * 2.35 * (1 + fl * 0.14)
          sp.scale.set(targetDia / maxDim)
          sp.tint = fl > 0.15 ? 0xffe4a8 : 0xd6deef
        }
        if (fl > 0.02) {
          gg.beginFill(0xffbe2e, fl * 0.55)
          gg.drawCircle(bmp.x, bmp.y, bmp.r + 16 * fl)
          gg.endFill()
        }
      } else if (bmp.type === 'plasma_wall') {
        gg.lineStyle(12 + fl * 8, 0x00e5ff, 0.24 + fl * 0.45)
        gg.moveTo(bmp.x1, bmp.y1)
        gg.lineTo(bmp.x2, bmp.y2)

        g.lineStyle(5, 0x00e5ff, 0.92)
        g.moveTo(bmp.x1, bmp.y1)
        g.lineTo(bmp.x2, bmp.y2)
        g.lineStyle(2, 0xffffff, 0.95)
        g.moveTo(bmp.x1, bmp.y1)
        g.lineTo(bmp.x2, bmp.y2)
        g.lineStyle(0)

        for (const [px, py] of [[bmp.x1, bmp.y1], [bmp.x2, bmp.y2]]) {
          g.beginFill(0x16243d)
          g.lineStyle(1.5, 0x00e5ff, 0.92)
          g.drawCircle(px, py, 6)
          g.endFill()
        }
        g.lineStyle(0)
      } else if (bmp.type === 'amplifier') {
        const rot = t * 0.9 + (bmp.seed || 0)
        const pulse = 0.8 + 0.2 * Math.sin(t * 4)
        const entry = this.bumperSpMap.get(bmp)
        if (entry) {
          const sp = entry.sp
          sp.rotation += entry.rotSpd * dt
          const maxDim = Math.max(1, sp.texture.width, sp.texture.height)
          sp.scale.set((bmp.r * 3.1) / maxDim)
        }
        gg.beginFill(0xff2ef5, 0.24 + fl * 0.5)
        gg.drawCircle(bmp.x, bmp.y, bmp.r * (1.4 + fl * 0.45))
        gg.endFill()

        g.beginFill(0x2e0f47, 0.92)
        g.lineStyle(2.2, fl > 0.1 ? 0xffffff : 0xff5ef8, 0.95)
        for (let i = 0; i < 6; i++) {
          const a = rot + (i / 6) * Math.PI * 2
          const px = bmp.x + Math.cos(a) * bmp.r
          const py = bmp.y + Math.sin(a) * bmp.r
          if (i === 0) g.moveTo(px, py)
          else g.lineTo(px, py)
        }
        g.closePath()
        g.endFill()

        g.lineStyle(0)
        g.beginFill(0xffbe2e, 0.9 * pulse)
        g.drawCircle(bmp.x, bmp.y, bmp.r * 0.34)
        g.endFill()
      }
    }
    gg.lineStyle(0)
    g.lineStyle(0)
  }

  drawTrajectory(dt) {
    const g = this.aimG
    g.clear()
    if (this.gs.over || this.gs.waveCleared) {
      this.reticleSp.visible = false
      for (const sp of this.bounceSpPool) sp.visible = false
      return
    }

    if (this.gs.breach) {
      this.reticleSp.visible = false
      for (const sp of this.bounceSpPool) sp.visible = false
      const p = this.gs.breach
      g.lineStyle(4, 0xff3647, 0.95)
      g.drawCircle(p.x, p.y, 28 + Math.sin(p.remaining * 12) * 5)
      g.moveTo(p.x - 38, p.y); g.lineTo(p.x + 38, p.y)
      g.moveTo(p.x, p.y - 38); g.lineTo(p.x, p.y + 38)
      return
    }
    const { segments, bouncePoints } = this.gs.computeTrajectory()
    this.reticleSp.visible = false
    const target = segments[segments.length - 1]?.targetOrb
    if (target) {
      const matching = !target.dark && target.armor === 0 && (target.col === this.gs.nextCol || this.gs.nextWild)
      g.lineStyle(3, matching ? 0x9effc0 : 0xffffff, 0.9)
      g.drawCircle(target.x, target.y, BR + 6)
      g.lineStyle(0)
    }
    const march = (this.gs.time * 44) % 14
    const nextColor = this.gs.nextWild ? 0xffffff : ORB_COLORS[this.gs.nextCol].hex

    for (const seg of segments) {
      const dx = seg.x2 - seg.x1
      const dy = seg.y2 - seg.y1
      const len = Math.hypot(dx, dy)
      if (len < 4) continue
      const ux = dx / len, uy = dy / len

      const col = seg.bounced ? 0x00f5ff : nextColor
      const alphaBase = seg.bounced ? 0.9 : 0.75

      for (let d = march; d < len - 6; d += 14) {
        const px = seg.x1 + ux * d
        const py = seg.y1 + uy * d
        const fade = Math.max(0.2, 1 - d / 920)
        g.beginFill(col, alphaBase * fade * 0.45)
        g.drawCircle(px, py, 4.2)
        g.endFill()
        g.beginFill(0xffffff, alphaBase * fade)
        g.drawCircle(px, py, 1.9)
        g.endFill()
      }

      if (seg === segments[segments.length - 1] && len > 20) {
        const ang = Math.atan2(dy, dx)
        const ax = seg.x2 - ux * 4
        const ay = seg.y2 - uy * 4
        g.lineStyle(2.2, col, 0.92)
        g.moveTo(ax - Math.cos(ang - 0.5) * 10, ay - Math.sin(ang - 0.5) * 10)
        g.lineTo(ax, ay)
        g.lineTo(ax - Math.cos(ang + 0.5) * 10, ay - Math.sin(ang + 0.5) * 10)
        g.lineStyle(0)

        // Position solid sci-fi crosshair reticle at aim impact point
        this.reticleSp.visible = seg.hitKind === 'orb' || seg.bounced
        if (this.reticleSp.visible) {
          this.reticleSp.position.set(seg.x2, seg.y2)
          this.reticleSp.rotation += 0.025 * dt
          const rTex = Math.max(1, this.tex.crosshairSolid.width)
          this.reticleSp.scale.set(34 / rTex)
          this.reticleSp.tint = col
        }
      }
    }

    // Bounce point flare sprites (using fx/spark_2.png!)
    while (this.bounceSpPool.length < bouncePoints.length) {
      const sp = new PIXI.Sprite(this.tex.spark2)
      sp.anchor.set(0.32, 0.62)
      sp.blendMode = PIXI.BLEND_MODES.ADD
      this.bounceSpContainer.addChild(sp)
      this.bounceSpPool.push(sp)
    }
    for (let i = 0; i < this.bounceSpPool.length; i++) {
      const sp = this.bounceSpPool[i]
      if (i < bouncePoints.length) {
        const bp = bouncePoints[i]
        sp.visible = true
        sp.position.set(bp.x, bp.y)
        sp.rotation = this.gs.time * 2.5 + i
        const maxD = Math.max(1, sp.texture.width, sp.texture.height)
        sp.scale.set(36 / maxD)
        sp.tint = bp.type === 'amplifier' ? 0xff4df8 : 0x74f3ff
      } else {
        sp.visible = false
      }
    }
  }

  drawAccessibilityShape(g, shape, x, y, s, wild) {
    g.lineStyle(1.4, 0xffffff, 0.72)
    if (wild) {
      g.moveTo(x - s, y); g.lineTo(x + s, y)
      g.moveTo(x, y - s); g.lineTo(x, y + s)
      g.lineStyle(0)
      return
    }
    switch (shape) {
      case 'circle':
        g.drawCircle(x, y, s * 0.72)
        break
      case 'diamond':
        g.moveTo(x, y - s * 0.9)
        g.lineTo(x + s * 0.8, y)
        g.lineTo(x, y + s * 0.9)
        g.lineTo(x - s * 0.8, y)
        g.closePath()
        break
      case 'triangle':
        g.moveTo(x, y - s * 0.85)
        g.lineTo(x + s * 0.82, y + s * 0.65)
        g.lineTo(x - s * 0.82, y + s * 0.65)
        g.closePath()
        break
      case 'star':
        g.moveTo(x - s * 0.75, y); g.lineTo(x + s * 0.75, y)
        g.moveTo(x, y - s * 0.75); g.lineTo(x, y + s * 0.75)
        break
      case 'hex':
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2
          const px = x + Math.cos(a) * s * 0.8
          const py = y + Math.sin(a) * s * 0.8
          if (i === 0) g.moveTo(px, py)
          else g.lineTo(px, py)
        }
        g.closePath()
        break
    }
    g.lineStyle(0)
  }

  ensureOrbPool(count) {
    while (this.orbSpritePool.length < count) {
      const sp = new PIXI.Sprite(this.tex.orbs[0][0])
      sp.anchor.set(0.5)
      this.orbSpriteContainer.addChild(sp)
      this.orbSpritePool.push(sp)
    }
  }

  ensureBulletPool(count) {
    while (this.bulletSpritePool.length < count) {
      const sp = new PIXI.Sprite(this.tex.orbs[0][0])
      sp.anchor.set(0.5)
      this.bulletSpriteContainer.addChild(sp)
      this.bulletSpritePool.push(sp)
    }
  }

  drawTrain() {
    const gg = this.orbGlowG
    const og = this.orbOverlayG
    gg.clear()
    og.clear()

    const orbs = this.gs.orbs
    this.ensureOrbPool(orbs.length)
    const t = this.gs.time

    let used = 0
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i]
      if (o.dist < -4) continue
      const pos = this.gs.arcPath.pointAt(o.dist)
      if (pos.past) continue

      const r = BR * o.scale
      const sp = this.orbSpritePool[used++]

      if (o.dark) {
        // Dark Matter Orb uses purple energy sprite tinted deep void + swirling ring
        sp.visible = true
        sp.texture = this.tex.orbs[4][o.id % 2]
        sp.position.set(pos.x, pos.y)
        sp.rotation = -t * 2.2 + o.id
        const maxD = Math.max(1, sp.texture.width, sp.texture.height)
        sp.scale.set((r * 2.55) / maxD)
        sp.tint = 0x3b0f6b
        sp.alpha = 0.95

        og.beginFill(0x090312, 0.85)
        og.lineStyle(2, o.flash > 0.1 ? 0xffffff : 0xc44dff, 0.95)
        og.drawCircle(pos.x, pos.y, r * 0.72)
        og.endFill()
        og.lineStyle(0)
        continue
      }

      const oc = ORB_COLORS[o.col % ORB_COLORS.length]
      // These are distinct artwork variants, not animation frames. Keep each
      // orb on one texture so its details rotate continuously without popping.
      const frame = o.id % 2
      sp.visible = true
      sp.texture = this.tex.orbs[o.col % this.tex.orbs.length][frame]
      sp.position.set(pos.x, pos.y)
      sp.rotation = (o.id % 2 === 0 ? 1 : -1) * t * 0.9 + o.id * 0.7
      const maxD = Math.max(1, sp.texture.width, sp.texture.height)
      sp.scale.set((r * 2.75) / maxD)
      sp.tint = 0xffffff
      sp.alpha = 1

      // Subtle additive halo
      gg.beginFill(oc.hex, 0.16 + o.flash * 0.35)
      gg.drawCircle(pos.x, pos.y, r * 1.4)
      gg.endFill()

      // Crisp subtle colorblind-accessible glyph inside the core
      this.drawAccessibilityShape(og, oc.shape, pos.x, pos.y, r * 0.36, false)

      // Armored Core Boss Shield Overlay
      if (o.armor > 0) {
        og.lineStyle(2.6, o.armor >= 2 ? 0xffbe2e : 0x00e5ff, 0.98)
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 - Math.PI / 6
          const px = pos.x + Math.cos(a) * (r + 2.5)
          const py = pos.y + Math.sin(a) * (r + 2.5)
          if (k === 0) og.moveTo(px, py)
          else og.lineTo(px, py)
        }
        og.closePath()
        og.lineStyle(0)
        for (let p = 0; p < o.armor; p++) {
          const ox = pos.x + (p - (o.armor - 1) * 0.5) * 7
          og.beginFill(0xffbe2e, 1)
          og.drawCircle(ox, pos.y - r - 4, 2.6)
          og.endFill()
        }
      }

      if (o.flash > 0.05) {
        gg.beginFill(0xffffff, o.flash * 0.65)
        gg.drawCircle(pos.x, pos.y, r * 1.15)
        gg.endFill()
      }
    }

    for (let i = used; i < this.orbSpritePool.length; i++) {
      this.orbSpritePool[i].visible = false
    }
  }

  drawBullets() {
    const gg = this.bulletGlowG
    const og = this.bulletOverlayG
    gg.clear()
    og.clear()

    const bullets = this.gs.bullets
    this.ensureBulletPool(bullets.length)
    const t = this.gs.time

    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i]
      const oc = ORB_COLORS[b.col % ORB_COLORS.length]
      const trailCol = b.amplified ? 0xff2ef5 : (b.wild ? 0xffffff : oc.hex)

      for (let k = 0; k < b.trail.length; k++) {
        const pt = b.trail[k]
        const frac = (k + 1) / b.trail.length
        gg.beginFill(trailCol, frac * 0.32)
        gg.drawCircle(pt.x, pt.y, BR * frac * 0.85)
        gg.endFill()
      }

      const sp = this.bulletSpritePool[i]
      sp.visible = true
      sp.texture = this.tex.orbs[b.col % this.tex.orbs.length][0]
      sp.position.set(b.x, b.y)
      sp.rotation = b.spin
      const maxD = Math.max(1, sp.texture.width, sp.texture.height)
      sp.scale.set((BR * (b.amplified ? 3.1 : 2.7)) / maxD)
      sp.tint = b.wild ? 0xffffff : 0xffffff

      if (b.wild) {
        gg.beginFill(0xffffff, 0.5)
        gg.drawCircle(b.x, b.y, BR * 1.3)
        gg.endFill()
      }
    }

    for (let i = bullets.length; i < this.bulletSpritePool.length; i++) {
      this.bulletSpritePool[i].visible = false
    }

    // Homing Plasma Bolts
    for (const h of this.gs.homingBolts) {
      for (let i = 0; i < h.trail.length; i++) {
        const pt = h.trail[i]
        const frac = (i + 1) / h.trail.length
        gg.beginFill(0xe040fb, frac * 0.48)
        gg.drawCircle(pt.x, pt.y, 7 * frac)
        gg.endFill()
      }
      gg.beginFill(0xe040fb, 0.55)
      gg.drawCircle(h.x, h.y, 12)
      gg.endFill()
      og.beginFill(0xffffff, 1)
      og.drawCircle(h.x, h.y, 5)
      og.endFill()
    }
  }

  drawShip(dt) {
    const pos = this.gs.getShipPos()
    const ang = this.gs.aimAngle
    const ca = Math.cos(ang), sa = Math.sin(ang)
    const t = this.gs.time

    // Rotating dashed orbital docking reticle around ship (shifts gold when Auto-Brake locks a bank shot!)
    this.shipRingSp.position.set(pos.x, pos.y)
    const braking = this.gs.autoOrbit && this.gs.aimBrakeActive
    this.shipRingSp.rotation += (braking ? 0.005 : 0.016) * this.gs.autoOrbitDir * dt
    const ringW = Math.max(1, this.tex.crosshairDashed.width)
    this.shipRingSp.scale.set((braking ? 88 : 82) / ringW)
    this.shipRingSp.tint = braking ? 0xffbe2e : this.gs.ship.trimColor
    this.shipRingSp.alpha = braking ? 0.85 : 0.55

    // Custom Orbital Cannon Sprite (all ship PNGs naturally point right = 0 rad!)
    this.shipSp.position.set(pos.x, pos.y)
    this.shipSp.rotation = ang
    const shipW = Math.max(1, this.tex.ship.width)
    this.shipSp.scale.set(76 / shipW)

    // Ion thruster glow behind rear nozzle
    const tg = this.shipThrusterG
    tg.clear()
    const flame = 12 + Math.sin(t * 28) * 5
    const tx = pos.x - ca * 28, ty = pos.y - sa * 28
    const fx = pos.x - ca * (28 + flame), fy = pos.y - sa * (28 + flame)
    tg.lineStyle(8, this.gs.ship.trimColor, 0.55)
    tg.moveTo(tx, ty); tg.lineTo(fx, fy)
    tg.lineStyle(3, 0xffffff, 0.9)
    tg.moveTo(tx, ty); tg.lineTo(fx, fy)
    tg.lineStyle(0)

    // Loaded next orb glowing inside front rail prongs
    const nextTex = this.tex.orbs[this.gs.nextCol % this.tex.orbs.length][0]
    this.nextOrbSp.texture = nextTex
    this.nextOrbSp.position.set(pos.x + ca * 24, pos.y + sa * 24)
    this.nextOrbSp.rotation = t * 2.2
    const nW = Math.max(1, nextTex.width)
    this.nextOrbSp.scale.set((BR * 2.05) / nW)

    // Queued orb inside the circular reactor core of the cannon
    const qTex = this.tex.orbs[this.gs.queueCol % this.tex.orbs.length][0]
    this.queueOrbSp.texture = qTex
    this.queueOrbSp.position.set(pos.x - ca * 11, pos.y - sa * 11)
    const qW = Math.max(1, qTex.width)
    this.queueOrbSp.scale.set((BR * 1.15) / qW)
  }

  spawnSpriteBurst(x, y, colHex, big = false) {
    const isWarm = colHex === 0xffbe2e || colHex === 0xff9e1b || colHex === 0xff3647 || colHex === 0xffd27d
    this.fxBursts.push({
      x, y,
      tex: big ? (isWarm ? this.tex.particlesOrange : this.tex.particlesBlue) : (isWarm ? this.tex.spark2 : this.tex.spark1),
      rot: Math.random() * Math.PI * 2,
      life: big ? 26 : 18,
      ml: big ? 26 : 18,
      maxDia: big ? 98 : 54,
      tint: big ? 0xffffff : colHex,
    })
  }

  drawFX(dt) {
    const g = this.fxG
    g.clear()

    // Spawn sprite particle bursts whenever new shockwaves appear in GState
    for (const w of this.gs.shockwaves) {
      if (!w._fxSpawned) {
        w._fxSpawned = true
        this.spawnSpriteBurst(w.x, w.y, w.col, w.maxR >= 46)
      }
      const a = Math.max(0, w.life / w.ml)
      g.lineStyle(3.2 * a, w.col, a * 0.82)
      g.drawCircle(w.x, w.y, w.r)
      g.lineStyle(1.2, 0xffffff, a * 0.55)
      g.drawCircle(w.x, w.y, w.r * 0.92)
    }
    g.lineStyle(0)

    // Update & render additive sprite bursts (fx/spark_1, spark_2, particles_blue, particles_orange)
    for (let i = this.fxBursts.length - 1; i >= 0; i--) {
      this.fxBursts[i].life -= dt
      if (this.fxBursts[i].life <= 0) this.fxBursts.splice(i, 1)
    }

    while (this.fxSpritePool.length < this.fxBursts.length) {
      const sp = new PIXI.Sprite(this.tex.particlesBlue)
      sp.anchor.set(0.5)
      sp.blendMode = PIXI.BLEND_MODES.ADD
      this.fxSpriteContainer.addChild(sp)
      this.fxSpritePool.push(sp)
    }
    for (let i = 0; i < this.fxSpritePool.length; i++) {
      const sp = this.fxSpritePool[i]
      if (i < this.fxBursts.length) {
        const b = this.fxBursts[i]
        const prog = 1 - Math.max(0, b.life / b.ml)
        sp.visible = true
        sp.texture = b.tex
        sp.position.set(b.x, b.y)
        sp.rotation = b.rot + prog * 0.8
        const maxD = Math.max(1, sp.texture.width, sp.texture.height)
        sp.scale.set(((0.35 + prog * 0.85) * b.maxDia) / maxD)
        sp.alpha = Math.max(0, 1 - prog * prog)
        sp.tint = b.tint
      } else {
        sp.visible = false
      }
    }

    // Jagged plasma lightning arcs
    for (const arc of this.gs.lightningArcs) {
      const a = Math.max(0, arc.life / arc.ml)
      g.lineStyle(3, arc.col, a)
      g.moveTo(arc.x1, arc.y1)
      const segs = 5
      for (let i = 1; i < segs; i++) {
        const f = i / segs
        g.lineTo(
          arc.x1 + (arc.x2 - arc.x1) * f + (Math.random() - 0.5) * 18,
          arc.y1 + (arc.y2 - arc.y1) * f + (Math.random() - 0.5) * 18
        )
      }
      g.lineTo(arc.x2, arc.y2)
    }
    g.lineStyle(0)

    // Fine sparks
    for (const s of this.gs.sparks) {
      const a = Math.max(0, s.life / s.ml)
      g.beginFill(s.col, a)
      g.drawCircle(s.x, s.y, s.sz * a)
      g.endFill()
      g.beginFill(0xffffff, a * 0.75)
      g.drawCircle(s.x, s.y, s.sz * a * 0.45)
      g.endFill()
    }
  }

  drawFloatingTexts() {
    const list = this.gs.floatingTexts
    while (this.textPool.length < list.length) {
      const txt = new PIXI.Text('', {
        fontFamily: 'Orbitron, sans-serif',
        fontWeight: '800',
        fontSize: 14,
        fill: '#ffffff',
        stroke: '#030610',
        strokeThickness: 4,
      })
      txt.anchor.set(0.5)
      this.textContainer.addChild(txt)
      this.textPool.push(txt)
    }

    for (let i = 0; i < this.textPool.length; i++) {
      const node = this.textPool[i]
      if (i < list.length) {
        const ft = list[i]
        node.visible = true
        node.text = ft.text
        node.x = ft.x
        node.y = ft.y
        node.style.fill = ft.color
        node.style.fontSize = ft.size
        node.alpha = Math.min(1, (ft.life / ft.ml) * 1.4)
      } else {
        node.visible = false
      }
    }
  }

  whenReady() {
    const textures = [...new Set(Object.values(this.tex).flat(Infinity))]
    return Promise.all(textures.map(texture => {
      const base = texture.baseTexture
      if (base.valid) return Promise.resolve()
      return new Promise((resolve, reject) => {
        const loaded = () => { base.off('error', failed); resolve() }
        const failed = error => { base.off('loaded', loaded); reject(error) }
        base.once('loaded', loaded)
        base.once('error', failed)
      })
    }))
  }

  frame() {
    const dt = Math.min(this.app.ticker.deltaMS / 16.67, 2.5)
    const prevScore = this.gs.score
    const prevCredits = this.gs.credits
    const prevCombo = this.gs.comboDisplay

    this.simulationMs = advanceSimulation(this.gs, this.app.ticker.deltaMS, this.simulationMs)

    if (this.gs.shake > 0.1) {
      this.world.x = (Math.random() - 0.5) * this.gs.shake * 1.8
      this.world.y = (Math.random() - 0.5) * this.gs.shake * 1.8
    } else {
      this.world.x = 0
      this.world.y = 0
    }

    if (this.gs.score !== prevScore || this.gs.credits !== prevCredits || this.gs.comboDisplay !== prevCombo) {
      this.callbacks.onHudUpdate?.({
        score: this.gs.score,
        credits: this.gs.credits,
        combo: this.gs.comboDisplay,
        wave: this.gs.wave,
        totalWaves: this.gs.totalWaves,
        endless: this.gs.endless,
        danger: this.gs.dangerLevel,
        orbsLeft: this.gs.orbs.length + this.gs.spawnQueue.length,
        stasis: this.gs.stasisTimer > 0,
        failsafeLeft: this.gs.failsafeLeft,
        bounty: this.gs.bounty ? { ...this.gs.bounty } : null,
        noSwap: !!this.gs.mutators.noSwap,
        mutatorMult: this.gs.mutatorMult,
        autoOrbit: this.gs.autoOrbit,
        autoOrbitDir: this.gs.autoOrbitDir,
        aimBrake: this.gs.autoOrbit && this.gs.aimBrakeActive,
      })
    }

    if (this.gs.waveCleared || this.gs.over || this.gs.breach) this.callbacks.onGameplayBreak?.()

    if (this.gs.waveCleared && !this.notifiedWave) {
      this.notifiedWave = true
      if (this.gs.runWon) {
        setTimeout(() => this.callbacks.onRunEnd?.(true, this.gs), 650)
      } else {
        setTimeout(() => this.callbacks.onWaveClear?.(this.gs), 480)
      }
    }

    if (this.gs.over && !this.notifiedOver) {
      this.notifiedOver = true
      setTimeout(() => this.callbacks.onRunEnd?.(false, this.gs), 650)
    }

    this.drawStars(dt)
    this.drawBlackHole(dt)
    this.drawBumpers(dt)
    this.drawTrajectory(dt)
    this.drawTrain()
    this.drawBullets()
    this.drawShip(dt)
    this.drawFX(dt)
    this.drawFloatingTexts()
  }

  advanceToNextWave(selectedPerkId) {
    if (selectedPerkId) this.gs.addPerk(selectedPerkId)
    this.notifiedWave = false
    this.gs.loadWave(this.gs.wave + 1)
    this.callbacks.onHudUpdate?.({
      score: this.gs.score,
      credits: this.gs.credits,
      combo: 0,
      wave: this.gs.wave,
      totalWaves: this.gs.totalWaves,
      endless: this.gs.endless,
      danger: 0,
      orbsLeft: this.gs.orbs.length + this.gs.spawnQueue.length,
      stasis: false,
      failsafeLeft: this.gs.failsafeLeft,
      bounty: this.gs.bounty ? { ...this.gs.bounty } : null,
      noSwap: !!this.gs.mutators.noSwap,
      mutatorMult: this.gs.mutatorMult,
      autoOrbit: this.gs.autoOrbit,
      autoOrbitDir: this.gs.autoOrbitDir,
      aimBrake: false,
    })
  }

  destroy() {
    if (this.app) {
      this.app.ticker.remove(this._onTick)
      this.app.destroy(true, { children: true, texture: false, baseTexture: false })
      this.app = null
    }
    if (this.hostEl) this.hostEl.innerHTML = ''
  }
}
