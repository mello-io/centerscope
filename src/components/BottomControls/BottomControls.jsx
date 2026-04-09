import { useState } from 'react'
import posthog from 'posthog-js'
import useRadarStore from '../../store/radarStore'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import styles from './BottomControls.module.css'

const ALT_OPTIONS = [
  { value: 'ALL',  label: 'ALL ALT' },
  { value: 'LOW',  label: 'LOW  <FL180' },
  { value: 'HIGH', label: 'HIGH ≥FL180' },
]

const WX_TYPES = [
  { key: 'SIGMET', label: 'SIGMET', color: '#ff2222' },
  { key: 'AIRMET', label: 'AIRMET', color: '#ff9900' },
]

const AIRSPACE_CLASSES = [
  { key: 'A',          label: 'A' },
  { key: 'B',          label: 'B' },
  { key: 'C',          label: 'C' },
  { key: 'D',          label: 'D' },
  { key: 'MOA',        label: 'MOA' },
  { key: 'RESTRICTED', label: 'RES' },
  { key: 'PROHIBITED', label: 'PROH' },
  { key: 'WARNING',    label: 'WARN' },
]

// CSS color per airspace class — matches MapLibre layer colours
const CLASS_COLORS = {
  A: '#ff6b35', B: '#4da6ff', C: '#66ff99', D: '#4da6ff80',
  MOA: '#ff9900', RESTRICTED: '#ff4444', PROHIBITED: '#ff0000', WARNING: '#ffff00',
}

