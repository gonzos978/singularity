import { platform } from '../lib/platform.js'
import { useState } from 'react'
import { TRACKS } from '../lib/tracks.js'
import { SHIP_BY_ID } from '../lib/ships.js'
import { MUTATORS, computeMutatorMultiplier } from '../lib/challenges.js'
import { getDailyConfig } from '../lib/rng.js'
import { loadDailyScores } from '../lib/persistence.js'
import NeonButton from '../components/NeonButton.jsx'
import SpriteButton from '../components/SpriteButton.jsx'

function TrackPreviewSVG({ track }) {
  const pts = track.path
  const d = pts
    .filter((_, i) => i % 4 === 0 || i === pts.length - 1)
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${(p[0] / 1120) * 156} ${(p[1] / 630) * 76}`)
    .join(' ')

  return (
    <svg width="156" height="76" viewBox="0 0 156 76" style={{ display: 'block', margin: '0 auto' }}>
      <ellipse cx="78" cy="38" rx="66" ry="33" fill="none" stroke="rgba(0,229,255,0.28)" strokeWidth="1" strokeDasharray="3 3" />
      <path d={d} fill="none" stroke={track.accent} strokeWidth="1.9" strokeOpacity="0.9" />
      <circle cx="78" cy="38" r="8" fill="#02040a" stroke="#ff9e1b" strokeWidth="1.8" />
      {track.bumpers.map((b, i) => {
        if (b.type === 'plasma_wall') {
          return (
            <line
              key={i}
              x1={(b.x1 / 1120) * 156} y1={(b.y1 / 630) * 76}
              x2={(b.x2 / 1120) * 156} y2={(b.y2 / 630) * 76}
              stroke="#00e5ff" strokeWidth="2" strokeLinecap="round"
            />
          )
        }
        return (
          <circle
            key={i}
            cx={(b.x / 1120) * 156}
            cy={(b.y / 630) * 76}
            r={b.type === 'amplifier' ? 3 : 2.8}
            fill={b.type === 'amplifier' ? '#ff2ef5' : (b.driftSpd ? '#ffbe2e' : '#8e9ab5')}
          />
        )
      })}
    </svg>
  )
}

export default function MenuScreen({
  layout,
  meta,
  mutators,
  onToggleOrientation,
  onStartRun,
  onStartDaily,
  onChallenges,
  onHangar,
  onHighScores,
  onAchievements,
}) {
  const isPortrait = !!layout?.isPortrait
  const [selectedTrack, setSelectedTrack] = useState(0)
  const ship = SHIP_BY_ID[meta.selectedShip] || SHIP_BY_ID.vanguard
  const daily = getDailyConfig()
  const dailyScores = loadDailyScores(daily.dateKey)
  const dailyBest = dailyScores.length ? dailyScores[0].score : null
  const activeMutCount = MUTATORS.filter(m => mutators?.[m.id]).length
  const mutMult = computeMutatorMultiplier(mutators)

  return (
    <div className="touch-screen menu-screen" style={{
      position: 'absolute', inset: 0,
      backgroundImage: `radial-gradient(ellipse at 50% 42%, rgba(8, 14, 34, 0.42) 0%, rgba(4, 8, 22, 0.72) 68%, rgba(2, 4, 12, 0.88) 100%), url('./assets/background/background.png')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      display: 'flex', flexDirection: 'column',
      padding: '14px 30px 12px',
      overflow: 'hidden',
    }}>
      {/* Subtle decorative black hole artwork behind title */}
      <img
        src="./assets/ships/black_hole.png"
        alt=""
        draggable={false}
        style={{
          position: 'absolute', top: -105, left: '50%', transform: 'translateX(-50%)',
          width: 340, height: 340, objectFit: 'contain',
          opacity: 0.22, pointerEvents: 'none', filter: 'blur(1px)',
        }}
      />

      {/* ── TOP NAV BAR ── */}
      <div className="menu-nav" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        zIndex: 2, marginBottom: 4, flexShrink: 0,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '5px 14px', borderRadius: 8,
          background: 'rgba(8, 16, 36, 0.84)',
          border: '1px solid rgba(255, 190, 46, 0.45)',
        }}>
          <span style={{ fontSize: 14, color: '#ffbe2e' }}>✦</span>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 7.5, letterSpacing: 2, color: '#a89668' }}>
              STARDUST
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 800, color: '#ffbe2e', lineHeight: 1 }}>
              {meta.stardust.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="menu-nav-buttons" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <NeonButton
            small
            variant="ghost"
            onClick={onToggleOrientation}
            title="Switch Full HD Landscape (1920×1080) / Portrait (1080×1920)"
          >
            {isPortrait ? '🖥️ 16:9' : '📱 9:16'}
          </NeonButton>
          <NeonButton small variant={activeMutCount > 0 ? 'green' : 'gold'} onClick={onChallenges}>
            ⚡ {isPortrait ? 'TRIALS' : 'CHALLENGES'} {activeMutCount > 0 ? `(${mutMult}x)` : ''}
          </NeonButton>
          <NeonButton small title="Hangar" variant="gold" onClick={onHangar}>🚀 {isPortrait ? '' : 'HANGAR'}</NeonButton>
          <NeonButton small title="Scores" variant="cyan" onClick={onHighScores}>🏆 {isPortrait ? '' : 'SCORES'}</NeonButton>
          <NeonButton small title="Achievements" variant="magenta" onClick={onAchievements}>🎖 {isPortrait ? '' : 'ACHV'}</NeonButton>
        </div>
      </div>

      {/* ── HERO TITLE ── */}
      <div style={{ textAlign: 'center', zIndex: 2, marginBottom: isPortrait ? 12 : 10, flexShrink: 0 }}>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: isPortrait ? 38 : 42, fontWeight: 900,
          letterSpacing: isPortrait ? 6 : 9, lineHeight: 1.0,
          background: 'linear-gradient(180deg, #ffffff 10%, #74f3ff 65%, #9b5cff 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 0 24px rgba(0, 229, 255, 0.42))',
        }}>
          SINGULARITY
        </div>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: isPortrait ? 8.5 : 9, letterSpacing: isPortrait ? 2.5 : 4.5,
          color: '#7eb2d8', marginTop: 3,
        }}>
          {isPortrait
            ? `FULL HD ${layout.hdW}×${layout.hdH} · 6 SECTORS · QUANTUM PERKS`
            : `6 SECTORS · CHALLENGE TRIALS · WAVE BOUNTIES · FULL HD ${layout.hdW}×${layout.hdH}`}
        </div>
      </div>

      {/* ── 6 SECTOR TRACK SELECTORS (Scrollable Grid: 3-col Landscape / 2-col Portrait) ── */}
      <div style={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        overflowX: 'hidden',
        touchAction: 'pan-y',
        padding: '4px 6px 4px 2px',
        marginBottom: 10,
        zIndex: 2,
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: isPortrait ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))',
          gap: 11,
          alignContent: 'start',
        }}>
          {TRACKS.map((tr, i) => {
            const active = selectedTrack === i
            return (
              <div
                key={tr.id}
                onClick={() => setSelectedTrack(i)}
                style={{
                  minWidth: 0,
                  cursor: 'pointer',
                  background: active
                    ? 'linear-gradient(180deg, rgba(14, 30, 62, 0.94), rgba(6, 14, 30, 0.96))'
                    : 'rgba(8, 16, 34, 0.78)',
                  border: `1.8px solid ${active ? tr.accent : 'rgba(120, 175, 225, 0.2)'}`,
                  borderRadius: 11,
                  padding: '9px 13px',
                  boxShadow: active ? `0 0 22px ${tr.accent}44, inset 0 0 14px ${tr.accent}1a` : 'none',
                  transform: active ? 'translateY(-2px)' : 'none',
                  transition: 'all 0.16s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <div style={{
                    fontFamily: 'var(--font-display)', fontSize: 12.5, fontWeight: 800,
                    color: active ? tr.accent : '#d6ebff', letterSpacing: 1.1,
                  }}>
                    0{i + 1} · {tr.name}
                  </div>
                  <span style={{
                    fontSize: 9, letterSpacing: 1,
                    color: '#ffbe2e',
                  }}>
                    {'★'.repeat(tr.difficulty)}
                  </span>
                </div>

                <div style={{
                  background: 'rgba(2, 6, 16, 0.68)',
                  borderRadius: 7, padding: '4px 0', marginBottom: 6,
                  border: '1px solid rgba(255,255,255,0.06)',
                }}>
                  <TrackPreviewSVG track={tr} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <div style={{ flex: 1, minWidth: 0, fontSize: 10, color: '#9ec4e4', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {tr.desc}
                  </div>
                  <span style={{
                    fontFamily: 'var(--font-display)', fontSize: 7.5, letterSpacing: 1,
                    padding: '2px 6px', borderRadius: 4, flexShrink: 0,
                    background: `${tr.accent}22`, color: tr.accent,
                  }}>
                    {tr.hazard}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── EQUIPPED CANNON + LAUNCH CONTROLS ── */}
      <div style={{
        zIndex: 2, display: 'flex',
        flexDirection: isPortrait ? 'column' : 'row',
        alignItems: isPortrait ? 'stretch' : 'center',
        justifyContent: 'space-between',
        gap: isPortrait ? 10 : 14, padding: '10px 16px', borderRadius: 12,
        background: 'rgba(6, 14, 30, 0.88)',
        border: '1px solid rgba(0, 229, 255, 0.28)',
        marginBottom: 8, flexShrink: 0,
      }}>
        {/* Equipped Ship summary */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 64, height: 42, borderRadius: 9,
            background: `${ship.accent}18`,
            border: `1.5px solid ${ship.accent}88`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 5,
          }}>
            <img
              src={ship.sprite}
              alt={ship.name}
              draggable={false}
              style={{
                width: '100%', height: '100%', objectFit: 'contain',
                filter: ship.id === 'laser_spectre' ? 'hue-rotate(-38deg) saturate(1.25)' : 'none',
              }}
            />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 7.5, letterSpacing: 2, color: '#7098bc' }}>
              EQUIPPED CANNON {activeMutCount > 0 && <span style={{ color: '#32ff8a' }}>· {activeMutCount} MUTATOR{activeMutCount > 1 ? 'S' : ''} ({mutMult}x)</span>}
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 13.5, fontWeight: 800, color: ship.accent }}>
              {ship.name}
            </div>
            <div style={{ fontSize: 10.5, color: '#9ec4e4' }}>{ship.perksText}</div>
          </div>
        </div>

        {/* Launch Buttons */}
        <div className="menu-launch-buttons" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <NeonButton
            variant="gold"
            onClick={() => onStartDaily(daily)}
            style={{ padding: '10px 16px', fontSize: 11 }}
          >
            ★ DAILY SINGULARITY
            {dailyBest !== null && (
              <span style={{ fontSize: 9, opacity: 0.85 }}>({dailyBest.toLocaleString()})</span>
            )}
          </NeonButton>

          <SpriteButton
            src="./assets/buttons/btn_start.png"
            alt="Start Sector Run"
            height={42}
            glow="rgba(0, 229, 255, 0.65)"
            onClick={() => onStartRun(selectedTrack)}
          />
        </div>
      </div>

      {/* ── FOOTER CONTROLS BAR ── */}
      <div style={{
        zIndex: 2, textAlign: 'center', flexShrink: 0,
        fontFamily: 'var(--font-display)', fontSize: 8.5, letterSpacing: 2,
        color: '#5a82a8',
      }}>
        {platform.isTouchDevice ? 'TAP TO AIM & FIRE · SWAP TO CHANGE COLOR · FLIP TO REVERSE ORBIT · AUTO / MANUAL ORBIT' : 'AIM: MOUSE / TOUCH · SMART AUTO-ORBIT (AUTO-BRAKES ON BUMPERS · R / RIGHT-CLICK TO FLIP · O FOR MANUAL) · SWAP: SPACE'}
      </div>
    </div>
  )
}
