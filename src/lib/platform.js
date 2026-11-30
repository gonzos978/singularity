import { createCrazyGamesPlatform } from './crazygames-platform.js'
import SFX from './sfx.js'
export const platform = createCrazyGamesPlatform({
  onMute: SFX.setPlatformMuted,
  onError: (message, error) => console.warn(message, error?.code || error?.message || 'Unknown error'),
})