export default function BottomControls() {
  const isMobile = useMediaQuery('(max-width: 767px)')
  const isTablet = useMediaQuery('(min-width: 768px) and (max-width: 1279px)')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [moreOpen,   setMoreOpen]   = useState(false)
  const showRangeRings     = useRadarStore((s) => s.showRangeRings)
  const showGround         = useRadarStore((s) => s.showGround)
  const altitudeFilter     = useRadarStore((s) => s.altitudeFilter)
  const aircraft           = useRadarStore((s) => s.aircraft)
  const lastUpdated        = useRadarStore((s) => s.lastUpdated)
  const showAirspace        = useRadarStore((s) => s.showAirspace)
  const airspaceFilter      = useRadarStore((s) => s.airspaceFilter)
  const showAirports        = useRadarStore((s) => s.showAirports)
  const showNavaids         = useRadarStore((s) => s.showNavaids)
  const showWeather         = useRadarStore((s) => s.showWeather)
  const wxFilter            = useRadarStore((s) => s.wxFilter)
  const toggleRangeRings    = useRadarStore((s) => s.toggleRangeRings)
  const toggleGround        = useRadarStore((s) => s.toggleGround)
  const setAltitudeFilter   = useRadarStore((s) => s.setAltitudeFilter)
  const toggleAirspace      = useRadarStore((s) => s.toggleAirspace)
  const toggleAirspaceClass = useRadarStore((s) => s.toggleAirspaceClass)
  const toggleAirports      = useRadarStore((s) => s.toggleAirports)
  const toggleNavaids       = useRadarStore((s) => s.toggleNavaids)
  const toggleWeather       = useRadarStore((s) => s.toggleWeather)
  const toggleWxType        = useRadarStore((s) => s.toggleWxType)

  const conflicts           = useRadarStore((s) => s.conflicts)
  const showFreq            = useRadarStore((s) => s.showFreq)
  const toggleFreq          = useRadarStore((s) => s.toggleFreq)
  const showTerminator      = useRadarStore((s) => s.showTerminator)
  const toggleTerminator    = useRadarStore((s) => s.toggleTerminator)
  const showAdvancedPanel   = useRadarStore((s) => s.showAdvancedPanel)
  const toggleAdvancedPanel = useRadarStore((s) => s.toggleAdvancedPanel)
  const count  = aircraft.length
  const updStr = lastUpdated
    ? 'UPD ' + new Date(lastUpdated).toISOString().substring(11, 19) + 'Z'
    : 'NO DATA'

  const track = (feature, enabled) => posthog.capture('feature_toggled', { feature, enabled })

  // ── Shared toggle buttons (used in both desktop bar and mobile drawer)
  const primaryBtns = (
    <>
      <button className={`${styles.btn} ${showAirspace ? styles.active : ''}`} onClick={() => { track('airspace', !showAirspace); toggleAirspace() }} aria-pressed={showAirspace} aria-label="Toggle airspace" type="button">AIRSPACE</button>
      <button className={`${styles.btn} ${showAirports ? styles.active : ''}`} onClick={() => { track('airports', !showAirports); toggleAirports() }} aria-pressed={showAirports} aria-label="Toggle airports" type="button">APT</button>
      <button className={`${styles.btn} ${showNavaids  ? styles.active : ''}`} onClick={() => { track('navaids',  !showNavaids);  toggleNavaids()  }} aria-pressed={showNavaids}  aria-label="Toggle navaids"  type="button">NAV</button>
      <button className={`${styles.btn} ${showWeather  ? styles.active : ''}`} onClick={() => { track('weather',  !showWeather);  toggleWeather()  }} aria-pressed={showWeather}  aria-label="Toggle weather"  type="button">WX</button>
    </>
  )

  const secondaryBtns = (
    <>
      <button className={`${styles.btn} ${showRangeRings ? styles.active : ''}`} onClick={() => { track('range_rings', !showRangeRings); toggleRangeRings() }} aria-pressed={showRangeRings} aria-label="Toggle range rings"  type="button">RINGS</button>
      <button className={`${styles.btn} ${showGround     ? styles.active : ''}`} onClick={() => { track('ground',      !showGround);     toggleGround()     }} aria-pressed={showGround}     aria-label="Toggle ground"       type="button">GND</button>
      <button className={`${styles.btn} ${showFreq       ? styles.active : ''}`} onClick={() => { track('freq',        !showFreq);       toggleFreq()       }} aria-pressed={showFreq}       aria-label="Toggle freq labels"  type="button">FREQ</button>
      <button className={`${styles.btn} ${showTerminator ? styles.active : ''}`} onClick={() => { track('terminator',  !showTerminator); toggleTerminator() }} aria-pressed={showTerminator} aria-label="Toggle day/night"    type="button">D/N</button>
      <button className={`${styles.btn} ${showAdvancedPanel ? styles.active : ''}`} onClick={() => { if (!showAdvancedPanel) posthog.capture('advanced_panel_opened'); toggleAdvancedPanel() }} aria-pressed={showAdvancedPanel} aria-label="Toggle advanced panel" type="button">ADV</button>
    </>
  )

  const subRows = (
    <>
      {showWeather && (
        <div className={styles.airspaceRow} role="group" aria-label="Weather type filters">
          {WX_TYPES.map(({ key, label, color }) => (
            <button key={key} className={`${styles.classBtn} ${wxFilter[key] ? styles.classActive : ''}`} style={wxFilter[key] ? { '--cls-color': color } : undefined} onClick={() => toggleWxType(key)} aria-pressed={wxFilter[key]} type="button">{label}</button>
          ))}
        </div>
      )}
      {showAirspace && (
        <div className={styles.airspaceRow} role="group" aria-label="Airspace class filters">
          {AIRSPACE_CLASSES.map(({ key, label }) => (
            <button key={key} className={`${styles.classBtn} ${airspaceFilter[key] ? styles.classActive : ''}`} style={airspaceFilter[key] ? { '--cls-color': CLASS_COLORS[key] } : undefined} onClick={() => toggleAirspaceClass(key)} aria-pressed={airspaceFilter[key]} type="button">{label}</button>
          ))}
        </div>
      )}
    </>
  )

  const altSelect = (
    <select className={styles.select} value={altitudeFilter} onChange={(e) => setAltitudeFilter(e.target.value)} aria-label="Altitude filter">
      {ALT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )

  const statsRow = (
    <>
      {conflicts.length > 0 && <span className={styles.conflict} aria-live="polite">⚠ {conflicts.length} CONFLICT{conflicts.length > 1 ? 'S' : ''}</span>}
      <span className={styles.stat} aria-label={`${count} aircraft in view`}>{count} ACFT</span>
      <span className={styles.stat}>{updStr}</span>
    </>
  )

  // ── Mobile pull-up drawer ──────────────────────────────────────
  if (isMobile) {
    return (
      <div className={`${styles.wrap} ${styles.mobileWrap} ${drawerOpen ? styles.drawerOpen : ''}`}>
        {/* Collapsed strip — always visible */}
        <div className={styles.mobileBar}>
          <button className={styles.drawerHandle} onClick={() => setDrawerOpen(v => !v)} aria-label={drawerOpen ? 'Collapse controls' : 'Expand controls'} type="button">
            <span className={styles.drawerChevron}>{drawerOpen ? '▼' : '▲'}</span>
            <span className={styles.drawerLabel}>CONTROLS</span>
          </button>
          <div className={styles.spacer} />
          {conflicts.length > 0 && <span className={styles.conflict} aria-live="polite">⚠ {conflicts.length}</span>}
          <span className={styles.stat}>{count} ACFT</span>
        </div>

        {/* Expanded drawer content */}
        {drawerOpen && (
          <div className={styles.drawerContent} role="toolbar" aria-label="Radar controls">
            {subRows}
            <div className={styles.drawerGrid}>
              {primaryBtns}
              {secondaryBtns}
              {altSelect}
            </div>
            <div className={styles.drawerStats}>{statsRow}</div>
          </div>
        )}
      </div>
    )
  }

  // ── Tablet — primary bar + MORE overflow ──────────────────────
  if (isTablet) {
    return (
      <div className={styles.wrap}>
        {subRows}
        <div className={styles.bar} role="toolbar" aria-label="Radar controls">
          {primaryBtns}
          {altSelect}
          <button className={`${styles.btn} ${moreOpen ? styles.active : ''}`} onClick={() => setMoreOpen(v => !v)} aria-expanded={moreOpen} type="button">MORE ▾</button>
          <div className={styles.spacer} />
          {statsRow}
        </div>
        {moreOpen && (
          <div className={styles.airspaceRow} role="toolbar" aria-label="More controls">
            {secondaryBtns}
          </div>
        )}
      </div>
    )
  }

  // ── Desktop ───────────────────────────────────────────────────
  return (
    <div className={styles.wrap}>
      {subRows}
      <div className={styles.bar} role="toolbar" aria-label="Radar controls">
        {primaryBtns}
        {secondaryBtns}
        {altSelect}
        <div className={styles.spacer} />
        {statsRow}
      </div>
    </div>
  )
}
