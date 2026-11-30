import { MUTATORS, TRIALS, computeMutatorMultiplier } from '../lib/challenges.js'
import { TRACKS } from '../lib/tracks.js'
import NeonButton from '../components/NeonButton.jsx'
import SFX from '../lib/sfx.js'

export default function ChallengesScreen({
  layout,
  meta,
  mutators,
  onToggleMutator,
  onLaunchTrial,
  onBack,
}) {
  const isPortrait = !!layout?.isPortrait
  const mult = computeMutatorMultiplier(mutators)
  const completed = meta.completedTrials || []

  return (
    <div style={{
      position: 'absolute', inset: 0,
      backgroundImage: `radial-gradient(ellipse at 50% 25%, rgba(18, 22, 56, 0.72) 0%, rgba(5, 10, 26, 0.9) 62%, rgba(2, 4, 10, 0.97) 100%), url('./assets/background/background.png')`,
      backgroundSize: 'cover',
      display: 'flex', flexDirection: 'column',
      padding: '18px 30px',
    }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <NeonButton small variant="ghost" onClick={onBack}>⬅ COMMAND DECK</NeonButton>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 900,
            letterSpacing: 4, color: '#ff9e1b',
            textShadow: '0 0 24px rgba(255,158,27,0.45)',
          }}>
            CHALLENGES & MUTATORS
          </div>
          <div style={{ fontSize: 11, color: '#8ab4d8', letterSpacing: 1 }}>
            CONQUER CURATED TRIALS FOR STARDUST BOUNTIES OR STACK CUSTOM RUN MUTATORS
          </div>
        </div>
        <div style={{
          padding: '7px 14px', borderRadius: 8,
          background: 'rgba(14, 22, 46, 0.9)',
          border: '1.5px solid rgba(50, 255, 138, 0.5)',
          fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 800, color: '#32ff8a',
        }}>
          REWARDS: {mult.toFixed(2)}x
        </div>
      </div>

      {/* Section 1: 4 Curated Challenge Trials */}
      <div style={{
        fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 3,
        color: '#00e5ff', marginBottom: 8,
      }}>
        CURATED CHALLENGE TRIALS ({completed.length}/{TRIALS.length} CLEARED)
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: isPortrait ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))', gap: 12, marginBottom: 18 }}>
        {TRIALS.map(tr => {
          const done = completed.includes(tr.id)
          const track = TRACKS[tr.trackIdx]
          return (
            <div key={tr.id} style={{
              background: 'rgba(8, 16, 36, 0.88)',
              border: `1.8px solid ${done ? '#32ff8a' : tr.accent}`,
              borderRadius: 12, padding: 14,
              display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              boxShadow: `0 0 18px ${done ? 'rgba(50,255,138,0.2)' : `${tr.accent}2c`}`,
            }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{
                    fontFamily: 'var(--font-display)', fontSize: 11.5, fontWeight: 800,
                    color: done ? '#32ff8a' : tr.accent, lineHeight: 1.2,
                  }}>
                    {tr.name}
                  </span>
                </div>
                <div style={{ fontSize: 10, color: '#9ec4e4', fontFamily: 'var(--font-display)', marginBottom: 8 }}>
                  {track?.name} · Wave {tr.targetWave}
                </div>
                <div style={{ fontSize: 11, color: '#cde2f5', lineHeight: 1.38, marginBottom: 10 }}>
                  {tr.desc}
                </div>
              </div>

              <div>
                <div style={{
                  fontFamily: 'var(--font-display)', fontSize: 10, fontWeight: 800,
                  color: done ? '#32ff8a' : '#ffbe2e',
                  marginBottom: 8, letterSpacing: 1,
                }}>
                  {done ? '✓ BOUNTY CLAIMED' : `BOUNTY: +${tr.bounty} ✦`}
                </div>
                <NeonButton
                  small
                  variant={done ? 'green' : 'cyan'}
                  onClick={() => { SFX.perkPick(); onLaunchTrial(tr) }}
                  style={{ width: '100%' }}
                >
                  ▶ {done ? 'REPLAY TRIAL' : 'START TRIAL'}
                </NeonButton>
              </div>
            </div>
          )
        })}
      </div>

      {/* Section 2: Custom Run Mutators (Apply to Standard Sector Runs!) */}
      <div style={{
        fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 3,
        color: '#e040fb', marginBottom: 8,
      }}>
        CUSTOM SECTOR MUTATORS (CLICK TO TOGGLE FOR YOUR NEXT SECTOR RUN)
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: isPortrait ? 'repeat(2, minmax(0, 1fr))' : 'repeat(5, minmax(0, 1fr))', gap: 10, flex: 1, minHeight: 0, overflowY: 'auto', touchAction: 'pan-y' }}>
        {MUTATORS.map(m => {
          const active = !!mutators[m.id]
          return (
            <div
              key={m.id}
              onClick={() => { SFX.swap(); onToggleMutator(m.id) }}
              style={{
                cursor: 'pointer',
                background: active
                  ? `linear-gradient(180deg, ${m.accent}28, rgba(8, 16, 36, 0.94))`
                  : 'rgba(8, 15, 32, 0.78)',
                border: `1.8px solid ${active ? m.accent : 'rgba(130, 185, 235, 0.2)'}`,
                borderRadius: 11, padding: 12,
                display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                boxShadow: active ? `0 0 20px ${m.accent}44` : 'none',
                transition: 'all 0.16s ease',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 20 }}>{m.icon}</span>
                  <span style={{
                    fontFamily: 'var(--font-display)', fontSize: 8.5, fontWeight: 800,
                    padding: '2px 6px', borderRadius: 4,
                    background: active ? m.accent : 'rgba(255,255,255,0.08)',
                    color: active ? '#030610' : '#8ab0d0',
                  }}>
                    {active ? 'ACTIVE' : 'OFF'}
                  </span>
                </div>
                <div style={{
                  fontFamily: 'var(--font-display)', fontSize: 11.5, fontWeight: 800,
                  color: active ? m.accent : '#d8eeff', marginBottom: 5,
                }}>
                  {m.name}
                </div>
                <div style={{ fontSize: 10.5, color: '#b4d4ee', lineHeight: 1.35 }}>
                  {m.desc}
                </div>
              </div>

              <div style={{
                marginTop: 10, fontFamily: 'var(--font-display)', fontSize: 9.5, fontWeight: 700,
                color: '#32ff8a', letterSpacing: 1,
              }}>
                {m.tag}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
