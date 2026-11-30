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
import { platform } from './lib/platform.js'
import { loadCrazyGamesScript, isCrazyGamesContext } from './lib/crazygames-platform.js'

document.addEventListener('pointerdown', SFX.unlock, { passive: true })
document.addEventListener('touchend', SFX.unlock, { passive: true })
document.addEventListener('keydown', SFX.unlock)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) SFX.suspend()
})

const root = document.getElementById('root')
root.textContent = 'Loading SINGULARITY…'
async function boot() {
  let sdk
  try { sdk = await loadCrazyGamesScript() }
  catch (error) {
    if (isCrazyGamesContext()) throw error
    // Standalone/Firebase remains playable if the platform script is blocked.
  }
  try { await platform.init(sdk) }
  catch (error) {
    if (isCrazyGamesContext() || sdk?.environment !== 'disabled') throw error
    await platform.init()
  }
  platform.loadingStart()
  ReactDOM.createRoot(root).render(<React.StrictMode><App /></React.StrictMode>)
  requestAnimationFrame(() => platform.loadingStop())
}
boot().catch(error => {
  console.error('Game initialization failed', error?.code || error?.message)
  root.replaceChildren()
  const message = document.createElement('p')
  message.textContent = 'Could not load your saved progress. Please reload to try again.'
  const retry = document.createElement('button')
  retry.textContent = 'RELOAD GAME'
  retry.onclick = () => window.location.reload()
  root.append(message, retry)
})
