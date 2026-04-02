import useRadarStore from '../../store/radarStore'
import styles from './BottomControls.module.css'

const ALT_OPTIONS = [
  { value: 'ALL',  label: 'ALL ALT' },
  { value: 'LOW',  label: 'LOW  <FL180' },
  { value: 'HIGH', label: 'HIGH ≥FL180' },
]

export default function BottomControls() {
  const showRangeRings  = useRadarStore((s) => s.showRangeRings)
  const showGround      = useRadarStore((s) => s.showGround)
  const altitudeFilter  = useRadarStore((s) => s.altitudeFilter)
  const aircraft        = useRadarStore((s) => s.aircraft)
  const lastUpdated     = useRadarStore((s) => s.lastUpdated)
  const toggleRangeRings= useRadarStore((s) => s.toggleRangeRings)
  const toggleGround    = useRadarStore((s) => s.toggleGround)
  const setAltitudeFilter = useRadarStore((s) => s.setAltitudeFilter)

  const count = aircraft.length
  const updStr = lastUpdated
    ? 'UPD ' + new Date(lastUpdated).toISOString().substring(11, 19) + 'Z'
    : 'NO DATA'

  return (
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
  )
}
