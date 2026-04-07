import useRadarStore from '../../store/radarStore'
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

  return (
    <div className={styles.wrap}>
      {/* ── WX type sub-row (visible when WX is on) ─────────────── */}
      {showWeather && (
        <div className={styles.airspaceRow} role="group" aria-label="Weather type filters">
          {WX_TYPES.map(({ key, label, color }) => (
            <button
              key={key}
              className={`${styles.classBtn} ${wxFilter[key] ? styles.classActive : ''}`}
              style={wxFilter[key] ? { '--cls-color': color } : undefined}
              onClick={() => toggleWxType(key)}
              aria-pressed={wxFilter[key]}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* ── Airspace class sub-row (visible when AIRSPACE is on) ── */}
      {showAirspace && (
        <div className={styles.airspaceRow} role="group" aria-label="Airspace class filters">
          {AIRSPACE_CLASSES.map(({ key, label }) => (
            <button
              key={key}
              className={`${styles.classBtn} ${airspaceFilter[key] ? styles.classActive : ''}`}
              style={airspaceFilter[key] ? { '--cls-color': CLASS_COLORS[key] } : undefined}
              onClick={() => toggleAirspaceClass(key)}
              aria-pressed={airspaceFilter[key]}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* ── Main controls bar ────────────────────────────────── */}
      <div className={styles.bar} role="toolbar" aria-label="Radar controls">
        {/* Range rings toggle */}
        <button
          className={`${styles.btn} ${showRangeRings ? styles.active : ''}`}
          onClick={toggleRangeRings}
          aria-pressed={showRangeRings}
          aria-label="Toggle range rings"
          type="button"
        >
          RINGS
        </button>

        {/* Ground traffic toggle */}
        <button
          className={`${styles.btn} ${showGround ? styles.active : ''}`}
          onClick={toggleGround}
          aria-pressed={showGround}
          aria-label="Toggle ground traffic"
          type="button"
        >
          GND
        </button>

        {/* Airspace master toggle */}
        <button
          className={`${styles.btn} ${showAirspace ? styles.active : ''}`}
          onClick={toggleAirspace}
          aria-pressed={showAirspace}
          aria-label="Toggle airspace layers"
          type="button"
        >
          AIRSPACE
        </button>

        {/* Airport toggle */}
        <button
          className={`${styles.btn} ${showAirports ? styles.active : ''}`}
          onClick={toggleAirports}
          aria-pressed={showAirports}
          aria-label="Toggle airport pins"
          type="button"
        >
          APT
        </button>

        {/* Navaid toggle */}
        <button
          className={`${styles.btn} ${showNavaids ? styles.active : ''}`}
          onClick={toggleNavaids}
          aria-pressed={showNavaids}
          aria-label="Toggle navaid overlay"
          type="button"
        >
          NAV
        </button>

        {/* Weather toggle */}
        <button
          className={`${styles.btn} ${showWeather ? styles.active : ''}`}
          onClick={toggleWeather}
          aria-pressed={showWeather}
          aria-label="Toggle weather overlay"
          type="button"
        >
          WX
        </button>

        {/* Center frequency label toggle */}
        <button
          className={`${styles.btn} ${showFreq ? styles.active : ''}`}
          onClick={toggleFreq}
          aria-pressed={showFreq}
          aria-label="Toggle center frequency labels"
          type="button"
        >
          FREQ
        </button>

        {/* Day/Night terminator toggle */}
        <button
          className={`${styles.btn} ${showTerminator ? styles.active : ''}`}
          onClick={toggleTerminator}
          aria-pressed={showTerminator}
          aria-label="Toggle day/night terminator"
          type="button"
        >
          D/N
        </button>

        {/* Altitude filter */}
        <select
          className={styles.select}
          value={altitudeFilter}
          onChange={(e) => setAltitudeFilter(e.target.value)}
          aria-label="Altitude filter"
        >
          {ALT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        <div className={styles.spacer} />

        {/* Advanced features toggle */}
        <button
          className={`${styles.btn} ${showAdvancedPanel ? styles.active : ''}`}
          onClick={toggleAdvancedPanel}
          aria-pressed={showAdvancedPanel}
          aria-label="Toggle advanced display panel"
          type="button"
        >
          ADV
        </button>

        {/* Conflict indicator — only shown when active */}
        {conflicts.length > 0 && (
          <span className={styles.conflict} aria-live="polite">
            ⚠ {conflicts.length} CONFLICT{conflicts.length > 1 ? 'S' : ''}
          </span>
        )}

        {/* Aircraft count */}
        <span className={styles.stat} aria-label={`${count} aircraft in view`}>
          {count} ACFT
        </span>

        {/* Last update timestamp */}
        <span className={styles.stat}>{updStr}</span>
      </div>
    </div>
  )
}
