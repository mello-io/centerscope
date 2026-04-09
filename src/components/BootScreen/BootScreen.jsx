import { useState, useEffect, useRef, useCallback } from 'react'
import posthog from 'posthog-js'
import useRadarStore from '../../store/radarStore'
import styles from './BootScreen.module.css'

// ── Timeline ───────────────────────────────────────────────────
const TIMELINE = [
  { step: 'flash',    delay: 0 },
  { step: 'facility', delay: 150 },
  { step: 'rings',    delay: 1000 },
  { step: 'sweep',    delay: 2200 },
  { step: 'boundary', delay: 3600 },
  { step: 'ready',    delay: 5200 },
  { step: 'fadeout',  delay: 6200 },
  { step: 'done',     delay: 6800 },
]

// ── SVG constants ──────────────────────────────────────────────
const SVG_W  = 1000
const SVG_H  = 600
const CX     = SVG_W / 2   // 500
const CY     = SVG_H / 2   // 300
const R1     = 80
const R2     = 160
const R3     = 240
// Pre-computed circumferences (2πr)
const CIRC1  = Math.round(2 * Math.PI * R1)   // 503
const CIRC2  = Math.round(2 * Math.PI * R2)   // 1005
const CIRC3  = Math.round(2 * Math.PI * R3)   // 1508
// Sweep trail — wedge 30° behind the 12-o'clock line (upper-left arc point)
const TRAIL_X = (CX + R3 * Math.sin(-Math.PI / 6)).toFixed(1)  // 380.0
const TRAIL_Y = (CY - R3 * Math.cos(-Math.PI / 6)).toFixed(1)  // 92.2

// ── Boundary projection ────────────────────────────────────────
const PAD = 60

function projectToBoundaryPath(fc, bounds) {
  if (!fc?.features?.length) return null

  // Pick the feature with the most coordinate detail
  const best = fc.features.reduce((a, b) => {
    const la = a.geometry.type === 'Polygon' ? a.geometry.coordinates[0].length : 0
    const lb = b.geometry.type === 'Polygon' ? b.geometry.coordinates[0].length : 0
    return lb > la ? b : a
  })

  let ring
  if (best.geometry.type === 'Polygon') {
    ring = best.geometry.coordinates[0]
  } else if (best.geometry.type === 'MultiPolygon') {
    ring = best.geometry.coordinates.flat(1).sort((a, b) => b.length - a.length)[0]
  }
  if (!ring?.length) return null

  const { lamin, lamax, lomin, lomax } = bounds
  const usableW = SVG_W - PAD * 2
  const usableH = SVG_H - PAD * 2

  const pts = ring.map(([lon, lat]) => [
    (PAD + ((lon - lomin) / (lomax - lomin)) * usableW).toFixed(1),
    (PAD + ((lamax - lat) / (lamax - lamin)) * usableH).toFixed(1),
  ])

  return 'M ' + pts.map(([x, y]) => `${x},${y}`).join(' L ') + ' Z'
}

