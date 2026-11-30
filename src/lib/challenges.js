// Challenge Mutators, Curated Trials, and In-Wave Tactical Bounties

export const MUTATORS = [
  {
    id: 'hyperGravity',
    name: 'Hyper-Gravity',
    icon: '🌀',
    accent: '#ff9e1b',
    bonusMult: 0.35,
    desc: 'Black hole gravitational pull accelerates +28% faster across every wave.',
    tag: '+35% SCORE & ✦',
  },
  {
    id: 'armoredVanguard',
    name: 'Armored Vanguard',
    icon: '🛡️',
    accent: '#00e5ff',
    bonusMult: 0.45,
    desc: 'Every wave spawns +3 extra Armored Core orbs that require ricochet bank shots to crack.',
    tag: '+45% SCORE & ✦',
  },
  {
    id: 'noSwap',
    name: 'No Swap Lock',
    icon: '🔒',
    accent: '#e040fb',
    bonusMult: 0.30,
    desc: 'Disables orb swapping—adapt your angles and bank shots to every orb loaded.',
    tag: '+30% SCORE & ✦',
  },
  {
    id: 'glassHorizon',
    name: 'Glass Horizon',
    icon: '☢️',
    accent: '#ff3b5c',
    bonusMult: 0.50,
    desc: 'Event horizon collapse triggers 14% earlier and disables Antimatter Failsafe charges.',
    tag: '+50% SCORE & ✦',
  },
  {
    id: 'endless',
    name: 'Endless Overdrive',
    icon: '∞',
    accent: '#32ff8a',
    bonusMult: 0.20,
    desc: 'Unlocks infinite waves past Wave 10 with escalating Void Titan bosses every 5 waves.',
    tag: '∞ WAVES · +20%',
  },
]

export function computeMutatorMultiplier(mutators = {}) {
  let m = 1.0
  for (const def of MUTATORS) {
    if (mutators[def.id]) m += def.bonusMult
  }
  return Number(m.toFixed(2))
}

// 4 Curated Challenge Trials with one-time Stardust Bounties!
export const TRIALS = [
  {
    id: 'trial_ricochet',
    name: 'Trial I: Ricochet Academy',
    subtitle: 'Pulsar Helix · Clear Wave 5',
    trackIdx: 2,
    targetWave: 5,
    bounty: 150,
    accent: '#00e5ff',
    mutators: { armoredVanguard: true },
    desc: 'Master bank shots off Pulsar Helix deflectors against relentless Armored Core waves.',
  },
  {
    id: 'trial_quasar_sprint',
    name: 'Trial II: Gravity Sprint',
    subtitle: 'Quasar Ribbon · Clear Wave 7',
    trackIdx: 3,
    targetWave: 7,
    bounty: 220,
    accent: '#32ff8a',
    mutators: { hyperGravity: true },
    desc: 'Outpace hyper-accelerated spirals through moving asteroid fields on Quasar Ribbon.',
  },
  {
    id: 'trial_ironclad',
    name: 'Trial III: Ironclad Gauntlet',
    subtitle: 'Nebula Gauntlet · Clear Wave 10',
    trackIdx: 4,
    targetWave: 10,
    bounty: 350,
    accent: '#ff9e1b',
    mutators: { armoredVanguard: true, noSwap: true },
    desc: 'No orb swapping. Armored cores every wave. Conquer all 10 waves of Nebula Gauntlet.',
  },
  {
    id: 'trial_nightmare',
    name: 'Trial IV: Singularity Nightmare',
    subtitle: 'Singularity Core · Clear Wave 10',
    trackIdx: 5,
    targetWave: 10,
    bounty: 550,
    accent: '#ff3b5c',
    mutators: { hyperGravity: true, armoredVanguard: true, glassHorizon: true },
    desc: 'The ultimate pilot test: triple-coil spiral, hyper-gravity, armored cores, and glass horizon.',
  },
]

export const TRIAL_BY_ID = Object.fromEntries(TRIALS.map(t => [t.id, t]))

// In-Wave Tactical Bounties (mini-challenge per wave for instant Credits + Score bonus)
export function createWaveBounty(waveNum, hasArmor) {
  const pool = [
    {
      id: 'bank_hits',
      label: `Land ${waveNum >= 5 ? 3 : 2} Bank Matches`,
      target: waveNum >= 5 ? 3 : 2,
      rewardCredits: 65,
      rewardScore: 600,
    },
    {
      id: 'combo_chain',
      label: `Trigger a ${waveNum >= 4 ? 3 : 2}x Cascade`,
      target: waveNum >= 4 ? 3 : 2,
      rewardCredits: 70,
      rewardScore: 700,
    },
    {
      id: 'big_clear',
      label: 'Clear 5+ Orbs in One Match',
      target: 5,
      rewardCredits: 75,
      rewardScore: 650,
    },
    {
      id: 'clean_wave',
      label: 'Clear Wave Under 70% Gravity',
      target: 1,
      rewardCredits: 80,
      rewardScore: 800,
      evaluateOnClear: true,
    },
  ]

  if (hasArmor) {
    pool.push({
      id: 'crack_armor',
      label: 'Crack 2 Armored Cores',
      target: 2,
      rewardCredits: 85,
      rewardScore: 850,
    })
  }

  const pick = pool[(waveNum - 1) % pool.length]
  return {
    ...pick,
    progress: 0,
    completed: false,
    failed: false,
  }
}
