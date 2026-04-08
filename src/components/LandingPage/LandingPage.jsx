import RegionSelector from '../RegionSelector/RegionSelector'
import styles from './LandingPage.module.css'

function RadarLogo() {
  return (
    <svg className={styles.logo} viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* Range rings */}
      <circle cx="60" cy="60" r="54" stroke="#1a5c1a" strokeWidth="0.8"/>
      <circle cx="60" cy="60" r="36" stroke="#1a5c1a" strokeWidth="0.8"/>
      <circle cx="60" cy="60" r="18" stroke="#1a5c1a" strokeWidth="0.8"/>
      {/* Azimuth lines */}
      <line x1="60" y1="6"  x2="60" y2="114" stroke="#1a5c1a" strokeWidth="0.4" opacity="0.6"/>
      <line x1="6"  y1="60" x2="114" y2="60" stroke="#1a5c1a" strokeWidth="0.4" opacity="0.6"/>
      {/* Sweep arc glow */}
      <path
        className={styles.sweepArc}
        d="M60 60 L60 6 A54 54 0 0 1 107.8 33"
        fill="url(#sweepGrad)"
        opacity="0.15"
      />
      {/* Sweep line */}
      <line
        className={styles.sweepLine}
        x1="60" y1="60" x2="107.8" y2="33"
        stroke="#00ff41" strokeWidth="1.5" strokeLinecap="round"
      />
      {/* Blips */}
      <circle className={styles.blip1} cx="84" cy="28" r="2.5" fill="#00ff41"/>
      <circle className={styles.blip2} cx="42" cy="78" r="2"   fill="#00ff41" opacity="0.7"/>
      <circle className={styles.blip3} cx="76" cy="70" r="1.5" fill="#00ff41" opacity="0.5"/>
      {/* Center dot */}
      <circle cx="60" cy="60" r="2.5" fill="#00ff41"/>
      <defs>
        <radialGradient id="sweepGrad" cx="60" cy="60" r="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00ff41" stopOpacity="0.6"/>
          <stop offset="100%" stopColor="#00ff41" stopOpacity="0"/>
        </radialGradient>
      </defs>
    </svg>
  )
}

export default function LandingPage() {
  return (
    <main className={styles.page}>
      <div className={styles.scanlines} aria-hidden="true" />
      <div className={styles.content}>
        <RadarLogo />
        <h1 className={styles.wordmark}>CENTERSCOPE</h1>
        <p className={styles.tagline}>Live ATC Radar</p>
        <p className={styles.prompt}>SELECT A REGION TO BEGIN</p>
        <div className={styles.selector}>
          <RegionSelector compact />
        </div>
      </div>
    </main>
  )
}
