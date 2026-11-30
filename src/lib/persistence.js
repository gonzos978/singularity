import { platform } from './platform.js'
import { getTodayDateKey } from './rng.js'

const SK = {
  meta:         'singularity_meta_v1',
  runs:         'singularity_runs_v1',
  daily:        'singularity_daily_v1',
  achievements: 'singularity_achv_v1',
  stats:        'singularity_stats_v1',
}

function loadJSON(key, def) {
  try {
    const v = platform.getStorage().getItem(key)
    return v ? JSON.parse(v) : def
  } catch (error) {
    platform.reportStorageError(error)
    return def
  }
}

function saveJSON(key, val) {
  try { platform.getStorage().setItem(key, JSON.stringify(val)) } catch (error) { platform.reportStorageError(error) }
}

// ── Meta-progression (Stardust, Ships, Unlockable Perks) ──
const DEFAULT_META = {
  stardust: 0,
  unlockedShips: ['vanguard'],
  selectedShip: 'vanguard',
  unlockedPerks: [],
  completedTrials: [],
  autoOrbit: true,
}

export function loadMeta() {
  const m = loadJSON(SK.meta, DEFAULT_META)
  return {
    stardust: m.stardust ?? 0,
    unlockedShips: Array.isArray(m.unlockedShips) && m.unlockedShips.length ? m.unlockedShips : ['vanguard'],
    selectedShip: m.selectedShip || 'vanguard',
    unlockedPerks: Array.isArray(m.unlockedPerks) ? m.unlockedPerks : [],
    completedTrials: Array.isArray(m.completedTrials) ? m.completedTrials : [],
    autoOrbit: m.autoOrbit !== undefined ? !!m.autoOrbit : true,
  }
}

export function saveAutoOrbitPref(enabled) {
  const m = loadMeta()
  m.autoOrbit = !!enabled
  return saveMeta(m)
}

export function completeTrial(trialId, bounty) {
  const m = loadMeta()
  if (m.completedTrials.includes(trialId)) return { firstTime: false, meta: m }
  m.completedTrials = [...m.completedTrials, trialId]
  m.stardust = (m.stardust || 0) + bounty
  return { firstTime: true, meta: saveMeta(m) }
}

export function saveMeta(next) {
  saveJSON(SK.meta, next)
  return next
}

export function addStardust(amount) {
  const m = loadMeta()
  m.stardust = Math.max(0, (m.stardust || 0) + Math.round(amount))
  return saveMeta(m)
}

export function unlockShip(shipId, cost) {
  const m = loadMeta()
  if (m.unlockedShips.includes(shipId)) return { ok: true, meta: m }
  if (m.stardust < cost) return { ok: false, meta: m }
  m.stardust -= cost
  m.unlockedShips = [...m.unlockedShips, shipId]
  m.selectedShip = shipId
  return { ok: true, meta: saveMeta(m) }
}

export function selectShip(shipId) {
  const m = loadMeta()
  if (!m.unlockedShips.includes(shipId)) return m
  m.selectedShip = shipId
  return saveMeta(m)
}

export function unlockMetaPerk(perkId, cost) {
  const m = loadMeta()
  if (m.unlockedPerks.includes(perkId)) return { ok: true, meta: m }
  if (m.stardust < cost) return { ok: false, meta: m }
  m.stardust -= cost
  m.unlockedPerks = [...m.unlockedPerks, perkId]
  return { ok: true, meta: saveMeta(m) }
}

// ── High Scores & Run History ─────────────────────────────
export function loadRuns() {
  return loadJSON(SK.runs, [])
}

export function recordRun(entry) {
  const runs = loadRuns()
  const prevBest = runs.length ? runs[0].score : 0
  const next = [entry, ...runs]
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)
  saveJSON(SK.runs, next)
  return entry.score > prevBest
}

// ── Daily Singularity Leaderboard ─────────────────────────
export function loadDailyScores(dateKey = getTodayDateKey()) {
  const all = loadJSON(SK.daily, {})
  return all[dateKey] || []
}

export function recordDailyScore(entry, dateKey = getTodayDateKey()) {
  const all = loadJSON(SK.daily, {})
  const list = all[dateKey] || []
  const prevBest = list.length ? list[0].score : 0
  const next = [entry, ...list]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
  all[dateKey] = next
  saveJSON(SK.daily, all)
  return entry.score > prevBest
}

// ── Lifetime Stats ────────────────────────────────────────
export function loadStats() {
  return loadJSON(SK.stats, {
    runsPlayed: 0,
    sectorsCleared: 0,
    totalShots: 0,
    totalRicochets: 0,
    bossesDefeated: 0,
    maxCombo: 0,
    highestWave: 0,
    timePlayed: 0,
  })
}

export function saveStats(delta) {
  const s = loadStats()
  for (const k in delta) {
    if (k === 'maxCombo' || k === 'highestWave') {
      s[k] = Math.max(s[k] || 0, delta[k] || 0)
    } else {
      s[k] = (s[k] || 0) + (delta[k] || 0)
    }
  }
  saveJSON(SK.stats, s)
  return s
}

// ── Achievements ──────────────────────────────────────────
export function loadAchievements() {
  return new Set(loadJSON(SK.achievements, []))
}

export function grantAchievement(id) {
  const a = loadAchievements()
  if (a.has(id)) return false
  a.add(id)
  saveJSON(SK.achievements, [...a])
  return true
}
