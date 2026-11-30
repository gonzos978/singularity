import test from 'node:test'
import assert from 'node:assert/strict'
import { createPlaygamaPlatform, SAVE_KEYS } from '../src/lib/playgama-platform.js'
function fixture({ saved = [], supported = true, audio = true, paused = false, set } = {}) {
  const events = {}, calls = [], writes = [], mutes = []
  const sdk = {
    initialize: async () => calls.push('init'),
    EVENT_NAME: { PAUSE_STATE_CHANGED:'pause', AUDIO_STATE_CHANGED:'audio', INTERSTITIAL_STATE_CHANGED:'ad' },
    platform: { language:'fr', isAudioEnabled:audio, isPaused:paused, on:(n,f)=>events[n]=f, sendMessage:n=>calls.push(n) },
    device:{type:'mobile'},
    storage: { get:async keys=>{ calls.push([...keys]); return keys.map((_,i)=>saved[i]??null) }, set:set || (async (keys,values)=>writes.push([keys,values])) },
    advertisement:{ isInterstitialSupported:supported, on:(n,f)=>events[n]=f, showInterstitial:n=>{calls.push(n);events.ad('opened')} },
  }
  return {sdk,events,calls,writes,mutes,platform:createPlaygamaPlatform({onMute:v=>mutes.push(v),onError:()=>{}})}
}
test('preloads all progress once through Bridge; chooses English fallback from SDK language',async()=>{
  const f=fixture({saved:['{"stardust":42}']});
  assert.throws(()=>f.platform.getItem(SAVE_KEYS[0]));
  await f.platform.init(f.sdk);
  assert.deepEqual(f.calls,['init',SAVE_KEYS]);
  assert.equal(JSON.parse(f.platform.getItem(SAVE_KEYS[0])).stardust,42);
  assert.equal(f.platform.language,'en'); assert.equal(f.platform.isTouchDevice,true);
});
test('failed or corrupt saves prevent initialization instead of overwriting progress',async()=>{
  const f=fixture({saved:['broken json']}); await assert.rejects(f.platform.init(f.sdk));
  assert.throws(()=>f.platform.setItem(SAVE_KEYS[0],'{}')); assert.equal(f.writes.length,0);
});
test('batches changed keys in one write, suppresses identical writes',async()=>{
  const f=fixture();await f.platform.init(f.sdk);
  f.platform.setItem(SAVE_KEYS[0],'1'); f.platform.setItem(SAVE_KEYS[1],'2');
  await f.platform.flush(); assert.deepEqual(f.writes,[[SAVE_KEYS.slice(0,2),['1','2']]]);
  f.platform.setItem(SAVE_KEYS[0],'1');await f.platform.flush();assert.equal(f.writes.length,1);
});
test('failed writes retain latest values for retry and expose save error',async()=>{
  let fail=true;const writes=[];
  const f=fixture({set:async(k,v)=>{if(fail)throw Error('offline');writes.push([k,v])}});
  await f.platform.init(f.sdk);const errors=[];f.platform.subscribeSaveError(e=>errors.push(e));
  f.platform.setItem(SAVE_KEYS[0],'1'); await assert.rejects(f.platform.flush());
  fail=false; f.platform.setItem(SAVE_KEYS[0],'2');await f.platform.flush();
  assert.equal(writes.at(-1)[1][0],'2');assert.equal(errors.at(-1),null);
});
test('serialized writes cannot overwrite a newer save with an older one',async()=>{
  let resolve;const writes=[];
  const f=fixture({set:(keys,values)=>{writes.push(values);return writes.length===1?new Promise(r=>resolve=r):Promise.resolve()}});
  await f.platform.init(f.sdk);f.platform.setItem(SAVE_KEYS[0],'1');
  const pending=f.platform.flush();await Promise.resolve();f.platform.setItem(SAVE_KEYS[0],'2');
  resolve();await pending;assert.deepEqual(writes,[['1'],['2']]);
});
test('initial audio and host pause remain authoritative; gameplay messages deduplicate',async()=>{
  const f=fixture({audio:false,paused:true});await f.platform.init(f.sdk);
  assert.equal(f.mutes.at(-1),true);f.platform.gameplayStart();assert.ok(!f.calls.includes('gameplay_started'));
  f.events.pause(false);assert.equal(f.mutes.at(-1),true);f.events.audio(true);assert.equal(f.mutes.at(-1),false);
  f.platform.gameReady();f.platform.gameReady();f.platform.gameplayStart();f.platform.gameplayStart();f.platform.gameplayStop();
  assert.deepEqual(f.calls.slice(2),['game_ready','gameplay_started','gameplay_stopped']);
});
test('interstitial keeps input/audio blocked until closed or failed and does not override host mute',async()=>{
  const f=fixture({audio:false});await f.platform.init(f.sdk);
  const pending=f.platform.interstitial('run_end');assert.equal(f.platform.isPaused,true);
  f.events.ad('closed');await pending;assert.equal(f.platform.isPaused,false);assert.equal(f.mutes.at(-1),true);
  const next=f.platform.interstitial('return_menu');f.events.ad('failed');await next;assert.equal(f.platform.isPaused,false);
});
test('unsupported interstitials continue immediately',async()=>{
  const f=fixture({supported:false});await f.platform.init(f.sdk);await f.platform.interstitial('run_end');assert.equal(f.platform.isPaused,false);
});
