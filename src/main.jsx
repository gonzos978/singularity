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
import { initY8 } from './lib/y8.js'

initY8()

document.addEventListener('pointerdown', SFX.unlock, { passive: true })
document.addEventListener('touchend', SFX.unlock, { passive: true })
document.addEventListener('keydown', SFX.unlock)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) SFX.suspend()
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
