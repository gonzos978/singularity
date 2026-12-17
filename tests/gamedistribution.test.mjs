import test from 'node:test'
import assert from 'node:assert/strict'
import { createGDBridge } from '../src/lib/gdBridge.js'
function setup(sdk) {
 const mutes=[],timers=[]
 const gd=createGDBridge(()=>sdk,{setPlatformMuted:v=>mutes.push(v),unlock:()=>{}},{setTimer:fn=>{timers.push(fn);return fn},clearTimer:()=>{}})
 return {gd,mutes,timers}
}
test('missing SDK and methods do not block starting a run',async()=>{
 for(const sdk of [undefined,{}]){const {gd}=setup(sdk);let n=0;await gd.interstitial(()=>n++);assert.equal(n,1)}
})
test('pre-roll waits for completion, mutes only on SDK pause, and prevents duplicate requests',async()=>{
 let request,resolveAd,calls=0
 const {gd,mutes}=setup({showAd:()=>{calls++;return new Promise(resolve=>{resolveAd=resolve})}})
 let starts=0;request=gd.interstitial(()=>starts++)
 assert.equal(mutes.at(-1),false);assert.equal(gd.isBlocked(),true)
 await gd.interstitial(()=>starts++);assert.equal(calls,1)
 gd.onEvent({name:'SDK_GAME_PAUSE'});assert.equal(gd.isPaused(),true);assert.equal(mutes.at(-1),true)
 gd.onEvent({name:'SDK_GAME_START'});resolveAd();await request
 assert.equal(starts,1);assert.equal(gd.isBlocked(),false);assert.equal(mutes.at(-1),false)
})
test('rejected ad and synchronous error both continue once',async()=>{
 for(const showAd of [()=>Promise.reject('blocked'),()=>{throw new Error('offline')}]){
  const {gd}=setup({showAd});let n=0;await gd.interstitial(()=>n++);assert.equal(n,1);assert.equal(gd.isPaused(),false)
 }
})
test('hidden page stays paused after the ad ends and resumes after visibility returns',async()=>{
 const {gd}=setup({showAd:()=>undefined});let n=0
 const pending=gd.interstitial(()=>n++);gd.onEvent({name:'SDK_GAME_PAUSE'});gd.visibility(true)
 gd.onEvent({name:'SDK_GAME_START'});await Promise.resolve();await Promise.resolve()
 assert.equal(n,0);assert.equal(gd.isPaused(),true)
 gd.visibility(false);await pending;assert.equal(n,1)
})
test('SDK ad error releases a legacy callback-only request',async()=>{
 const {gd}=setup({showAd:()=>undefined});let n=0
 const pending=gd.interstitial(()=>n++);gd.onEvent({name:'SDK_GAME_PAUSE'});gd.onEvent({name:'AD_ERROR'})
 await pending;assert.equal(n,1);assert.equal(gd.isPaused(),false)
})
test('request watchdog unblocks no-response requests but never interrupts a playing ad',async()=>{
 const {gd,timers}=setup({showAd:()=>undefined});let n=0
 const first=gd.interstitial(()=>n++);timers[0]();await first;assert.equal(n,1)
 const second=gd.interstitial(()=>n++);gd.onEvent({name:'SDK_GAME_PAUSE'});timers[1]();await Promise.resolve()
 assert.equal(n,1);assert.equal(gd.isPaused(),true)
 gd.onEvent({name:'SDK_GAME_START'});await second;assert.equal(n,2)
})
