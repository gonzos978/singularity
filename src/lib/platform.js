import { createPlaygamaPlatform } from './playgama-platform.js'
import SFX from './sfx.js'
export const platform = createPlaygamaPlatform({ onMute: SFX.setPlatformMuted, onError: error => console.warn('Platform request failed', error?.message || error) })
