import { useState, useEffect } from 'react'
import useRadarStore from '../../store/radarStore'
import RegionSelector from '../RegionSelector/RegionSelector'
import CallsignSearch from '../CallsignSearch/CallsignSearch'
import styles from './Header.module.css'

const STALE_THRESHOLD_MS = 30_000

function useClock() {
  const [time, setTime] = useState(() => utcString())
  useEffect(() => {
    const id = setInterval(() => setTime(utcString()), 1000)
    return () => clearInterval(id)
  }, [])
  return time
}

function utcString() {
  return new Date().toISOString().replace('T', ' ').substring(0, 8) +
    new Date().toISOString().substring(11, 19) + 'Z'
}

export default function Header({ mapRef }) {
  const selectedRegion = useRadarStore((s) => s.selectedRegion)
  const lastUpdated    = useRadarStore((s) => s.lastUpdated)
  const isLoading      = useRadarStore((s) => s.isLoading)
  const clock          = useClock()

  const regionLabel = selectedRegion
    ? `${selectedRegion.icaoCode} — ${selectedRegion.name.toUpperCase()}`
    : null

  const isStale = lastUpdated != null && (Date.now() - lastUpdated) > STALE_THRESHOLD_MS
  const liveStatus = !lastUpdated ? 'idle' : isStale ? 'stale' : 'live'

  return (
    <header className={styles.header}>
      {/* Left — wordmark */}
      <span className={styles.wordmark}>CENTERSCOPE</span>

      {/* Center — active region */}
      <span className={styles.regionLabel} aria-label="Active region">
        {regionLabel ?? ''}
      </span>

      {/* Right — controls */}
      <div className={styles.right}>
        <LiveIndicator status={liveStatus} loading={isLoading} />
        <span className={styles.clock} aria-label="UTC time">{clock}</span>
        <CallsignSearch mapRef={mapRef} />
        <RegionSelector />
      </div>
    </header>
  )
}

function LiveIndicator({ status, loading }) {
  const label = loading ? 'SYNC' : status === 'live' ? 'LIVE' : status === 'stale' ? 'STALE' : '—'
  return (
    <div className={styles.liveWrap} aria-label={`Data status: ${label}`}>
      <span className={`${styles.dot} ${styles[status]} ${loading ? styles.loading : ''}`} aria-hidden="true" />
      <span className={styles.liveLabel}>{label}</span>
    </div>
  )
}
