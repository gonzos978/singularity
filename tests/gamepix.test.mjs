import test from 'node:test'
import assert from 'node:assert/strict'
import { createGamePixBridge } from '../src/lib/gamepixBridge.js'
function harness(overrides = {}) {
 const events={},mutes=[],signals=[]
 const sdk={events:{on:(name,fn)=>{events[name]=fn}},lifecycle:{loaded:async()=>signals.push('loaded'),gameStart:()=>signals.push('start'),loading:v=>signals.push(v)},ads:{interstitial:async()=>({success:false})},...overrides}
 const bridge=createGamePixBridge(sdk,{setPlatformMuted:v=>mutes.push(v),unlock:()=>{}})
 return {bridge,events,mutes,signals,sdk}
}
test('SDK loaded precedes gameplay start and readiness is sent once',async()=>{
 const {bridge,signals}=harness()
 bridge.start();assert.deepEqual(signals,[])
 await Promise.all([bridge.ready(),bridge.ready()]);bridge.start()
 assert.deepEqual(signals,['loaded','start'])
})
test('SDK and document pause reasons overlap and repeated events are idempotent',async()=>{
 const {bridge,events}=harness()
 events.pause();events.pause();assert.equal(bridge.isPaused(),true)
 bridge.visibility(true);events.resume();assert.equal(bridge.isPaused(),true)
 let resumed=false;const wait=bridge.whenActive().then(()=>resumed=true)
 await Promise.resolve();assert.equal(resumed,false)
 bridge.visibility(false);await wait;assert.equal(resumed,true)
 events.resume();assert.equal(bridge.isPaused(),false)
})
test('interstitial blocks duplicate taps and waits for the SDK before continuing',async()=>{
 const {bridge,events,sdk}=harness();let finish,calls=0,actions=0
 sdk.ads.interstitial=()=>{calls++;events.pause();return new Promise(resolve=>{finish=()=>{events.resume();resolve({success:true})}})}
 await bridge.ready()
 const first=bridge.interstitial(()=>actions++);await Promise.resolve()
 await bridge.interstitial(()=>actions++)
 assert.equal(calls,1);assert.equal(actions,0);assert.equal(bridge.isPaused(),true)
 finish();await first
 assert.equal(actions,1);assert.equal(bridge.isBlocked(),false)
})
test('no fill and rejected ads both allow continuation',async()=>{
 for(const ad of [async()=>({success:false}),async()=>{throw new Error('offline')}]){
  const {bridge}=harness({ads:{interstitial:ad}});let actions=0
  await bridge.interstitial(()=>actions++)
  assert.equal(actions,1);assert.equal(bridge.isBlocked(),false)
 }
})
test('SDK unavailable remains playable with browser saves',async()=>{
 const bridge=createGamePixBridge(undefined,{setPlatformMuted:()=>{},unlock:()=>{}})
 let actions=0;await bridge.interstitial(()=>actions++)
 assert.equal(actions,1)
})

test('standalone sound events mute without pausing and preserve overlapping pause reasons',()=>{
 const {bridge,events,mutes}=harness()
 events.soundOff();assert.equal(bridge.isPaused(),false);assert.equal(mutes.at(-1),true)
 events.pause();events.soundOn();assert.equal(mutes.at(-1),true)
 events.resume();assert.equal(mutes.at(-1),false)
 events.soundOff();bridge.visibility(true);events.soundOn();assert.equal(mutes.at(-1),true)
 bridge.visibility(false);assert.equal(mutes.at(-1),false)
})
