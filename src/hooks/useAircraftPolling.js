import { useEffect, useRef } from 'react'
import { fetchAircraft } from '../services/opensky'
import { detectConflicts } from '../utils/conflict'
import useRadarStore from '../store/radarStore'

const POLL_INTERVAL_MS      = 12_000
const RATE_LIMIT_BACKOFF_MS = 30_000

export function useAircraftPolling() {
  const selectedRegion = useRadarStore((s) => s.selectedRegion)
  const setAircraft    = useRadarStore((s) => s.setAircraft)
  const setConflicts   = useRadarStore((s) => s.setConflicts)
  const setLoading     = useRadarStore((s) => s.setLoading)
  const setLastUpdated = useRadarStore((s) => s.setLastUpdated)
  const setDataStatus  = useRadarStore((s) => s.setDataStatus)

  const timerRef     = useRef(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => { isMountedRef.current = false }
  }, [])

  useEffect(() => {
    if (!selectedRegion) return

    let cancelled = false
    let backoffMs = POLL_INTERVAL_MS

    async function poll() {
      if (cancelled) return
      setLoading(true)
      try {
        const aircraft = await fetchAircraft(selectedRegion.bounds)
        if (cancelled) return   // region changed while fetch was in-flight — discard
        setAircraft(aircraft)
        const airborne = aircraft.filter((a) => !a.onGround)
        setConflicts(detectConflicts(airborne))
        setLastUpdated(Date.now())
        backoffMs = POLL_INTERVAL_MS
      } catch (err) {
        if (cancelled) return
        if (err.status === 429) {
          if (import.meta.env.DEV) console.warn('[adsb.lol] Rate limited, backing off 30s')
          setDataStatus('rate-limited')
          backoffMs = RATE_LIMIT_BACKOFF_MS
        } else {
          if (import.meta.env.DEV) console.warn('[adsb.lol] Fetch error, retaining last positions:', err.message)
          setDataStatus('error')
          backoffMs = POLL_INTERVAL_MS
        }
      } finally {
        if (!cancelled) setLoading(false)
      }

      if (!cancelled) timerRef.current = setTimeout(poll, backoffMs)
    }

    clearTimeout(timerRef.current)
    poll()

    return () => {
      cancelled = true
      clearTimeout(timerRef.current)
    }
  }, [selectedRegion, setAircraft, setConflicts, setLoading, setLastUpdated, setDataStatus])
}
