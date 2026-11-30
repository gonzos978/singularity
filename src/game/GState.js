import {
  BR, BD, BSPEED, ORB_COLORS, TOTAL_WAVES,
} from '../lib/constants.js'
import { getLayout, mapPointToLayout, mapBumperToLayout } from '../lib/viewport.js'
import { TRACKS, getWaveConfig } from '../lib/tracks.js'
import { computePerkMods } from '../lib/perks.js'
import { computeMutatorMultiplier, createWaveBounty } from '../lib/challenges.js'
import { SHIP_BY_ID } from '../lib/ships.js'
import { createRng } from '../lib/rng.js'
import {
  ArcPath, railPoint, normalizeAngleDiff, rayCircle, raySegment,
} from './pathHelpers.js'
import SFX from '../lib/sfx.js'

let nextOrbId = 1

export class GState {
  constructor(options = {}) {
    const {
      trackIdx = 0,
      shipId = 'vanguard',
      seed = null,
      isDaily = false,
      mutators = {},
      trialId = null,
      targetWave = null,
      layoutMode = 'landscape',
      activePerks = {},
      startWave = 1,
      initialScore = 0,
      initialCredits = 0,
    } = options

    this.layout = getLayout(layoutMode)
    this.W = this.layout.w
    this.H = this.layout.h
    this.CX = this.layout.cx
    this.CY = this.layout.cy

    this.trackIdx = trackIdx % TRACKS.length
    this.track = TRACKS[this.trackIdx]
    const mappedPath = this.track.path.map(([px, py]) => mapPointToLayout(px, py, this.layout))
    this.arcPath = new ArcPath(mappedPath)
    this.pLen = this.arcPath.length
    this.bumpers = this.track.bumpers.map(b => {
      const mb = mapBumperToLayout(b, this.layout)
      return {
        ...mb,
        baseX: mb.x,
        baseY: mb.y,
        flash: 0,
      }
    })

    this.shipId = shipId
    this.ship = SHIP_BY_ID[shipId] || SHIP_BY_ID.vanguard
    this.isDaily = isDaily
    this.mutators = { ...mutators }
    this.mutatorMult = computeMutatorMultiplier(this.mutators)
    this.trialId = trialId
    this.guidedRun = !isDaily && !trialId && !Object.values(mutators).some(Boolean)
    this.matchesMade = 0
    this.hasSwapped = false
    this.hasFlipped = false
    this.breach = null
    this.endless = !!this.mutators.endless && !trialId
    this.seed = seed ?? Math.floor(Math.random() * 0xffffffff)
    this.rng = createRng(this.seed)

    // Roguelite run state
    this.wave = startWave
    this.totalWaves = this.endless ? Infinity : (targetWave || TOTAL_WAVES)
    this.activePerks = { ...activePerks }
    this.mods = computePerkMods(this.activePerks, this.ship)
    this.credits = initialCredits
    this.score = initialScore
    this.bounty = null
    this.bountiesCompleted = 0

    // Cannon orbital rail state (Smart Auto-Orbit ON by default + Aim-Brake + Manual Override)
    this.railAngle = this.layout.startRailAngle
    this.targetRailAngle = null
    this.railInput = 0 // -1, 0, +1 from keys/hold buttons
    this.autoOrbit = options.autoOrbit !== undefined ? !!options.autoOrbit : true
    this.autoOrbitDir = 1 // +1 CW, -1 CCW
    this.aimBrakeActive = false
    this.brakeLerp = 1.0
    this.aimX = this.CX
    this.aimY = this.CY
    this.aimAngle = -Math.PI * 0.5

    // Active combat state
    this.orbs = []
    this.spawnQueue = []
    this.bullets = []
    this.homingBolts = []
    this.sparks = []
    this.shockwaves = []
    this.lightningArcs = []
    this.floatingTexts = []

    // Status & game feel
    this.paused = false
    this.over = false
    this.waveCleared = false
    this.runWon = false
    this.chain = 0
    this.comboDisplay = 0
    this.comboTimer = 0
    this.hitStop = 0
    this.shake = 0
    this.stasisTimer = 0
    this.freezeTimer = 0
    this.failsafeLeft = 0
    this.shotCounter = 0
    this.fireCooldown = 0
    this.time = 0

    // Run stats
    this.shots = 0
    this.bankMatches = 0
    this.maxCombo = 0
    this.maxClear = 0
    this.bossesDefeated = 0
    this.startTime = Date.now()
    this.dangerLevel = 0 // 0..1

    this.loadWave(this.wave)
  }

  refreshMods() {
    this.mods = computePerkMods(this.activePerks, this.ship)
  }

  addPerk(perkId) {
    this.activePerks[perkId] = (this.activePerks[perkId] || 0) + 1
    this.refreshMods()
  }

  getShipPos() {
    return railPoint(this.railAngle, this.layout)
  }

