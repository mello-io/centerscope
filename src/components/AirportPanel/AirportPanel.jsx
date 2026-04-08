import { useEffect, useRef, useState, useCallback } from 'react'
import useRadarStore from '../../store/radarStore'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { fetchMetar, fetchTaf } from '../../services/weather'
import styles from './AirportPanel.module.css'

const REFRESH_MS = 5 * 60 * 1000   // 5 minutes

const CATEGORY_LABEL = { VFR: 'VFR', MVFR: 'MVFR', IFR: 'IFR', LIFR: 'LIFR' }

export default function AirportPanel() {
  const selectedAirport     = useRadarStore((s) => s.selectedAirport)
  const clearAirport        = useRadarStore((s) => s.clearAirport)
  const setAirportCategory  = useRadarStore((s) => s.setAirportCategory)
  const panelRef            = useRef(null)

  const [metar,     setMetar]     = useState(null)
  const [taf,       setTaf]       = useState(null)
  const [loading,   setLoading]   = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const isMobile  = useMediaQuery('(max-width: 767px)')
  const [collapsed, setCollapsed] = useState(true)

  useEffect(() => { setCollapsed(isMobile) }, [isMobile, selectedAirport?.ident])

  const load = useCallback(async (airport, isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true)
    setMetar(null)
    setTaf(null)

    const [metarResult, tafResult] = await Promise.allSettled([
      fetchMetar(airport.ident, { lat: airport.latitude_deg, lon: airport.longitude_deg }),
      fetchTaf(airport.ident),
    ])

    const m = metarResult.status === 'fulfilled' ? metarResult.value : null
    const t = tafResult.status   === 'fulfilled' ? tafResult.value   : null

    setMetar(m)
    setTaf(t)

    if (m?.flightCategory) {
      setAirportCategory(airport.ident, m.flightCategory)
    }

    isRefresh ? setRefreshing(false) : setLoading(false)
  }, [setAirportCategory])

  // Load on open
  useEffect(() => {
    if (!selectedAirport) { setMetar(null); setTaf(null); return }
    load(selectedAirport)
  }, [selectedAirport?.ident, load])

  // Auto-refresh every 5 minutes while panel is open
  useEffect(() => {
    if (!selectedAirport) return
    const id = setInterval(() => load(selectedAirport, true), REFRESH_MS)
    return () => clearInterval(id)
  }, [selectedAirport?.ident, load])

  // Escape closes
  useEffect(() => {
    if (!selectedAirport) return
    const onKey = (e) => { if (e.key === 'Escape') clearAirport() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedAirport, clearAirport])

  // Focus on open
  useEffect(() => {
    if (selectedAirport) panelRef.current?.focus()
  }, [selectedAirport?.ident])

  if (!selectedAirport) return null

  const ap   = selectedAirport
  const cat  = metar?.flightCategory ?? null
  const wind = metar?.wind ?? null

  const windStr = wind
    ? wind.variable
      ? `VRB / ${wind.speedKt ?? '—'} KTS`
      : `${wind.direction != null ? String(wind.direction).padStart(3, '0') + '°' : '—'} / ${wind.speedKt ?? '—'} KTS`
    : null

  return (
    <aside
      ref={panelRef}
      className={`${styles.panel} ${isMobile ? styles.sheet : ''} ${isMobile && collapsed ? styles.collapsed : ''}`}
      tabIndex={-1}
      role="complementary"
      aria-label={`Airport details for ${ap.ident}`}
    >
      {/* Mobile drag handle */}
      {isMobile && (
        <button
          className={styles.sheetHandle}
          onClick={() => setCollapsed(v => !v)}
          aria-label={collapsed ? 'Expand airport details' : 'Collapse airport details'}
          type="button"
        >
          <span className={styles.handleBar} />
          <span className={styles.handleSummary}>
            {ap.ident}
            {cat && <span className={`${styles.handleCat} ${styles[`cat${cat}`]}`}>{cat}</span>}
            {windStr && <span className={styles.handleMeta}>{windStr}</span>}
          </span>
          <span className={styles.handleChevron}>{collapsed ? '▲' : '▼'}</span>
        </button>
      )}

      {/* Panel body */}
      <div className={`${styles.body} ${isMobile && collapsed ? styles.bodyHidden : ''}`}>

      {/* Header */}
      <div className={styles.header}>
        <div>
          <span className={styles.icao}>{ap.ident}</span>
          {cat && (
            <span className={`${styles.catBadge} ${styles[`cat${cat}`]}`}>
              {CATEGORY_LABEL[cat]}
            </span>
          )}
        </div>
        <button
          className={styles.closeBtn}
          onClick={clearAirport}
          aria-label="Close airport panel"
          type="button"
        >
          ✕
        </button>
      </div>

      <p className={styles.airportName}>{ap.name}</p>
      <div className={styles.divider} />

      {loading && <p className={styles.status}>LOADING WX…</p>}

      {!loading && !metar && (
        <p className={styles.status}>WX UNAVAILABLE</p>
      )}

      {!loading && metar?.partial && (
        <p className={styles.partialNote}>PARTIAL DATA — METAR UNAVAILABLE</p>
      )}

      {!loading && metar && (
        <dl className={styles.dataList}>
          {windStr && (
            <>
              <dt className={styles.label}>WIND</dt>
              <dd className={styles.value}>
                {windStr}
                {wind?.gustKt && <span className={styles.gust}> GUSTS {wind.gustKt} KTS</span>}
              </dd>
            </>
          )}
          {metar.visibility && (
            <>
              <dt className={styles.label}>VIS</dt>
              <dd className={styles.value}>{metar.visibility}</dd>
            </>
          )}
          {metar.ceiling && (
            <>
              <dt className={styles.label}>CEILING</dt>
              <dd className={styles.value}>{metar.ceiling}</dd>
            </>
          )}
          {metar.clouds.length > 0 && !metar.ceiling && (
            <>
              <dt className={styles.label}>CLOUDS</dt>
              <dd className={styles.value}>
                {metar.clouds.map((c) => `${c.cover} ${String(Math.round(c.baseFt / 100)).padStart(3, '0')}`).join('  ')}
              </dd>
            </>
          )}
          {metar.temp != null && (
            <>
              <dt className={styles.label}>TEMP / DP</dt>
              <dd className={styles.value}>{metar.temp}° / {metar.dewp ?? '—'}° C</dd>
            </>
          )}
          {metar.altimeter != null && (
            <>
              <dt className={styles.label}>ALTIMETER</dt>
              <dd className={styles.value}>{metar.altimeter} inHg</dd>
            </>
          )}
        </dl>
      )}

      {!loading && metar?.rawOb && (
        <>
          <div className={styles.divider} />
          <p className={styles.sectionLabel}>RAW METAR</p>
          <p className={styles.rawMetar}>{metar.rawOb}</p>
        </>
      )}

      {!loading && taf?.rawTAF && (
        <>
          <div className={styles.divider} />
          <p className={styles.sectionLabel}>TAF</p>
          <p className={styles.rawMetar}>{taf.rawTAF}</p>
        </>
      )}

      <div className={styles.divider} />
      <div className={styles.footer}>
        <span>{metar?.source ? `DATA: ${metar.source.toUpperCase()}` : 'DATA: —'}</span>
        <span>
          {refreshing && '↻ '}
          {metar?.obsTime ? `UPD: ${metar.obsTime.substring(11, 16)} UTC` : ''}
        </span>
      </div>
      </div>{/* end .body */}
    </aside>
  )
}
