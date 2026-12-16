import SFX from './sfx.js'
import { createGamePixBridge } from './gamepixBridge.js'
export const gamepix = createGamePixBridge(window.GamePix, SFX)
const visibility = () => gamepix.visibility(document.hidden)
document.addEventListener('visibilitychange', visibility)
visibility()
