import { useState, useEffect } from 'react'

export default function AchievementToast({ items, onDone }) {
  const [idx, setIdx] = useState(0)
  const [vis, setVis] = useState(true)

  useEffect(() => {
    if (idx >= items.length) { onDone(); return }
    setVis(true)
    const t1 = setTimeout(() => setVis(false), 2700)
    const t2 = setTimeout(() => setIdx(i => i + 1), 3200)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [idx, items.length, onDone])

  if (idx >= items.length) return null
  const a = items[idx]

  return (
    <div style={{
      position: 'absolute', top: 64, right: 18, zIndex: 999,
      background: 'linear-gradient(135deg, rgba(10, 22, 46, 0.96), rgba(6, 12, 28, 0.96))',
      border: '1.5px solid rgba(255, 190, 46, 0.72)',
      borderRadius: 12,
      padding: '12px 18px',
      display: 'flex', alignItems: 'center', gap: 14,
      boxShadow: '0 8px 36px rgba(255, 190, 46, 0.24), 0 2px 10px rgba(0,0,0,0.85)',
      opacity: vis ? 1 : 0,
      transform: vis ? 'translateX(0) scale(1)' : 'translateX(140px) scale(0.95)',
      transition: 'opacity 0.3s ease, transform 0.3s ease',
      maxWidth: 300, pointerEvents: 'none',
    }}>
      <div style={{ fontSize: 28, lineHeight: 1, flexShrink: 0 }}>{a.icon}</div>
      <div>
        <div style={{
          fontSize: 8, color: '#ffbe2e', letterSpacing: 2.5,
          marginBottom: 3, fontFamily: 'var(--font-display)', fontWeight: 700,
        }}>
          ACHIEVEMENT UNLOCKED
        </div>
        <div style={{
          fontSize: 13, color: '#ffffff', fontFamily: 'var(--font-display)',
          fontWeight: 700, marginBottom: 2,
        }}>
          {a.name}
        </div>
        <div style={{ fontSize: 11, color: '#8ab8df' }}>
          {a.desc}
        </div>
      </div>
    </div>
  )
}
