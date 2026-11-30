import { platform } from './lib/platform.js'
import { useState, useEffect } from 'react'
import { getLayout, detectOrientationMode } from './lib/viewport.js'
import { ACHIEVEMENTS } from './lib/achievements.js'
import { TRIAL_BY_ID } from './lib/challenges.js'
import {
  loadMeta, addStardust, selectShip, unlockShip, unlockMetaPerk, completeTrial,
  recordRun, recordDailyScore, saveStats, grantAchievement,
} from './lib/persistence.js'
import { getTodayDateKey } from './lib/rng.js'

import MenuScreen from './screens/MenuScreen.jsx'
import ChallengesScreen from './screens/ChallengesScreen.jsx'
import HangarScreen from './screens/HangarScreen.jsx'
import GameScreen from './screens/GameScreen.jsx'
import EndScreen from './screens/EndScreen.jsx'
import HighScoresScreen from './screens/HighScoresScreen.jsx'
import AchievementsScreen from './screens/AchievementsScreen.jsx'
import AchievementToast from './components/AchievementToast.jsx'

// ── Responsive Full HD scale wrapper (1920x1080 Landscape / 1080x1920 Portrait) ──
function useResponsiveLayout(overrideMode) {
  const [autoMode, setAutoMode] = useState(detectOrientationMode)

  useEffect(() => {
    const onResize = () => setAutoMode(detectOrientationMode())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const mode = overrideMode || autoMode
  const layout = getLayout(mode)

  useEffect(() => {
    const apply = () => {
      const scale = Math.min(window.innerWidth / layout.w, window.innerHeight / layout.h)
      const el = document.getElementById('scale-wrapper')
      if (el) {
        el.style.setProperty('--touch-target', `${48 / Math.max(scale, 0.1)}px`)
        el.style.width = `${layout.w}px`
        el.style.height = `${layout.h}px`
        el.style.transform = `scale(${scale})`
      }
    }
    apply()
    window.addEventListener('resize', apply)
    return () => window.removeEventListener('resize', apply)
  }, [layout.w, layout.h])

  return layout
}

export default function App() {
  const [orientationOverride, setOrientationOverride] = useState(null) // null = auto, 'portrait', 'landscape'
  const layout = useResponsiveLayout(orientationOverride)

  const [saveError, setSaveError] = useState(null)
  const [platformPaused, setPlatformPaused] = useState(platform.isPaused)
  useEffect(() => platform.subscribeSaveError(setSaveError), [])
  useEffect(() => platform.subscribePause(setPlatformPaused), [])
  useEffect(() => {
    let cancelled = false
    const frame = requestAnimationFrame(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(img => img.decode().catch(() => {})))
      if (!cancelled) platform.gameReady()
    })
    return () => { cancelled = true; cancelAnimationFrame(frame) }
  }, [])
  const [screen, setScreen] = useState('menu')
  const [meta, setMeta] = useState(loadMeta)
  const [mutators, setMutators] = useState({})
  const [runCfg, setRunCfg] = useState({
    trackIdx: 0, seed: null, isDaily: false, dailyKey: null,
    mutators: {}, trialId: null, targetWave: null,
  })
  const [runKey, setRunKey] = useState(0)
  const [result, setResult] = useState(null)
  const [toasts, setToasts] = useState([])

  const toggleOrientation = () => {
    setOrientationOverride(prev => {
      const cur = prev || layout.mode
      return cur === 'portrait' ? 'landscape' : 'portrait'
    })
  }

  const toggleMutator = (id) => {
    setMutators(m => ({ ...m, [id]: !m[id] }))
  }

  const enterFullscreen = () => {
    if (platform.isTouchDevice && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {})
  }
  const startRun = (trackIdx) => {
    enterFullscreen()
    setRunCfg({
      trackIdx,
      seed: Math.floor(Math.random() * 0xffffffff),
      isDaily: false,
      dailyKey: null,
      mutators: { ...mutators },
      trialId: null,
      targetWave: null,
    })
    setRunKey(k => k + 1)
    setScreen('game')
  }

  const startDaily = (daily) => {
    enterFullscreen()
    setRunCfg({
      trackIdx: daily.trackIdx,
      seed: daily.seed,
      isDaily: true,
      dailyKey: daily.dateKey,
      mutators: {},
      trialId: null,
      targetWave: null,
    })
    setRunKey(k => k + 1)
    setScreen('game')
  }

  const startTrial = (trial) => {
    enterFullscreen()
    setRunCfg({
      trackIdx: trial.trackIdx,
      seed: Math.floor(Math.random() * 0xffffffff),
      isDaily: false,
      dailyKey: null,
      mutators: { ...trial.mutators },
      trialId: trial.id,
      targetWave: trial.targetWave,
    })
    setRunKey(k => k + 1)
    setScreen('game')
  }

  const replayCurrent = () => {
    enterFullscreen()
    setRunCfg(cfg => ({
      ...cfg,
      seed: cfg.isDaily ? cfg.seed : Math.floor(Math.random() * 0xffffffff),
    }))
    setRunKey(k => k + 1)
    setScreen('game')
  }

  const handleRunEnd = (won, gs) => {
    const stardustEarned = gs.computeStardustEarned()
    let updatedMeta = addStardust(stardustEarned)

    let trialBountyEarned = 0
    const trialDef = gs.trialId ? TRIAL_BY_ID[gs.trialId] : null
    if (won && trialDef) {
      const trRes = completeTrial(trialDef.id, trialDef.bounty)
      updatedMeta = trRes.meta
      if (trRes.firstTime) trialBountyEarned = trialDef.bounty
    }
    setMeta(updatedMeta)

    const summary = {
      won,
      score: gs.score,
      waveReached: gs.wave,
      totalWaves: gs.totalWaves,
      maxCombo: gs.maxCombo,
      maxClear: gs.maxClear,
      bankMatches: gs.bankMatches,
      bountiesCompleted: gs.bountiesCompleted || 0,
      stardustEarned,
      trialBountyEarned,
      trialName: trialDef?.name || null,
      mutatorMult: gs.mutatorMult || 1,
      trackIdx: gs.trackIdx,
      shipId: gs.shipId,
      isDaily: gs.isDaily,
      activePerks: { ...gs.activePerks },
      date: getTodayDateKey(),
    }

    const newBestAll = recordRun(summary)
    let newBestDaily = false
    if (gs.isDaily) {
      newBestDaily = recordDailyScore(summary, runCfg.dailyKey || getTodayDateKey())
    }
    const newBest = gs.isDaily ? (newBestAll || newBestDaily) : newBestAll

    const stats = saveStats({
      runsPlayed: 1,
      sectorsCleared: won ? 1 : 0,
      totalShots: gs.shots,
      totalRicochets: gs.bankMatches,
      bossesDefeated: gs.bossesDefeated,
      maxCombo: gs.maxCombo,
      highestWave: gs.wave,
      timePlayed: Math.round((Date.now() - gs.startTime) / 1000),
    })

    const newlyEarned = []
    for (const a of ACHIEVEMENTS) {
      if (a.check(summary, stats, updatedMeta, newBest)) {
        if (grantAchievement(a.id)) newlyEarned.push(a)
      }
    }

    setToasts(newlyEarned)
    setResult({ ...summary, newBest })
    setScreen('end')
    platform.interstitial('run_end')
  }

  const handleSelectShip = (shipId) => setMeta(selectShip(shipId))
  const handleUnlockShip = (shipId, cost) => setMeta(unlockShip(shipId, cost).meta)
  const handleUnlockPerk = (perkId, cost) => setMeta(unlockMetaPerk(perkId, cost).meta)

  return (
    <div id="scale-wrapper" style={{ width: layout.w, height: layout.h }}>
      <div className={`game-shell ${layout.isPortrait ? 'portrait-ui' : ''}`}>
        {saveError && <div className="save-error" role="alert">Progress could not be saved. <button onClick={() => platform.flush().catch(() => {})}>RETRY SAVE</button></div>}
        {platformPaused && <div className="platform-blocker" role="status">PAUSED</div>}
        {screen === 'menu' && (
          <MenuScreen
            layout={layout}
            meta={meta}
            mutators={mutators}
            onToggleOrientation={toggleOrientation}
            onStartRun={startRun}
            onStartDaily={startDaily}
            onChallenges={() => setScreen('challenges')}
            onHangar={() => setScreen('hangar')}
            onHighScores={() => setScreen('highscores')}
            onAchievements={() => setScreen('achievements')}
          />
        )}

        {screen === 'challenges' && (
          <ChallengesScreen
            layout={layout}
            meta={meta}
            mutators={mutators}
            onToggleMutator={toggleMutator}
            onLaunchTrial={startTrial}
            onBack={() => setScreen('menu')}
          />
        )}

        {screen === 'hangar' && (
          <HangarScreen
            layout={layout}
            meta={meta}
            onSelectShip={handleSelectShip}
            onUnlockShip={handleUnlockShip}
            onUnlockPerk={handleUnlockPerk}
            onBack={() => setScreen('menu')}
          />
        )}

        {screen === 'game' && (
          <GameScreen
            key={`${runKey}-${layout.mode}`}
            layout={layout}
            trackIdx={runCfg.trackIdx}
            shipId={meta.selectedShip}
            seed={runCfg.seed}
            isDaily={runCfg.isDaily}
            mutators={runCfg.mutators}
            trialId={runCfg.trialId}
            targetWave={runCfg.targetWave}
            unlockedMetaPerks={meta.unlockedPerks}
            onToggleOrientation={toggleOrientation}
            onRunEnd={handleRunEnd}
            onMenu={() => setScreen('menu')}
          />
        )}

        {screen === 'end' && result && (
          <EndScreen
            layout={layout}
            result={result}
            onReplay={replayCurrent}
            onHangar={() => setScreen('hangar')}
            onMenu={() => setScreen('menu')}
          />
        )}

        {screen === 'highscores' && (
          <HighScoresScreen layout={layout} onBack={() => setScreen('menu')} />
        )}

        {screen === 'achievements' && (
          <AchievementsScreen layout={layout} onBack={() => setScreen('menu')} />
        )}

        {toasts.length > 0 && (
          <AchievementToast items={toasts} onDone={() => setToasts([])} />
        )}
      </div>
    </div>
  )
}
