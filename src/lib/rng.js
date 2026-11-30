// Deterministic seeded PRNG (Mulberry32) for Daily Singularity & reproducible runs

export function hashString(str) {
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function createRng(seed) {
  let a = (typeof seed === 'string' ? hashString(seed) : seed) >>> 0
  if (a === 0) a = 0x6d2b79f5
  return function next() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function getTodayDateKey() {
  const d = new Date()
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getDailyConfig(dateKey = getTodayDateKey()) {
  const rng = createRng(`SINGULARITY-DAILY-${dateKey}`)
  const trackIdx = Math.floor(rng() * 6)
  const seed = hashString(`SINGULARITY-RUN-${dateKey}`)
  return { dateKey, trackIdx, seed }
}
