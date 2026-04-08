import styles from './WebGLFallback.module.css'

export default function WebGLFallback() {
  return (
    <div className={styles.page}>
      <div className={styles.scanlines} aria-hidden="true" />
      <div className={styles.content}>
        <div className={styles.icon} aria-hidden="true">⚠</div>
        <h1 className={styles.title}>WEBGL UNAVAILABLE</h1>
        <p className={styles.body}>
          CenterScope requires WebGL to render the radar display.
          Your browser or device does not support WebGL, or it has been disabled.
        </p>
        <p className={styles.hint}>Try one of these browsers:</p>
        <ul className={styles.browsers}>
          <li><a href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer">Chrome</a></li>
          <li><a href="https://www.mozilla.org/firefox/" target="_blank" rel="noopener noreferrer">Firefox</a></li>
          <li><a href="https://www.apple.com/safari/" target="_blank" rel="noopener noreferrer">Safari</a></li>
          <li><a href="https://www.microsoft.com/edge" target="_blank" rel="noopener noreferrer">Edge</a></li>
        </ul>
      </div>
    </div>
  )
}
