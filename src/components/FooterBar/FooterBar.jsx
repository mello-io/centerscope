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
  const [open, setOpen] = useState(null)   // null | 'privacy' | 'terms' | 'disclaimer' | 'policy'

  return (
    <>
      <footer className={styles.footer}>
        <span className={styles.copy}>© 2026 CenterScope</span>
        <div className={styles.links}>
          <button className={styles.link} onClick={() => setOpen('privacy')}    type="button">Privacy Policy</button>
          <span className={styles.sep}>·</span>
          <button className={styles.link} onClick={() => setOpen('terms')}      type="button">Terms of Service</button>
          <span className={styles.sep}>·</span>
          <button className={styles.link} onClick={() => setOpen('disclaimer')} type="button">Disclaimer</button>
          <span className={styles.sep}>·</span>
          <button className={styles.link} onClick={() => setOpen('policy')}     type="button">Security Policy</button>
        </div>
      </footer>

      {open === 'privacy' && (
        <Modal title="PRIVACY POLICY" onClose={() => setOpen(null)}>
          <p>Last updated: June 2026</p>
          <p><strong>What We Collect</strong></p>
          <p>CenterScope does not collect or store personal information. We use PostHog for anonymous product analytics. PostHog records anonymised usage events (e.g. which region was selected, which features were used). No personally identifiable information is captured. PostHog does not set cookies on your device. Session data is held in memory only and is cleared when you close the tab.</p>
          <p><strong>Data We Do Not Collect</strong></p>
          <p>No account registration or login. No name, email, or contact information. No payment information. No location data beyond what your browser provides to third-party APIs.</p>
          <p><strong>Third-Party Services</strong></p>
          <p>CenterScope makes requests directly from your browser to: adsb.lol (flight positions), adsbdb.com (flight enrichment), OpenAIP (airspace), aviationweather.gov (weather), open-meteo.com (backup weather), PostHog (anonymous analytics). Each service has its own privacy policy. CenterScope does not control how these services handle data sent directly from your browser.</p>
          <p><strong>Session Storage</strong></p>
          <p>CenterScope uses browser sessionStorage to cache API responses and display preferences during your session. This data is cleared automatically when you close the tab and is never transmitted anywhere.</p>
          <p><strong>Cookies</strong></p>
          <p>CenterScope does not set cookies.</p>
          <p><strong>EU / GDPR</strong></p>
          <p>CenterScope does not process personal data as defined under the General Data Protection Regulation (GDPR). Anonymous analytics are processed on the basis of legitimate interest (understanding how the application is used to improve it). Because no personal data is collected, GDPR data subject rights (access, erasure, portability) do not apply to CenterScope directly. For questions about how PostHog handles anonymised telemetry, refer to PostHog's privacy policy. GDPR enquiries: <a href="mailto:info@centerscope.app" className={styles.modalLink}>info@centerscope.app</a>.</p>
          <p><strong>US / CCPA &amp; State Privacy Laws</strong></p>
          <p>CenterScope does not collect, sell, or share personal information as defined by the California Consumer Privacy Act (CCPA / CPRA) or equivalent state laws (Virginia, Colorado, Texas, and others). No categories of personal information are collected, and there is no opt-out required. These statements apply equally to residents of all US states with consumer privacy legislation.</p>
          <p><strong>India / DPDP Act 2023</strong></p>
          <p>CenterScope does not process personal data of individuals in India within the meaning of the Digital Personal Data Protection Act 2023. No consent is sought because no personal data is collected. For grievance redress, contact: <a href="mailto:info@centerscope.app" className={styles.modalLink}>info@centerscope.app</a>. Grievances will be acknowledged within 72 hours and resolved within 30 days.</p>
          <p><strong>Contact</strong></p>
          <p>Privacy questions: <a href="mailto:info@centerscope.app" className={styles.modalLink}>info@centerscope.app</a></p>
        </Modal>
      )}

      {open === 'terms' && (
        <Modal title="TERMS OF SERVICE" onClose={() => setOpen(null)}>
          <p>Last updated: April 2026</p>
          <p><strong>Acceptance</strong></p>
          <p>By accessing centerscope.app you agree to these terms. If you do not agree, please do not use the service.</p>
          <p><strong>What CenterScope Is</strong></p>
          <p>CenterScope is a free, browser-based flight data visualisation tool for educational and entertainment purposes. It displays publicly available flight information sourced from third-party APIs.</p>
          <p><strong>What CenterScope Is Not</strong></p>
          <p>CenterScope is NOT an official aviation tool, is NOT approved for use in flight planning or navigation, and is NOT affiliated with the FAA, ICAO, EUROCONTROL, or any aviation authority, airline, or ATC provider. Flight data displayed may be incomplete, delayed, or inaccurate. Do not use CenterScope for any safety-critical or operational aviation purpose.</p>
          <p><strong>Permitted Use</strong></p>
          <p>CenterScope is provided for personal, non-commercial, educational use. You may not scrape or redistribute data from the application, use it to support any commercial aviation operation, or attempt to circumvent any rate limiting or access controls.</p>
          <p><strong>Intellectual Property</strong></p>
          <p>The CenterScope name, logo, and visual design are the property of the creator. Flight data is sourced from public APIs. CenterScope claims no ownership over flight data. Source code is proprietary and not publicly available.</p>
          <p><strong>Disclaimer of Warranties</strong></p>
          <p>CenterScope is provided "as is" without warranty of any kind. The creator makes no representations about the accuracy, reliability, or availability of the service.</p>
          <p><strong>Limitation of Liability</strong></p>
          <p>To the maximum extent permitted by law, the creator of CenterScope shall not be liable for any direct, indirect, incidental, or consequential damages arising from your use of the service.</p>
          <p><strong>Contact</strong></p>
          <p><a href="mailto:info@centerscope.app" className={styles.modalLink}>info@centerscope.app</a></p>
        </Modal>
      )}

      {open === 'disclaimer' && (
        <Modal title="DISCLAIMER" onClose={() => setOpen(null)}>
          <p>CenterScope displays flight data sourced from publicly available APIs (adsb.lol, OpenAIP, aviationweather.gov).</p>
          <p>This application is intended for entertainment purposes only. It is <strong>NOT</strong> approved for use in real-world aviation, navigation, flight planning, or any safety-critical application.</p>
          <p>Flight data may be incomplete, delayed, or inaccurate. Weather data (SIGMET/AIRMET) is provided for awareness only and must not be used for operational flight decisions.</p>
          <p>CenterScope is not affiliated with the FAA, ICAO, EUROCONTROL, or any aviation authority.</p>
        </Modal>
      )}

      {open === 'policy' && (
        <Modal title="SECURITY POLICY" onClose={() => setOpen(null)}>
          <div className={styles.secBadgeGrid}>
            <div className={styles.secBadge}>
              <span className={styles.secBadgeLabel}>OWASP Top 10</span>
              <span className={styles.secBadgeValue}>2025</span>
              <span className={styles.secBadgeSub}>Assessed</span>
            </div>
            <div className={styles.secBadge}>
              <span className={styles.secBadgeLabel}>OWASP API Top 10</span>
              <span className={styles.secBadgeValue}>2023</span>
              <span className={styles.secBadgeSub}>Assessed</span>
            </div>
            <div className={styles.secBadge}>
              <span className={styles.secBadgeLabel}>ASVS v5.0.0</span>
              <span className={styles.secBadgeValue}>Level 1</span>
              <span className={styles.secBadgeSub}>88% Coverage</span>
            </div>
          </div>
          <p><strong>Architecture</strong></p>
          <p>The OpenAIP key used in this application is stored as a Cloudflare Worker secret and is never exposed to the browser. No API keys are committed to the source repository.</p>
          <p>This application runs entirely in the browser. No user data, flight queries, or personal information is stored or transmitted to any server operated by CenterScope.</p>
          <p>Aircraft positions (adsb.lol) and flight enrichment (adsbdb.com) are fetched directly from your browser. Weather (aviationweather.gov) and airspace data (OpenAIP) are routed through a Cloudflare Worker proxy.</p>
          <p><strong>Reporting a Vulnerability</strong></p>
          <p>
            Report vulnerabilities to{' '}
            <a href="mailto:security@centerscope.app" className={styles.modalLink}>security@centerscope.app</a>.
            Do not open public GitHub issues. Private disclosure allows time to remediate before the issue becomes public.
          </p>
          <p><strong>What to Include</strong></p>
          <ul>
            <li>Description of the vulnerability</li>
            <li>Steps to reproduce the issue</li>
            <li>Potential impact assessment</li>
            <li>Any suggested remediation steps</li>
            <li>Your contact details (if you wish to be credited)</li>
          </ul>
          <p><strong>Our Commitment</strong></p>
          <ul>
            <li>Acknowledge receipt within 72 hours</li>
            <li>Provide a remediation update within 14 days</li>
            <li>Credit researchers who disclose responsibly, unless anonymity is requested</li>
            <li>Not take legal action against good-faith researchers acting within this policy</li>
          </ul>
        </Modal>
      )}
    </>
  )
}
