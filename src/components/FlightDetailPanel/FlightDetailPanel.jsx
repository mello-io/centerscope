import { useEffect, useRef } from 'react'
import useRadarStore from '../../store/radarStore'
import { formatAltitude, msToKnots, formatVerticalRate } from '../../utils/geo'
import { isEmergency, getSquawkLabel } from '../../utils/squawk'
import styles from './FlightDetailPanel.module.css'

export default function FlightDetailPanel() {
  const selectedAircraft = useRadarStore((s) => s.selectedAircraft)
  const lastUpdated      = useRadarStore((s) => s.lastUpdated)
  const clearSelection   = useRadarStore((s) => s.clearSelection)
  const panelRef         = useRef(null)

  // Close on Escape key
  useEffect(() => {
    if (!selectedAircraft) return
    function onKey(e) { if (e.key === 'Escape') clearSelection() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedAircraft, clearSelection])

  // Focus panel on open
  useEffect(() => {
    if (selectedAircraft) panelRef.current?.focus()
  }, [selectedAircraft?.icao24])

  if (!selectedAircraft) return null

  const ac       = selectedAircraft
  const emergency = isEmergency(ac.squawk)
  const sqLabel   = getSquawkLabel(ac.squawk)

  const alt  = formatAltitude(ac.baroAltitude) ?? '—'
  const spd  = ac.velocity    != null ? `${msToKnots(ac.velocity)} KTS` : '—'
  const hdg  = ac.heading     != null ? `${Math.round(ac.heading)}°` : '—'
  const vs   = formatVerticalRate(ac.verticalRate)
  const lat  = ac.lat?.toFixed(4) ?? '—'
  const lon  = ac.lon?.toFixed(4) ?? '—'
  const updTs = lastUpdated
    ? new Date(lastUpdated).toISOString().replace('T', ' ').substring(0, 19) + ' UTC'
    : '—'

  return (
    <aside
      ref={panelRef}
      className={styles.panel}
      tabIndex={-1}
      role="complementary"
      aria-label={`Flight details for ${ac.callsign ?? ac.icao24}`}
    >
      {/* Emergency banner */}
      {emergency && (
        <div className={`${styles.emergencyBanner} emergency-flash`} role="alert">
          ⚠ EMERGENCY — {sqLabel}
        </div>
      )}

      {/* Header */}
      <div className={styles.header}>
        <span className={styles.callsign}>{ac.callsign ?? ac.icao24}</span>
        <button
          className={styles.closeBtn}
          onClick={clearSelection}
          aria-label="Close flight detail panel"
          type="button"
        >
          ✕
        </button>
      </div>

      <div className={styles.divider} />

      {/* Enriched fields — placeholders until Phase 5 */}
      <dl className={styles.dataList}>
        <Row label="TYPE"   value="—" muted />
        <Row label="OPER"   value="—" muted />
        <Row label="ORIG"   value="—" muted />
        <Row label="DEST"   value="—" muted />
      </dl>

      <div className={styles.divider} />

      {/* OpenSky live fields */}
      <dl className={styles.dataList}>
        <Row label="ALT"    value={alt} />
        <Row label="SPD"    value={spd} />
        <Row label="HDG"    value={hdg} />
        <Row label="V/S"    value={vs} />
        <Row
          label="SQUAWK"
          value={ac.squawk ?? '—'}
          alert={emergency}
        />
        <Row label="ICAO24" value={ac.icao24} />
        <Row label="LAT"    value={lat} />
        <Row label="LON"    value={lon} />
        <Row label="LAST"   value={updTs} small />
      </dl>
    </aside>
  )
}

function Row({ label, value, alert, muted, small }) {
  return (
    <>
      <dt className={styles.label}>{label}</dt>
      <dd className={`${styles.value} ${alert ? styles.alert : ''} ${muted ? styles.muted : ''} ${small ? styles.small : ''}`}>
        {value}
      </dd>
    </>
  )
}
