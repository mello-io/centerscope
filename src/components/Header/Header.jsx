import { useState, useEffect } from 'react'
import posthog from 'posthog-js'
import useRadarStore from '../../store/radarStore'
import RegionSelector from '../RegionSelector/RegionSelector'
import CallsignSearch from '../CallsignSearch/CallsignSearch'
import AboutModal from '../AboutModal/AboutModal'
import styles from './Header.module.css'

function utcString() {
  const now = new Date().toISOString()
  return now.substring(0, 10) + ' ' + now.substring(11, 19) + 'Z'
}

function useClock() {
  const [time, setTime] = useState(utcString)
  useEffect(() => {
    const id = setInterval(() => setTime(utcString()), 1000)
    return () => clearInterval(id)
  }, [])
  return time
}

const STATUS_CONFIG = {
  idle:          { dot: 'idle',         label: '—' },
  live:          { dot: 'live',         label: 'LIVE' },
  'no-traffic':  { dot: 'notraffic',    label: 'NO TFC' },
  'rate-limited':{ dot: 'ratelimit',    label: 'RATE LTD' },
  error:         { dot: 'error',        label: 'ERR' },
  stale:         { dot: 'stale',        label: 'STALE' },
}

const STALE_THRESHOLD_MS = 30_000

export default function Header({ mapRef }) {
  const selectedRegion = useRadarStore((s) => s.selectedRegion)
  const lastUpdated    = useRadarStore((s) => s.lastUpdated)
  const isLoading      = useRadarStore((s) => s.isLoading)
  const dataStatus     = useRadarStore((s) => s.dataStatus)
  const setRegion      = useRadarStore((s) => s.setRegion)
  const clock          = useClock()
  const [showAbout, setShowAbout] = useState(false)
  const [selectorOpen, setSelectorOpen] = useState(false)

  function resetToLanding() {
    posthog.capture('reset_to_landing')
    setRegion(null)
  }

  const regionLabel = selectedRegion
    ? `${selectedRegion.icaoCode} — ${selectedRegion.name.toUpperCase()}`
    : null

  // Stale overrides live if last update is >30s ago
  const isStale = lastUpdated != null && (Date.now() - lastUpdated) > STALE_THRESHOLD_MS
  const effectiveStatus = isStale && dataStatus === 'live' ? 'stale' : dataStatus

  const { dot, label } = STATUS_CONFIG[effectiveStatus] ?? STATUS_CONFIG.idle
  const displayLabel   = isLoading ? 'SYNC' : label

  return (
    <>
    {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
    <header className={styles.header}>
      {/* Desktop / tablet wordmark */}
      <button
        className={styles.wordmark}
        onClick={resetToLanding}
        title="Return to home"
        aria-label="CenterScope — return to home"
        type="button"
      >
        CENTERSCOPE
      </button>

      {/* Mobile monogram */}
      <button
        className={styles.monogram}
        onClick={resetToLanding}
        title="Return to home"
        aria-label="CenterScope — return to home"
        type="button"
      >
        CS
      </button>

      <span className={styles.regionLabel} aria-label="Active region">
        {regionLabel ?? ''}
      </span>

      <div className={styles.right}>
        <div className={styles.liveWrap} aria-label={`Data status: ${displayLabel}`}>
          <span
            className={`${styles.dot} ${styles[dot]} ${isLoading ? styles.loading : ''}`}
            aria-hidden="true"
          />
          <span className={styles.liveLabel}>{displayLabel}</span>
        </div>

        <span className={styles.clock} aria-label="UTC time">{clock}</span>
        <CallsignSearch mapRef={mapRef} />
        <RegionSelector />
        <button
          className={styles.aboutBtn}
          onClick={() => setShowAbout(true)}
          aria-label="About CenterScope"
          title="About"
          type="button"
        >
          i
        </button>
      </div>
    </header>
    </>
  )
}
