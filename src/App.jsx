import { useAircraftPolling } from './hooks/useAircraftPolling'
import RadarDisplay from './components/RadarDisplay/RadarDisplay'
import RegionSelector from './components/RegionSelector/RegionSelector'
import styles from './App.module.css'

export default function App() {
  // Start polling as soon as a region is selected
  useAircraftPolling()

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <span className={styles.wordmark}>CENTERSCOPE</span>
        <RegionSelector />
      </header>

      <main className={styles.radarWrapper}>
        <RadarDisplay />
        {/* Phase 4.1 — SweepLine */}
        {/* Phase 4.2 — FlightDetailPanel */}
      </main>

      {/* Phase 4.4 — BottomControls */}
    </div>
  )
}
