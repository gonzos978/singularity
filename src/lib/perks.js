// Modular data-driven roguelite perk definitions
// Categories: Offense, Control, Combo, Risk/Reward

export const PERK_CATEGORIES = {
  Offense:       { color: '#e040fb', glow: 'rgba(224,64,251,0.45)',  badge: '#f08cff' },
  Control:       { color: '#00e5ff', glow: 'rgba(0,229,255,0.45)',   badge: '#74f3ff' },
  Combo:         { color: '#c44dff', glow: 'rgba(196,77,255,0.45)',  badge: '#e09eff' },
  'Risk/Reward': { color: '#ffbe2e', glow: 'rgba(255,190,46,0.52)',  badge: '#ffd978' },
}

export const PERKS = [
  // ── 12 STARTER PERKS ──────────────────────────────────────
  {
    id: 'supernova_ricochet',
    name: 'Supernova Ricochet',
    category: 'Offense',
    icon: 'ricochet',
    starter: true,
    maxStacks: 3,
    desc: 'Orbs that bounce off bumpers before matching explode on impact, destroying adjacent orbs.',
    highlight: '+1 splash orb & blast radius per stack',
    apply(mods, stacks) {
      mods.ricochetSplash += stacks
      mods.ricochetBlastRadius += 58 + (stacks - 1) * 26
    },
  },
  {
    id: 'gravity_reverse',
    name: 'Gravity Reverse',
    category: 'Control',
    icon: 'gravity',
    starter: true,
    maxStacks: 3,
    desc: 'Gap-closing chain reactions trigger a violent magnetic snap-back, pushing the chain far away from the black hole.',
    highlight: '2x snap-back pushback (+100% per stack)',
    apply(mods, stacks) {
      mods.snapBackMult += stacks * 1.0
    },
  },
  {
    id: 'harmonic_cascade',
    name: 'Harmonic Cascade',
    category: 'Combo',
    icon: 'cascade',
    starter: true,
    maxStacks: 3,
    desc: 'Every 3x+ chain combo automatically fires a homing plasma bolt at the lead orb and pushes the chain back.',
    highlight: '+1 homing bolt & 2x cascade impulse',
    apply(mods, stacks) {
      mods.cascadeBolts += stacks
    },
  },
  {
    id: 'event_horizon',
    name: 'Event Horizon Overdrive',
    category: 'Risk/Reward',
    icon: 'horizon',
    starter: true,
    maxStacks: 3,
    desc: 'Clearing orbs within the inner 25% of the track grants massive score and hyper-charges your cannon.',
    highlight: '3x danger-zone score & +35% shot speed',
    apply(mods, stacks) {
      mods.horizonScoreMult += 2.0 + (stacks - 1) * 1.0
      mods.horizonFireBoost += 0.35 * stacks
    },
  },
  {
    id: 'plasma_pierce',
    name: 'Armor Shatter',
    category: 'Offense',
    icon: 'shatter',
    starter: true,
    maxStacks: 2,
    desc: 'Banked shots crack Armored Core orbs in a single hit and release a shockwave that clears Dark Matter.',
    highlight: '1-hit armor break + Dark Matter purge',
    apply(mods, stacks) {
      mods.armorPierce += stacks
      mods.bankPurgeDark = true
    },
  },
  {
    id: 'chrono_stasis',
    name: 'Chrono Stasis',
    category: 'Control',
    icon: 'stasis',
    starter: true,
    maxStacks: 3,
    desc: 'Matching 4 or more orbs warps spacetime, slowing black hole gravitational pull for 3.5 seconds.',
    highlight: '-45% gravity speed for 3.5s',
    apply(mods, stacks) {
      mods.stasisDuration += 2.5 + stacks * 1.2
      mods.stasisSlow = Math.max(0.28, mods.stasisSlow - 0.16 * stacks)
    },
  },
  {
    id: 'singularity_siphon',
    name: 'Singularity Siphon',
    category: 'Risk/Reward',
    icon: 'siphon',
    starter: true,
    maxStacks: 3,
    desc: 'Harvest exotic Hawking radiation from every match to earn bonus Credits and Stardust.',
    highlight: '+60% Credits & +40% Stardust',
    apply(mods, stacks) {
      mods.creditMult += 0.6 * stacks
      mods.stardustMult += 0.4 * stacks
    },
  },
  {
    id: 'quantum_echo',
    name: 'Quantum Echo',
    category: 'Combo',
    icon: 'echo',
    starter: true,
    maxStacks: 3,
    desc: 'Every match has a chance to echo a secondary pulse that destroys the nearest matching orb and clears nearby Dark Matter.',
    highlight: '35% echo pulse (+20% per stack)',
    apply(mods, stacks) {
      mods.echoChance = Math.min(0.95, mods.echoChance + 0.35 + (stacks - 1) * 0.2)
    },
  },
  {
    id: 'hyper_rail',
    name: 'Hyper-Rail Thrusters',
    category: 'Control',
    icon: 'thrusters',
    starter: true,
    maxStacks: 3,
    desc: 'Upgrades orbital ion thrusters and plasma accelerators for razor-sharp positioning.',
    highlight: '+60% orbit speed & +28% shot velocity',
    apply(mods, stacks) {
      mods.railSpeedMult += 0.6 * stacks
      mods.bulletSpeedMult += 0.28 * stacks
    },
  },
  {
    id: 'twin_resonance',
    name: 'Twin Resonance',
    category: 'Offense',
    icon: 'twin',
    starter: true,
    maxStacks: 2,
    desc: 'Every 4th shot charges twin capacitors, launching a bonus micro-orb that homes onto matching colors.',
    highlight: 'Bonus homing micro-orb every 4 shots',
    apply(mods, stacks) {
      mods.twinInterval = Math.max(2, 5 - stacks)
    },
  },
  {
    id: 'ricochet_optics',
    name: 'Quantum Optics',
    category: 'Combo',
    icon: 'optics',
    starter: true,
    maxStacks: 2,
    desc: 'Extends trajectory preview to show multi-bounce bank angles and doubles points from ricochet matches.',
    highlight: '+1 bounce preview & 2x bank score',
    apply(mods, stacks) {
      mods.previewBounces += stacks
      mods.bankScoreMult += 1.0 * stacks
    },
  },
  {
    id: 'antimatter_core',
    name: 'Antimatter Failsafe',
    category: 'Risk/Reward',
    icon: 'antimatter',
    starter: true,
    maxStacks: 2,
    desc: 'Once per wave, if the lead orb enters the lethal 15% event horizon zone, detonate an Antimatter Pulse that vaporizes 4 lead orbs.',
    highlight: '+1 emergency horizon blast / wave',
    apply(mods, stacks) {
      mods.failsafeCharges += stacks
    },
  },

  // ── 4 META-UNLOCKABLE PERKS (Stardust Hangar) ─────────────
  {
    id: 'void_lance',
    name: 'Void Lance',
    category: 'Offense',
    icon: 'lance',
    starter: false,
    cost: 90,
    maxStacks: 2,
    desc: 'Every 5th shot becomes a piercing Void Orb that matches ANY color on contact.',
    highlight: 'Wildcard rainbow orb every 5 shots',
    apply(mods, stacks) {
      mods.wildcardInterval = Math.max(3, 6 - stacks)
    },
  },
  {
    id: 'chain_lightning',
    name: 'Arc Singularity',
    category: 'Combo',
    icon: 'lightning',
    starter: false,
    cost: 110,
    maxStacks: 2,
    desc: 'Banked matches arc plasma lightning across the chain, vaporizing up to 2 additional orbs of the same color.',
    highlight: 'Arc lightning hits +2 same-color orbs',
    apply(mods, stacks) {
      mods.arcTargets += stacks * 2
    },
  },
  {
    id: 'orbital_nova',
    name: 'Orbital Nova',
    category: 'Control',
    icon: 'nova',
    starter: false,
    cost: 130,
    maxStacks: 2,
    desc: 'Clearing a 5+ orb cluster emits a radial shockwave that freezes the chain for 1.8s and knocks it backward.',
    highlight: '5+ match triggers shockwave freeze',
    apply(mods, stacks) {
      mods.novaFreeze += 1.8 * stacks
    },
  },
  {
    id: 'dark_harvest',
    name: 'Dark Harvest',
    category: 'Risk/Reward',
    icon: 'harvest',
    starter: false,
    cost: 150,
    maxStacks: 2,
    desc: 'All matches grant +35% score per active perk you hold, scaling exponentially in late waves.',
    highlight: '+35% score per owned perk stack',
    apply(mods, stacks) {
      mods.harvestScale += 0.35 * stacks
    },
  },
]

