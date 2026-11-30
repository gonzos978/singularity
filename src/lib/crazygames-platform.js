const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js'

export function isCrazyGamesContext(win = globalThis.window, doc = globalThis.document) {
  const origins = [win?.location?.hostname, ...(win?.location?.ancestorOrigins || []), doc?.referrer]
  return origins.some(value => {
    try { return /(^|\.)crazygames\.[a-z.]+$/i.test(new URL(value.includes('://') ? value : `https://${value}`).hostname) } catch { return false }
  })
}

export function createCrazyGamesPlatform({ localStorage = () => globalThis.localStorage, onMute = () => {}, onError = () => {} } = {}) {
  let sdk = null
  let initialized = false
  let active = false
  let loading = false
  let settingsListener = null
  const storageListeners = new Set()
  const reportStorageError = error => {
    onError('Progress storage failed', error)
    for (const listener of storageListeners) listener(error)
  }
  function callGame(method) {
    if (!sdk) return
    try { sdk.game[method]() } catch (error) { onError(`CrazyGames ${method} failed`, error) }
  }
  return {
    async init(candidate) {
      if (initialized) return
      if (!candidate) { initialized = true; return }
      await candidate.init()
      if (candidate.environment === 'disabled') { initialized = true; return }
      // Do not mount the game or fall back to a different save if Data is disabled.
      candidate.data.getItem('singularity_meta_v1')
      settingsListener = settings => onMute(!!settings.muteAudio)
      settingsListener(candidate.game.settings || {})
      candidate.game.addSettingsChangeListener(settingsListener)
      sdk = candidate
      initialized = true
    },
    get environment() { return sdk?.environment || 'standalone' },
    getStorage() {
      if (!initialized) throw Error('Progress storage requested before SDK initialization')
      return sdk ? sdk.data : localStorage()
    },
    reportStorageError,
    subscribeStorageErrors(listener) { storageListeners.add(listener); return () => storageListeners.delete(listener) },
    gameplayStart() { if (!active) { callGame('gameplayStart'); active = true } },
    gameplayStop() { if (active) { callGame('gameplayStop'); active = false } },
    loadingStart() { if (!loading) { callGame('loadingStart'); loading = true } },
    loadingStop() { if (loading) { callGame('loadingStop'); loading = false } },
    dispose() {
      this.gameplayStop()
      this.loadingStop()
      if (sdk && settingsListener) sdk.game.removeSettingsChangeListener(settingsListener)
    },
  }
}

export function loadCrazyGamesScript(doc = document, win = window, timeoutMs = 8000) {
  if (win.CrazyGames?.SDK) return Promise.resolve(win.CrazyGames.SDK)
  return new Promise((resolve, reject) => {
    const script = doc.createElement('script')
    script.src = SDK_URL
    script.async = true
    const timeout = setTimeout(() => { script.remove(); reject(Error('CrazyGames SDK load timed out')) }, timeoutMs)
    script.onload = () => { clearTimeout(timeout); win.CrazyGames?.SDK ? resolve(win.CrazyGames.SDK) : reject(Error('CrazyGames SDK is unavailable')) }
    script.onerror = () => { clearTimeout(timeout); script.remove(); reject(Error('CrazyGames SDK could not be loaded')) }
    doc.head.appendChild(script)
  })
}
