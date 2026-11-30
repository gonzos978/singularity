import { useState } from 'react'

export default function GoldButton({ onClick, children, variant = 'gold', small = false }) {
  const [hov, setHov] = useState(false)

  const colors = {
    gold:    { border: hov ? '#d4af37' : 'rgba(212,175,55,.4)',  color: hov ? '#d4af37' : '#c9a227' },
    green:   { border: hov ? '#2ecc71' : 'rgba(46,204,113,.4)',  color: hov ? '#2ecc71' : '#27ae60' },
    red:     { border: hov ? '#e74c3c' : 'rgba(231,76,60,.4)',   color: hov ? '#e74c3c' : '#c0392b' },
    ghost:   { border: hov ? '#8fbc8f' : 'rgba(143,188,143,.3)', color: hov ? '#a8d8a8' : '#8fbc8f' },
  }
  const c = colors[variant] || colors.gold

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov ? 'rgba(212,175,55,.07)' : 'transparent',
        border: `1.5px solid ${c.border}`,
        color: c.color,
        borderRadius: 6,
        padding: small ? '6px 16px' : '11px 28px',
        fontSize: small ? 10 : 11,
        letterSpacing: 2.5,
        transition: 'all .15s ease',
        transform: hov ? 'translateY(-1px)' : 'none',
        boxShadow: hov ? `0 4px 16px ${c.border}30` : 'none',
      }}
    >
      {children}
    </button>
  )
}
