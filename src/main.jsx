import '@fontsource/exo-2/latin-400.css'
import '@fontsource/exo-2/latin-500.css'
import '@fontsource/exo-2/latin-600.css'
import '@fontsource/exo-2/latin-700.css'
import '@fontsource/orbitron/latin-500.css'
import '@fontsource/orbitron/latin-700.css'
import '@fontsource/orbitron/latin-800.css'
import '@fontsource/orbitron/latin-900.css'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles/global.css'
import SFX from './lib/sfx.js'
import { preloadGame } from './lib/preload.js'

document.addEventListener('pointerdown', SFX.unlock, { passive: true })
document.addEventListener('touchend', SFX.unlock, { passive: true })
document.addEventListener('keydown', SFX.unlock)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) SFX.suspend()
})

async function boot() {
  await preloadGame()
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode><App /></React.StrictMode>
  )
}
boot().catch(() => {
  const label = document.getElementById('boot-progress')
  if (label) {
    label.textContent = 'Loading failed. Check your connection and reload. '
    const retry = document.createElement('button')
    retry.textContent = 'Retry'
    retry.onclick = () => window.location.reload()
    label.appendChild(retry)
  }
})
