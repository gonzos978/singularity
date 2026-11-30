import {test} from 'node:test'
import assert from 'node:assert/strict'
import {platform} from '../src/lib/platform.js'
import {loadMeta, addStardust, recordRun, loadRuns, grantAchievement, loadAchievements} from '../src/lib/persistence.js'

test('real progression reads existing SDK saves and persists currency, runs and achievements there', async () => {
 const store=new Map([['singularity_meta_v1',JSON.stringify({stardust:90,unlockedShips:['vanguard']})]])
 const sdk={environment:'crazygames',init:async()=>{},data:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},game:{settings:{},addSettingsChangeListener(){}}}
 globalThis.localStorage={getItem(){throw Error('Local save must not be used')},setItem(){throw Error('Local save must not be used')}}
 await platform.init(sdk)
 assert.equal(loadMeta().stardust,90)
 addStardust(15); assert.equal(loadMeta().stardust,105)
 recordRun({score:123,waveReached:2}); assert.equal(loadRuns()[0].score,123)
 assert.equal(grantAchievement('first'),true); assert.equal(loadAchievements().has('first'),true)
 assert.equal(store.has('singularity_runs_v1'),true)
})
