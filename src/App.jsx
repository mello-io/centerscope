import { useRef, useState, useEffect, useCallback } from 'react'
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
import BootScreen from './components/BootScreen/BootScreen'
import FooterBar from './components/FooterBar/FooterBar'
import WebGLFallback from './components/WebGLFallback/WebGLFallback'
import styles from './App.module.css'

function isWebGLSupported() {
  try {
    const canvas = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

export default function App() {
  useAircraftPolling()
  useWeatherPolling()
  const selectedRegion = useRadarStore((s) => s.selectedRegion)
  const mapRef         = useRef(null)
  const prevRegionRef  = useRef(null)
  const [showBoot, setShowBoot] = useState(false)

  // Fire boot only on landing-page → radar transition (null → region)
  useEffect(() => {
    if (prevRegionRef.current === null && selectedRegion !== null) {
      setShowBoot(true)
    }
    prevRegionRef.current = selectedRegion
  }, [selectedRegion])

  const handleBootComplete = useCallback(() => setShowBoot(false), [])

  if (!isWebGLSupported()) {
    return <WebGLFallback />
  }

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

      {showBoot && (
        <BootScreen
          region={selectedRegion}
          onBootComplete={handleBootComplete}
        />
      )}
    </div>
  )
}
