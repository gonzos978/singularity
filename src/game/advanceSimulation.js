// Keep simulation behavior independent of the display refresh rate.
const STEP_MS = 1000 / 60
export function advanceSimulation(state, elapsedMs, remainder = 0) {
  let pending = remainder + Math.max(0, Math.min(elapsedMs, 100))
  while (pending + 0.000001 >= STEP_MS) {
    state.tick(1)
    pending -= STEP_MS
  }
  return Math.max(0, pending)
}
