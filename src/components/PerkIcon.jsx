// Custom glowing PNG icons (./assets/icons/*) + matching vector icons for every Quantum Perk

const PNG_ICONS = {
  ricochet:  './assets/icons/icon_bounce.png',
  optics:    './assets/hud/perk_ricochet.png',
  horizon:   './assets/icons/icon_gravity_well.png',
  gravity:   './assets/hud/perk_launch.png',
  cascade:   './assets/icons/icon_chain.png',
  echo:      './assets/icons/icon_chain.png',
  stasis:    './assets/hud/perk_slow.png',
  thrusters: './assets/hud/perk_launch.png',
}

export default function PerkIcon({ icon, size = 56, color = '#00e5ff' }) {
  const s = size
  if (PNG_ICONS[icon]) {
    return (
      <img
        src={PNG_ICONS[icon]}
        alt={icon}
        draggable={false}
        style={{
          width: s,
          height: s,
          objectFit: 'contain',
          display: 'block',
          filter: icon === 'gravity'
            ? 'hue-rotate(15deg) drop-shadow(0 0 8px rgba(0,229,255,0.5))'
            : icon === 'optics'
              ? 'hue-rotate(150deg) drop-shadow(0 0 8px rgba(0,229,255,0.5))'
              : 'drop-shadow(0 0 8px rgba(0,229,255,0.35))',
        }}
      />
    )
  }
  switch (icon) {
    case 'ricochet':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <line x1="10" y1="50" x2="54" y2="50" stroke="#00e5ff" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M14 55 L18 50 M22 55 L26 50 M30 55 L34 50 M38 55 L42 50 M46 55 L50 50" stroke="#00e5ff" strokeWidth="1.4" opacity="0.6" />
          <path d="M16 20 L32 48 L46 22" stroke="#ffbe2e" strokeWidth="2.6" strokeDasharray="4 3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="20" r="6" fill="#00e5ff" opacity="0.35" />
          <circle cx="16" cy="20" r="3.8" fill="#74f3ff" stroke="#ffffff" strokeWidth="1.2" />
          <path d="M46 10 L49 18 L57 16 L51 22 L56 29 L48 26 L45 33 L43 25 L36 26 L41 20 L38 13 L45 17 Z" fill="#ffbe2e" stroke="#ff5e1a" strokeWidth="1.4" />
        </svg>
      )
    case 'horizon':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <ellipse cx="32" cy="18" rx="22" ry="8" stroke="#74f3ff" strokeWidth="2" />
          <ellipse cx="32" cy="26" rx="14" ry="5" stroke="#74f3ff" strokeWidth="1.5" opacity="0.85" />
          <ellipse cx="32" cy="35" rx="8" ry="3" stroke="#ffbe2e" strokeWidth="1.5" opacity="0.9" />
          <ellipse cx="32" cy="45" rx="4.5" ry="1.8" stroke="#ffbe2e" strokeWidth="1.5" />
          <path d="M10 18 C16 26 26 35 28 54" stroke="#74f3ff" strokeWidth="1.8" />
          <path d="M54 18 C48 26 38 35 36 54" stroke="#74f3ff" strokeWidth="1.8" />
          <path d="M21 11 C24 24 29 36 30.5 54" stroke="#74f3ff" strokeWidth="1.2" opacity="0.6" />
          <path d="M43 11 C40 24 35 36 33.5 54" stroke="#74f3ff" strokeWidth="1.2" opacity="0.6" />
          <circle cx="32" cy="54" r="3" fill="#ffbe2e" />
        </svg>
      )
    case 'cascade':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <path d="M16 18 L34 30 L18 46 L46 46" stroke="#74f3ff" strokeWidth="2.4" strokeDasharray="5 3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="18" r="6" fill="#9b5cff" stroke="#e0c0ff" strokeWidth="1.8" />
          <circle cx="34" cy="30" r="6" fill="#2eff7a" stroke="#b8ffd4" strokeWidth="1.8" />
          <circle cx="18" cy="46" r="6" fill="#ff2ef5" stroke="#ffb8fc" strokeWidth="1.8" />
          <circle cx="46" cy="46" r="6" fill="#ff9e1b" stroke="#ffe1a8" strokeWidth="1.8" />
        </svg>
      )
    case 'gravity':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <ellipse cx="32" cy="44" rx="18" ry="6" stroke="#00e5ff" strokeWidth="2" />
          <ellipse cx="32" cy="44" rx="10" ry="3.2" stroke="#74f3ff" strokeWidth="1.4" opacity="0.7" />
          <path d="M32 42 L32 14" stroke="#00e5ff" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M21 24 L32 12 L43 24" stroke="#74f3ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15 34 C15 26 20 22 24 20" stroke="#32ff8a" strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M49 34 C49 26 44 22 40 20" stroke="#32ff8a" strokeWidth="1.8" strokeDasharray="3 3" />
        </svg>
      )
    case 'shatter':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <polygon points="32,10 50,20 50,44 32,54 14,44 14,20" stroke="#ffbe2e" strokeWidth="2.5" fill="rgba(255,190,46,0.12)" />
          <path d="M22 14 L34 29 L28 35 L42 50" stroke="#00e5ff" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M44 18 L36 28" stroke="#ffffff" strokeWidth="2" />
        </svg>
      )
    case 'stasis':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="20" stroke="#00e5ff" strokeWidth="2.4" strokeDasharray="6 3" />
          <circle cx="32" cy="32" r="13" stroke="#74f3ff" strokeWidth="1.8" />
          <path d="M32 22 L32 32 L40 36" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'siphon':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <polygon points="32,8 40,26 58,32 40,38 32,56 24,38 6,32 24,26" fill="rgba(255,190,46,0.2)" stroke="#ffbe2e" strokeWidth="2.2" />
          <circle cx="32" cy="32" r="6" fill="#fff0b3" />
        </svg>
      )
    case 'echo':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="7" fill="#e040fb" stroke="#ffffff" strokeWidth="1.6" />
          <circle cx="32" cy="32" r="14" stroke="#e040fb" strokeWidth="2" opacity="0.8" />
          <circle cx="32" cy="32" r="22" stroke="#9b5cff" strokeWidth="1.6" strokeDasharray="5 4" opacity="0.65" />
        </svg>
      )
    case 'thrusters':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <path d="M12 40 C20 20 38 14 52 14 L44 30 L52 34 L30 48 L32 36 Z" fill="rgba(50,255,138,0.2)" stroke="#32ff8a" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M10 46 L22 40 M14 52 L26 46" stroke="#00e5ff" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    case 'twin':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <circle cx="22" cy="24" r="9" fill="rgba(255,46,245,0.25)" stroke="#ff2ef5" strokeWidth="2.2" />
          <circle cx="42" cy="40" r="9" fill="rgba(0,229,255,0.25)" stroke="#00e5ff" strokeWidth="2.2" />
          <path d="M29 29 L35 35" stroke="#ffffff" strokeWidth="2.2" strokeDasharray="2 2" />
        </svg>
      )
    case 'optics':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <path d="M10 44 L28 18 L44 44 L56 18" stroke="#00e5ff" strokeWidth="2.4" strokeDasharray="4 3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="28" cy="18" r="4" fill="#ffbe2e" />
          <circle cx="44" cy="44" r="4" fill="#ffbe2e" />
          <circle cx="56" cy="18" r="5" fill="#74f3ff" stroke="#ffffff" strokeWidth="1.4" />
        </svg>
      )
    case 'antimatter':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <polygon points="32,10 54,48 10,48" fill="rgba(255,59,92,0.16)" stroke="#ffbe2e" strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="32" y1="22" x2="32" y2="35" stroke="#ff3b5c" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="32" cy="42" r="2.4" fill="#ff3b5c" />
        </svg>
      )
    case 'lance':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <path d="M12 52 L52 12" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M12 52 L52 12" stroke="#ff2ef5" strokeWidth="7" opacity="0.3" strokeLinecap="round" />
          <circle cx="52" cy="12" r="5" fill="#00e5ff" />
        </svg>
      )
    case 'lightning':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <path d="M36 8 L16 34 L30 34 L24 56 L48 28 L33 28 Z" fill="rgba(0,229,255,0.22)" stroke="#00e5ff" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      )
    case 'nova':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="10" fill="rgba(0,229,255,0.3)" stroke="#ffffff" strokeWidth="2" />
          <path d="M32 6 L32 16 M32 48 L32 58 M6 32 L16 32 M48 32 L58 32 M14 14 L21 21 M43 43 L50 50 M50 14 L43 21 M21 43 L14 50" stroke="#74f3ff" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    case 'harvest':
    default:
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="16" stroke={color} strokeWidth="2.4" />
          <circle cx="32" cy="32" r="7" fill={color} opacity="0.7" />
          <path d="M32 8 L32 18 M32 46 L32 56" stroke="#ffbe2e" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )
  }
}
