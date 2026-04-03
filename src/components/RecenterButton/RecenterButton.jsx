import { useState, useEffect, useRef } from 'react'
import useRadarStore from '../../store/radarStore'
import styles from './RecenterButton.module.css'

export default function RecenterButton({ mapRef }) {
  const selectedRegion = useRadarStore((s) => s.selectedRegion)
  const [hasMoved, setHasMoved] = useState(false)
  const listenerRef = useRef(null)

  // Attach/detach map move listener when region or map changes
  useEffect(() => {
    const map = mapRef?.current?.current
    if (!map || !selectedRegion) {
      setHasMoved(false)
      return
    }

    const onMove = () => setHasMoved(true)
    map.on('moveend', onMove)
    listenerRef.current = onMove

    // Reset state when region changes
    setHasMoved(false)

    return () => {
      map.off('moveend', onMove)
    }
  }, [mapRef, selectedRegion])

  function handleRecenter() {
    const map = mapRef?.current?.current
    if (!map || !selectedRegion) return
    map.flyTo({
      center: selectedRegion.center,
      zoom:   selectedRegion.defaultZoom,
      duration: 600,
      essential: true,
    })
    setHasMoved(false)
  }

  if (!selectedRegion) return null

  return (
    <button
      className={`${styles.btn} ${hasMoved ? styles.active : styles.idle}`}
      onClick={handleRecenter}
      disabled={!hasMoved}
      title={`Recenter to ${selectedRegion.icaoCode}`}
      aria-label={`Recenter to ${selectedRegion.name}`}
    >
      <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.5"/>
        <line x1="10" y1="1"  x2="10" y2="5"  stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="10" y1="15" x2="10" y2="19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="1"  y1="10" x2="5"  y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="15" y1="10" x2="19" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    </button>
  )
}
