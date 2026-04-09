import { useState, useEffect } from 'react'
import { APP_VERSION } from '../../data/version'
import styles from './FooterBar.module.css'

function Modal({ title, children, onClose }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div className={styles.backdrop} onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <span className={styles.modalTitle}>{title}</span>
          <button className={styles.modalClose} onClick={onClose} aria-label="Close" type="button">✕</button>
        </div>
        <div className={styles.modalBody}>{children}</div>
      </div>
    </div>
  )
}

export default function FooterBar() {
  const [open, setOpen] = useState(null)   // null | 'disclaimer' | 'security'

  return (
    <>
      <footer className={styles.footer}>
        <span className={styles.copy}>© 2026 CenterScope</span>
        <div className={styles.links}>
          <button className={styles.link} onClick={() => setOpen('disclaimer')} type="button">Disclaimer</button>
          <span className={styles.sep}>·</span>
          <button className={styles.link} onClick={() => setOpen('security')} type="button">Security Notice</button>
        </div>
      </footer>

      {open === 'disclaimer' && (
        <Modal title="DISCLAIMER" onClose={() => setOpen(null)}>
          <p>CenterScope displays flight data sourced from publicly available APIs (adsb.lol, OpenAIP, aviationweather.gov).</p>
          <p>This application is intended for entertainment purposes only. It is <strong>NOT</strong> approved for use in real-world aviation, navigation, flight planning, or any safety-critical application.</p>
          <p>Flight data may be incomplete, delayed, or inaccurate. Weather data (SIGMET/AIRMET) is provided for awareness only and must not be used for operational flight decisions.</p>
          <p>CenterScope is not affiliated with the FAA, ICAO, EUROCONTROL, or any aviation authority.</p>
        </Modal>
      )}

      {open === 'security' && (
        <Modal title="SECURITY NOTICE" onClose={() => setOpen(null)}>
          <p>The OpenAIP key used in this application is stored as a Cloudflare Worker secret and is never exposed to the browser. No API keys are committed to the source repository.</p>
          <p>This application runs entirely in the browser. No user data, flight queries, or personal information is stored or transmitted to any server operated by CenterScope.</p>
          <p>Data requests are made from your browser to third-party APIs (adsb.lol, adsbdb.com, aviationweather.gov, OpenAIP) via a Cloudflare Worker proxy. Please review the privacy policies of those services for details on how they handle request data.</p>
          <p>Found a security issue? Email{' '}
            <a href="mailto:security@centerscope.app" className={styles.modalLink}>
              security@centerscope.app
            </a>
            {' '}or open an issue at{' '}
            <a href="https://github.com/mello-io/centerscope" target="_blank" rel="noopener noreferrer" className={styles.modalLink}>
              github.com/mello-io/centerscope
            </a>
          </p>
        </Modal>
      )}
    </>
  )
}
