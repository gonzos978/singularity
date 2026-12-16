import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const source = await readFile(new URL('../src/lib/y8.js', import.meta.url), 'utf8')
async function harness(api) {
  const listeners = new Map(), mutes = []
  globalThis.window = { addEventListener: (name, cb) => listeners.set(name, cb), y8: api && {
    sdk: () => api, emitReadyEvent: () => listeners.get('y8sdk.ready')?.(),
  } }
  globalThis.__y8Mute = value => mutes.push(value)
  const module = await import('data:text/javascript,' + encodeURIComponent(source.replace("import SFX from './sfx.js'", 'const SFX = { setPlatformMuted: value => globalThis.__y8Mute(value) }') + '\n// ' + Math.random()))
  module.initY8()
  await new Promise(resolve => setImmediate(resolve))
  return { module, mutes }
}
test('SDK unavailable keeps guest launch playable', async () => {
  const { module } = await harness(null)
  let launches = 0
  module.launchWithAd(() => launches++)
  assert.equal(launches, 1)
})
test('ad callback mutes and duplicate clicks cannot launch twice', async () => {
  let calls = 0, callbacks
  const { module, mutes } = await harness({ init: () => {}, onAuth: () => {}, showAd: options => { calls++; callbacks = options } })
  let launches = 0
  module.launchWithAd(() => launches++)
  module.launchWithAd(() => launches++)
  assert.equal(calls, 1)
  assert.deepEqual(mutes, [])
  callbacks.beforeAd()
  assert.equal(launches, 0)
  callbacks.afterAd(); callbacks.adBreakDone(); callbacks.adBreakDone()
  assert.equal(launches, 1)
  assert.deepEqual(mutes, [true, false, false])
})
test('ad rejection falls through and clears mute', async () => {
  const { module, mutes } = await harness({ init: () => {}, onAuth: () => {}, showAd: () => Promise.reject('blocked') })
  let launches = 0
  module.launchWithAd(() => launches++)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(launches, 1)
  assert.deepEqual(mutes, [false])
})
test('initialization rejection keeps guest launch playable', async () => {
  const { module } = await harness({ init: () => Promise.reject('offline'), onAuth: () => {} })
  let launches = 0
  module.launchWithAd(() => launches++)
  assert.equal(launches, 1)
})
