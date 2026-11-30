import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GState } from '../src/game/GState.js'
import { advanceSimulation } from '../src/game/advanceSimulation.js'

test('same real game simulation after ten seconds at 30, 60, 144 and 165 Hz', () => {
  const results = [30, 60, 144, 165].map(hz => {
    const gs = new GState({ seed: 404, isDaily: true })
    let remainder = 0
    for (let frame = 0; frame < hz * 10; frame++) remainder = advanceSimulation(gs, 1000 / hz, remainder)
    return { time: gs.time, rail: gs.railAngle, orbs: gs.orbs.map(o => ({ col:o.col, dist:o.dist, vel:o.vel })), remaining:gs.spawnQueue.length }
  })
  for (const result of results.slice(1)) assert.deepEqual(result, results[0])
})

test('paused game does not progress and long frame stalls are bounded', () => {
  const gs = new GState({ seed: 404 })
  gs.paused = true
  advanceSimulation(gs, 1000)
  assert.equal(gs.time, 0)
  gs.paused = false
  advanceSimulation(gs, 1000)
  assert.ok(gs.time <= 0.100001)
  assert.ok(gs.time >= 0.099999)
})
