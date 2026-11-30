import { platform } from '../lib/platform.js'
import { useEffect, useState } from 'react'
import { TOTAL_WAVES, BOSS_WAVES } from '../lib/constants.js'
import { PERK_BY_ID, PERK_CATEGORIES } from '../lib/perks.js'
import PerkIcon from './PerkIcon.jsx'
import SFX from '../lib/sfx.js'

export default function HUD({
  layout,
  hud,
  activePerks,
  paused,
  isDaily,
  onTogglePause,
  onToggleAutoOrbit,
  onFlipOrbit,
  onMenu,
  gsRef,
}) {
  const [muted, setMuted] = useState(SFX.isMuted())
  useEffect(() => SFX.subscribeMute(setMuted), [])
  const [hoveredPerk, setHoveredPerk] = useState(null)

  const touch = platform.isTouchDevice
  const isPortrait = !!layout?.isPortrait
  const wave = hud.wave || 1
  const totalWaves = hud.endless ? '∞' : (hud.totalWaves || TOTAL_WAVES)
  const isBoss = wave % 5 === 0 || BOSS_WAVES.includes(wave)
  const danger = (hud.danger || 0) > 0.72
  const activeEntries = Object.entries(activePerks || {}).filter(([, c]) => c > 0)
  const bounty = hud.bounty

  const toggleMute = () => setMuted(SFX.toggleMute())

  return (
    <>
      {/* ── Custom Cockpit HUD Frames (./assets/hud/*) ── */}
      {isPortrait ? (
        <>
          <img src="./assets/hud/frame_top_left.png" alt="" draggable={false} style={{ position: 'absolute', left: '1.5%', top: '0.8%', width: '44%', height: '14%', pointerEvents: 'none', opacity: 0.85 }} />
          <img src="./assets/hud/frame_top_right.png" alt="" draggable={false} style={{ position: 'absolute', right: '1.5%', top: '0.8%', width: '44%', height: '14%', pointerEvents: 'none', opacity: 0.85 }} />
          <img src="./assets/hud/frame_bottom_left.png" alt="" draggable={false} style={{ position: 'absolute', left: '1.5%', bottom: '0.8%', width: '24%', height: '15%', pointerEvents: 'none', opacity: 0.85 }} />
          <img src="./assets/hud/frame_bottom_right.png" alt="" draggable={false} style={{ position: 'absolute', right: '1.5%', bottom: '0.8%', width: '24%', height: '15%', pointerEvents: 'none', opacity: 0.85 }} />
          <img src="./assets/hud/panel_score.png" alt="" draggable={false} style={{ position: 'absolute', left: '25%', top: 0, width: '50%', height: '6.6%', pointerEvents: 'none', opacity: 0.95 }} />
          <img src="./assets/hud/panel_perks.png" alt="" draggable={false} style={{ position: 'absolute', left: '22%', bottom: 0, width: '56%', height: '7.6%', pointerEvents: 'none', opacity: 0.95 }} />
        </>
      ) : (
        <>
          <img src="./assets/hud/frame_top_left.png" alt="" draggable={false} style={{ position: 'absolute', left: '0.95%', top: '0.72%', width: '38.35%', height: '29.84%', pointerEvents: 'none', opacity: 0.92 }} />
          <img src="./assets/hud/frame_top_right.png" alt="" draggable={false} style={{ position: 'absolute', left: '60.7%', top: '0.72%', width: '38.35%', height: '29.84%', pointerEvents: 'none', opacity: 0.92 }} />
          <img src="./assets/hud/frame_bottom_left.png" alt="" draggable={false} style={{ position: 'absolute', left: '0.95%', top: '69.44%', width: '13.55%', height: '29.66%', pointerEvents: 'none', opacity: 0.92 }} />
          <img src="./assets/hud/frame_bottom_right.png" alt="" draggable={false} style={{ position: 'absolute', left: '85.5%', top: '69.44%', width: '13.55%', height: '29.66%', pointerEvents: 'none', opacity: 0.92 }} />
          <img src="./assets/hud/panel_score.png" alt="" draggable={false} style={{ position: 'absolute', left: '38.5%', top: 0, width: '23.05%', height: '9.3%', pointerEvents: 'none', opacity: 0.95 }} />
          <img src="./assets/hud/panel_perks.png" alt="" draggable={false} style={{ position: 'absolute', left: '38.45%', top: '88.17%', width: '23.1%', height: '11.83%', pointerEvents: 'none', opacity: 0.95 }} />
        </>
      )}

      {/* Danger Red Edge Vignette */}
      {danger && (
        <div className="danger-vignette" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
      )}

      {/* ── TOP BAR ── */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        padding: isPortrait ? '16px 20px 0' : '16px 26px 0',
        pointerEvents: 'none',
      }}>
        {/* TOP-LEFT: WAVE X/10 + controls (+ Bounty in Landscape) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, pointerEvents: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: isPortrait ? 16 : 18, fontWeight: 800,
              letterSpacing: 1.8, color: isBoss ? '#ff3b5c' : '#d8f6ff',
              textShadow: isBoss ? '0 0 18px rgba(255,59,92,0.8)' : '0 0 14px rgba(0,229,255,0.55)',
            }}>
              WAVE {wave}/{totalWaves}
            </div>
            {hud.mutatorMult > 1 && (
              <span style={{
                fontFamily: 'var(--font-display)', fontSize: 9, fontWeight: 700,
                padding: '2px 6px', borderRadius: 4, letterSpacing: 1.2,
                background: 'rgba(50,255,138,0.18)', border: '1px solid #32ff8a', color: '#8effbf',
              }}>
                {hud.mutatorMult}x
              </span>
            )}
            {isBoss && (
              <span style={{
                fontFamily: 'var(--font-display)', fontSize: 9, fontWeight: 700,
                padding: '2px 6px', borderRadius: 4, letterSpacing: 1.3,
                background: 'rgba(255,59,92,0.22)', border: '1px solid #ff3b5c', color: '#ff90a4',
              }}>
                BOSS
              </span>
            )}
            {isDaily && (
              <span style={{
                fontFamily: 'var(--font-display)', fontSize: 9, fontWeight: 700,
                padding: '2px 6px', borderRadius: 4, letterSpacing: 1.2,
                background: 'rgba(255,190,46,0.18)', border: '1px solid #ffbe2e', color: '#ffd978',
              }}>
                DAILY
              </span>
            )}
          </div>

          <div className="hud-system-controls" style={{ display: 'flex', gap: 6 }}>
            {[
              { label: paused ? '▶' : '⏸', title: touch ? 'Pause' : 'Pause (P)', onClick: onTogglePause },
              { label: muted ? '🔇' : '🔊', title: 'Mute Audio', onClick: toggleMute },
              { label: '⌂', title: 'Main Menu', onClick: onMenu },
            ].map((b, i) => (
              <button
                key={i}
                title={b.title}
                aria-label={b.title}
                onClick={b.onClick}
                style={{
                  width: 30, height: 26, borderRadius: 5,
                  background: 'rgba(6, 14, 30, 0.78)',
                  border: '1px solid rgba(0, 229, 255, 0.28)',
                  color: '#9eeaff', fontSize: 12,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                {b.label}
              </button>
            ))}
          </div>

          {!isPortrait && bounty && (
            <div style={{
              marginTop: 2, padding: '4px 10px', borderRadius: 6,
              background: bounty.completed
                ? 'rgba(12, 46, 32, 0.88)'
                : bounty.failed ? 'rgba(42, 12, 22, 0.72)' : 'rgba(6, 16, 36, 0.84)',
              border: `1px solid ${bounty.completed ? '#32ff8a' : bounty.failed ? 'rgba(255,59,92,0.45)' : 'rgba(255,190,46,0.42)'}`,
              fontSize: 9.5, fontFamily: 'var(--font-display)', letterSpacing: 0.7,
              color: bounty.completed ? '#7effbf' : bounty.failed ? '#ff8ca0' : '#ffe299',
              maxWidth: 245, pointerEvents: 'none',
            }}>
              {bounty.completed
                ? `✓ BOUNTY +${bounty.rewardCredits} CR`
                : bounty.failed
                  ? `✕ ${bounty.label}`
                  : `🎯 ${bounty.label}${bounty.evaluateOnClear ? '' : ` (${Math.min(bounty.progress, bounty.target)}/${bounty.target})`}`}
            </div>
          )}
        </div>

        {/* TOP-CENTER: Score Readout inside panel_score.png */}
        <div style={{
          position: 'absolute', left: '50%', top: 4, transform: 'translateX(-50%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none',
        }}>
          <div style={{ padding: '4px 18px', textAlign: 'center', minWidth: 190 }}>
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: isPortrait ? 24 : 22, fontWeight: 900,
              letterSpacing: 2.5, color: '#ffffff',
              textShadow: '0 0 18px rgba(0, 229, 255, 0.7)',
              lineHeight: 1.05,
            }}>
              {(hud.score || 0).toLocaleString()}
            </div>
            <div style={{
              display: 'flex', justifyContent: 'center', gap: 14, marginTop: 3,
              fontSize: 9.5, fontFamily: 'var(--font-display)', letterSpacing: 1.2,
            }}>
              <span style={{ color: '#74d6ff' }}>ORBS {hud.orbsLeft ?? 0}</span>
              <span style={{ color: '#ffbe2e' }}>CR {hud.credits ?? 0}</span>
              {hud.stasis && <span style={{ color: '#32ff8a' }}>STASIS</span>}
            </div>
          </div>
        </div>

        {/* TOP-RIGHT: COMBO xN + Gravity Gauge */}
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'flex-end',
          minWidth: isPortrait ? 120 : 150, pointerEvents: 'none', marginTop: 12,
        }}>
          {hud.combo >= 2 ? (
            <div key={hud.combo} className="combo-pop" style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700, letterSpacing: 3, color: '#ffd27d' }}>
                COMBO
              </div>
              <div style={{
                fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 900, lineHeight: 0.95,
                color: hud.combo >= 4 ? '#ffbe2e' : '#00e5ff',
                textShadow: hud.combo >= 4 ? '0 0 24px rgba(255,190,46,0.9), 0 0 8px #ff5e1a' : '0 0 20px rgba(0,229,255,0.85)',
              }}>
                x{hud.combo}
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'right' }}>
              <div style={{
                fontFamily: 'var(--font-display)', fontSize: 9, letterSpacing: 1.8,
                color: danger ? '#ff3b5c' : '#5882a8', marginBottom: 4,
              }}>
                {danger ? '⚠ EVENT HORIZON' : 'GRAVITY PULL'}
              </div>
              <div style={{
                width: isPortrait ? 104 : 116, height: 6, borderRadius: 3,
                background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(0,229,255,0.22)',
                overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%',
                  width: `${Math.min(100, Math.round((hud.danger || 0) * 100))}%`,
                  background: danger ? 'linear-gradient(90deg, #ff9e1b, #ff3b5c)' : 'linear-gradient(90deg, #00e5ff, #9b5cff)',
                  transition: 'width 0.18s linear',
                }} />
              </div>
              {hud.failsafeLeft > 0 && (
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 8, letterSpacing: 1.2, color: '#ffbe2e', marginTop: 4 }}>
                  🛡 FAILSAFE ({hud.failsafeLeft})
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Portrait Mode: Centered Bounty Banner safely above the vertical orbital rail */}
      {isPortrait && bounty && (
        <div style={{
          position: 'absolute', top: 118, left: '50%', transform: 'translateX(-50%)',
          padding: '5px 14px', borderRadius: 7,
          background: bounty.completed
            ? 'rgba(12, 46, 32, 0.9)'
            : bounty.failed ? 'rgba(42, 12, 22, 0.78)' : 'rgba(6, 16, 36, 0.88)',
          border: `1px solid ${bounty.completed ? '#32ff8a' : bounty.failed ? 'rgba(255,59,92,0.5)' : 'rgba(255,190,46,0.48)'}`,
          fontSize: 10.5, fontFamily: 'var(--font-display)', letterSpacing: 1,
          color: bounty.completed ? '#7effbf' : bounty.failed ? '#ff8ca0' : '#ffe299',
          whiteSpace: 'nowrap', pointerEvents: 'none',
        }}>
          {bounty.completed
            ? `✓ BOUNTY COMPLETE +${bounty.rewardCredits} CR`
            : bounty.failed
              ? `✕ ${bounty.label}`
              : `🎯 ${bounty.label}${bounty.evaluateOnClear ? '' : ` (${Math.min(bounty.progress, bounty.target)}/${bounty.target})`}`}
        </div>
      )}

      {/* ── BOTTOM BAR: PERKS ACTIVE + SMART AUTO-ORBIT / SWAP CONTROLS ── */}
      {isPortrait ? (
        <>
          {/* Portrait Thumb Controls Row cleanly above panel_perks */}
          <div className="hud-thumb-controls" style={{
            position: 'absolute', bottom: 96, left: 22, right: 22,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            pointerEvents: 'none',
          }}>
            <div style={{ display: 'flex', gap: 8, pointerEvents: 'auto' }}>
              <button
                onClick={onToggleAutoOrbit}
                style={{
                  padding: '10px 14px', borderRadius: 9,
                  background: hud.autoOrbit ? 'rgba(0, 42, 62, 0.9)' : 'rgba(6, 16, 34, 0.86)',
                  border: `1.5px solid ${hud.aimBrake ? '#ffbe2e' : (hud.autoOrbit ? '#00e5ff' : 'rgba(0, 229, 255, 0.36)')}`,
                  color: hud.aimBrake ? '#ffd978' : '#74f3ff', fontSize: 11, letterSpacing: 1.4,
                }}
              >
                {hud.autoOrbit ? (hud.aimBrake ? '◎ BRAKE' : `AUTO ${hud.autoOrbitDir > 0 ? '↻' : '↺'}`) : 'MANUAL'}
              </button>
              {hud.autoOrbit ? (
                <button
                  onClick={onFlipOrbit}
                  onTouchStart={(e) => { e.preventDefault(); onFlipOrbit() }}
                  style={{
                    padding: '10px 14px', borderRadius: 9,
                    background: 'rgba(6, 16, 34, 0.86)',
                    border: '1.5px solid rgba(0, 229, 255, 0.4)',
                    color: '#bfefff', fontSize: 11, letterSpacing: 1.2,
                  }}
                >
                  ⇄ FLIP
                </button>
              ) : (
                <>
                  <button
                    onMouseDown={() => { if (gsRef.current) gsRef.current.railInput = -1 }}
                    onMouseUp={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                    onMouseLeave={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                    onTouchStart={(e) => { e.preventDefault(); if (gsRef.current) gsRef.current.railInput = -1 }}
                    onTouchEnd={(e) => { e.preventDefault(); if (gsRef.current) gsRef.current.railInput = 0 }}
                    onTouchCancel={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                    style={{ padding: '10px 14px', borderRadius: 9, background: 'rgba(6,16,34,0.86)', border: '1px solid rgba(0,229,255,0.4)', color: '#8eeeff', fontSize: 12 }}
                  >
                    ◀
                  </button>
                  <button
                    onMouseDown={() => { if (gsRef.current) gsRef.current.railInput = 1 }}
                    onMouseUp={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                    onMouseLeave={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                    onTouchStart={(e) => { e.preventDefault(); if (gsRef.current) gsRef.current.railInput = 1 }}
                    onTouchEnd={(e) => { e.preventDefault(); if (gsRef.current) gsRef.current.railInput = 0 }}
                    onTouchCancel={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                    style={{ padding: '10px 14px', borderRadius: 9, background: 'rgba(6,16,34,0.86)', border: '1px solid rgba(0,229,255,0.4)', color: '#8eeeff', fontSize: 12 }}
                  >
                    ▶
                  </button>
                </>
              )}
            </div>

            <button
              disabled={hud.noSwap}
              onClick={() => gsRef.current?.swap()}
              onTouchStart={(e) => { e.preventDefault(); gsRef.current?.swap() }}
              style={{
                pointerEvents: 'auto',
                padding: '10px 18px', borderRadius: 9,
                background: hud.noSwap ? 'rgba(20, 12, 32, 0.72)' : 'rgba(18, 12, 42, 0.9)',
                border: `1.5px solid ${hud.noSwap ? 'rgba(224, 64, 251, 0.22)' : 'rgba(224, 64, 251, 0.6)'}`,
                color: hud.noSwap ? 'rgba(224, 160, 240, 0.45)' : '#f7c4ff',
                fontSize: 11, letterSpacing: 1.6,
              }}
            >
              {hud.noSwap ? '🔒 LOCKED' : '⇄ SWAP'}
            </button>
          </div>

          {/* Portrait PERKS ACTIVE tray inside bottom panel_perks.png */}
          <div style={{
            position: 'absolute', left: '50%', bottom: 14, transform: 'translateX(-50%)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'auto',
          }}>
            <img src="./assets/hud/label_perks_active.png" alt="PERKS ACTIVE" draggable={false} style={{ height: 12, width: 'auto', marginBottom: 6, pointerEvents: 'none' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36, justifyContent: 'center' }}>
              {activeEntries.length === 0 ? (
                <span style={{ fontSize: 10, color: 'rgba(130,170,210,0.48)', letterSpacing: 1.6, fontFamily: 'var(--font-display)' }}>
                  DRAFT AFTER WAVE 1
                </span>
              ) : (
                activeEntries.map(([id, count]) => {
                  const p = PERK_BY_ID[id]
                  if (!p) return null
                  const cat = PERK_CATEGORIES[p.category]
                  return (
                    <div key={id} style={{
                      position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      width: 34, height: 34, borderRadius: 7,
                      background: 'rgba(10, 20, 42, 0.88)', border: `1px solid ${cat?.color || '#00e5ff'}66`,
                    }}>
                      <PerkIcon icon={p.icon} size={26} color={cat?.color} />
                      {count > 1 && (
                        <span style={{
                          position: 'absolute', bottom: -3, right: -4, fontSize: 8,
                          fontFamily: 'var(--font-display)', fontWeight: 800,
                          background: '#030610', color: '#ffbe2e', border: '1px solid #ffbe2e', borderRadius: 4, padding: '0 3px',
                        }}>x{count}</span>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </>
      ) : (
        <div style={{
          position: 'absolute', bottom: 14, left: 26, right: 26,
          display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between',
          pointerEvents: 'none',
        }}>
          {/* Left: Smart Auto-Orbit Toggle + Flip / Manual Override */}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', pointerEvents: 'auto' }}>
            <button
              onClick={onToggleAutoOrbit}
              title={touch ? 'Toggle automatic orbit' : 'Toggle Auto-Orbit vs Manual (O)'}
              style={{
                padding: '7px 12px', borderRadius: 7,
                background: hud.autoOrbit ? 'rgba(0, 42, 62, 0.88)' : 'rgba(6, 16, 34, 0.82)',
                border: `1.5px solid ${hud.aimBrake ? '#ffbe2e' : (hud.autoOrbit ? '#00e5ff' : 'rgba(0, 229, 255, 0.34)')}`,
                color: hud.aimBrake ? '#ffd978' : (hud.autoOrbit ? '#74f3ff' : '#8eeeff'),
                fontSize: 10, letterSpacing: 1.3,
                boxShadow: hud.aimBrake ? '0 0 12px rgba(255,190,46,0.4)' : 'none',
              }}
            >
              {hud.autoOrbit
                ? (hud.aimBrake ? '◎ BRAKE' : `AUTO ${hud.autoOrbitDir > 0 ? '↻' : '↺'}`)
                : (touch ? 'MANUAL' : 'MANUAL (O)')}
            </button>

            {hud.autoOrbit ? (
              <button
                onClick={onFlipOrbit}
                onTouchStart={(e) => { e.preventDefault(); onFlipOrbit() }}
                title={touch ? 'Reverse orbit direction' : 'Reverse Orbit Direction (R or Right-Click)'}
                style={{
                  padding: '7px 12px', borderRadius: 7,
                  background: 'rgba(6, 16, 34, 0.84)',
                  border: '1px solid rgba(0, 229, 255, 0.36)',
                  color: '#bfefff', fontSize: 10, letterSpacing: 1.2,
                }}
              >
                {touch ? '⇄ FLIP' : '⇄ FLIP (R)'}
              </button>
            ) : (
              <>
                <button
                  onMouseDown={() => { if (gsRef.current) gsRef.current.railInput = -1 }}
                  onMouseUp={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                  onMouseLeave={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                  onTouchStart={(e) => { e.preventDefault(); if (gsRef.current) gsRef.current.railInput = -1 }}
                  onTouchEnd={(e) => { e.preventDefault(); if (gsRef.current) gsRef.current.railInput = 0 }}
                    onTouchCancel={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                  style={{
                    padding: '7px 10px', borderRadius: 7,
                    background: 'rgba(6, 16, 34, 0.82)', border: '1px solid rgba(0, 229, 255, 0.34)',
                    color: '#8eeeff', fontSize: 10, letterSpacing: 1,
                  }}
                >
                  {touch ? '◀' : '◀ (A)'}
                </button>
                <button
                  onMouseDown={() => { if (gsRef.current) gsRef.current.railInput = 1 }}
                  onMouseUp={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                  onMouseLeave={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                  onTouchStart={(e) => { e.preventDefault(); if (gsRef.current) gsRef.current.railInput = 1 }}
                  onTouchEnd={(e) => { e.preventDefault(); if (gsRef.current) gsRef.current.railInput = 0 }}
                    onTouchCancel={() => { if (gsRef.current) gsRef.current.railInput = 0 }}
                  style={{
                    padding: '7px 10px', borderRadius: 7,
                    background: 'rgba(6, 16, 34, 0.82)', border: '1px solid rgba(0, 229, 255, 0.34)',
                    color: '#8eeeff', fontSize: 10, letterSpacing: 1,
                  }}
                >
                  {touch ? '▶' : '(D) ▶'}
                </button>
              </>
            )}
          </div>

          {/* Center: PERKS ACTIVE tray dead-centered inside panel_perks.png */}
          <div style={{
            position: 'absolute', left: '50%', bottom: 2, transform: 'translateX(-50%)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'auto',
          }}>
            {hoveredPerk && (
              <div style={{
                position: 'absolute', bottom: 56,
                background: 'rgba(5, 12, 28, 0.96)',
                border: `1px solid ${PERK_CATEGORIES[hoveredPerk.category]?.color || '#00e5ff'}`,
                borderRadius: 8, padding: '7px 12px', width: 240, textAlign: 'center',
                boxShadow: '0 6px 24px rgba(0,0,0,0.8)', pointerEvents: 'none',
              }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 10, fontWeight: 700, color: '#fff' }}>
                  {hoveredPerk.name}
                </div>
                <div style={{ fontSize: 10, color: '#9cc8e8', marginTop: 2 }}>{hoveredPerk.highlight}</div>
              </div>
            )}

            <img src="./assets/hud/label_perks_active.png" alt="PERKS ACTIVE" draggable={false} style={{ height: 11, width: 'auto', marginBottom: 4, pointerEvents: 'none' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 14px', minHeight: 36, minWidth: 160, justifyContent: 'center' }}>
              {activeEntries.length === 0 ? (
                <span style={{ fontSize: 9, color: 'rgba(130,170,210,0.45)', letterSpacing: 1.5, fontFamily: 'var(--font-display)' }}>
                  DRAFT AFTER WAVE 1
                </span>
              ) : (
                activeEntries.map(([id, count]) => {
                  const p = PERK_BY_ID[id]
                  if (!p) return null
                  const cat = PERK_CATEGORIES[p.category]
                  return (
                    <div
                      key={id}
                      onMouseEnter={() => setHoveredPerk(p)}
                      onMouseLeave={() => setHoveredPerk(null)}
                      style={{
                        position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        width: 30, height: 30, borderRadius: 6,
                        background: 'rgba(10, 20, 42, 0.85)', border: `1px solid ${cat?.color || '#00e5ff'}66`,
                      }}
                    >
                      <PerkIcon icon={p.icon} size={24} color={cat?.color} />
                      {count > 1 && (
                        <span style={{
                          position: 'absolute', bottom: -3, right: -4, fontSize: 8,
                          fontFamily: 'var(--font-display)', fontWeight: 800,
                          background: '#030610', color: '#ffbe2e', border: '1px solid #ffbe2e', borderRadius: 4, padding: '0 3px',
                        }}>x{count}</span>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Right: Swap Orb button */}
          <div style={{ pointerEvents: 'auto' }}>
            <button
              disabled={hud.noSwap}
              onClick={() => gsRef.current?.swap()}
              onTouchStart={(e) => { e.preventDefault(); gsRef.current?.swap() }}
              style={{
                padding: '7px 16px', borderRadius: 7,
                background: hud.noSwap ? 'rgba(20, 12, 32, 0.72)' : 'rgba(10, 18, 38, 0.85)',
                border: `1.5px solid ${hud.noSwap ? 'rgba(224, 64, 251, 0.22)' : 'rgba(224, 64, 251, 0.48)'}`,
                color: hud.noSwap ? 'rgba(224, 160, 240, 0.45)' : '#f7c4ff',
                fontSize: 10, letterSpacing: 1.8,
                cursor: hud.noSwap ? 'not-allowed' : 'pointer',
                boxShadow: hud.noSwap ? 'none' : '0 0 14px rgba(224, 64, 251, 0.22)',
              }}
            >
              {hud.noSwap ? '🔒 SWAP LOCKED' : (touch ? '⇄ SWAP' : '⇄ SWAP (SPACE)')}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
