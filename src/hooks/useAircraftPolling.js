import { useEffect, useRef } from 'react'
import { fetchAircraft } from '../services/opensky'
import useRadarStore from '../store/radarStore'

const POLL_INTERVAL_MS = 12_000   // OpenSky rate limit: ~10s minimum
const RATE_LIMIT_BACKOFF_MS = 30_000

/**
 * Polls OpenSky every 12 seconds for the selected region's aircraft.
 * Re-fetches immediately whenever selectedRegion changes.
 * On error: logs and retains last known positions — never crashes.
 */
export function useAircraftPolling() {
  const selectedRegion  = useRadarStore((s) => s.selectedRegion)
  const setAircraft     = useRadarStore((s) => s.setAircraft)
  const setLoading      = useRadarStore((s) => s.setLoading)
  const setLastUpdated  = useRadarStore((s) => s.setLastUpdated)

  // Keep a ref to the timer so we can clear it across re-renders
  const timerRef        = useRef(null)
  const isMountedRef    = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => { isMountedRef.current = false }
  }, [])

  useEffect(() => {
    if (!selectedRegion) return

    let backoffMs = POLL_INTERVAL_MS

    async function poll() {
      if (!isMountedRef.current) return
      setLoading(true)
      try {
        const aircraft = await fetchAircraft(selectedRegion.bounds)
        if (!isMountedRef.current) return
        setAircraft(aircraft)
        setLastUpdated(Date.now())
        backoffMs = POLL_INTERVAL_MS          // reset backoff on success
      } catch (err) {
        if (!isMountedRef.current) return
        if (err.status === 429) {
          console.warn('[OpenSky] Rate limited — backing off 30s')
          backoffMs = RATE_LIMIT_BACKOFF_MS
        } else {
          console.warn('[OpenSky] Fetch error — retaining last positions:', err.message)
          backoffMs = POLL_INTERVAL_MS
        }
      } finally {
        if (isMountedRef.current) setLoading(false)
      }

      // Schedule next poll
      timerRef.current = setTimeout(poll, backoffMs)
    }

    // Clear any existing timer from a previous region
    clearTimeout(timerRef.current)

    // Fetch immediately on region change, then start interval
    poll()

    return () => clearTimeout(timerRef.current)
  }, [selectedRegion, setAircraft, setLoading, setLastUpdated])
}
