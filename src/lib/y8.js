import SFX from './sfx.js'

let sdk = null
let initialized = false
let busy = false

export function initY8() {
  const ready = () => {
    if (initialized || !window.y8?.sdk) return
    initialized = true
    try {
      sdk = window.y8.sdk()
      const instance = sdk
      sdk = null
      Promise.resolve(instance.init({ appId: '6b22b8c61d2513b57f715dc6', autoLogin: true }, {
        gameId: '302075', preloadAdBreaks: 'on', sound: 'on', onReady: () => {},
      })).then(() => { sdk = instance }).catch(() => {})
      instance.onAuth(() => {}) // Guest play and local saves remain available.
    } catch { sdk = null }
  }
  window.addEventListener('y8sdk.ready', ready, { once: true })
  if (window.y8?.emitReadyEvent) window.y8.emitReadyEvent()
}

// Only called by launch/retry buttons while no simulation is mounted.
export function launchWithAd(launch) {
  if (busy) return
  if (!sdk) { launch(); return }
  busy = true
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    busy = false
    SFX.setPlatformMuted(false)
    launch()
  }
  try {
    Promise.resolve(sdk.showAd({
      type: 'next', name: 'launch-run',
      beforeAd: () => SFX.setPlatformMuted(true),
      afterAd: () => SFX.setPlatformMuted(false),
      adBreakDone: finish,
    })).catch(finish)
  } catch { finish() }
}
