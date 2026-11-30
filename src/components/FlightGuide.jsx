import { ORB_COLORS } from '../lib/constants.js'

const GLYPHS = ['○', '◇', '△', '+', '⬡']
export default function FlightGuide({ flight, portrait, dismissed, onDismiss }) {
  if (!flight) return null
  const current = ORB_COLORS[flight.col]
  const next = ORB_COLORS[flight.next]
  return <>
    <div className="flight-ammo" style={{ top: portrait ? 64 : 8, left: portrait ? '50%' : '73%' }} aria-label="Loaded and next orb">
      <div className="flight-loaded" style={{ color: flight.wild ? '#fff' : current.css }}>
        <span className="flight-orb">{flight.wild ? '✦' : GLYPHS[flight.col]}</span>
        <span><small>LOADED</small><strong>{flight.wild ? 'Wildcard' : current.name}</strong></span>
      </div>
      <div className="flight-next" style={{ color: next.css }}><small>NEXT</small><span>{GLYPHS[flight.next]} {next.name}</span></div>
    </div>
    {flight.coach && !dismissed && !flight.breach && <div className="flight-coach" style={{ bottom: portrait ? 166 : 98 }} role="status">
      <strong>{flight.coach.title}</strong><span>{flight.coach.text}</span>
      <button className="flight-skip" onClick={onDismiss} aria-label="Skip flight guidance">SKIP TIPS</button>
    </div>}
    {flight.breach && <div className="flight-breach" role="alert"><strong>EVENT HORIZON BREACHED</strong><span>The leading orb reached the red marker.</span><span>Clear matching groups to push the chain back.</span></div>}
  </>
}
