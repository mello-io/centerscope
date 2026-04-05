import useRadarStore from '../../store/radarStore'
import styles from './WxPopover.module.css'

function fmtTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toISOString().substring(11, 16) + 'Z'
}

function fmtAlt(ft) {
  if (ft == null) return null
  return ft >= 18000 ? `FL${Math.round(ft / 100)}` : `${ft.toLocaleString()} ft`
}

export default function WxPopover() {
  const selectedWx = useRadarStore((s) => s.selectedWx)
  const clearWx    = useRadarStore((s) => s.clearWx)

  if (!selectedWx) return null

  const { wxType, hazard, label, validFrom, validTo, altLow, altHigh } = selectedWx
  const altStr = [fmtAlt(altLow), fmtAlt(altHigh)].filter(Boolean).join(' – ') || '—'

  return (
    <div className={styles.popover} role="dialog" aria-label="Weather detail">
      <div className={styles.header}>
        <span className={`${styles.type} ${wxType === 'SIGMET' ? styles.sigmet : styles.airmet}`}>
          {wxType}
        </span>
        <span className={styles.hazard}>{hazard}</span>
        <button className={styles.close} onClick={clearWx} aria-label="Close" type="button">✕</button>
      </div>
      <div className={styles.body}>
        <Row label="VALID" value={`${fmtTime(validFrom)} – ${fmtTime(validTo)}`} />
        <Row label="ALT"   value={altStr} />
      </div>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className={styles.row}>
      <span className={styles.rowLabel}>{label}</span>
      <span className={styles.rowValue}>{value}</span>
    </div>
  )
}
