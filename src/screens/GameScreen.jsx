import { useEffect, useRef, useState } from 'react'
import { Renderer } from '../game/Renderer.js'
import { angleFromCenter, isNearRail } from '../game/pathHelpers.js'
import { loadMeta, saveAutoOrbitPref } from '../lib/persistence.js'
import SFX from '../lib/sfx.js'
import { platform } from '../lib/platform.js'
import HUD from '../components/HUD.jsx'
import FlightGuide from '../components/FlightGuide.jsx'
import PerkDraftOverlay from './PerkDraftOverlay.jsx'
import PauseOverlay from './PauseOverlay.jsx'

function clientToCanvas(clientX, clientY, cv, w, h) {
  const rect = cv.getBoundingClientRect()
  return {
    x: (clientX - rect.left) * (w / rect.width),
    y: (clientY - rect.top) * (h / rect.height),
  }
}

export default function GameScreen({
  layout,
  trackIdx,
  shipId,
  seed,
  isDaily,
  mutators,
  trialId,
  targetWave,
  unlockedMetaPerks,
  onToggleOrientation,
  onRunEnd,
  onMenu,
}) {
  const cvRef = useRef(null)
  const rRef = useRef(null)
  const gsRef = useRef(null)
  const readyRef = useRef(false)
  const focusPausedRef = useRef(false)

  const [paused, setPaused] = useState(false)
  const [flight, setFlight] = useState(null)
  const [tipsDismissed, setTipsDismissed] = useState(false)
  const [draftWave, setDraftWave] = useState(null)
  const [activePerks, setActivePerks] = useState({})
  const [hud, setHud] = useState(() => ({
    score: 0,
    credits: 0,
    combo: 0,
    wave: 1,
    totalWaves: targetWave || 10,
    endless: !!mutators?.endless && !trialId,
    danger: 0,
    orbsLeft: 0,
    stasis: false,
    failsafeLeft: 0,
    bounty: null,
    noSwap: !!mutators?.noSwap,
    mutatorMult: 1,
    autoOrbit: loadMeta().autoOrbit,
    autoOrbitDir: 1,
    aimBrake: false,
  }))

  const handleToggleAutoOrbit = () => {
    const gs = gsRef.current
    if (!gs) return
    const next = gs.toggleAutoOrbit()
    saveAutoOrbitPref(next)
    setHud(h => ({ ...h, autoOrbit: next }))
  }

  const handleFlipOrbit = () => {
    const gs = gsRef.current
    if (!gs) return
    gs.flipOrbit()
    setHud(h => ({ ...h, autoOrbitDir: gs.autoOrbitDir }))
  }

  const togglePause = () => {
    const gs = gsRef.current
    if (!gs || !readyRef.current || gs.waveCleared || gs.over) return
    const next = !gs.paused
    gs.paused = next
    setPaused(next)
    focusPausedRef.current = false
    next ? platform.gameplayStop() : platform.gameplayStart()
    next ? SFX.pause() : SFX.resume()
  }

  const goMenu = () => {
    platform.gameplayStop()
    SFX.menu()
    onMenu()
  }

  const handleSelectPerk = (perkId) => {
    const r = rRef.current
    if (!r) return
    r.advanceToNextWave(perkId)
    setActivePerks({ ...r.gs.activePerks })
    setDraftWave(null)
    focusPausedRef.current = false
    r.gs.paused = false
    setPaused(false)
    platform.gameplayStart()
  }

  const handleSpendCredits = (amount) => {
    const gs = gsRef.current
    if (!gs) return
    gs.credits = Math.max(0, gs.credits - amount)
    setHud(h => ({ ...h, credits: gs.credits }))
  }

  useEffect(() => {
    const host = cvRef.current
    if (!host) return
    platform.loadingStart()
    let disposed = false
    readyRef.current = false
    focusPausedRef.current = false
    const r = new Renderer(
      host,
      {
        trackIdx, shipId, seed, isDaily, mutators, trialId, targetWave,
        layoutMode: layout.mode,
        autoOrbit: loadMeta().autoOrbit,
      },
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onGameplayBreak: () => platform.gameplayStop(),
        onWaveClear: (gs) => {
          platform.gameplayStop()
          setHud({
            score: gs.score,
            credits: gs.credits,
            combo: 0,
            wave: gs.wave,
            totalWaves: gs.totalWaves,
            endless: gs.endless,
            danger: 0,
            orbsLeft: 0,
            stasis: false,
            failsafeLeft: gs.failsafeLeft,
            bounty: gs.bounty ? { ...gs.bounty } : null,
            noSwap: !!gs.mutators.noSwap,
            mutatorMult: gs.mutatorMult,
            autoOrbit: gs.autoOrbit,
            autoOrbitDir: gs.autoOrbitDir,
            aimBrake: false,
          })
          setDraftWave(gs.wave)
        },
        onRunEnd: (won, gs) => { platform.gameplayStop(); onRunEnd(won, gs) },
      }
    )

    const cv = r.canvas
    rRef.current = r
    gsRef.current = r.gs
    r.gs.paused = true
    r.whenReady().then(() => {
      if (disposed) return
      readyRef.current = true
      platform.loadingStop()
      r.gs.paused = focusPausedRef.current
      setPaused(focusPausedRef.current)
      if (!focusPausedRef.current) platform.gameplayStart()
    }).catch(error => {
      if (disposed) return
      platform.loadingStop()
      console.error('Game artwork failed to load', error)
      setPaused(true)
    })

    setFlight({ col: r.gs.nextCol, next: r.gs.queueCol, wild: r.gs.nextWild, coach: r.gs.getCoaching(), breach: false })
    // Periodic HUD sync (danger meter, stasis, orbs count, bounty progress, aim-brake)
    const syncTimer = setInterval(() => {
      const gs = gsRef.current
      if (!gs) return
      setFlight({ col: gs.nextCol, next: gs.queueCol, wild: gs.nextWild, coach: gs.getCoaching(), breach: !!gs.breach })
      setHud({
        score: gs.score,
        credits: gs.credits,
        combo: gs.comboDisplay,
        wave: gs.wave,
        totalWaves: gs.totalWaves,
        endless: gs.endless,
        danger: gs.dangerLevel,
        orbsLeft: gs.orbs.length + gs.spawnQueue.length,
        stasis: gs.stasisTimer > 0,
        failsafeLeft: gs.failsafeLeft,
        bounty: gs.bounty ? { ...gs.bounty } : null,
        noSwap: !!gs.mutators.noSwap,
        mutatorMult: gs.mutatorMult,
        autoOrbit: gs.autoOrbit,
        autoOrbitDir: gs.autoOrbitDir,
        aimBrake: gs.autoOrbit && gs.aimBrakeActive,
      })
    }, 120)

    // Pointer / Mouse controls
    const onMouseMove = (e) => {
      const gs = gsRef.current
      if (!gs || gs.paused || gs.waveCleared) return
      const { x, y } = clientToCanvas(e.clientX, e.clientY, cv, layout.w, layout.h)
      gs.setAim(x, y)
    }

    const onMouseDown = (e) => {
      const gs = gsRef.current
      if (!gs || gs.paused || gs.waveCleared) return
      const { x, y } = clientToCanvas(e.clientX, e.clientY, cv, layout.w, layout.h)
      if (e.button === 2) {
        if (gs.autoOrbit) handleFlipOrbit()
        else gs.setRailTarget(angleFromCenter(x, y, layout))
        return
      }
      if (isNearRail(x, y, 30, layout)) {
        gs.setRailTarget(angleFromCenter(x, y, layout))
        return
      }
      if (e.button === 0) {
        gs.setAim(x, y)
        gs.shoot()
      }
    }

    const onContextMenu = (e) => e.preventDefault()

    const onWheel = (e) => {
      const gs = gsRef.current
      if (!gs || gs.paused || gs.waveCleared) return
      e.preventDefault()
      gs.nudgeRail(Math.sign(e.deltaY) * 0.16)
    }

    // Touch controls (drag aims, tap on outer rail shifts cannon, release inside shoots)
    let touchMovedOnRail = false
    const onTouchStart = (e) => {
      e.preventDefault()
      const gs = gsRef.current
      if (!gs || gs.paused || gs.waveCleared) return
      const t = e.changedTouches[0]
      const { x, y } = clientToCanvas(t.clientX, t.clientY, cv, layout.w, layout.h)
      if (isNearRail(x, y, 42, layout)) {
        touchMovedOnRail = true
        gs.setRailTarget(angleFromCenter(x, y, layout))
      } else {
        touchMovedOnRail = false
        gs.setAim(x, y)
      }
    }

    const onTouchMove = (e) => {
      e.preventDefault()
      const gs = gsRef.current
      if (!gs || gs.paused || gs.waveCleared) return
      const t = e.changedTouches[0]
      const { x, y } = clientToCanvas(t.clientX, t.clientY, cv, layout.w, layout.h)
      if (touchMovedOnRail) {
        gs.setRailTarget(angleFromCenter(x, y, layout))
      } else {
        gs.setAim(x, y)
      }
    }

    const onTouchEnd = (e) => {
      e.preventDefault()
      const gs = gsRef.current
      if (!gs || gs.paused || gs.waveCleared) return
      if (!touchMovedOnRail) {
        const t = e.changedTouches[0]
        const { x, y } = clientToCanvas(t.clientX, t.clientY, cv, layout.w, layout.h)
        gs.setAim(x, y)
        gs.shoot()
      }
      touchMovedOnRail = false
    }

    // Keyboard controls
    const keysDown = new Set()
    const updateRailInput = () => {
      const gs = gsRef.current
      if (!gs) return
      const left = keysDown.has('KeyA') || keysDown.has('ArrowLeft') || keysDown.has('KeyQ')
      const right = keysDown.has('KeyD') || keysDown.has('ArrowRight') || keysDown.has('KeyE')
      gs.railInput = (right ? 1 : 0) - (left ? 1 : 0)
    }

    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.repeat && ['Space', 'KeyR', 'KeyO', 'Escape', 'KeyP'].includes(e.code)) return
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
      if (e.code === 'Space') {
        gsRef.current?.swap()
        return
      }
      if (e.code === 'KeyR') {
        handleFlipOrbit()
        return
      }
      if (e.code === 'KeyO') {
        handleToggleAutoOrbit()
        return
      }
      if (e.code === 'KeyP' || (e.code === 'Escape' && !document.fullscreenElement)) {
        togglePause()
        return
      }
      keysDown.add(e.code)
      updateRailInput()
    }

    const onKeyUp = (e) => {
      keysDown.delete(e.code)
      updateRailInput()
    }

    // A platform navigation or lost focus must never leave the simulation running.
    const pauseOnBlur = () => {
      const gs = gsRef.current
      keysDown.clear()
      if (!gs) return
      gs.railInput = 0
      if (!gs.over && !gs.waveCleared) { focusPausedRef.current = true; gs.paused = true; setPaused(true) }
      SFX.suspend()
    }
    const pauseWhenHidden = () => { if (document.hidden) pauseOnBlur() }
    window.addEventListener('blur', pauseOnBlur)
    document.addEventListener('visibilitychange', pauseWhenHidden)

    cv.addEventListener('mousemove', onMouseMove)
    cv.addEventListener('mousedown', onMouseDown)
    cv.addEventListener('contextmenu', onContextMenu)
    cv.addEventListener('wheel', onWheel, { passive: false })
    cv.addEventListener('touchstart', onTouchStart, { passive: false })
    cv.addEventListener('touchmove', onTouchMove, { passive: false })
    cv.addEventListener('touchend', onTouchEnd, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    return () => {
      disposed = true
      readyRef.current = false
      platform.gameplayStop()
      platform.loadingStop()
      window.removeEventListener('blur', pauseOnBlur)
      document.removeEventListener('visibilitychange', pauseWhenHidden)
      cv.removeEventListener('mousemove', onMouseMove)
      cv.removeEventListener('mousedown', onMouseDown)
      cv.removeEventListener('contextmenu', onContextMenu)
      cv.removeEventListener('wheel', onWheel)
      cv.removeEventListener('touchstart', onTouchStart)
      cv.removeEventListener('touchmove', onTouchMove)
      cv.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      clearInterval(syncTimer)
      r.destroy()
      rRef.current = null
      gsRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackIdx, shipId, seed, isDaily, layout.mode])

  return (
    <div style={{ position: 'relative', width: layout.w, height: layout.h }}>
      {/* LAYER 1: PixiJS Full HD Canvas Host */}
      <div className="game-canvas-layer" ref={cvRef} style={{ width: layout.w, height: layout.h }} />

      {/* LAYER 2: React Sci-Fi HUD */}
      <div className="game-ui-layer" style={{ pointerEvents: 'none' }}>
        <HUD
          layout={layout}
          hud={hud}
          activePerks={activePerks}
          paused={paused}
          isDaily={isDaily}
          onTogglePause={togglePause}
          onToggleAutoOrbit={handleToggleAutoOrbit}
          onFlipOrbit={handleFlipOrbit}
          onMenu={goMenu}
          gsRef={gsRef}
        />
      </div>

      {!paused && draftWave === null && <FlightGuide flight={flight} portrait={layout.isPortrait} dismissed={tipsDismissed} onDismiss={() => setTipsDismissed(true)} />}

      {/* LAYER 3: Between-Wave Quantum Perk Draft */}
      {draftWave !== null && (
        <PerkDraftOverlay
          layout={layout}
          waveCompleted={draftWave}
          credits={hud.credits}
          activePerks={activePerks}
          unlockedMetaPerks={unlockedMetaPerks}
          rngFn={() => gsRef.current ? gsRef.current.rng() : Math.random()}
          onSelectPerk={handleSelectPerk}
          onSpendCredits={handleSpendCredits}
        />
      )}

      {/* LAYER 4: Pause Overlay */}
      {paused && draftWave === null && (
        <PauseOverlay
          layout={layout}
          onResume={togglePause}
          onToggleOrientation={onToggleOrientation}
          onMenu={goMenu}
        />
      )}
    </div>
  )
}
