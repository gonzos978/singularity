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
import './styles/global.css'
import SFX from './lib/sfx.js'
import { platform } from './lib/platform.js'

document.addEventListener('pointerdown', SFX.unlock, { passive: true })
document.addEventListener('touchend', SFX.unlock, { passive: true })
document.addEventListener('keydown', SFX.unlock)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) SFX.suspend()
})

const root = document.getElementById('root')
root.textContent = 'Loading SINGULARITY…'
async function boot() {
  await platform.init(window.bridge)
  document.documentElement.lang = platform.language
  const { default: App } = await import('./App.jsx')
  ReactDOM.createRoot(root).render(<React.StrictMode><App /></React.StrictMode>)
}
boot().catch(error => {
  console.error('Game initialization failed', error?.message)
  root.replaceChildren()
  const message = document.createElement('p')
  message.textContent = 'Could not load the game or saved progress. Check your connection and reload.'
  const retry = document.createElement('button')
  retry.textContent = 'RELOAD GAME'
  retry.onclick = () => window.location.reload()
  root.append(message, retry)
})
window.addEventListener('online', () => platform.flush().catch(() => {}))
document.addEventListener('visibilitychange', () => { if (document.hidden) platform.flush().catch(() => {}) })
