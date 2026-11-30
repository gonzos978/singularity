import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCrazyGamesPlatform, isCrazyGamesContext } from '../src/lib/crazygames-platform.js'

function fixture(environment = 'crazygames') {
  const data = new Map([['singularity_meta_v1', '{"stardust":42}']])
  const local = new Map([['singularity_meta_v1', '{"stardust":1}']])
  const events = [], mute = []
  let listener
  const sdk = { environment, init: async () => {}, data, game: {
    settings: { muteAudio: true },
    addSettingsChangeListener: fn => { listener = fn }, removeSettingsChangeListener: () => {},
    gameplayStart: () => events.push('start'), gameplayStop: () => events.push('stop'),
    loadingStart: () => events.push('loadingStart'), loadingStop: () => events.push('loadingStop'),
  } }
  data.getItem = key => data.get(key) ?? null; data.setItem = (key, value) => data.set(key, value)
  local.getItem = key => local.get(key) ?? null; local.setItem = (key, value) => local.set(key, value)
  const platform = createCrazyGamesPlatform({ localStorage: () => local, onMute: value => mute.push(value) })
  return { sdk, data, local, events, mute, platform, changeSettings: value => listener(value) }
}

test('waits for SDK initialization before reading cloud data', async () => {
  const f = fixture(); let release; let reads = 0
  f.sdk.init = () => new Promise(resolve => { release = resolve })
  f.sdk.data.getItem = () => { reads++; return null }
  const pending = f.platform.init(f.sdk)
  assert.throws(() => f.platform.getStorage(), /before SDK/)
  assert.equal(reads, 0)
  release(); await pending
  assert.equal(reads, 1)
  assert.equal(f.platform.getStorage(), f.sdk.data)
})

test('SDK saves are authoritative for guests and accounts; no local import or dual write', async () => {
  const f = fixture(); await f.platform.init(f.sdk)
  assert.equal(JSON.parse(f.platform.getStorage().getItem('singularity_meta_v1')).stardust, 42)
  f.platform.getStorage().setItem('singularity_meta_v1', '{"stardust":45}')
  assert.equal(JSON.parse(f.data.get('singularity_meta_v1')).stardust, 45)
  assert.equal(JSON.parse(f.local.get('singularity_meta_v1')).stardust, 1)
})

test('disabled environment uses standalone local save', async () => {
  const f = fixture('disabled'); await f.platform.init(f.sdk)
  assert.equal(f.platform.environment, 'standalone')
  assert.equal(f.platform.getStorage(), f.local)
  assert.deepEqual(f.mute, [])
})

test('data module failure prevents startup instead of replacing progress with a local save', async () => {
  const f = fixture(); f.sdk.data.getItem = () => { throw Error('dataModuleDisabled') }
  await assert.rejects(f.platform.init(f.sdk), /dataModuleDisabled/)
  assert.throws(() => f.platform.getStorage(), /before SDK/)
})

test('deduplicates gameplay and loading transitions, propagates platform settings', async () => {
  const f = fixture(); await f.platform.init(f.sdk)
  assert.deepEqual(f.mute, [true])
  f.changeSettings({ muteAudio: false }); assert.deepEqual(f.mute, [true, false])
  f.platform.loadingStart(); f.platform.loadingStart(); f.platform.loadingStop(); f.platform.loadingStop()
  f.platform.gameplayStart(); f.platform.gameplayStart(); f.platform.gameplayStop(); f.platform.gameplayStop()
  f.platform.gameplayStart(); f.platform.dispose()
  assert.deepEqual(f.events, ['loadingStart','loadingStop','start','stop','start','stop'])
})

test('detects CrazyGames embedded context without accessing parent page', () => {
  assert.equal(isCrazyGamesContext({location:{hostname:'game.crazygames.com',ancestorOrigins:[]}},{}), true)
  assert.equal(isCrazyGamesContext({location:{hostname:'cdn.example.com',ancestorOrigins:['https://www.crazygames.com']}},{}), true)
  assert.equal(isCrazyGamesContext({location:{hostname:'game.web.app',ancestorOrigins:[]}},{}), false)
})
