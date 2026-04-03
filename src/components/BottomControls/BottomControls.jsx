import useRadarStore from '../../store/radarStore'
import styles from './BottomControls.module.css'

const ALT_OPTIONS = [
  { value: 'ALL',  label: 'ALL ALT' },
  { value: 'LOW',  label: 'LOW  <FL180' },
  { value: 'HIGH', label: 'HIGH ≥FL180' },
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
  const showAirspace       = useRadarStore((s) => s.showAirspace)
  const airspaceFilter     = useRadarStore((s) => s.airspaceFilter)
  const toggleRangeRings   = useRadarStore((s) => s.toggleRangeRings)
  const toggleGround       = useRadarStore((s) => s.toggleGround)
  const setAltitudeFilter  = useRadarStore((s) => s.setAltitudeFilter)
  const toggleAirspace     = useRadarStore((s) => s.toggleAirspace)
  const toggleAirspaceClass = useRadarStore((s) => s.toggleAirspaceClass)

  const count  = aircraft.length
  const updStr = lastUpdated
    ? 'UPD ' + new Date(lastUpdated).toISOString().substring(11, 19) + 'Z'
    : 'NO DATA'

  return (
    <div className={styles.wrap}>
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
