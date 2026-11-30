import { useState } from 'react'

const VARIANTS = {
  cyan:    { border: '#00e5ff', bg: 'rgba(0, 229, 255, 0.14)',    bgHov: 'rgba(0, 229, 255, 0.28)',    text: '#c8fbff', glow: 'rgba(0, 229, 255, 0.45)' },
  magenta: { border: '#e040fb', bg: 'rgba(224, 64, 251, 0.14)',   bgHov: 'rgba(224, 64, 251, 0.28)',   text: '#fbd6ff', glow: 'rgba(224, 64, 251, 0.45)' },
  gold:    { border: '#ffbe2e', bg: 'rgba(255, 190, 46, 0.15)',   bgHov: 'rgba(255, 190, 46, 0.30)',   text: '#fff0c2', glow: 'rgba(255, 190, 46, 0.48)' },
  green:   { border: '#32ff8a', bg: 'rgba(50, 255, 138, 0.14)',   bgHov: 'rgba(50, 255, 138, 0.28)',   text: '#d4ffe8', glow: 'rgba(50, 255, 138, 0.45)' },
  red:     { border: '#ff3b5c', bg: 'rgba(255, 59, 92, 0.14)',    bgHov: 'rgba(255, 59, 92, 0.28)',    text: '#ffd0d9', glow: 'rgba(255, 59, 92, 0.45)' },
  ghost:   { border: 'rgba(130, 195, 255, 0.28)', bg: 'rgba(10, 20, 40, 0.65)', bgHov: 'rgba(22, 42, 76, 0.85)', text: '#a8cbe8', glow: 'rgba(0, 229, 255, 0.2)' },
}

export default function NeonButton({
  children,
  onClick,
  title,
  variant = 'cyan',
  small = false,
  disabled = false,
  style = {},
}) {
  const [hov, setHov] = useState(false)
  const v = VARIANTS[variant] || VARIANTS.cyan

  return (
    <button
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => !disabled && setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        padding: small ? '7px 14px' : '11px 24px',
        fontSize: small ? 10 : 12,
        fontWeight: 700,
        letterSpacing: small ? 1.5 : 2.2,
        textTransform: 'uppercase',
        color: disabled ? 'rgba(180,200,220,0.35)' : v.text,
        background: disabled ? 'rgba(10,16,30,0.5)' : (hov ? v.bgHov : v.bg),
        border: `1.5px solid ${disabled ? 'rgba(150,180,210,0.16)' : v.border}`,
        borderRadius: 7,
        backdropFilter: 'blur(8px)',
        boxShadow: (!disabled && hov) ? `0 0 22px ${v.glow}, inset 0 0 12px ${v.glow}` : `0 0 10px ${v.glow}44`,
        transform: (!disabled && hov) ? 'translateY(-1px)' : 'none',
        transition: 'all 0.16s ease',
        cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        ...style,
      }}
    >
      {children}
    </button>
  )
}