export const PERK_BY_ID = Object.fromEntries(PERKS.map(p => [p.id, p]))

export function computePerkMods(activePerks, ship) {
  const mods = {
    ricochetSplash: 0,
    ricochetBlastRadius: 0,
    snapBackMult: 1.0,
    cascadeBolts: 0,
    horizonScoreMult: 1.0,
    horizonFireBoost: 0,
    armorPierce: 0,
    bankPurgeDark: false,
    stasisDuration: 0,
    stasisSlow: 1.0,
    creditMult: 1.0,
    stardustMult: 1.0,
    echoChance: 0,
    railSpeedMult: 1.0,
    bulletSpeedMult: 1.0,
    twinInterval: 0,
    previewBounces: 1,
    bankScoreMult: 1.0,
    failsafeCharges: 0,
    wildcardInterval: 0,
    arcTargets: 0,
    novaFreeze: 0,
    harvestScale: 0,
    totalPerkStacks: 0,
  }

  // Apply ship inherent bonuses
  if (ship?.bonuses) {
    for (const [k, v] of Object.entries(ship.bonuses)) {
      if (typeof mods[k] === 'number') mods[k] += v
      else mods[k] = v
    }
  }

  // Apply drafted perk stacks
  for (const [id, count] of Object.entries(activePerks || {})) {
    const def = PERK_BY_ID[id]
    if (def && count > 0) {
      mods.totalPerkStacks += count
      def.apply(mods, count)
    }
  }

  return mods
}
