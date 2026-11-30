import { useState } from 'react'
import { loadRuns, loadDailyScores, loadStats } from '../lib/persistence.js'
import { getTodayDateKey } from '../lib/rng.js'
import { TRACKS } from '../lib/tracks.js'
import { SHIP_BY_ID } from '../lib/ships.js'
import NeonButton from '../components/NeonButton.jsx'

export default function HighScoresScreen({ layout, onBack }) {
  const isPortrait = !!layout?.isPortrait
  const [tab, setTab] = useState('all')
  const todayKey = getTodayDateKey()
  const runs = loadRuns()
  const daily = loadDailyScores(todayKey)
  const stats = loadStats()
  const rows = tab === 'all' ? runs : daily

  return (
    <div style={{
      position: 'absolute', inset: 0,
      background: 'radial-gradient(ellipse at 50% 20%, #101e3d 0%, #050b1b 60%, #02040a 100%)',
      display: 'flex', flexDirection: 'column',
      padding: '18px 34px',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <NeonButton small variant="ghost" onClick={onBack}>⬅ COMMAND DECK</NeonButton>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 900,
          letterSpacing: 4, color: '#00e5ff',
        }}>
          GALACTIC TELEMETRY
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <NeonButton small variant={tab === 'all' ? 'cyan' : 'ghost'} onClick={() => setTab('all')}>
            ALL-TIME
          </NeonButton>
          <NeonButton small variant={tab === 'daily' ? 'gold' : 'ghost'} onClick={() => setTab('daily')}>
            ★ DAILY ({todayKey})
          </NeonButton>
        </div>
      </div>

      {/* Career Stats Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: isPortrait ? 'repeat(3, 1fr)' : 'repeat(5, 1fr)', gap: 10, marginBottom: 16 }}>
        {[
          { label: 'RUNS LAUNCHED', val: stats.runsPlayed || 0, col: '#00e5ff' },
          { label: 'SECTORS CLEARED', val: stats.sectorsCleared || 0, col: '#32ff8a' },
          { label: 'HIGHEST WAVE', val: stats.highestWave || 0, col: '#ffbe2e' },
          { label: 'BEST CASCADE', val: `${stats.maxCombo || 0}x`, col: '#e040fb' },
          { label: 'BANK MATCHES', val: stats.totalRicochets || 0, col: '#74f3ff' },
        ].map((st, i) => (
          <div key={i} style={{
            background: 'rgba(8, 16, 36, 0.82)',
            border: '1px solid rgba(0, 229, 255, 0.2)',
            borderRadius: 9, padding: '10px 12px', textAlign: 'center',
          }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 8, letterSpacing: 1.8, color: '#6b94b8' }}>
              {st.label}
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 800, color: st.col, marginTop: 2 }}>
              {st.val}
            </div>
          </div>
        ))}
      </div>

      {/* Leaderboard List */}
      <div style={{
        flex: 1, overflowY: 'auto',
        background: 'rgba(6, 12, 26, 0.78)',
        border: '1px solid rgba(0, 229, 255, 0.22)',
        borderRadius: 12, padding: 14,
      }}>
        {rows.length === 0 ? (
          <div style={{
            height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-display)', fontSize: 13, letterSpacing: 2, color: '#587da0',
          }}>
            {tab === 'daily'
              ? `NO DAILY SINGULARITY RUNS RECORDED YET FOR ${todayKey}`
              : 'LAUNCH YOUR FIRST SECTOR RUN TO RECORD TELEMETRY'}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {rows.map((r, i) => {
              const tr = TRACKS[r.trackIdx % TRACKS.length]
              const sh = SHIP_BY_ID[r.shipId] || SHIP_BY_ID.vanguard
              return (
                <div key={i} style={{
                  display: 'grid', gridTemplateColumns: '48px 1.2fr 1fr 90px 90px 130px',
                  alignItems: 'center', padding: '10px 14px', borderRadius: 8,
                  background: i === 0 ? 'rgba(255, 190, 46, 0.1)' : 'rgba(12, 22, 46, 0.7)',
                  border: `1px solid ${i === 0 ? 'rgba(255,190,46,0.45)' : 'rgba(120,175,225,0.12)'}`,
                }}>
                  <div style={{
                    fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 900,
                    color: i === 0 ? '#ffbe2e' : i === 1 ? '#cde4fa' : i === 2 ? '#ff9e1b' : '#6c92b4',
                  }}>
                    #{i + 1}
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700, color: tr.accent }}>
                      {tr.name}
                    </div>
                    <div style={{ fontSize: 10, color: '#7ea4c6' }}>{sh.name}</div>
                  </div>
                  <div style={{ fontSize: 11, color: r.won ? '#32ff8a' : '#9cc0e0' }}>
                    {r.won ? '✓ SECTOR CLEARED' : `Wave ${r.waveReached}/10`}
                  </div>
                  <div style={{ fontSize: 11, color: '#e040fb', fontFamily: 'var(--font-display)' }}>
                    {r.maxCombo}x MAX
                  </div>
                  <div style={{ fontSize: 10, color: '#7098bc' }}>
                    {r.date || ''}
                  </div>
                  <div style={{
                    textAlign: 'right', fontFamily: 'var(--font-display)', fontSize: 17,
                    fontWeight: 900, color: '#ffffff',
                  }}>
                    {r.score.toLocaleString()}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
