import { useEffect } from 'react'
import posthog from 'posthog-js'
import useRadarStore from '../../store/radarStore'
import styles from './AdvancedPanel.module.css'

const MINUTES_OPTIONS = [1, 2, 3]
const RING_NM_OPTIONS = [3, 5, 10]

export default function AdvancedPanel() {
  const showAdvancedPanel   = useRadarStore((s) => s.showAdvancedPanel)
  const advancedFeatures    = useRadarStore((s) => s.advancedFeatures)
  const toggleAdvancedPanel = useRadarStore((s) => s.toggleAdvancedPanel)
  const setAdvancedFeature  = useRadarStore((s) => s.setAdvancedFeature)

  // Close on Escape
  useEffect(() => {
    if (!showAdvancedPanel) return
    const onKey = (e) => { if (e.key === 'Escape') toggleAdvancedPanel() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showAdvancedPanel, toggleAdvancedPanel])

  if (!showAdvancedPanel) return null

  return (
    <div className={styles.panel}>
      <div className={styles.header}>ADVANCED DISPLAY</div>

      {/* ── Track Vectors ───────────────────────────────── */}
      <div className={styles.row}>
        <div className={styles.rowTop}>
          <button
            className={`${styles.toggle} ${advancedFeatures.trackVectors ? styles.on : ''}`}
            onClick={() => { if (!advancedFeatures.trackVectors) posthog.capture('track_vectors_enabled', { minutes: advancedFeatures.trackVectorMinutes }); setAdvancedFeature('trackVectors', !advancedFeatures.trackVectors) }}
            aria-pressed={advancedFeatures.trackVectors}
            type="button"
          >
            {advancedFeatures.trackVectors ? 'ON' : 'OFF'}
          </button>
          <span className={styles.label}>TRACK VECTORS</span>
        </div>
        <p className={styles.desc}>Projected flight path line per aircraft</p>
        {advancedFeatures.trackVectors && (
          <div className={styles.pills}>
            {MINUTES_OPTIONS.map((m) => (
              <button
                key={m}
                className={`${styles.pill} ${advancedFeatures.trackVectorMinutes === m ? styles.pillActive : ''}`}
                onClick={() => setAdvancedFeature('trackVectorMinutes', m)}
                type="button"
              >
                {m} MIN
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Separation Rings ────────────────────────────── */}
      <div className={styles.row}>
        <div className={styles.rowTop}>
          <button
            className={`${styles.toggle} ${advancedFeatures.separationRings ? styles.on : ''}`}
            onClick={() => setAdvancedFeature('separationRings', !advancedFeatures.separationRings)}
            aria-pressed={advancedFeatures.separationRings}
            type="button"
          >
            {advancedFeatures.separationRings ? 'ON' : 'OFF'}
          </button>
          <span className={styles.label}>SEPARATION RINGS</span>
        </div>
        <p className={styles.desc}>Protected airspace radius per aircraft</p>
        {advancedFeatures.separationRings && (
          <div className={styles.pills}>
            {RING_NM_OPTIONS.map((nm) => (
              <button
                key={nm}
                className={`${styles.pill} ${advancedFeatures.separationRingNM === nm ? styles.pillActive : ''}`}
                onClick={() => setAdvancedFeature('separationRingNM', nm)}
                type="button"
              >
                {nm} NM
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
