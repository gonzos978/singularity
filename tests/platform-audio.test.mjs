import { test } from 'node:test'
import assert from 'node:assert/strict'
import SFX from '../src/lib/sfx.js'

test('platform mute overrides toggle and silences already-playing audio through master gain', () => {
  const gains = []
  class AudioContext {
    currentTime=0; state='running'; destination={}
    createGain(){ const gain = {value:1,setValueAtTime(v){this.value=v},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}; const node={gain,connect(){}}; gains.push(node); return node }
    createOscillator(){return {frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){}}}
  }
  globalThis.window = {AudioContext}
  SFX.shoot()
  const master = gains[1]
  SFX.setPlatformMuted(true)
  assert.equal(master.gain.value, 0)
  assert.equal(SFX.toggleMute(), true)
  SFX.setPlatformMuted(false)
  assert.equal(master.gain.value, 1)
  assert.equal(SFX.toggleMute(), true)
  SFX.setPlatformMuted(true); SFX.setPlatformMuted(false)
  assert.equal(SFX.isMuted(), true)
  assert.equal(master.gain.value, 0)
})
