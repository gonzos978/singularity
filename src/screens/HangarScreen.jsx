import { SHIPS } from '../lib/ships.js'
import { PERKS, PERK_CATEGORIES } from '../lib/perks.js'
import PerkIcon from '../components/PerkIcon.jsx'
import NeonButton from '../components/NeonButton.jsx'
import SFX from '../lib/sfx.js'

export default function HangarScreen({
  layout,
  meta,
  onSelectShip,
  onUnlockShip,
  onUnlockPerk,
  onBack,
}) {
  const isPortrait = !!layout?.isPortrait
  const unlockablePerks = PERKS.filter(p => !p.starter)

  return (
    <div style={{
      position: 'absolute', inset: 0,
      background: 'radial-gradient(ellipse at 50% 25%, #111f3f 0%, #060c1d 58%, #02040a 100%)',
      display: 'flex', flexDirection: 'column',
      padding: '18px 30px',
    }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <NeonButton small variant="ghost" onClick={onBack}>⬅ COMMAND DECK</NeonButton>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 900,
            letterSpacing: 4, color: '#ffbe2e',
            textShadow: '0 0 24px rgba(255,190,46,0.45)',
          }}>
            ORBITAL HANGAR
          </div>
          <div style={{ fontSize: 11, color: '#7ea8cc', letterSpacing: 1 }}>
            SPEND STARDUST TO UNLOCK CANNONS & EXPAND THE QUANTUM PERK POOL
          </div>
        </div>
        <div style={{
          padding: '7px 16px', borderRadius: 8,
          background: 'rgba(14, 22, 46, 0.9)',
          border: '1.5px solid rgba(255, 190, 46, 0.5)',
          fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 800, color: '#ffbe2e',
        }}>
          ✦ {meta.stardust.toLocaleString()}
        </div>
      </div>

      {/* Section 1: Orbital Cannons */}
      <div style={{
        fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 3,
        color: '#00e5ff', marginBottom: 8,
      }}>
        ORBITAL CANNONS ({meta.unlockedShips.length}/{SHIPS.length})
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: isPortrait ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))', gap: 12, marginBottom: 18 }}>
        {SHIPS.map(ship => {
          const unlocked = meta.unlockedShips.includes(ship.id)
          const equipped = meta.selectedShip === ship.id
          const canAfford = meta.stardust >= ship.cost

          return (
            <div
              key={ship.id}
              style={{
                background: equipped
                  ? 'linear-gradient(180deg, rgba(14, 34, 62, 0.94), rgba(6, 14, 30, 0.96))'
                  : 'rgba(8, 16, 34, 0.78)',
                border: `1.8px solid ${equipped ? ship.accent : (unlocked ? 'rgba(130,190,240,0.28)' : 'rgba(255,255,255,0.1)')}`,
                borderRadius: 12, padding: 14,
                display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                boxShadow: equipped ? `0 0 22px ${ship.accent}33` : 'none',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 12.5, fontWeight: 800, color: ship.accent }}>
                    {ship.name}
                  </span>
                  {equipped && (
                    <span style={{
                      fontSize: 8, fontFamily: 'var(--font-display)', fontWeight: 700,
                      padding: '2px 6px', borderRadius: 4,
                      background: `${ship.accent}25`, color: ship.accent,
                    }}>
                      ACTIVE
                    </span>
                  )}
                </div>
                <div style={{
                  height: 54, margin: '6px 0 8px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: 8,
                  background: 'radial-gradient(circle, rgba(255,255,255,0.06) 0%, rgba(2,6,16,0.5) 100%)',
                }}>
                  <img
                    src={ship.sprite}
                    alt={ship.name}
                    draggable={false}
                    style={{
                      height: 38, width: 'auto', objectFit: 'contain',
                      filter: `${ship.id === 'laser_spectre' ? 'hue-rotate(-38deg) saturate(1.25) ' : ''}drop-shadow(0 0 10px ${ship.accent}66)`,
                    }}
                  />
                </div>
                <div style={{ fontSize: 10, color: '#7ea4c6', marginBottom: 6 }}>{ship.role}</div>
                <div style={{ fontSize: 11, color: '#cde2f5', lineHeight: 1.38, marginBottom: 8 }}>
                  {ship.desc}
                </div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#32ff8a', marginBottom: 12 }}>
                  {ship.perksText}
                </div>
              </div>

              {unlocked ? (
                <NeonButton
                  small
                  variant={equipped ? 'green' : 'cyan'}
                  disabled={equipped}
                  onClick={() => { SFX.swap(); onSelectShip(ship.id) }}
                  style={{ width: '100%' }}
                >
                  {equipped ? '✓ EQUIPPED' : 'EQUIP'}
                </NeonButton>
              ) : (
                <NeonButton
                  small
                  variant="gold"
                  disabled={!canAfford}
                  onClick={() => { SFX.perkPick(); onUnlockShip(ship.id, ship.cost) }}
                  style={{ width: '100%' }}
                >
                  UNLOCK ✦ {ship.cost}
                </NeonButton>
              )}
            </div>
          )
        })}
      </div>

      {/* Section 2: Unlockable Quantum Perks for the Draft Pool */}
      <div style={{
        fontFamily: 'var(--font-display)', fontSize: 10, letterSpacing: 3,
        color: '#e040fb', marginBottom: 8,
      }}>
        EXOTIC PERK RESEARCH ({meta.unlockedPerks.length}/{unlockablePerks.length} ADDED TO DRAFT POOL)
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: isPortrait ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))', gap: 12, flex: 1, minHeight: 0, overflowY: 'auto', touchAction: 'pan-y' }}>
        {unlockablePerks.map(perk => {
          const unlocked = meta.unlockedPerks.includes(perk.id)
          const canAfford = meta.stardust >= perk.cost
          const cat = PERK_CATEGORIES[perk.category]

          return (
            <div
              key={perk.id}
              style={{
                background: 'rgba(9, 16, 36, 0.82)',
                border: `1.5px solid ${unlocked ? cat.color : 'rgba(255,255,255,0.1)'}`,
                borderRadius: 12, padding: 12,
                display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <PerkIcon icon={perk.icon} size={36} color={cat.color} />
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 11.5, fontWeight: 800, color: cat.badge }}>
                      {perk.name}
                    </div>
                    <div style={{ fontSize: 9.5, color: '#8ab0d0' }}>{perk.category}</div>
                  </div>
                </div>
                <div style={{ fontSize: 10.5, color: '#c6ddf2', lineHeight: 1.36, marginBottom: 8 }}>
                  {perk.desc}
                </div>
              </div>

              {unlocked ? (
                <div style={{
                  textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 10,
                  color: '#32ff8a', padding: '6px 0', borderRadius: 6,
                  background: 'rgba(50,255,138,0.1)', border: '1px solid rgba(50,255,138,0.35)',
                }}>
                  ✓ IN DRAFT POOL
                </div>
              ) : (
                <NeonButton
                  small
                  variant="magenta"
                  disabled={!canAfford}
                  onClick={() => { SFX.perkPick(); onUnlockPerk(perk.id, perk.cost) }}
                  style={{ width: '100%' }}
                >
                  RESEARCH ✦ {perk.cost}
                </NeonButton>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
