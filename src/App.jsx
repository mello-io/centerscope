import { useRef } from 'react'
import useRadarStore from './store/radarStore'
import { useAircraftPolling } from './hooks/useAircraftPolling'
import { useWeatherPolling } from './hooks/useWeatherPolling'
import RadarDisplay from './components/RadarDisplay/RadarDisplay'
import SweepLine from './components/SweepLine/SweepLine'
import FlightDetailPanel from './components/FlightDetailPanel/FlightDetailPanel'
import Header from './components/Header/Header'
import BottomControls from './components/BottomControls/BottomControls'
import RecenterButton from './components/RecenterButton/RecenterButton'
import WxPopover from './components/WxPopover/WxPopover'
import NavaidPopover from './components/NavaidPopover/NavaidPopover'
import AirportPanel from './components/AirportPanel/AirportPanel'
import AdvancedPanel from './components/AdvancedPanel/AdvancedPanel'
import LandingPage from './components/LandingPage/LandingPage'
import FooterBar from './components/FooterBar/FooterBar'
import styles from './App.module.css'

export default function App() {
  useAircraftPolling()
  useWeatherPolling()
  const selectedRegion = useRadarStore((s) => s.selectedRegion)
  const mapRef = useRef(null)

  if (!selectedRegion) {
    return <LandingPage />
  }

  return (
    <div className={styles.shell}>
      <Header mapRef={mapRef} />

      <main className={styles.radarWrapper}>
        <RadarDisplay ref={mapRef} />
        <SweepLine mapRef={mapRef} />
        <RecenterButton mapRef={mapRef} />
        <WxPopover />
        <NavaidPopover />
        <AirportPanel />
        <AdvancedPanel />
        <FlightDetailPanel />
      </main>

      <BottomControls />
      <FooterBar />
    </div>
  )
}
