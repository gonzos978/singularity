import { platform } from '../lib/platform.js'
import NeonButton from '../components/NeonButton.jsx'

export default function PauseOverlay({ layout, onResume, onToggleOrientation, onMenu }) {
  const isPortrait = !!layout?.isPortrait
  return (
    <div className="touch-screen pause-screen" style={{
      position: 'absolute', inset: 0, zIndex: 30,
      background: 'rgba(3, 6, 16, 0.82)',
      backdropFilter: 'blur(7px)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 22, padding: 20,
    }}>
      <div style={{
        fontFamily: 'var(--font-display)', fontSize: isPortrait ? 34 : 44, fontWeight: 900,
        color: '#00e5ff', letterSpacing: 6, textAlign: 'center',
        textShadow: '0 0 40px rgba(0, 229, 255, 0.55)',
      }}>
        STASIS PAUSE
      </div>

      {/* Controls Quick Reference */}
      <div style={{
        display: 'grid', gridTemplateColumns: isPortrait ? '1fr' : 'repeat(2, 1fr)', gap: '8px 26px',
        padding: '14px 24px', borderRadius: 10,
        background: 'rgba(10, 22, 46, 0.78)',
        border: '1px solid rgba(0, 229, 255, 0.28)',
        fontSize: 12, color: '#a8d2f0',
      }}>
        <div><strong style={{ color: '#00e5ff' }}>AIM & FIRE:</strong> {platform.isTouchDevice ? 'Tap the playfield' : 'Mouse / Tap (Auto-Brakes on Bumpers!)'}</div>
        <div><strong style={{ color: '#00e5ff' }}>AUTO-ORBIT:</strong> {platform.isTouchDevice ? 'Tap FLIP to reverse; AUTO / MANUAL to switch' : 'R / Right-Click Flip · O Toggle · A/D Override'}</div>
        <div><strong style={{ color: '#e040fb' }}>SWAP ORB:</strong> {platform.isTouchDevice ? 'Tap ⇄ SWAP' : 'Space / ⇄ Button'}</div>
        <div><strong style={{ color: '#ffbe2e' }}>ARMOR CORES:</strong> Bank off Bumpers!</div>
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <NeonButton onClick={onResume} variant="cyan">▶ RESUME</NeonButton>
        {onToggleOrientation && (
          <NeonButton onClick={onToggleOrientation} variant="ghost">
            {isPortrait ? '🖥️ 16:9 FULL HD' : '📱 9:16 PORTRAIT'}
          </NeonButton>
        )}
        <NeonButton onClick={onMenu} variant="red">⬅ ABORT RUN</NeonButton>
      </div>
    </div>
  )
}
