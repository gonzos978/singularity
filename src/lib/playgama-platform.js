export const SAVE_KEYS = ['singularity_meta_v1', 'singularity_runs_v1', 'singularity_daily_v1', 'singularity_achv_v1', 'singularity_stats_v1']

export function createPlaygamaPlatform({ onMute = () => {}, onError = console.warn } = {}) {
  let sdk, initialized = false, ready = false, active = false, language = 'en'
  let hostPaused = false, audioEnabled = true, adBusy = false, saveError = null
  let inFlight = null, adPromise = null, finishAd
  const cache = new Map(), dirty = new Map(), listeners = new Set(), saveListeners = new Set()
  const blocked = () => hostPaused || adBusy
  const update = () => {
    onMute(!audioEnabled || blocked())
    for (const fn of listeners) fn(blocked())
  }
  const reportSave = error => { saveError = error; for (const fn of saveListeners) fn(error) }
  const message = name => { try { sdk.platform.sendMessage(name) } catch (e) { onError(e) } }
  async function flush() {
    if (inFlight) { await inFlight; return dirty.size ? flush() : undefined }
    if (!dirty.size) return
    const batch = new Map(dirty); dirty.clear()
    inFlight = Promise.resolve().then(() => sdk.storage.set([...batch.keys()], [...batch.values()]))
      .then(() => reportSave(null))
      .catch(error => {
        for (const [key, value] of batch) if (!dirty.has(key)) dirty.set(key, value)
        reportSave(error); throw error
      }).finally(() => { inFlight = null })
    await inFlight
    if (dirty.size) return flush()
  }
  return {
    async init(candidate) {
      if (initialized) return
      if (!candidate) throw new Error('Playgama Bridge could not load')
      await candidate.initialize()
      const values = await candidate.storage.get(SAVE_KEYS)
      if (!Array.isArray(values) || values.length !== SAVE_KEYS.length) throw new Error('Invalid saved-progress response')
      values.forEach((v, i) => {
        if (v != null) { const raw = typeof v === 'string' ? v : JSON.stringify(v); JSON.parse(raw); cache.set(SAVE_KEYS[i], raw) }
      })
      sdk = candidate
      const requestedLanguage = String(sdk.platform.language || 'en').toLowerCase().split('-')[0]
      language = ['en'].includes(requestedLanguage) ? requestedLanguage : 'en'
      hostPaused = !!sdk.platform.isPaused
      audioEnabled = sdk.platform.isAudioEnabled !== false
      sdk.platform.on(sdk.EVENT_NAME.PAUSE_STATE_CHANGED, value => { hostPaused = !!value; update() })
      sdk.platform.on(sdk.EVENT_NAME.AUDIO_STATE_CHANGED, value => { audioEnabled = !!value; update() })
      sdk.advertisement.on(sdk.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, state => {
        if (state === 'loading' || state === 'opened') adBusy = true
        else if (state === 'closed' || state === 'failed') {
          adBusy = false; const finish = finishAd; finishAd = null; adPromise = null; finish?.()
        }
        update()
      })
      initialized = true; update()
    },
    get language() { return language },
    get isPaused() { return blocked() },
    get isTouchDevice() { return sdk?.device?.type === 'mobile' || sdk?.device?.type === 'tablet' },
    getItem(key) { if (!initialized) throw new Error('Progress is not loaded'); return cache.get(key) ?? null },
    setItem(key, value) {
      if (!initialized) throw new Error('Progress is not loaded')
      if (cache.get(key) === value) return
      cache.set(key, value); dirty.set(key, value)
      queueMicrotask(() => flush().catch(onError))
    },
    flush,
    subscribePause(fn) { listeners.add(fn); fn(blocked()); return () => listeners.delete(fn) },
    subscribeSaveError(fn) { saveListeners.add(fn); fn(saveError); return () => saveListeners.delete(fn) },
    gameReady() { if (!ready) { ready = true; message('game_ready') } },
    gameplayStart() { if (!active && !blocked()) { active = true; message('gameplay_started') } },
    gameplayStop() { if (active) { active = false; message('gameplay_stopped') } },
    async interstitial(placement) {
      if (!sdk.advertisement.isInterstitialSupported) return
      if (adPromise) return adPromise
      this.gameplayStop()
      adBusy = true; update()
      adPromise = new Promise(resolve => { finishAd = resolve })
      const pending = adPromise
      try { sdk.advertisement.showInterstitial(placement) }
      catch (error) { adBusy = false; adPromise = null; const finish = finishAd; finishAd = null; update(); finish?.(); onError(error) }
      return pending
    },
  }
}
