import useRadarStore from '../../store/radarStore'
import styles from './NavaidPopover.module.css'

function fmtFreq(khz) {
  if (!khz) return '—'
  // VOR frequencies are in kHz but displayed as MHz (e.g. 113600 kHz → 113.6 MHz)
  return khz >= 10000 ? `${(khz / 1000).toFixed(2)} MHz` : `${khz} kHz`
}

const TYPE_ICON = {
  'VOR': '⬡', 'VOR-DME': '⬡', 'VORTAC': '✦', 'NDB': '◉', 'DME': '▪',
}

export default function NavaidPopover() {
  const selectedNavaid = useRadarStore((s) => s.selectedNavaid)
  const clearNavaid    = useRadarStore((s) => s.clearNavaid)

  if (!selectedNavaid) return null

  const { ident, name, type, frequency_khz, iso_country } = selectedNavaid
  const icon = TYPE_ICON[type] ?? '·'

  return (
    <div className={styles.popover} role="dialog" aria-label="Navaid detail">
      <div className={styles.header}>
        <span className={styles.icon}>{icon}</span>
        <span className={styles.ident}>{ident}</span>
        <span className={styles.type}>{type}</span>
        <button className={styles.close} onClick={clearNavaid} aria-label="Close" type="button">✕</button>
      </div>
      <div className={styles.body}>
        <div className={styles.name}>{name}</div>
        <Row label="FREQ"    value={fmtFreq(frequency_khz)} />
        <Row label="COUNTRY" value={iso_country ?? '—'} />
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
