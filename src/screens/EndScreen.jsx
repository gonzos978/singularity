import { useState, useEffect } from 'react'
import { PERK_BY_ID, PERK_CATEGORIES } from '../lib/perks.js'
import PerkIcon from '../components/PerkIcon.jsx'
import NeonButton from '../components/NeonButton.jsx'
import SpriteButton from '../components/SpriteButton.jsx'

export default function EndScreen({
  layout,
  result,
  onReplay,
  onHangar,
  onMenu,
}) {
  const isPortrait = !!layout?.isPortrait
  const [show, setShow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShow(true), 60)
    return () => clearTimeout(t)
  }, [])

  const {
    won, score, waveReached, totalWaves, maxCombo, bankMatches,
    stardustEarned, trialBountyEarned, trialName, mutatorMult,
    bountiesCompleted, newBest, isDaily, activePerks,
  } = result
  const accent = won ? '#00e5ff' : '#ff3b5c'
  const perkEntries = Object.entries(activePerks || {}).filter(([, c]) => c > 0)

  return (
    <div style={{
      position: 'absolute', inset: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundImage: won
        ? `radial-gradient(ellipse at 50% 38%, rgba(13, 34, 64, 0.52) 0%, rgba(5, 12, 29, 0.78) 58%, rgba(2, 4, 10, 0.92) 100%), url('/assets/background/menu_background.png'), url('/assets/background/background.png')`
        : `radial-gradient(ellipse at 50% 38%, rgba(42, 12, 27, 0.56) 0%, rgba(14, 6, 18, 0.8) 58%, rgba(3, 4, 10, 0.92) 100%), url('/assets/background/menu_background.png'), url('/assets/background/background.png')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      opacity: show ? 1 : 0,
      transition: 'opacity 0.35s ease',
    }}>
      <div style={{
        textAlign: 'center', width: isPortrait ? '92%' : 620,
        transform: show ? 'translateY(0)' : 'translateY(16px)',
        transition: 'transform 0.4s ease',
      }}>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 4,
          color: trialName ? '#32ff8a' : (isDaily ? '#ffbe2e' : '#74b8df'), marginBottom: 6,
        }}>
          {trialName
            ? `⚡ ${trialName.toUpperCase()} ⚡`
            : isDaily
              ? '★ DAILY SINGULARITY REPORT ★'
              : `SECTOR TELEMETRY REPORT${mutatorMult > 1 ? ` · ${mutatorMult}x MUTATOR` : ''}`}
        </div>

        <div style={{
          fontFamily: 'var(--font-display)', fontSize: 42, fontWeight: 900,
          color: accent, letterSpacing: 4,
          textShadow: `0 0 42px ${accent}77`,
          marginBottom: 4,
        }}>
          {won ? 'SINGULARITY CLEARED!' : 'EVENT HORIZON BREACH'}
        </div>

        <div style={{ fontSize: 13, color: '#8ab4d8', marginBottom: 20 }}>
          {won
            ? 'You mastered the gravitational spiral and shattered the Singularity Overlord.'
            : `Your orbital cannon fell at Wave ${waveReached}. Spend Stardust to upgrade your fleet!`}
        </div>

        {/* Main Score + Stardust Card */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 14,
          marginBottom: 16,
        }}>
          <div style={{
            background: 'rgba(6, 14, 30, 0.85)',
            border: `1.5px solid ${accent}66`,
            borderRadius: 12, padding: '16px 20px',
          }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 9, letterSpacing: 3, color: '#7ea8cc' }}>
              FINAL SCORE
            </div>
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 900,
              color: '#ffffff', textShadow: `0 0 22px ${accent}66`, lineHeight: 1.15,
            }}>
              {score.toLocaleString()}
            </div>
            {newBest && (
              <div style={{
                fontFamily: 'var(--font-display)', fontSize: 9, letterSpacing: 2.2,
                color: '#ffbe2e', marginTop: 4,
              }}>
                ★ NEW PERSONAL RECORD ★
              </div>
            )}
          </div>

          <div style={{
            background: 'rgba(18, 16, 36, 0.85)',
            border: '1.5px solid rgba(255, 190, 46, 0.55)',
            borderRadius: 12, padding: '16px 20px',
            display: 'flex', flexDirection: 'column', justifyContent: 'center',
          }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 9, letterSpacing: 2.5, color: '#ffd978' }}>
              STARDUST HARVESTED
            </div>
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 900,
              color: '#ffbe2e', textShadow: '0 0 20px rgba(255,190,46,0.6)',
            }}>
              +{stardustEarned + (trialBountyEarned || 0)} ✦
            </div>
            {trialBountyEarned > 0 && (
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 9, color: '#32ff8a', marginTop: 3 }}>
                INCLUDES +{trialBountyEarned} ✦ TRIAL BOUNTY!
              </div>
            )}
          </div>
        </div>

        {/* Stat pills */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10,
          marginBottom: 16,
        }}>
          {[
            { label: 'WAVE REACHED', val: `${waveReached} / ${totalWaves === Infinity ? '∞' : (totalWaves || 10)}`, col: '#00e5ff' },
            { label: 'MAX CASCADE', val: `${maxCombo}x`, col: '#e040fb' },
            { label: 'BANK MATCHES', val: bankMatches, col: '#32ff8a' },
            { label: 'BOUNTIES', val: bountiesCompleted || 0, col: '#ffbe2e' },
          ].map((s, i) => (
            <div key={i} style={{
              background: 'rgba(8, 16, 34, 0.72)',
              border: '1px solid rgba(0, 229, 255, 0.2)',
              borderRadius: 8, padding: '10px 12px',
            }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 8, letterSpacing: 2, color: '#6b94b8' }}>
                {s.label}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 800, color: s.col, marginTop: 2 }}>
                {s.val}
              </div>
            </div>
          ))}
        </div>

        {/* Perks collected in run */}
        {perkEntries.length > 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            flexWrap: 'wrap', marginBottom: 20,
          }}>
            {perkEntries.map(([id, cnt]) => {
              const p = PERK_BY_ID[id]
              if (!p) return null
              const cat = PERK_CATEGORIES[p.category]
              return (
                <div key={id} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '4px 10px', borderRadius: 6,
                  background: 'rgba(10, 20, 42, 0.85)',
                  border: `1px solid ${cat?.color || '#00e5ff'}66`,
                  fontSize: 10, color: '#d8eeff',
                }}>
                  <PerkIcon icon={p.icon} size={18} color={cat?.color} />
                  <span>{p.name}</span>
                  {cnt > 1 && <strong style={{ color: '#ffbe2e' }}>x{cnt}</strong>}
                </div>
              )
            })}
          </div>
        )}

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', alignItems: 'center' }}>
          <SpriteButton
            src={won ? '/assets/buttons/btn_next.png' : '/assets/buttons/btn_start.png'}
            alt="Play Again"
            height={42}
            glow="rgba(0, 229, 255, 0.65)"
            onClick={onReplay}
          />
          <NeonButton onClick={onHangar} variant="gold">🚀 HANGAR ({stardustEarned > 0 ? 'UPGRADE' : 'FLEET'})</NeonButton>
          <NeonButton onClick={onMenu} variant="ghost">⬅ COMMAND DECK</NeonButton>
        </div>
      </div>
    </div>
  )
}
