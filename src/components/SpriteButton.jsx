import { useState } from 'react'

// Crisp hoverable graphic button powered by ./assets/buttons/*.png
export default function SpriteButton({
  src,
  alt,
  onClick,
  disabled = false,
  height = 42,
  glow = 'rgba(0, 229, 255, 0.55)',
  badge = null,
  style = {},
}) {
  const [hov, setHov] = useState(false)

  return (
    <button
      className="sprite-button"
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => !disabled && setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        position: 'relative',
        background: 'transparent',
        border: 'none',
        padding: 0,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.36 : 1,
        transform: !disabled && hov ? 'translateY(-2px) scale(1.045)' : 'scale(1)',
        filter: !disabled && hov
          ? `drop-shadow(0 0 14px ${glow}) brightness(1.12)`
          : `drop-shadow(0 0 6px ${glow})`,
        transition: 'transform 0.15s ease, filter 0.15s ease, opacity 0.15s ease',
        ...style,
      }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        style={{ height, width: 'auto', display: 'block', pointerEvents: 'none' }}
      />
      {badge && (
        <span style={{
          position: 'absolute',
          top: -7,
          right: -6,
          padding: '2px 7px',
          borderRadius: 6,
          background: '#050b18',
          border: '1px solid #ffbe2e',
          color: '#ffd978',
          fontFamily: 'var(--font-display)',
          fontSize: 9,
          fontWeight: 800,
          letterSpacing: 1,
          boxShadow: '0 0 10px rgba(255,190,46,0.45)',
          pointerEvents: 'none',
        }}>
          {badge}
        </span>
      )}
    </button>
  )
}
