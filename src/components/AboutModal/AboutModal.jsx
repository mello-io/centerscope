import { useEffect } from 'react'
import { APP_VERSION, APP_DATE, APP_AUTHOR } from '../../data/version'
import styles from './AboutModal.module.css'

export default function AboutModal({ onClose }) {
  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div className={styles.backdrop} onClick={onClose} role="dialog" aria-modal="true" aria-label="About CenterScope">
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <span className={styles.title}>CENTERSCOPE</span>
          <button className={styles.close} onClick={onClose} aria-label="Close" type="button">✕</button>
        </div>

        <div className={styles.body}>
          <p className={styles.version}>Version {APP_VERSION} — {APP_DATE}</p>

          <p className={styles.desc}>
            A live ATC radar viewer built for aviation enthusiasts,
            sim pilots, and anyone who's ever wanted to see the
            world through a controller's scope.
          </p>

          <p className={styles.meta}>Built by: {APP_AUTHOR}</p>
          <p className={styles.meta}>
            GitHub:{' '}
            <a
              href="https://github.com/mello-io/centerscope"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
            >
              github.com/mello-io/centerscope
            </a>
          </p>

          <div className={styles.divider} />

          <p className={styles.sectionTitle}>Data Sources</p>
          <ul className={styles.sources}>
            <li>adsb.lol via Cloudflare Worker — live flight positions</li>
            <li>OpenAIP — airspace boundaries</li>
            <li>AviationStack — flight enrichment</li>
            <li>aviationweather.gov — SIGMET / AIRMET</li>
            <li>OurAirports — navaid data</li>
            <li>FAA ArcGIS Open Data — US ARTCC boundaries</li>
            <li>Natural Earth — geographic outlines</li>
          </ul>

          <div className={styles.divider} />

          <p className={styles.disclaimer}>
            CenterScope is not affiliated with any aviation authority,
            airline, or ATC provider. For entertainment and educational use only.
          </p>
        </div>
      </div>
    </div>
  )
}