  loadWave(waveNum) {
    this.wave = waveNum
    this.waveConfig = getWaveConfig(waveNum, this.track.speedMult || 1.0, this.mutators)
    if (this.guidedRun && waveNum <= 2) {
      this.waveConfig = { ...this.waveConfig, baseSpeed: this.waveConfig.baseSpeed * (waveNum === 1 ? 0.65 : 0.85), ...(waveNum === 1 ? { colorCount: 3, orbCount: 22 } : {}) }
    }
    this.nc = this.waveConfig.colorCount
    this.baseSpeed = this.waveConfig.baseSpeed

    this.orbs = []
    this.spawnQueue = []
    this.bullets = []
    this.homingBolts = []
    this.waveCleared = false
    this.chain = 0
    this.stasisTimer = 0
    this.freezeTimer = 0
    this.failsafeLeft = this.mutators.glassHorizon ? 0 : this.mods.failsafeCharges
    this.bounty = this.guidedRun && waveNum === 1
      ? { id: 'basic_matches', label: 'Make 3 Color Matches', target: 3, progress: 0, completed: false, failed: false, rewardCredits: 45, rewardScore: 300 }
      : createWaveBounty(waveNum, this.waveConfig.armorCount >= 2)

    // Build wave orb sequence with gentle clustering so combos feel awesome
    const total = this.waveConfig.orbCount
    const seq = []
    let lastCol = Math.floor(this.rng() * this.nc)
    for (let i = 0; i < total; i++) {
      // 42% chance to pair with previous color (max 2 in a row at spawn)
      const prev2 = seq.length >= 2 && seq[seq.length - 1].col === seq[seq.length - 2].col
      let col
      if (!prev2 && this.rng() < 0.42) {
        col = lastCol
      } else {
        col = Math.floor(this.rng() * this.nc)
        if (prev2 && col === lastCol) col = (col + 1 + Math.floor(this.rng() * (this.nc - 1))) % this.nc
      }
      if (this.guidedRun && waveNum === 1 && i % 2 === 1) col = lastCol
      lastCol = col
      seq.push({
        id: nextOrbId++,
        col,
        dist: 0,
        vel: 0,
        armor: 0,
        dark: false,
        flash: 0,
        scale: 1,
      })
    }

    // Place Boss / Special Orbs spaced through the middle-front of the wave
    const armorN = this.waveConfig.armorCount
    for (let k = 0; k < armorN; k++) {
      const idx = Math.min(total - 3, Math.max(2, Math.floor((k + 1) * total / (armorN + 2))))
      seq[idx].armor = this.waveConfig.isBoss ? 2 : 1
    }
    const darkN = this.waveConfig.darkMatterCount
    for (let k = 0; k < darkN; k++) {
      const idx = Math.min(total - 2, Math.max(3, Math.floor((k + 1.45) * total / (darkN + 2))))
      if (seq[idx].armor === 0) {
        seq[idx].dark = true
      } else if (idx + 1 < total) {
        seq[idx + 1].dark = true
      }
    }

    // Pre-populate the initial front 12 orbs onto the track for immediate action
    const preSpawn = Math.min(14, seq.length)
    for (let i = 0; i < preSpawn; i++) {
      const o = seq[i]
      o.dist = (preSpawn - 1 - i) * BD + 30
      this.orbs.push(o)
    }
    this.spawnQueue = seq.slice(preSpawn)

    this.nextCol = this.guidedRun && waveNum === 1 ? this.orbs[0].col : this.pickAmmoColor()
    this.queueCol = this.pickAmmoColor()
    this.nextWild = false
    this.updateAimAngle()

    if (this.waveConfig.isBoss) {
      SFX.bossWarn()
      this.spawnText(this.CX, this.CY - 95, `⚠ ${this.waveConfig.bossTitle} ⚠`, '#ff3b5c', 22, 110)
    } else {
      this.spawnText(this.CX, this.CY - 95, `WAVE ${waveNum}`, '#00e5ff', 22, 70)
    }
  }

  pickAmmoColor() {
    // Only pick colors that currently exist in the wave so the player never gets stranded
    const avail = new Set()
    for (const o of this.orbs) {
      if (!o.dark) avail.add(o.col)
    }
    for (const o of this.spawnQueue) {
      if (!o.dark) avail.add(o.col)
    }
    const arr = [...avail]
    if (arr.length === 0) return Math.floor(this.rng() * this.nc)
    return arr[Math.floor(this.rng() * arr.length)]
  }

  updateAimAngle() {
    const pos = this.getShipPos()
    this.aimAngle = Math.atan2(this.aimY - pos.y, this.aimX - pos.x)
  }

  setAim(x, y) {
    this.aimX = x
    this.aimY = y
    this.updateAimAngle()
  }

  setRailTarget(angle) {
    this.targetRailAngle = angle
  }

  nudgeRail(deltaRad) {
    this.targetRailAngle = null
    this.railAngle += deltaRad
    if (deltaRad !== 0) this.autoOrbitDir = deltaRad > 0 ? 1 : -1
    this.updateAimAngle()
  }

  toggleAutoOrbit() {
    this.autoOrbit = !this.autoOrbit
    this.targetRailAngle = null
    SFX.swap()
    const p = this.getShipPos()
    this.spawnText(p.x, p.y - 30, this.autoOrbit ? 'AUTO-ORBIT ON' : 'MANUAL ORBIT', '#00e5ff', 11, 38)
    return this.autoOrbit
  }

  flipOrbit() {
    this.hasFlipped = true
    this.autoOrbitDir *= -1
    this.targetRailAngle = null
    SFX.swap()
    const p = this.getShipPos()
    this.spawnText(p.x, p.y - 30, this.autoOrbitDir > 0 ? 'ORBIT ↻ CW' : 'ORBIT ↺ CCW', '#74f3ff', 11, 34)
  }

  swap() {
    if (this.paused || this.over || this.breach || this.waveCleared) return
    if (this.mutators.noSwap) {
      SFX.armorHit(false)
      const p = this.getShipPos()
      this.spawnText(p.x, p.y - 26, 'SWAP LOCKED!', '#e040fb', 11, 34)
      return
    }
    this.hasSwapped = true
    ;[this.nextCol, this.queueCol] = [this.queueCol, this.nextCol]
    SFX.swap()
  }

  advanceBounty(type, value = 1) {
    const b = this.bounty
    if (!b || b.completed || b.failed || b.id !== type) return
    if (type === 'combo_chain' || type === 'big_clear') {
      b.progress = Math.max(b.progress, value)
    } else {
      b.progress += value
    }
    if (b.progress >= b.target) {
      b.completed = true
      this.bountiesCompleted++
      const cr = Math.round(b.rewardCredits * this.mods.creditMult)
      const sc = Math.round(b.rewardScore * this.mutatorMult)
      this.credits += cr
      this.score += sc
      SFX.perkPick()
      this.spawnText(this.CX, this.CY - 135, `★ BOUNTY COMPLETE! +${cr} CR ★`, '#32ff8a', 15, 76)
    }
  }

  shoot() {
    if (this.paused || this.over || this.breach || this.waveCleared || this.fireCooldown > 0) return

    const pos = this.getShipPos()
    const muzzleDist = 24
    const bx = pos.x + Math.cos(this.aimAngle) * muzzleDist
    const by = pos.y + Math.sin(this.aimAngle) * muzzleDist

    const isOverdrive = this.dangerLevel >= 0.75 && this.mods.horizonFireBoost > 0
    const spd = BSPEED * this.mods.bulletSpeedMult * (isOverdrive ? 1 + this.mods.horizonFireBoost : 1)

    this.shotCounter++
    this.shots++
    const isWild = this.nextWild || (this.mods.wildcardInterval > 0 && this.shotCounter % this.mods.wildcardInterval === 0)

    this.bullets.push({
      x: bx,
      y: by,
      vx: Math.cos(this.aimAngle) * spd,
      vy: Math.sin(this.aimAngle) * spd,
      col: this.nextCol,
      wild: isWild,
      bounces: 0,
      amplified: false,
      spin: 0,
      trail: [],
    })

    SFX.shoot()
    this.fireCooldown = isOverdrive ? 6 : 9

    // Twin Resonance bonus micro-orb
    if (this.mods.twinInterval > 0 && this.shotCounter % this.mods.twinInterval === 0 && this.orbs.length > 0) {
      this.spawnHomingBolt(bx, by, this.nextCol, false)
    }

    this.nextCol = this.queueCol
    this.queueCol = this.pickAmmoColor()
    this.nextWild = this.mods.wildcardInterval > 0 && ((this.shotCounter + 1) % this.mods.wildcardInterval === 0)
  }

