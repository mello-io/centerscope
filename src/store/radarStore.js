import { create } from 'zustand'

const useRadarStore = create((set, get) => ({
  // ── Core state ─────────────────────────────────────────────
  selectedRegion:   null,
  aircraft:         [],
  selectedAircraft: null,
  isLoading:        false,
  lastUpdated:      null,
  alertAircraft:    [],
  positionHistory:  {},

  // ── UI controls ────────────────────────────────────────────
  showRangeRings:   true,
  showGround:       false,          // ground traffic toggle
  altitudeFilter:   'ALL',          // 'ALL' | 'LOW' | 'HIGH'
  searchQuery:      '',
  searchError:      false,          // true = last search had no match

  // ── Actions ────────────────────────────────────────────────
  setRegion: (region) =>
    set({
      selectedRegion:  region,
      aircraft:        [],
      selectedAircraft:null,
      alertAircraft:   [],
      positionHistory: {},
      lastUpdated:     null,
      searchQuery:     '',
      searchError:     false,
    }),

  setAircraft: (aircraftList) =>
    set((state) => {
      const alertAircraft = aircraftList
        .filter((a) => ['7500', '7600', '7700'].includes(String(a.squawk)))
        .map((a) => a.icao24)

      const positionHistory = { ...state.positionHistory }
      for (const a of aircraftList) {
        if (a.lat == null || a.lon == null) continue
        const prev = positionHistory[a.icao24] ?? []
        positionHistory[a.icao24] = [
          ...prev,
          { lat: a.lat, lon: a.lon, ts: Date.now() },
        ].slice(-5)
      }

      // Keep selectedAircraft in sync with latest data
      const selected = state.selectedAircraft
      const updatedSelected = selected
        ? (aircraftList.find((a) => a.icao24 === selected.icao24) ?? selected)
        : null

      return { aircraft: aircraftList, alertAircraft, positionHistory, selectedAircraft: updatedSelected }
    }),

  selectAircraft:  (aircraft) => set({ selectedAircraft: aircraft }),
  clearSelection:  ()         => set({ selectedAircraft: null }),
  setLoading:      (v)        => set({ isLoading: v }),
  setLastUpdated:  (ts)       => set({ lastUpdated: ts }),

  // UI control actions
  toggleRangeRings: ()  => set((s) => ({ showRangeRings: !s.showRangeRings })),
  toggleGround:     ()  => set((s) => ({ showGround: !s.showGround })),
  setAltitudeFilter:(v) => set({ altitudeFilter: v }),
  setSearchQuery:   (q) => set({ searchQuery: q, searchError: false }),
  setSearchError:   (v) => set({ searchError: v }),

  // Derived: aircraft list after client-side filters
  filteredAircraft: () => {
    const { aircraft, altitudeFilter, showGround } = get()
    return aircraft.filter((a) => {
      if (!showGround && a.onGround) return false
      if (altitudeFilter === 'LOW'  && a.baroAltitude != null && a.baroAltitude > 5486) return false  // >FL180
      if (altitudeFilter === 'HIGH' && (a.baroAltitude == null || a.baroAltitude <= 5486)) return false
      return true
    })
  },
}))

export default useRadarStore
