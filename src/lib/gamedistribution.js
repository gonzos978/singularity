import SFX from './sfx.js'
import { createGDBridge } from './gdBridge.js'
export const gd = createGDBridge(() => window.gdsdk, SFX)
const queued = window.__gdEvents || []
window.__gdOnEvent = gd.onEvent
for (const event of queued) gd.onEvent(event)
delete window.__gdEvents
const visibility = () => gd.visibility(document.hidden)
document.addEventListener('visibilitychange', visibility)
visibility()
