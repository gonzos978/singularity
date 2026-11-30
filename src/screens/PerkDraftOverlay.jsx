import { useState, useMemo } from 'react'
import { PERKS, PERK_CATEGORIES } from '../lib/perks.js'
import { REROLL_BASE_COST } from '../lib/constants.js'
import PerkIcon from '../components/PerkIcon.jsx'
import SpriteButton from '../components/SpriteButton.jsx'
import SFX from '../lib/sfx.js'

function pickDraftOptions(activePerks, unlockedMetaPerks, seedOffset = 0, rngFn = Math.random) {
  const pool = PERKS.filter(p => {
    const owned = activePerks[p.id] || 0
    if (owned >= (p.maxStacks || 3)) return false
    if (!p.starter && !(unlockedMetaPerks || []).includes(p.id)) return false
    return true
  })

  // Shuffle copy
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(((rngFn() + seedOffset * 0.137) % 1) * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  // Prefer category variety (try to include a Risk/Reward or Offense card)
  const chosen = []
  const usedCats = new Set()
  for (const p of shuffled) {
    if (chosen.length >= 3) break
    if (!usedCats.has(p.category) || shuffled.length <= 3) {
      chosen.push(p)
      usedCats.add(p.category)
    }
  }
  for (const p of shuffled) {
    if (chosen.length >= 3) break
    if (!chosen.includes(p)) chosen.push(p)
  }
  return chosen
}

export default function PerkDraftOverlay({
  layout,
  waveCompleted,
  credits,
  activePerks,
  unlockedMetaPerks,
  rngFn,
  onSelectPerk,
  onSpendCredits,
}) {
  const isPortrait = !!layout?.isPortrait
  const [rerolls, setRerolls] = useState(0)
  const rerollCost = REROLL_BASE_COST + rerolls * 25

  const choices = useMemo(
    () => pickDraftOptions(activePerks, unlockedMetaPerks, rerolls, rngFn),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [waveCompleted, rerolls]
  )

  const nextBoss = Math.ceil((waveCompleted + 1) / 5) * 5
  const waveInBlock = waveCompleted % 5
  const bossProgress = waveInBlock === 0 ? 100 : (waveInBlock / 5) * 100

  const handleReroll = () => {
    if (credits < rerollCost) return
    onSpendCredits(rerollCost)
    SFX.swap()
    setRerolls(r => r + 1)
  }

  const handlePick = (perkId) => {
    SFX.perkPick()
    onSelectPerk(perkId)
  }

  return (
    <div className="touch-screen draft-screen" style={{
      position: 'absolute', inset: 0, zIndex: 25,
      background: 'radial-gradient(ellipse at 50% 45%, rgba(8, 16, 36, 0.84) 0%, rgba(2, 5, 14, 0.94) 100%)',
      backdropFilter: 'blur(7px)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '18px 28px',
    }}>
      {/* ── HEADER BANNER (Matches Image 2!) ── */}
      <div style={{
        padding: '10px 44px 12px',
        background: 'linear-gradient(180deg, rgba(10, 32, 58, 0.9), rgba(6, 16, 34, 0.85))',
        border: '1.8px solid rgba(0, 229, 255, 0.65)',
        borderRadius: 12,
        boxShadow: '0 0 32px rgba(0, 229, 255, 0.28), inset 0 0 22px rgba(0, 229, 255, 0.1)',
        textAlign: 'center',
        marginBottom: 12,
      }}>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 900,
          letterSpacing: 3, lineHeight: 1.05,
        }}>
          <span style={{ color: '#47f3ff', textShadow: '0 0 18px rgba(0,229,255,0.75)' }}>
            WAVE {waveCompleted}{' '}
          </span>
          <span style={{ color: '#ffbe2e', textShadow: '0 0 18px rgba(255,190,46,0.75)' }}>
            COMPLETED!
          </span>
        </div>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2.6,
          color: '#a8d8f0', marginTop: 4,
        }}>
          SELECT A QUANTUM PERK TO UPGRADE YOUR ORBITAL CANNON
        </div>
      </div>

      {/* ── PROGRESS TO BOSS BAR ── */}
      <div style={{ width: isPortrait ? 520 : 520, maxWidth: '94%', marginBottom: isPortrait ? 16 : 18, textAlign: 'center' }}>
        <div style={{
          height: 11, borderRadius: 6,
          background: 'rgba(8, 16, 34, 0.9)',
          border: '1px solid rgba(0, 229, 255, 0.45)',
          overflow: 'hidden',
          padding: 2,
        }}>
          <div style={{
            height: '100%',
            width: `${Math.min(100, Math.max(10, bossProgress))}%`,
            borderRadius: 4,
            background: 'linear-gradient(90deg, #9b5cff 0%, #e040fb 45%, #ffbe2e 100%)',
            boxShadow: '0 0 14px rgba(255, 190, 46, 0.7)',
            transition: 'width 0.4s ease',
          }} />
        </div>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 2.4,
          color: '#bfe8ff', marginTop: 5,
        }}>
          PROGRESS TO BOSS: <span style={{ color: '#ffbe2e' }}>WAVE {nextBoss}</span>
        </div>
      </div>

      {/* ── 3 QUANTUM PERK DRAFT CARDS (3-col in Landscape / Stacked in Portrait) ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isPortrait ? '1fr' : 'repeat(3, 242px)',
        width: isPortrait ? '100%' : 'auto',
        maxWidth: isPortrait ? 550 : 'none',
        gap: isPortrait ? 14 : 20,
        marginBottom: 18,
      }}>
        {choices.map((perk, idx) => {
          const cat = PERK_CATEGORIES[perk.category] || PERK_CATEGORIES.Offense
          const owned = activePerks[perk.id] || 0
          return (
            <div
              key={perk.id}
              className="perk-card"
              onClick={() => handlePick(perk.id)}
              style={{
                animationDelay: `${idx * 70}ms`,
                cursor: 'pointer',
                background: 'linear-gradient(180deg, rgba(12, 20, 44, 0.94) 0%, rgba(6, 10, 24, 0.96) 100%)',
                border: `2px solid ${cat.color}`,
                borderRadius: 14,
                padding: isPortrait ? '14px 16px' : '16px 16px 14px',
                display: 'flex',
                flexDirection: isPortrait ? 'row' : 'column',
                alignItems: 'center',
                textAlign: isPortrait ? 'left' : 'center',
                gap: isPortrait ? 14 : 0,
                boxShadow: `0 0 26px ${cat.glow}, inset 0 0 20px ${cat.glow}33`,
                position: 'relative',
              }}
            >
              {owned > 0 && (
                <div style={{
                  position: 'absolute', top: 8, right: 8,
                  fontFamily: 'var(--font-display)', fontSize: 9, fontWeight: 800,
                  padding: '2px 6px', borderRadius: 4,
                  background: 'rgba(255, 190, 46, 0.2)',
                  border: '1px solid #ffbe2e', color: '#ffd978',
                }}>
                  TIER {owned + 1}
                </div>
              )}

              {isPortrait ? (
                <>
                  <div style={{
                    width: 78, height: 78, flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    borderRadius: 12,
                    background: 'radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 72%)',
                    filter: `drop-shadow(0 0 12px ${cat.glow})`,
                  }}>
                    <PerkIcon icon={perk.icon} size={66} color={cat.color} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 800, color: cat.badge, letterSpacing: 1 }}>
                      {perk.name}
                    </div>
                    <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9ab9d8', marginBottom: 4 }}>{perk.category}</div>
                    <div style={{ fontSize: 11.5, lineHeight: 1.35, color: '#d0e6fa', marginBottom: 4 }}>{perk.desc}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: perk.category === 'Risk/Reward' ? '#ffbe2e' : '#32ff8a' }}>
                      {perk.highlight}
                    </div>
                  </div>
                  <div className="perk-select-action" style={{ flexShrink: 0 }}>
                    <SpriteButton
                      src="./assets/buttons/btn_select.png"
                      alt="Select Perk"
                      height={64}
                      glow={cat.glow}
                      onClick={(e) => { e.stopPropagation(); handlePick(perk.id) }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div style={{
                    fontFamily: 'var(--font-display)', fontSize: 13.5, fontWeight: 800,
                    color: cat.badge, letterSpacing: 1.2, textTransform: 'uppercase',
                    lineHeight: 1.2, minHeight: 32, display: 'flex', alignItems: 'center',
                  }}>
                    {perk.name}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#9ab9d8', marginBottom: 10, letterSpacing: 0.8 }}>
                    {perk.category}
                  </div>
                  <div style={{
                    width: 86, height: 86,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    borderRadius: 12,
                    background: 'radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 72%)',
                    marginBottom: 12,
                    filter: `drop-shadow(0 0 12px ${cat.glow})`,
                  }}>
                    <PerkIcon icon={perk.icon} size={74} color={cat.color} />
                  </div>
                  <div style={{ fontSize: 11.5, lineHeight: 1.4, color: '#d0e6fa', minHeight: 54, marginBottom: 8 }}>
                    {perk.desc}
                  </div>
                  <div style={{
                    fontSize: 11, fontWeight: 700,
                    color: perk.category === 'Risk/Reward' ? '#ffbe2e' : '#32ff8a',
                    marginBottom: 14, minHeight: 28,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {perk.highlight}
                  </div>
                  <SpriteButton
                    src="./assets/buttons/btn_select.png"
                    alt="Select Perk"
                    height={36}
                    glow={cat.glow}
                    onClick={(e) => { e.stopPropagation(); handlePick(perk.id) }}
                  />
                </>
              )}
            </div>
          )
        })}
      </div>

      {/* ── BOTTOM REROLL & CREDITS BAR (Matches Image 2!) ── */}
      <div className="draft-footer" style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div style={{
          fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700,
          letterSpacing: 1.8, color: '#bfe8ff',
          padding: '8px 18px', borderRadius: 8,
          background: 'rgba(8, 18, 38, 0.85)',
          border: '1px solid rgba(0, 229, 255, 0.3)',
        }}>
          CREDITS: <span style={{ color: '#ffbe2e' }}>{credits}</span>
        </div>

        <SpriteButton
          src="./assets/buttons/btn_reroll.png"
          alt="Reroll Perks"
          height={40}
          glow="rgba(255, 190, 46, 0.58)"
          disabled={credits < rerollCost}
          badge={`${rerollCost} CR`}
          onClick={handleReroll}
        />
      </div>
    </div>
  )
}