// ── Component ──────────────────────────────────────────────────
export default function BootScreen({ region, onBootComplete }) {
  const wrappedOnBootComplete = useCallback(() => {
    posthog.capture('boot_complete', { region_id: region.id })
    onBootComplete()
  }, [region.id, onBootComplete])
  const aircraft      = useRadarStore(s => s.aircraft)
  const [step, setStep]           = useState('flash')
  const [boundaryD, setBoundaryD] = useState(null)
  const [pathLen, setPathLen]     = useState(10000)
  const [drawBoundary, setDrawBoundary] = useState(false)
  const timersRef     = useRef([])
  const reducedMotion = useRef(
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )

  // ── Load + project boundary GeoJSON ─────────────────────────
  useEffect(() => {
    import(`../../data/geojson/centers/${region.id}.json`)
      .then(mod => {
        const d = projectToBoundaryPath(mod.default ?? mod, region.bounds)
        if (d) setBoundaryD(d)
      })
      .catch(() => { /* no boundary file for this region */ })
  }, [region.id, region.bounds])

  // ── Callback ref — measure path length on mount ──────────────
  const pathCallbackRef = useCallback(node => {
    if (!node) return
    const len = node.getTotalLength()
    setPathLen(len)
  }, [])

  // ── Trigger boundary draw animation after pathLen is measured ─
  useEffect(() => {
    if (pathLen < 9999) {
      const t = setTimeout(() => setDrawBoundary(true), 30)
      return () => clearTimeout(t)
    }
  }, [pathLen])

  // ── Run timeline ─────────────────────────────────────────────
  useEffect(() => {
    if (reducedMotion.current) {
      // Skip steps 1–5, show SYSTEM READY as a static 1s screen
      setStep('ready')
      const t1 = setTimeout(() => setStep('fadeout'), 1000)
      const t2 = setTimeout(wrappedOnBootComplete, 1400)
      timersRef.current = [t1, t2]
      return () => timersRef.current.forEach(clearTimeout)
    }

    TIMELINE.forEach(({ step: s, delay }) => {
      const t = setTimeout(() => {
        if (s === 'done') wrappedOnBootComplete()
        else setStep(s)
      }, delay)
      timersRef.current.push(t)
    })

    return () => {
      timersRef.current.forEach(clearTimeout)
      timersRef.current = []
    }
  }, [wrappedOnBootComplete])

  // ── Derived visibility flags ──────────────────────────────────
  const rm          = reducedMotion.current
  const atStep      = (...steps) => steps.includes(step)
  const showFacility  = atStep('facility', 'rings', 'sweep', 'boundary', 'ready', 'fadeout')
  const showRings     = !rm && atStep('rings', 'sweep', 'boundary', 'ready', 'fadeout')
  const showSweep     = !rm && atStep('sweep', 'boundary', 'ready', 'fadeout')
  const showBoundary  = !rm && atStep('boundary', 'ready', 'fadeout') && !!boundaryD

  const facilityText = atStep('ready', 'fadeout')
    ? `SYSTEM READY · ${aircraft.length > 0 ? aircraft.length : '—'} AIRCRAFT TRACKED`
    : `INITIALISING — ${region.id} — ${region.name.toUpperCase()}`

  // ── Render ────────────────────────────────────────────────────
  return (
    <div
      className={[
        styles.overlay,
        step === 'flash'   ? styles.flash   : '',
        step === 'fadeout' ? styles.fadeout : '',
      ].filter(Boolean).join(' ')}
      role="status"
      aria-label="Radar initialising"
    >
      <div className={styles.scanlines} aria-hidden="true" />

      <svg
        className={styles.radar}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <filter id="bootGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* ── Range rings ─────────────────────────────────── */}
        {showRings && (
          <g filter="url(#bootGlow)">
            <circle
              className={`${styles.ring} ${styles.ring1}`}
              cx={CX} cy={CY} r={R1}
              strokeDasharray={CIRC1}
              strokeDashoffset={CIRC1}
            />
            <circle
              className={`${styles.ring} ${styles.ring2}`}
              cx={CX} cy={CY} r={R2}
              strokeDasharray={CIRC2}
              strokeDashoffset={CIRC2}
            />
            <circle
              className={`${styles.ring} ${styles.ring3}`}
              cx={CX} cy={CY} r={R3}
              strokeDasharray={CIRC3}
              strokeDashoffset={CIRC3}
            />
          </g>
        )}

        {/* ── Sweep line + phosphor trail ──────────────────── */}
        {showSweep && (
          <g className={styles.sweepGroup} filter="url(#bootGlow)">
            <path
              className={styles.sweepTrail}
              d={`M ${CX},${CY} L ${TRAIL_X},${TRAIL_Y} A ${R3},${R3} 0 0,1 ${CX},${CY - R3} Z`}
            />
            <line
              className={styles.sweepLine}
              x1={CX} y1={CY}
              x2={CX} y2={CY - R3}
            />
          </g>
        )}

        {/* ── ARTCC boundary ───────────────────────────────── */}
        {showBoundary && (
          <path
            ref={pathCallbackRef}
            className={styles.boundary}
            d={boundaryD}
            style={{
              strokeDasharray: pathLen,
              strokeDashoffset: drawBoundary ? 0 : pathLen,
              transition: drawBoundary ? 'stroke-dashoffset 600ms ease-out' : 'none',
            }}
          />
        )}
      </svg>

      {/* ── Facility / status text ───────────────────────────── */}
      {showFacility && (
        <p
          key={step === 'ready' ? 'ready' : 'init'}
          className={`${styles.facilityText} ${atStep('ready', 'fadeout') ? styles.readyText : ''}`}
          aria-live="polite"
        >
          {facilityText}
        </p>
      )}
    </div>
  )
}
