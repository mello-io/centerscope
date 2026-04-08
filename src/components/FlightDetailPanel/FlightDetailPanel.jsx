import { useEffect, useRef, useState } from 'react'
import useRadarStore from '../../store/radarStore'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { enrichFlight } from '../../services/aviationstack'
import { formatAltitude, msToKnots, formatVerticalRate } from '../../utils/geo'
import { isEmergency, getSquawkLabel } from '../../utils/squawk'
import styles from './FlightDetailPanel.module.css'

export default function FlightDetailPanel() {
  const selectedAircraft = useRadarStore((s) => s.selectedAircraft)
  const lastUpdated      = useRadarStore((s) => s.lastUpdated)
  const clearSelection   = useRadarStore((s) => s.clearSelection)
  const conflicts        = useRadarStore((s) => s.conflicts)
  const panelRef         = useRef(null)

  const [enriched, setEnriched]   = useState(null)
  const [enriching, setEnriching] = useState(false)
  const isMobile    = useMediaQuery('(max-width: 767px)')
  const [collapsed, setCollapsed] = useState(true)

  // Expand automatically on desktop, collapse by default on mobile
  useEffect(() => { setCollapsed(isMobile) }, [isMobile, selectedAircraft?.icao24])

  // Fetch enrichment whenever a new aircraft is selected
  useEffect(() => {
    if (!selectedAircraft) { setEnriched(null); return }

    setEnriched(null)
    setEnriching(true)

    enrichFlight(selectedAircraft.callsign, selectedAircraft.icao24)
      .then(setEnriched)
      .catch(() => setEnriched(null))
      .finally(() => setEnriching(false))
  }, [selectedAircraft?.icao24])

  // Close on Escape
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

  const ac        = selectedAircraft
  const emergency = isEmergency(ac.squawk)
  const conflict  = conflicts.find((c) => c.a === ac.icao24 || c.b === ac.icao24) ?? null
  const sqLabel   = getSquawkLabel(ac.squawk)

  const alt   = formatAltitude(ac.baroAltitude) ?? '—'
  const spd   = ac.velocity    != null ? `${msToKnots(ac.velocity)} KTS` : '—'
  const hdg   = ac.heading     != null ? `${Math.round(ac.heading)}°` : '—'
  const vs    = formatVerticalRate(ac.verticalRate)
  const lat   = ac.lat?.toFixed(4) ?? '—'
  const lon   = ac.lon?.toFixed(4) ?? '—'
  const updTs = lastUpdated
    ? new Date(lastUpdated).toISOString().replace('T', ' ').substring(0, 19) + ' UTC'
    : '—'

  // Enriched field helpers
  const e = enriched
  const originStr = e?.originIata
    ? `${e.originIata}${e.originName ? ' / ' + e.originName : ''}`
    : enriching ? '…' : '—'
  const destStr = e?.destIata
    ? `${e.destIata}${e.destName ? ' / ' + e.destName : ''}`
    : enriching ? '…' : '—'
  const typeStr    = e?.aircraftType ?? ac.typeCode ?? (enriching ? '…' : '—')
  const airlineStr = e?.airline      ?? (enriching ? '…' : '—')

  return (
    <aside
      ref={panelRef}
      className={`${styles.panel} ${isMobile ? styles.sheet : ''} ${isMobile && collapsed ? styles.collapsed : ''}`}
      tabIndex={-1}
      role="complementary"
      aria-label={`Flight details for ${ac.callsign ?? ac.icao24}`}
    >
      {/* Mobile drag handle — tap to expand/collapse */}
      {isMobile && (
        <button
          className={styles.sheetHandle}
          onClick={() => setCollapsed(v => !v)}
          aria-label={collapsed ? 'Expand flight details' : 'Collapse flight details'}
          type="button"
        >
          <span className={styles.handleBar} />
          <span className={styles.handleSummary}>
            {ac.callsign ?? ac.icao24}
            <span className={styles.handleMeta}>{alt} · {spd} · {hdg}</span>
          </span>
          <span className={styles.handleChevron}>{collapsed ? '▲' : '▼'}</span>
        </button>
      )}
      {/* Panel body — hidden when collapsed on mobile */}
      <div className={`${styles.body} ${isMobile && collapsed ? styles.bodyHidden : ''}`}>

      {/* Emergency banner */}
      {emergency && (
        <div className={`${styles.emergencyBanner} emergency-flash`} role="alert">
          ⚠ EMERGENCY — {sqLabel}
        </div>
      )}

      {/* Proximity alert banner */}
      {conflict && !emergency && (
        <div className={styles.conflictBanner} role="alert">
          ⚠ PROXIMITY ALERT
          <span className={styles.conflictSep}>
            SEP: {conflict.distanceNM} NM / {conflict.vertSepFt} FT
          </span>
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

      {/* Enriched fields */}
      <dl className={styles.dataList}>
        <Row label="TYPE" value={typeStr}    muted={!e?.aircraftType} />
        <Row label="OPER" value={airlineStr} muted={!e?.airline} />
        <Row label="ORIG" value={originStr}  muted={!e?.originIata} />
        <Row label="DEST" value={destStr}    muted={!e?.destIata} />
      </dl>

      <div className={styles.divider} />

      {/* OpenSky live fields */}
      <dl className={styles.dataList}>
        <Row label="ALT"    value={alt} />
        <Row label="SPD"    value={spd} />
        <Row label="HDG"    value={hdg} />
        <Row label="V/S"    value={vs} />
        <Row label="SQUAWK" value={ac.squawk ?? '—'} alert={emergency} />
        <Row label="ICAO24" value={ac.icao24} />
        <Row label="LAT"    value={lat} />
        <Row label="LON"    value={lon} />
        <Row label="LAST"   value={updTs} small />
      </dl>
      </div>{/* end .body */}
    </aside>
  )
}

function Row({ label, value, alert, muted, small }) {
  return (
    <>
      <dt className={styles.label}>{label}</dt>
      <dd className={[
        styles.value,
        alert ? styles.alert : '',
        muted ? styles.muted : '',
        small ? styles.small : '',
      ].filter(Boolean).join(' ')}>
        {value}
      </dd>
    </>
  )
}
