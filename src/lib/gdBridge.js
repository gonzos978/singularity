// Pause and audio are independent of the player's own pause/mute choices.
export function createGDBridge(getSdk, audio, { setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  let adPaused = false, hidden = false, busy = false, pending = null
  const listeners = new Set()
  const isPaused = () => adPaused || hidden
  const isBlocked = () => isPaused() || busy
  const notify = () => {
    audio.setPlatformMuted(isPaused())
    if (!isPaused()) audio.unlock()
    for (const fn of listeners) fn(isPaused(), isBlocked())
  }
  const onEvent = event => {
    switch (event?.name) {
      case 'SDK_GAME_PAUSE': adPaused = true; notify(); break
      case 'SDK_GAME_START':
      case 'SDK_ERROR':
      case 'AD_ERROR':
        adPaused = false; notify(); pending?.(); break
      // This build collects no personal data or analytics. The SDK handles consent.
    }
  }
  const bridge = {
    isPaused, isBlocked, onEvent,
    subscribe(fn) { listeners.add(fn); fn(isPaused(), isBlocked()); return () => listeners.delete(fn) },
    visibility(value) { hidden = !!value; notify() },
    whenActive() {
      if (!isPaused()) return Promise.resolve()
      return new Promise(resolve => {
        const fn = () => { if (!isPaused()) { listeners.delete(fn); resolve() } }
        listeners.add(fn)
      })
    },
    // Only UI click/release handlers call this, outside active play.
    async interstitial(action) {
      if (isBlocked()) return false
      const sdk = getSdk()
      if (typeof sdk?.showAd !== 'function') { action(); return true }
      busy = true; notify()
      let timer
      try {
        await new Promise(resolve => {
          let done = false
          const finish = () => { if (!done) { done = true; clearTimer(timer); pending = null; resolve() } }
          pending = finish
          // A blocked request must not trap the Play button; never time out a playing ad.
          timer = setTimer(() => { if (!adPaused) finish() }, 20000)
          try {
            const result = sdk.showAd()
            if (result?.then) result.then(finish, finish)
          } catch { finish() }
        })
      } finally {
        busy = false; adPaused = false; notify()
      }
      await bridge.whenActive()
      action()
      return true
    },
  }
  return bridge
}