  spawnHomingBolt(x, y, col, targetLead = true) {
    if (this.orbs.length === 0) return
    SFX.homing()
    this.homingBolts.push({
      x, y,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.5) * 6,
      col,
      targetLead,
      life: 160,
      trail: [],
    })
  }

  // Computes dotted ricochet preview segments for Renderer
  computeTrajectory() {
    const pos = this.getShipPos()
    const maxBounces = Math.max(1, this.mods.previewBounces)
    let ox = pos.x + Math.cos(this.aimAngle) * 24
    let oy = pos.y + Math.sin(this.aimAngle) * 24
    let dx = Math.cos(this.aimAngle)
    let dy = Math.sin(this.aimAngle)

    const segments = []
    const bouncePoints = []

    for (let b = 0; b <= maxBounces; b++) {
      let bestT = 950
      let hitKind = 'none'
      let hitData = null
      let targetOrb = null

      // 1. Check bumpers
      for (const bmp of this.bumpers) {
        let hit = null
        if (bmp.type === 'plasma_wall') {
          hit = raySegment(ox, oy, dx, dy, bmp.x1, bmp.y1, bmp.x2, bmp.y2, BR * 0.72)
        } else {
          hit = rayCircle(ox, oy, dx, dy, bmp.x, bmp.y, bmp.r + BR * 0.75)
        }
        if (hit && hit.t < bestT) {
          bestT = hit.t
          hitKind = bmp.type
          hitData = hit
        }
      }

      // 2. Check central black hole core
      const bhHit = rayCircle(ox, oy, dx, dy, this.CX, this.CY, 32)
      if (bhHit && bhHit.t < bestT) {
        bestT = bhHit.t
        hitKind = 'blackhole'
        hitData = bhHit
      }

      // 3. Check orbs in chain
      for (let i = 0; i < this.orbs.length; i++) {
        const o = this.orbs[i]
        if (o.dist < 0) continue
        const p = this.arcPath.pointAt(o.dist)
        if (p.past) continue
        const hit = rayCircle(ox, oy, dx, dy, p.x, p.y, BR * 1.92)
        if (hit && hit.t < bestT) {
          bestT = hit.t
          hitKind = 'orb'
          targetOrb = { x: p.x, y: p.y, col: o.col, armor: o.armor, dark: o.dark }
          hitData = hit
        }
      }

      const ex = ox + dx * bestT
      const ey = oy + dy * bestT
      segments.push({ x1: ox, y1: oy, x2: ex, y2: ey, bounced: b > 0, hitKind, targetOrb })

      if (hitKind === 'asteroid' || hitKind === 'plasma_wall' || hitKind === 'amplifier') {
        bouncePoints.push({ x: hitData.x, y: hitData.y, type: hitKind })
        // Reflect vector
        const dot = dx * hitData.nx + dy * hitData.ny
        dx = dx - 2 * dot * hitData.nx
        dy = dy - 2 * dot * hitData.ny
        const norm = Math.hypot(dx, dy) || 1
        dx /= norm
        dy /= norm
        ox = hitData.x + hitData.nx * 2
        oy = hitData.y + hitData.ny * 2
      } else {
        break
      }
    }

    // Track whether the player is lining up a ricochet bank shot (for Auto-Brake!)
    this.aimBrakeActive = bouncePoints.length > 0
    return { segments, bouncePoints }
  }

  getCoaching() {
    if (!this.guidedRun || this.wave > 2) return null
    if (this.matchesMade === 0) return { title: '01 / MATCH', text: 'Aim at a matching pair. Click or tap to make a group of 3.' }
    if (!this.hasSwapped) return { title: '02 / SWAP', text: 'Need another color? Press SPACE or tap SWAP to exchange your two orbs.' }
    if (!this.hasFlipped) return { title: '03 / ORBIT', text: 'Find a better angle: R or FLIP reverses your orbit. O switches to manual.' }
    if (this.bankMatches === 0) return { title: '04 / BANK', text: 'Aim at a glowing deflector. Follow the cyan bounce path to a matching pair.' }
    return null
  }

  tick(dt) {
    if (this.paused || this.over || this.waveCleared) return
    if (this.breach) {
      this.breach.remaining -= dt / 60
      this.updateParticles(dt * 0.2)
      if (this.breach.remaining <= 0) this.over = true
      return
    }
    this.time += dt / 60

    // Hit-stop freeze for juicy 4x+ combos & boss breaks
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt * 16.67)
      this.updateParticles(dt * 0.25)
      return
    }

    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt)
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.55 * dt)
    if (this.stasisTimer > 0) this.stasisTimer = Math.max(0, this.stasisTimer - dt / 60)
    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt / 60)
    if (this.comboTimer > 0) {
      this.comboTimer -= dt / 60
      if (this.comboTimer <= 0) this.comboDisplay = 0
    }

    // Orbital rail movement (Manual Override -> Click-to-Zip -> Smart Auto-Orbit with Bumper Aim-Brake)
    const manualSpd = 0.045 * this.mods.railSpeedMult
    const autoCruiseSpd = 0.0085 * (1 + (this.mods.railSpeedMult - 1) * 0.55)
    const targetBrake = this.aimBrakeActive ? 0.28 : 1.0
    this.brakeLerp += (targetBrake - this.brakeLerp) * Math.min(1, 0.22 * dt)

    if (this.railInput !== 0) {
      this.targetRailAngle = null
      this.autoOrbitDir = this.railInput > 0 ? 1 : -1
      this.railAngle += this.railInput * manualSpd * dt
      this.updateAimAngle()
    } else if (this.targetRailAngle !== null) {
      const diff = normalizeAngleDiff(this.targetRailAngle, this.railAngle)
      if (Math.abs(diff) < 0.02) {
        this.railAngle = this.targetRailAngle
        this.targetRailAngle = null
      } else {
        this.railAngle += diff * Math.min(1, 0.22 * this.mods.railSpeedMult * dt)
      }
      this.updateAimAngle()
    } else if (this.autoOrbit) {
      this.railAngle += this.autoOrbitDir * autoCruiseSpd * this.brakeLerp * dt
      this.updateAimAngle()
    }

    // Update moving asteroid bumpers & decay bumper flash
    for (const bmp of this.bumpers) {
      if (bmp.flash > 0) bmp.flash = Math.max(0, bmp.flash - 0.06 * dt)
      if (bmp.driftSpd) {
        const ph = this.time * bmp.driftSpd + (bmp.seed || 0)
        bmp.x = bmp.baseX + Math.sin(ph) * (bmp.driftX || 0)
        bmp.y = bmp.baseY + Math.cos(ph) * (bmp.driftY || 0)
      }
    }

    // Spawn remaining wave orbs from entry portal
    if (this.spawnQueue.length > 0) {
      const tail = this.orbs[this.orbs.length - 1]
      if (!tail || tail.dist >= BD) {
        const nextOrb = this.spawnQueue.shift()
        nextOrb.dist = tail ? Math.max(0, tail.dist - BD) : 0
        nextOrb.scale = 0.35
        this.orbs.push(nextOrb)
      }
    }

    // Wave victory check
    if (this.orbs.length === 0 && this.spawnQueue.length === 0) {
      this.onWaveComplete()
      return
    }

    // Update orb chain physics (Gravitational Acceleration + Gaps + Magnetic Snap-Back)
    this.updateChainPhysics(dt)

    // Danger level tracking (Glass Horizon pulls the collapse threshold 14% closer!)
    const collapseDist = this.mutators.glassHorizon ? this.pLen * 0.86 : this.pLen - 6
    const leadDist = this.orbs.length > 0 ? this.orbs[0].dist : 0
    this.dangerLevel = collapseDist > 0 ? Math.max(0, Math.min(1, leadDist / collapseDist)) : 0
    if (this.bounty && this.bounty.id === 'clean_wave' && this.dangerLevel >= 0.70) {
      this.bounty.failed = true
    }

    // Antimatter Failsafe trigger in critical inner 15% zone
    if (this.dangerLevel >= 0.86 && this.failsafeLeft > 0 && this.orbs.length > 0) {
      this.triggerAntimatterFailsafe()
    }

    // Check black hole event horizon failure
    if (this.orbs.length > 0 && this.orbs[0].dist >= collapseDist) {
      const p = this.arcPath.pointAt(Math.min(collapseDist, this.pLen - 1))
      this.breach = { x: p.x, y: p.y, remaining: 1.8 }
      this.spawnShockwave(p.x, p.y, 0xff3647, 85)
      SFX.lose()
      return
    }

    // Update projectiles & homing bolts
    this.updateBullets(dt)
    this.updateHomingBolts(dt)
    this.updateParticles(dt)
  }

  updateChainPhysics(dt) {
    const orbs = this.orbs
    if (orbs.length === 0) return

    // Update animations on orbs
    for (const o of orbs) {
      if (o.flash > 0) o.flash = Math.max(0, o.flash - 0.08 * dt)
      if (o.scale < 1) o.scale = Math.min(1, o.scale + 0.14 * dt)
    }

    // Gravitational Acceleration: spirals faster near the central black hole!
    const leadProgress = Math.max(0, Math.min(1, orbs[0].dist / this.pLen))
    const gravMult = 1 + 1.55 * leadProgress * leadProgress
    const stasisMult = this.freezeTimer > 0 ? 0 : (this.stasisTimer > 0 ? this.mods.stasisSlow : 1)
    const forwardStep = this.baseSpeed * gravMult * stasisMult * dt

    // Identify contiguous segments (from back to front)
    // Back-most orb is always driven forward by gravity + spawn pressure
    const n = orbs.length
    const snapCollisions = []

    // Apply reverse/snap velocities first
    for (let i = 0; i < n; i++) {
      const o = orbs[i]
      if (Math.abs(o.vel) > 0.01) {
        o.dist += o.vel * dt
        o.vel *= Math.pow(0.84, dt)
        if (Math.abs(o.vel) < 0.04) o.vel = 0
      }
    }

    // Check gaps between adjacent orbs (i = front side, i+1 = back side)
    for (let i = 0; i < n - 1; i++) {
      const front = orbs[i]
      const back = orbs[i + 1]
      const gap = front.dist - back.dist

      if (gap > BD + 1.5) {
        // Magnetic Snap-Back when both sides of a gap share the same color!
        if (!front.dark && !back.dark && front.armor === 0 && back.armor === 0 && front.col === back.col) {
          const pull = Math.min(12, (4.8 + gap * 0.045) * this.mods.snapBackMult)
          // Pull the entire front segment backwards!
          for (let k = i; k >= 0; k--) {
            orbs[k].dist -= pull * dt
            if (k > 0 && orbs[k - 1].dist - orbs[k].dist > BD + 1.5) break
          }
          if (front.dist - back.dist <= BD + 1.5) {
            snapCollisions.push(i)
          }
        } else if (front.dist > this.pLen * 0.62 && this.freezeTimer <= 0) {
          // Subtle tidal pull even on disconnected front segments deep in gravity well
          front.dist += forwardStep * 0.35
        }
      }
    }

    // Drive the tail forward (and propagate forward through touching orbs)
    if (forwardStep > 0) {
      orbs[n - 1].dist += forwardStep
    }

    // Enforce non-overlapping spacing:
    // Pass 1 (front-to-back): if a front orb got shoved backward past a back orb, push back orb backward too!
    for (let i = 0; i < n - 1; i++) {
      if (orbs[i].dist < orbs[i + 1].dist + BD) {
        if (orbs[i].vel < -0.5) {
          orbs[i + 1].dist = Math.max(0, orbs[i].dist - BD)
          orbs[i + 1].vel = Math.min(orbs[i + 1].vel, orbs[i].vel * 0.85)
        }
      }
    }

    // Pass 2 (back-to-front): push forward tightly so no overlaps remain
    if (orbs[n - 1].dist < 0) orbs[n - 1].dist = 0
    for (let i = n - 2; i >= 0; i--) {
      const minDist = orbs[i + 1].dist + BD
      if (orbs[i].dist < minDist) {
        orbs[i].dist = minDist
      }
    }

    // Resolve magnetic snap-back collisions (triggers chain reactions!)
    if (snapCollisions.length > 0) {
      const idx = snapCollisions[0]
      if (idx >= 0 && idx < this.orbs.length) {
        SFX.snapBack()
        this.applyChainPushback(idx, 5.2 * this.mods.snapBackMult)
        const pos = this.arcPath.pointAt(this.orbs[idx].dist)
        this.spawnShockwave(pos.x, pos.y, ORB_COLORS[this.orbs[idx].col].hex, 44)
        this.resolveMatch(idx, { bounced: false, amplified: false, fromSnap: true })
      }
    }
  }

  applyChainPushback(fromIdx, impulse) {
    // Push front orbs backwards away from the black hole
    for (let k = Math.min(fromIdx, this.orbs.length - 1); k >= 0; k--) {
      this.orbs[k].vel = Math.min(this.orbs[k].vel, -impulse)
    }
  }

  updateBullets(dt) {
    const dead = []
    for (let bi = 0; bi < this.bullets.length; bi++) {
      const b = this.bullets[bi]
      const steps = 2 // sub-stepping prevents tunneling through thin walls or orbs
      let remove = false

      for (let s = 0; s < steps; s++) {
        const subDt = dt / steps
        b.x += b.vx * subDt
        b.y += b.vy * subDt
        b.spin += 0.22 * subDt

        // Out of bounds
        if (b.x < -50 || b.x > this.W + 50 || b.y < -50 || b.y > this.H + 50) {
          remove = true
          break
        }

        // Swallowed by black hole core
        if (Math.hypot(b.x - this.CX, b.y - this.CY) < 30) {
          this.spawnSparks(b.x, b.y, 0x9b5cff, 10)
          remove = true
          break
        }

        // Check bumper collisions (Ricochet!)
        for (const bmp of this.bumpers) {
          if (bmp.type === 'plasma_wall') {
            const hit = this.collideBulletSegment(b, bmp)
            if (hit) {
              bmp.flash = 1
              b.bounces++
              b.vx *= 1.18
              b.vy *= 1.18
              SFX.ricochet(b.bounces)
              this.spawnSparks(b.x, b.y, 0x00e5ff, 12)
              this.spawnShockwave(b.x, b.y, 0x00e5ff, 30)
            }
          } else {
            const dx = b.x - bmp.x
            const dy = b.y - bmp.y
            const minR = bmp.r + BR * 0.82
            const d = Math.hypot(dx, dy)
            if (d < minR && d > 0.001) {
              const nx = dx / d
              const ny = dy / d
              const dot = b.vx * nx + b.vy * ny
              if (dot < 0) {
                b.vx -= 2 * dot * nx
                b.vy -= 2 * dot * ny
                b.x = bmp.x + nx * (minR + 1.5)
                b.y = bmp.y + ny * (minR + 1.5)
                bmp.flash = 1
                b.bounces++
                if (bmp.type === 'amplifier') {
                  b.amplified = true
                  SFX.ampBounce()
                  this.spawnSparks(b.x, b.y, 0xff2ef5, 16)
                  this.spawnShockwave(b.x, b.y, 0xff2ef5, 42)
                } else {
                  SFX.ricochet(b.bounces)
                  this.spawnSparks(b.x, b.y, 0xffd27d, 10)
                  this.spawnShockwave(b.x, b.y, 0xffd27d, 26)
                }
              }
            }
          }
        }

        // Check collision with orb chain
        for (let i = 0; i < this.orbs.length; i++) {
          const o = this.orbs[i]
          if (o.dist < 0) continue
          const pos = this.arcPath.pointAt(o.dist)
          if (pos.past) continue
          if (Math.hypot(b.x - pos.x, b.y - pos.y) < BR * 1.92) {
            this.handleBulletImpact(b, i, pos)
            remove = true
            break
          }
        }
        if (remove) break
      }

      b.trail.push({ x: b.x, y: b.y })
      if (b.trail.length > 8) b.trail.shift()
      if (remove) dead.push(bi)
    }

    for (let i = dead.length - 1; i >= 0; i--) {
      this.bullets.splice(dead[i], 1)
    }
  }

  collideBulletSegment(b, bmp) {
    const sx = bmp.x2 - bmp.x1
    const sy = bmp.y2 - bmp.y1
    const lenSq = sx * sx + sy * sy
    if (lenSq === 0) return false
    const t = Math.max(0, Math.min(1, ((b.x - bmp.x1) * sx + (b.y - bmp.y1) * sy) / lenSq))
    const cx = bmp.x1 + t * sx
    const cy = bmp.y1 + t * sy
    const dx = b.x - cx
    const dy = b.y - cy
    const minD = BR * 0.8 + 6
    const d = Math.hypot(dx, dy)
    if (d < minD && d > 0.001) {
      const nx = dx / d
      const ny = dy / d
      const dot = b.vx * nx + b.vy * ny
      if (dot < 0) {
        b.vx -= 2 * dot * nx
        b.vy -= 2 * dot * ny
        b.x = cx + nx * (minD + 1.5)
        b.y = cy + ny * (minD + 1.5)
        return true
      }
    }
    return false
  }

  handleBulletImpact(b, hitIdx, hitPos) {
    const target = this.orbs[hitIdx]
    const bounced = b.bounces > 0

    // 1. Armored Core Orb check (requires bank shot or amplified hit to crack!)
    if (target.armor > 0) {
      if (bounced || b.amplified || b.wild) {
        const dmg = 1 + this.mods.armorPierce + (b.amplified ? 1 : 0)
        target.armor = Math.max(0, target.armor - dmg)
        target.flash = 1
        const broken = target.armor === 0
        SFX.armorHit(broken)
        this.spawnSparks(hitPos.x, hitPos.y, broken ? 0x00e5ff : 0xffbe2e, broken ? 20 : 12)
        this.spawnShockwave(hitPos.x, hitPos.y, broken ? 0x00e5ff : 0xffbe2e, broken ? 52 : 28)
        if (broken) {
          this.hitStop = 35
          this.shake = Math.max(this.shake, 7)
          this.spawnText(hitPos.x, hitPos.y - 16, 'CORE CRACKED!', '#00e5ff', 14, 52)
          this.awardScore(Math.round(250 * this.mutatorMult), hitPos.x, hitPos.y, false)
          this.advanceBounty('crack_armor', 1)
          if (this.mods.bankPurgeDark) this.purgeAdjacentDarkMatter(hitIdx)
        } else {
          this.spawnText(hitPos.x, hitPos.y - 14, 'ARMOR -1', '#ffbe2e', 12, 42)
        }
        return // shot consumed cracking armor
      } else {
        // Direct non-bank shot bounces/clangs off armor, prompting a bank shot!
        target.flash = 0.8
        SFX.armorHit(false)
        this.spawnSparks(hitPos.x, hitPos.y, 0x99aabb, 8)
        this.spawnText(hitPos.x, hitPos.y - 16, 'BANK SHOT NEEDED!', '#ffbe2e', 11, 48)
        return
      }
    }

    // 2. Dark Matter Orb check (absorbs normal direct shots unless bank-purged or amplified!)
    if (target.dark) {
      if ((bounced && this.mods.bankPurgeDark) || b.amplified || b.wild) {
        this.destroyOrbsByIndices([hitIdx], hitPos.x, hitPos.y, 'DARK PURGE!', '#e040fb')
        return
      }
      target.flash = 1
      SFX.armorHit(false)
      this.spawnSparks(hitPos.x, hitPos.y, 0x9b5cff, 10)
      this.spawnText(hitPos.x, hitPos.y - 14, 'BLAST ADJACENT!', '#c44dff', 11, 45)
      return
    }

    // 3. Normal / Wildcard insertion into the chain
    const bpd = this.arcPath.projectDist(b.x, b.y)
    // orbs[0] has largest dist, so larger bpd means insert BEFORE hitIdx (closer to front)
    const insertIdx = bpd >= target.dist ? hitIdx : hitIdx + 1
    const finalCol = b.wild ? target.col : b.col
    const insDist = insertIdx === 0
      ? target.dist + BD
      : (insertIdx >= this.orbs.length ? Math.max(0, target.dist - BD) : this.orbs[insertIdx].dist + BD * 0.5)

    const newOrb = {
      id: nextOrbId++,
      col: finalCol,
      dist: insDist,
      vel: 0,
      armor: 0,
      dark: false,
      flash: 0.7,
      scale: 0.45,
    }

    this.orbs.splice(insertIdx, 0, newOrb)
    // Smoothly push front segment forward to accommodate the inserted orb
    for (let k = insertIdx - 1; k >= 0; k--) {
      if (this.orbs[k].dist < this.orbs[k + 1].dist + BD) {
        this.orbs[k].dist = this.orbs[k + 1].dist + BD
      }
    }

    this.chain = 0
    const matched = this.resolveMatch(insertIdx, { bounced, amplified: b.amplified, fromSnap: false })

    // Amplified shot always releases a mini plasma burst even if it didn't make a 3-match!
    if (!matched && b.amplified) {
      this.triggerExplosion(hitPos.x, hitPos.y, 52, 0xff2ef5, 'AMP BLAST!')
    }
  }

  resolveMatch(idx, meta = {}) {
    if (this.orbs.length === 0) return false
    idx = Math.max(0, Math.min(idx, this.orbs.length - 1))
    const pivot = this.orbs[idx]
    if (!pivot || pivot.dark || pivot.armor > 0) return false

    const col = pivot.col
    let s = idx
    let e = idx
    // Only match contiguous orbs (not across wide gaps!)
    while (
      s > 0 &&
      !this.orbs[s - 1].dark &&
      this.orbs[s - 1].armor === 0 &&
      this.orbs[s - 1].col === col &&
      (this.orbs[s - 1].dist - this.orbs[s].dist) <= BD + 5
    ) s--

    while (
      e < this.orbs.length - 1 &&
      !this.orbs[e + 1].dark &&
      this.orbs[e + 1].armor === 0 &&
      this.orbs[e + 1].col === col &&
      (this.orbs[e].dist - this.orbs[e + 1].dist) <= BD + 5
    ) e++

    const count = e - s + 1
    if (count < 3) return false

    // ── MATCH CONFIRMED! ──
    this.matchesMade++
    this.advanceBounty('basic_matches', 1)
    this.chain++
    this.maxCombo = Math.max(this.maxCombo, this.chain)
    this.maxClear = Math.max(this.maxClear, count)
    this.comboDisplay = this.chain
    this.comboTimer = 2.6

    if (meta.bounced) {
      this.bankMatches++
      this.advanceBounty('bank_hits', 1)
    }
    this.advanceBounty('combo_chain', this.chain)
    this.advanceBounty('big_clear', count)

    SFX.pop(this.chain)
    if (this.chain >= 2) SFX.combo(this.chain)

    // Collect positions of cleared orbs
    const clearedPos = []
    let avgX = 0, avgY = 0
    let inHorizonZone = false
    for (let i = s; i <= e; i++) {
      const p = this.arcPath.pointAt(this.orbs[i].dist)
      clearedPos.push(p)
      avgX += p.x
      avgY += p.y
      if (this.orbs[i].dist / this.pLen >= 0.75) inHorizonZone = true
    }
    avgX /= clearedPos.length
    avgY /= clearedPos.length

    // Adjacent Dark Matter purge on any explosion/4+ match/bank match
    const extraRemove = new Set()
    if (count >= 4 || meta.bounced || meta.amplified || this.chain >= 2) {
      if (s > 0 && this.orbs[s - 1].dark) extraRemove.add(s - 1)
      if (e < this.orbs.length - 1 && this.orbs[e + 1].dark) extraRemove.add(e + 1)
    }

    // Supernova Ricochet Perk: banked matches explode and destroy adjacent orbs!
    let triggeredSupernova = false
    if ((meta.bounced && this.mods.ricochetSplash > 0) || meta.amplified) {
      triggeredSupernova = true
      const splashN = Math.max(1, this.mods.ricochetSplash)
      for (let k = 1; k <= splashN; k++) {
        if (s - k >= 0) extraRemove.add(s - k)
        if (e + k < this.orbs.length) extraRemove.add(e + k)
      }
    }

    // Build full removal range
    const toRemove = new Set()
    for (let i = s; i <= e; i++) toRemove.add(i)
    for (const r of extraRemove) {
      // Cracking adjacent armor via supernova explosion
      if (this.orbs[r].armor > 0) {
        this.orbs[r].armor = 0
      }
      toRemove.add(r)
    }

    const sortedRemove = [...toRemove].sort((a, b) => b - a)
    for (const rIdx of sortedRemove) {
      const p = this.arcPath.pointAt(this.orbs[rIdx].dist)
      const cHex = this.orbs[rIdx].dark ? 0xc44dff : ORB_COLORS[this.orbs[rIdx].col].hex
      this.spawnSparks(p.x, p.y, cHex, 14)
      this.orbs.splice(rIdx, 1)
    }

    const totalCleared = sortedRemove.length

    if (this.matchesMade === 1 && this.guidedRun) {
      this.spawnText(avgX, avgY - 38, 'FIRST MATCH!', '#9effc0', 17, 65)
      this.hitStop = Math.max(this.hitStop, 35)
    }

    // Visual & Tactile Juice
    if (triggeredSupernova) {
      SFX.explosion()
      this.spawnShockwave(avgX, avgY, 0xff9e1b, 68 + this.mods.ricochetSplash * 18)
      this.shake = Math.max(this.shake, 9)
      this.spawnText(avgX, avgY - 26, 'SUPERNOVA!', '#ffbe2e', 15, 55)
    } else {
      this.spawnShockwave(avgX, avgY, ORB_COLORS[col].hex, 34 + count * 6)
    }

    // Hit-stop (35-50ms) & micro screen-shake on 4x+ combos!
    if (this.chain >= 4) {
      this.hitStop = Math.min(52, 32 + this.chain * 4)
      this.shake = Math.max(this.shake, 11)
    } else if (this.chain >= 2 || count >= 4) {
      this.shake = Math.max(this.shake, 4.5 + this.chain * 1.5)
    }

    // Score & Credits Calculation
    let mult = this.chain
    if (meta.bounced) mult *= (1.5 + (this.mods.bankScoreMult - 1))
    if (inHorizonZone) mult *= this.mods.horizonScoreMult
    if (this.mods.harvestScale > 0) mult *= (1 + this.mods.totalPerkStacks * this.mods.harvestScale)

    const pts = Math.round(totalCleared * 80 * mult * this.mutatorMult)
    const label = meta.bounced
      ? `BANK +${pts.toLocaleString()}`
      : inHorizonZone && this.mods.horizonScoreMult > 1
        ? `OVERDRIVE +${pts.toLocaleString()}`
        : `+${pts.toLocaleString()}`
    this.awardScore(pts, avgX, avgY, this.chain >= 2 || meta.bounced, label)

    const creditGain = Math.round((totalCleared * 3 + this.chain * 8 + (meta.bounced ? 10 : 0)) * this.mods.creditMult)
    this.credits += creditGain

    // Push the front segment back slightly on every match (stronger with Gravity Reverse)
    const pushIdx = Math.min(s - 1, this.orbs.length - 1)
    if (pushIdx >= 0) {
      this.applyChainPushback(pushIdx, (2.4 + count * 0.45) * this.mods.snapBackMult)
    }

    // ── PERK TRIGGERS ──
    // Chrono Stasis (4+ match slows gravity)
    if (count >= 4 && this.mods.stasisDuration > 0) {
      this.stasisTimer = Math.max(this.stasisTimer, this.mods.stasisDuration)
      this.spawnText(avgX, avgY + 18, 'CHRONO STASIS', '#00e5ff', 12, 50)
    }

    // Orbital Nova (5+ match freezes & knocks back chain)
    if (count >= 5 && this.mods.novaFreeze > 0) {
      this.freezeTimer = Math.max(this.freezeTimer, this.mods.novaFreeze)
      this.applyChainPushback(this.orbs.length - 1, 6.5)
      this.spawnShockwave(avgX, avgY, 0x00e5ff, 120)
      this.spawnText(avgX, avgY - 40, 'ORBITAL NOVA!', '#74f3ff', 16, 60)
    }

    // Harmonic Cascade (3x+ combo fires homing plasma bolts at lead orb!)
    if (this.chain >= 3 && this.mods.cascadeBolts > 0 && this.orbs.length > 0) {
      for (let k = 0; k < this.mods.cascadeBolts; k++) {
        this.spawnHomingBolt(avgX, avgY, col, true)
      }
      this.applyChainPushback(this.orbs.length - 1, 5.5 * this.mods.snapBackMult)
      this.spawnText(avgX, avgY - 42, 'HARMONIC CASCADE!', '#e040fb', 15, 58)
    }

    // Arc Singularity (banked match arcs lightning to additional same-color orbs)
    if (meta.bounced && this.mods.arcTargets > 0 && this.orbs.length > 0) {
      this.triggerArcLightning(avgX, avgY, col, this.mods.arcTargets)
    }

    // Quantum Echo (chance to echo and zap another matching orb or Dark Matter)
    if (this.mods.echoChance > 0 && this.orbs.length > 0 && this.rng() < this.mods.echoChance) {
      const targetIdx = this.orbs.findIndex(o => o.dark || (o.col === col && o.armor === 0))
      if (targetIdx !== -1) {
        const tp = this.arcPath.pointAt(this.orbs[targetIdx].dist)
        this.lightningArcs.push({ x1: avgX, y1: avgY, x2: tp.x, y2: tp.y, col: ORB_COLORS[col].hex, life: 18, ml: 18 })
        this.destroyOrbsByIndices([targetIdx], tp.x, tp.y, 'ECHO!', '#c44dff')
      }
    }

    return true
  }

  triggerArcLightning(fromX, fromY, col, maxHits) {
    const victims = []
    for (let i = 0; i < this.orbs.length && victims.length < maxHits; i++) {
      if (this.orbs[i].col === col && this.orbs[i].armor === 0 && !this.orbs[i].dark) {
        victims.push(i)
      }
    }
    if (victims.length === 0) return
    let px = fromX, py = fromY
    for (const idx of victims) {
      const p = this.arcPath.pointAt(this.orbs[idx].dist)
      this.lightningArcs.push({ x1: px, y1: py, x2: p.x, y2: p.y, col: 0x00e5ff, life: 22, ml: 22 })
      px = p.x; py = p.y
    }
    this.destroyOrbsByIndices(victims, px, py, 'ARC LIGHTNING!', '#00e5ff')
  }

  triggerExplosion(cx, cy, radius, colorHex, label) {
    SFX.explosion()
    this.spawnShockwave(cx, cy, colorHex, radius)
    this.shake = Math.max(this.shake, 7)
    const victims = []
    for (let i = 0; i < this.orbs.length; i++) {
      const p = this.arcPath.pointAt(this.orbs[i].dist)
      if (Math.hypot(p.x - cx, p.y - cy) <= radius) {
        this.orbs[i].armor = 0
        victims.push(i)
      }
    }
    if (victims.length > 0) {
      this.destroyOrbsByIndices(victims, cx, cy, label, '#ffbe2e')
    }
  }

  purgeAdjacentDarkMatter(idx) {
    const victims = []
    if (idx > 0 && this.orbs[idx - 1]?.dark) victims.push(idx - 1)
    if (idx < this.orbs.length - 1 && this.orbs[idx + 1]?.dark) victims.push(idx + 1)
    if (victims.length > 0) {
      const p = this.arcPath.pointAt(this.orbs[idx].dist)
      this.destroyOrbsByIndices(victims, p.x, p.y, 'PURGED!', '#e040fb')
    }
  }

  destroyOrbsByIndices(indices, fx, fy, label, colorCss) {
    const uniq = [...new Set(indices)].filter(i => i >= 0 && i < this.orbs.length).sort((a, b) => b - a)
    if (uniq.length === 0) return
    for (const i of uniq) {
      const o = this.orbs[i]
      const p = this.arcPath.pointAt(o.dist)
      this.spawnSparks(p.x, p.y, o.dark ? 0xc44dff : ORB_COLORS[o.col].hex, 12)
      this.orbs.splice(i, 1)
    }
    const pts = uniq.length * 110
    this.score += pts
    if (label) this.spawnText(fx, fy - 18, label, colorCss || '#00e5ff', 13, 46)
  }

  triggerAntimatterFailsafe() {
    this.failsafeLeft--
    SFX.explosion()
    this.hitStop = 55
    this.shake = 16
    const count = Math.min(4, this.orbs.length)
    const leadPos = this.arcPath.pointAt(this.orbs[0].dist)
    this.spawnShockwave(leadPos.x, leadPos.y, 0xffbe2e, 140)
    const victims = Array.from({ length: count }, (_, i) => i)
    this.destroyOrbsByIndices(victims, leadPos.x, leadPos.y, 'ANTIMATTER FAILSAFE!', '#ffbe2e')
    if (this.orbs.length > 0) {
      this.applyChainPushback(this.orbs.length - 1, 14)
    }
  }

  updateHomingBolts(dt) {
    const dead = []
    for (let i = 0; i < this.homingBolts.length; i++) {
      const h = this.homingBolts[i]
      h.life -= dt
      if (h.life <= 0 || this.orbs.length === 0) {
        dead.push(i)
        continue
      }

      // Target lead orb or matching color orb
      let tIdx = 0
      if (!h.targetLead) {
        const matchIdx = this.orbs.findIndex(o => o.col === h.col && !o.dark && o.armor === 0)
        tIdx = matchIdx !== -1 ? matchIdx : 0
      }
      const targetPos = this.arcPath.pointAt(this.orbs[tIdx].dist)
      const dx = targetPos.x - h.x
      const dy = targetPos.y - h.y
      const dist = Math.hypot(dx, dy) || 1
      const desiredVx = (dx / dist) * 14
      const desiredVy = (dy / dist) * 14
      h.vx += (desiredVx - h.vx) * 0.2 * dt
      h.vy += (desiredVy - h.vy) * 0.2 * dt
      h.x += h.vx * dt
      h.y += h.vy * dt
      h.trail.push({ x: h.x, y: h.y })
      if (h.trail.length > 10) h.trail.shift()

      if (dist < BR * 1.5) {
        const o = this.orbs[tIdx]
        if (o.armor > 0) {
          o.armor = 0
          SFX.armorHit(true)
        }
        this.destroyOrbsByIndices([tIdx], targetPos.x, targetPos.y, 'PLASMA HIT!', '#e040fb')
        this.spawnShockwave(targetPos.x, targetPos.y, 0xe040fb, 46)
        this.applyChainPushback(Math.min(tIdx, this.orbs.length - 1), 4.2)
        dead.push(i)
      }
    }
    for (let i = dead.length - 1; i >= 0; i--) {
      this.homingBolts.splice(dead[i], 1)
    }
  }

  awardScore(pts, x, y, big = false, label = null) {
    this.score += pts
    this.spawnText(x, y - 8, label || `+${pts.toLocaleString()}`, big ? '#ffbe2e' : '#ffffff', big ? 15 : 12, 46)
  }

  onWaveComplete() {
    this.waveCleared = true
    if (this.bounty && this.bounty.id === 'clean_wave' && !this.bounty.failed && !this.bounty.completed) {
      this.advanceBounty('clean_wave', 1)
    }
    const waveBonus = Math.round((500 + this.wave * 250) * this.mods.creditMult * this.mutatorMult)
    this.score += waveBonus
    this.credits += Math.round((45 + this.wave * 12) * this.mods.creditMult)
    if (this.waveConfig.isBoss) this.bossesDefeated++

    if (!this.endless && this.wave >= this.totalWaves) {
      this.runWon = true
      SFX.win()
    } else {
      SFX.waveClear()
    }
  }

  computeStardustEarned() {
    const waveFactor = (this.wave - (this.waveCleared ? 0 : 1)) * 18
    const bossFactor = this.bossesDefeated * 45
    const scoreFactor = Math.floor(this.score / 750)
    const bountyFactor = this.bountiesCompleted * 12
    const winBonus = this.runWon ? 80 : 0
    return Math.max(15, Math.round((waveFactor + bossFactor + scoreFactor + bountyFactor + winBonus) * this.mods.stardustMult * this.mutatorMult))
  }

  spawnSparks(x, y, col, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5
      const spd = 2.2 + Math.random() * 5.2
      this.sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        col,
        life: 24 + Math.random() * 20,
        ml: 44,
        sz: 1.8 + Math.random() * 3.4,
      })
    }
  }

  spawnShockwave(x, y, col, maxR = 48) {
    this.shockwaves.push({ x, y, col, r: 8, maxR, life: 22, ml: 22 })
  }

  spawnText(x, y, text, color = '#ffffff', size = 14, life = 50) {
    this.floatingTexts.push({ x, y, text, color, size, life, ml: life })
  }

  updateParticles(dt) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i]
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vx *= Math.pow(0.94, dt)
      s.vy *= Math.pow(0.94, dt)
      s.life -= dt
      if (s.life <= 0) this.sparks.splice(i, 1)
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const w = this.shockwaves[i]
      w.life -= dt
      const t = 1 - Math.max(0, w.life / w.ml)
      w.r = 8 + (w.maxR - 8) * (1 - Math.pow(1 - t, 3))
      if (w.life <= 0) this.shockwaves.splice(i, 1)
    }

    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life -= dt
      if (this.lightningArcs[i].life <= 0) this.lightningArcs.splice(i, 1)
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i]
      ft.y -= 0.75 * dt
      ft.life -= dt
      if (ft.life <= 0) this.floatingTexts.splice(i, 1)
    }
  }
}
