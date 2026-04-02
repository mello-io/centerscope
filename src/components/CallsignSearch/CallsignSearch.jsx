import { useRef, useState } from 'react'
import useRadarStore from '../../store/radarStore'
import styles from './CallsignSearch.module.css'

export default function CallsignSearch({ mapRef }) {
  const aircraft      = useRadarStore((s) => s.aircraft)
  const selectAircraft= useRadarStore((s) => s.selectAircraft)
  const searchError   = useRadarStore((s) => s.searchError)
  const setSearchError= useRadarStore((s) => s.setSearchError)

  const [query, setQuery] = useState('')
  const inputRef = useRef(null)
  const errorTimer = useRef(null)

  function handleSubmit(e) {
    e.preventDefault()
    const q = query.trim().toUpperCase()
    if (!q) return

    const match = aircraft.find(
      (a) => (a.callsign ?? '').toUpperCase() === q || a.icao24.toUpperCase() === q
    )

    if (match) {
      selectAircraft(match)
      // Pan map to aircraft if mapRef is provided
      mapRef?.current?.flyTo({
        center: [match.lon, match.lat],
        zoom: Math.max(mapRef.current.getZoom(), 7),
        duration: 600,
        essential: true,
      })
      setQuery('')
      setSearchError(false)
    } else {
      setSearchError(true)
      clearTimeout(errorTimer.current)
      errorTimer.current = setTimeout(() => setSearchError(false), 2000)
    }
  }

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      role="search"
      aria-label="Search by callsign"
    >
      <input
        ref={inputRef}
        className={`${styles.input} ${searchError ? styles.error : ''}`}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value.toUpperCase())}
        placeholder="CALLSIGN"
        maxLength={8}
        aria-label="Callsign or ICAO24 search"
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
      />
      {searchError && (
        <span className={styles.notFound} role="alert" aria-live="assertive">
          NOT FOUND
        </span>
      )}
    </form>
  )
}
