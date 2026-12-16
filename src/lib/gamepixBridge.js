// The SDK must load before the application reads localStorage.
export function createGamePixBridge(sdk, audio) {
  let sdkPaused = false, hidden = false, soundOff = false, busy = false, loaded = false
  let readyPromise
  const listeners = new Set()
  const isPaused = () => sdkPaused || hidden
  const isBlocked = () => isPaused() || busy
  const notify = () => {
    audio.setPlatformMuted(isPaused() || soundOff)
    if (!isPaused() && !soundOff) audio.unlock()
    for (const fn of listeners) fn(isPaused(), isBlocked())
  }
  const pause = () => { sdkPaused = true; notify() }
  const resume = () => { sdkPaused = false; notify() }
  sdk?.events?.on('pause', pause)
  sdk?.events?.on('resume', resume)
  // The Player also sends standalone audio controls around overlays and tab changes.
  const mute = () => { soundOff = true; notify() }
  const unmute = () => { soundOff = false; notify() }
  sdk?.events?.on('soundOff', mute)
  sdk?.events?.on('soundOn', unmute)
  // Player validation also checks the legacy audio callbacks. Both paths are idempotent.
  if (sdk) { sdk.soundOff = mute; sdk.soundOn = unmute }

  const bridge = {
    isPaused, isBlocked,
    subscribe(fn) { listeners.add(fn); fn(isPaused(), isBlocked()); return () => listeners.delete(fn) },
    visibility(value) { hidden = !!value; notify() },
    progress(value) { try { sdk?.lifecycle?.loading(value) } catch {} },
    ready() {
      if (!readyPromise) readyPromise = (async () => {
        try { await sdk?.lifecycle?.loaded() } catch {}
        loaded = true
      })()
      return readyPromise
    },
    start() { if (loaded) { try { sdk?.lifecycle?.gameStart() } catch {} } },
    moment(won) {
      if (!loaded) return
      try { won ? sdk?.happyMoment?.('sector_complete') : sdk?.sadMoment?.('game_over') } catch {}
    },
    // Requests come from natural breaks only. The SDK owns pause/resume during the ad.
    async interstitial(action) {
      if (isBlocked()) return false
      busy = true; notify()
      try {
        await bridge.ready()
        await sdk?.ads?.interstitial()
      } catch {
        // Offline, no fill, and ad blockers never prevent the next level/run.
      } finally {
        busy = false; notify()
      }
      await bridge.whenActive()
      action()
      return true
    },
    whenActive() {
      if (!isPaused()) return Promise.resolve()
      return new Promise(resolve => {
        const fn = () => { if (!isPaused()) { listeners.delete(fn); resolve() } }
        listeners.add(fn)
      })
    },
  }
  return bridge
}
