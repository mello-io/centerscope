import { useRef } from 'react'
import { useAircraftPolling } from './hooks/useAircraftPolling'
import { useWeatherPolling } from './hooks/useWeatherPolling'
import RadarDisplay from './components/RadarDisplay/RadarDisplay'
import SweepLine from './components/SweepLine/SweepLine'
import FlightDetailPanel from './components/FlightDetailPanel/FlightDetailPanel'
import Header from './components/Header/Header'
import BottomControls from './components/BottomControls/BottomControls'
import CallsignSearch from './components/CallsignSearch/CallsignSearch'
import RecenterButton from './components/RecenterButton/RecenterButton'
import WxPopover from './components/WxPopover/WxPopover'
import NavaidPopover from './components/NavaidPopover/NavaidPopover'
import styles from './App.module.css'

export default function App() {
  useAircraftPolling()
  useWeatherPolling()
  const mapRef = useRef(null)

  return (
    <div className={styles.shell}>
      <Header mapRef={mapRef} />

      <main className={styles.radarWrapper}>
        <RadarDisplay ref={mapRef} />
        <SweepLine mapRef={mapRef} />
        <RecenterButton mapRef={mapRef} />
        <WxPopover />
        <NavaidPopover />
        <FlightDetailPanel />
      </main>

      <BottomControls />
    </div>
  )
}
