import { useEffect, useRef } from 'react'
import { fetchWx } from '../services/sigairmet'
import useRadarStore from '../store/radarStore'

const POLL_INTERVAL_MS = 5 * 60_000   // 5 minutes

export function useWeatherPolling() {
  const selectedRegion = useRadarStore((s) => s.selectedRegion)
  const setWxData      = useRadarStore((s) => s.setWxData)

  const timerRef     = useRef(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => { isMountedRef.current = false }
  }, [])

  useEffect(() => {
    if (!selectedRegion) return

    async function poll() {
      if (!isMountedRef.current) return
      try {
        const fc = await fetchWx()
        if (isMountedRef.current) setWxData(fc)
      } catch (err) {
        console.warn('[WX] Fetch error:', err.message)
      }
      timerRef.current = setTimeout(poll, POLL_INTERVAL_MS)
    }

    clearTimeout(timerRef.current)
    poll()

    return () => clearTimeout(timerRef.current)
  }, [selectedRegion, setWxData])
}
