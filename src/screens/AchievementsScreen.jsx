import { ACHIEVEMENTS } from '../lib/achievements.js'
import { loadAchievements } from '../lib/persistence.js'
import NeonButton from '../components/NeonButton.jsx'

export default function AchievementsScreen({ layout, onBack }) {
  const isPortrait = !!layout?.isPortrait
  const earned = loadAchievements()

  return (
    <div style={{
      position: 'absolute', inset: 0,
      background: 'radial-gradient(ellipse at 50% 20%, #15143b 0%, #060b1c 60%, #02040a 100%)',
      display: 'flex', flexDirection: 'column',
      padding: '18px 34px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <NeonButton small variant="ghost" onClick={onBack}>⬅ COMMAND DECK</NeonButton>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 900,
          letterSpacing: 4, color: '#e040fb',
        }}>
          PILOT COMMENDATIONS
        </div>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700,
          color: '#ffbe2e', letterSpacing: 2,
        }}>
          {earned.size} / {ACHIEVEMENTS.length} UNLOCKED
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: isPortrait ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))',
        gap: 12, overflowY: 'auto', flex: 1, minHeight: 0, alignContent: 'start', touchAction: 'pan-y',
      }}>
        {ACHIEVEMENTS.map(a => {
          const ok = earned.has(a.id)
          return (
            <div key={a.id} style={{
              display: 'flex', alignItems: 'center', gap: 14,
              padding: '14px 16px', borderRadius: 11,
              background: ok ? 'rgba(14, 24, 52, 0.88)' : 'rgba(6, 12, 24, 0.65)',
              border: `1.5px solid ${ok ? 'rgba(255, 190, 46, 0.55)' : 'rgba(255, 255, 255, 0.08)'}`,
              opacity: ok ? 1 : 0.48,
            }}>
              <div style={{ fontSize: 28, filter: ok ? 'none' : 'grayscale(1)' }}>{a.icon}</div>
              <div>
                <div style={{
                  fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 800,
                  color: ok ? '#ffbe2e' : '#809bb8',
                }}>
                  {a.name}
                </div>
                <div style={{ fontSize: 11, color: '#a2c4e2', marginTop: 2 }}>{a.desc}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
