import { useEffect } from 'react'
import { APP_VERSION, APP_DATE, APP_AUTHOR } from '../../data/version'
import styles from './AboutModal.module.css'

const UPDATE_LOG = [
  {
    version: '1.3',
    date:    'April 2026',
    items: [
      'Full US ARTCC coverage — all 21 Centers + Canadian FIR reference regions',
      'Radar boot initialisation animation — CRT startup sequence on region select',
      'Full responsive layout — tablet, Android, iPhone (390px)',
      'Cross-browser compatibility — Chrome, Firefox, Safari, Edge',
      'Flight enrichment via adsbdb.com — no monthly quota',
      'WebGL fallback component for unsupported browsers',
      'Content Security Policy (CSP) header',
    ],
  },
  {
    version: '1.2',
    date:    'April 2026',
    items: [
      'Airport detail panel — METAR / TAF, flight category, wx fallback',
      'Conflict proximity alert — separation lines + amber rings',
      'Advanced display panel — track vectors, separation rings',
      'Day / night solar terminator overlay',
      'Center frequency labels — FREQ toggle per ARTCC',
    ],
  },
  {
    version: '1.1',
    date:    'April 2026',
    items: [
      'Cloudflare Worker proxy — API key security',
      '3-source ADS-B failover (adsb.lol → adsb.fi → airplanes.live)',
      'Range rings, altitude filter, trail dots',
      'Data status indicator',
    ],
  },
  {
    version: '1.0',
    date:    'April 2026',
    items: [
      'Initial release — live ATC radar',
      'Flight detail panel, emergency squawk alerts',
      'Airspace overlay (Class A / B / C / D, MOA, Restricted)',
      'SIGMET / AIRMET weather overlay',
      'Navaid overlay',
    ],
  },
]

export default function AboutModal({ onClose }) {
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
            Contact:{' '}
            <a href="mailto:info@centerscope.app" className={styles.link}>
              info@centerscope.app
            </a>
          </p>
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
            <li>aviationweather.gov — METAR / TAF + SIGMET / AIRMET</li>
            <li>open-meteo.com — backup weather (METAR fallback)</li>
            <li>OpenAIP — airspace boundaries</li>
            <li>adsbdb.com — flight enrichment (airline, route, aircraft type)</li>
            <li>OurAirports — navaid data</li>
            <li>FAA ArcGIS Open Data — US ARTCC boundaries</li>
            <li>IVAO US Division SOP / FAA NASR — center frequencies</li>
            <li>suncalc — solar terminator (local calculation)</li>
            <li>Natural Earth — geographic outlines</li>
          </ul>

          <div className={styles.divider} />

          <p className={styles.sectionTitle}>Update Log</p>
          <div className={styles.logList}>
            {UPDATE_LOG.map((entry) => (
              <div key={entry.version} className={styles.logEntry}>
                <div className={styles.logHeader}>
                  <span className={`${styles.badge} ${styles[`badge${entry.version.replace('.', '_')}`]}`}>
                    v{entry.version}
                  </span>
                  <span className={styles.logDate}>{entry.date}</span>
                </div>
                <ul className={styles.logItems}>
                  {entry.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className={styles.divider} />

          <p className={styles.disclaimer}>
            CenterScope is not affiliated with any aviation authority,
            airline, or ATC provider. For entertainment use only.
          </p>
        </div>
      </div>
    </div>
  )
}
