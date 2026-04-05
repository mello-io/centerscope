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

  // ── Data status ────────────────────────────────────────────
  // 'idle' | 'live' | 'stale' | 'rate-limited' | 'no-traffic' | 'error'
  dataStatus: 'idle',

  // ── UI controls ────────────────────────────────────────────
  showRangeRings:   true,
  showGround:       false,
  altitudeFilter:   'ALL',    // 'ALL' | 'LOW' | 'HIGH'
  searchQuery:      '',
  searchError:      false,

  // ── Airspace filter ────────────────────────────────────────
  showAirspace:    true,
  airspaceFilter:  { A: false, B: true, C: true, D: true, MOA: false, RESTRICTED: false, PROHIBITED: false, WARNING: false },

  // ── Navaids ─────────────────────────────────────────────────
  showNavaids:   false,
  selectedNavaid: null,

  // ── Weather (SIGMET / AIRMET) ───────────────────────────────
  showWeather:  false,
  wxFilter:     { SIGMET: true, AIRMET: true },
  wxData:       null,
  selectedWx:   null,

  // ── Actions ────────────────────────────────────────────────
  setRegion: (region) =>
    set({
      selectedRegion:   region,
      aircraft:         [],
      selectedAircraft: null,
      alertAircraft:    [],
      positionHistory:  {},
      lastUpdated:      null,
      dataStatus:       'idle',
      searchQuery:      '',
      searchError:      false,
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

      const selected = state.selectedAircraft
      const updatedSelected = selected
        ? (aircraftList.find((a) => a.icao24 === selected.icao24) ?? selected)
        : null

      const dataStatus = aircraftList.length === 0 ? 'no-traffic' : 'live'

      return {
        aircraft: aircraftList,
        alertAircraft,
        positionHistory,
        selectedAircraft: updatedSelected,
        dataStatus,
      }
    }),

  selectAircraft:   (aircraft) => set({ selectedAircraft: aircraft }),
  clearSelection:   ()         => set({ selectedAircraft: null }),
  setLoading:       (v)        => set({ isLoading: v }),
  setLastUpdated:   (ts)       => set({ lastUpdated: ts }),
  setDataStatus:    (s)        => set({ dataStatus: s }),

  // UI control actions
  toggleRangeRings:     ()    => set((s) => ({ showRangeRings: !s.showRangeRings })),
  toggleGround:         ()    => set((s) => ({ showGround: !s.showGround })),
  setAltitudeFilter:    (v)   => set({ altitudeFilter: v }),
  setSearchQuery:       (q)   => set({ searchQuery: q, searchError: false }),
  setSearchError:       (v)   => set({ searchError: v }),
  toggleAirspace:       ()    => set((s) => ({ showAirspace: !s.showAirspace })),
  toggleAirspaceClass:  (cls) => set((s) => ({
    airspaceFilter: { ...s.airspaceFilter, [cls]: !s.airspaceFilter[cls] },
  })),
  toggleNavaids:    ()      => set((s) => ({ showNavaids: !s.showNavaids })),
  selectNavaid:     (n)     => set({ selectedNavaid: n }),
  clearNavaid:      ()      => set({ selectedNavaid: null }),
  setWxData:        (fc)    => set({ wxData: fc }),
  toggleWeather:    ()      => set((s) => ({ showWeather: !s.showWeather })),
  toggleWxType:     (type)  => set((s) => ({
    wxFilter: { ...s.wxFilter, [type]: !s.wxFilter[type] },
  })),
  selectWx:         (feat)  => set({ selectedWx: feat }),
  clearWx:          ()      => set({ selectedWx: null }),

  // Derived: aircraft list after client-side filters
  filteredAircraft: () => {
    const { aircraft, altitudeFilter, showGround } = get()
    return aircraft.filter((a) => {
      if (!showGround && a.onGround) return false
      if (altitudeFilter === 'LOW'  && a.baroAltitude != null && a.baroAltitude > 5486) return false
      if (altitudeFilter === 'HIGH' && (a.baroAltitude == null || a.baroAltitude <= 5486)) return false
      return true
    })
  },
}))

export default useRadarStore
