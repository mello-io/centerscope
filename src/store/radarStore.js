import { create } from 'zustand'

const useRadarStore = create((set) => ({
  // ── State ──────────────────────────────────────────────────
  selectedRegion: null,      // current Center ATC region config object
  aircraft: [],              // normalized aircraft array from OpenSky
  selectedAircraft: null,    // clicked aircraft object
  isLoading: false,
  lastUpdated: null,         // UTC timestamp of last successful poll
  alertAircraft: [],         // icao24s with emergency squawks (7500/7600/7700)
  positionHistory: {},       // { [icao24]: [{ lat, lon, ts }, ...] } — last 5 positions

  // ── Actions ────────────────────────────────────────────────
  setRegion: (region) =>
    set({
      selectedRegion: region,
      aircraft: [],
      selectedAircraft: null,
      alertAircraft: [],
      positionHistory: {},
      lastUpdated: null,
    }),

  setAircraft: (aircraftList) =>
    set((state) => {
      const alertAircraft = aircraftList
        .filter((a) => ['7500', '7600', '7700'].includes(String(a.squawk)))
        .map((a) => a.icao24)

      // Build position history: append current position, keep last 5
      const positionHistory = { ...state.positionHistory }
      for (const a of aircraftList) {
        if (a.lat == null || a.lon == null) continue
        const prev = positionHistory[a.icao24] ?? []
        positionHistory[a.icao24] = [
          ...prev,
          { lat: a.lat, lon: a.lon, ts: Date.now() },
        ].slice(-5)
      }

      return { aircraft: aircraftList, alertAircraft, positionHistory }
    }),

  selectAircraft: (aircraft) => set({ selectedAircraft: aircraft }),

  clearSelection: () => set({ selectedAircraft: null }),

  setLoading: (isLoading) => set({ isLoading }),

  setLastUpdated: (ts) => set({ lastUpdated: ts }),
}))

export default useRadarStore
