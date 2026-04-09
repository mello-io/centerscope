import { useEffect, useRef, useCallback, forwardRef, useImperativeHandle, useMemo } from 'react'
import posthog from 'posthog-js'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import * as turf from '@turf/turf'

import useRadarStore from '../../store/radarStore'
import { rangeRings, azimuthLines, circleNM, formatAltitude, msToKnots, formatVerticalRate } from '../../utils/geo'
import { isEmergency } from '../../utils/squawk'
import { projectPosition } from '../../utils/trackVector'
import { generateRing } from '../../utils/separationRing'
import { getTerminatorGeoJSON } from '../../utils/terminator'
import { fetchAirspaces } from '../../services/openaip'
import navaidsData from '../../data/navaids.json'
import blankStyle from '../../data/blank-style.json'
import { CENTER_FREQUENCIES } from '../../data/centerFrequencies'
import neCountries from '../../data/geojson/ne_countries.json'
import neStates from '../../data/geojson/ne_states.json'
import airports from '../../data/airports.json'

import styles from './RadarDisplay.module.css'

// ── Layer / Source ID constants ───────────────────────────────
const LAYER = {
  GEO_COUNTRIES:   'geo-countries',
  GEO_STATES:      'geo-states',
  CENTER_FILL:     'center-fill',
  CENTER_BORDER:   'center-border',
  RANGE_RINGS:     'range-rings',
  AZIMUTH_LINES:   'azimuth-lines',
  AIRSPACE_FILL:          'airspace-fill',
  AIRSPACE_BORDER:        'airspace-border',
  AIRSPACE_BORDER_DASHED: 'airspace-border-dashed',
  AIRSPACE_LABEL:         'airspace-label',
  WX_FILL:         'wx-fill',
  WX_BORDER:       'wx-border',
  WX_LABEL:        'wx-label',
  NAVAID:          'navaid',
  TERMINATOR_FILL:  'terminator-fill',
  TERMINATOR_LINE:  'terminator-line',
  TERMINATOR_LABEL: 'terminator-label',
  FREQ_LABEL:          'freq-label',
  SEP_RING:            'sep-ring',
  TRACK_VECTOR:        'track-vector',
  TRACK_VECTOR_DOT:    'track-vector-dot',
  TRACK_VECTOR_LABEL:  'track-vector-label',
  CONFLICT_LINE:   'conflict-line',
  CONFLICT_RING:   'conflict-ring',
  AIRPORT_DOT:     'airport-dot',
  AIRPORT_LABEL:   'airport-label',
  TRAIL:           'aircraft-trail',
  BLIP:            'aircraft-blip',
  BLIP_SELECTED:   'aircraft-blip-selected',
  SELECT_RING:     'aircraft-select-ring',
  TAG_LEADER:      'aircraft-tag-leader',
  TAG_TEXT:        'aircraft-tag-text',
}

const SOURCE = {
  GEO_COUNTRIES:   'ne-countries',
  GEO_STATES:      'ne-states',
  CENTER_BOUNDARY: 'center-boundary',
  FREQ_LABEL:      'freq-label',
  RANGE_RINGS:     'range-rings',
  AZIMUTH_LINES:   'azimuth-lines',
  AIRSPACE:        'airspace',
  WX:              'wx',
  NAVAIDS:         'navaids',
  AIRPORTS:        'airports',
  TERMINATOR:      'terminator',
  SEP_RING:        'sep-ring',
  TRACK_VECTOR:    'track-vector',
  TRACK_VECTOR_PTS: 'track-vector-pts',
  CONFLICT:        'conflict',
  AIRCRAFT:        'aircraft',
  TRAIL:           'aircraft-trail',
  TAG_LEADER:      'aircraft-tag-leader',
}

const TRACON_RADIUS_NM = 30

// Pre-convert airports to GeoJSON once at module load
const AIRPORTS_FC = {
  type: 'FeatureCollection',
  features: airports
    .filter((a) => a.type === 'large_airport' || a.type === 'medium_airport')
    .map((a, i) => ({
      type: 'Feature',
      id: i,
      geometry: { type: 'Point', coordinates: [a.longitude_deg, a.latitude_deg] },
      properties: {
        ident:         a.ident,
        name:          a.name,
        type:          a.type,
        latitude_deg:  a.latitude_deg,
        longitude_deg: a.longitude_deg,
      },
    })),
}

// Triangle blip icon — drawn once into a canvas and registered as a MapLibre image
const BLIP_SIZE = 14
const BLIP_ICON_ID = 'blip-triangle'

function createBlipIcon(map) {
  const size = BLIP_SIZE * 2  // hi-dpi
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  // Upward-pointing filled triangle centred in the canvas
  const m = size / 2
  ctx.clearRect(0, 0, size, size)
  ctx.beginPath()
  ctx.moveTo(m, 2)
  ctx.lineTo(size - 2, size - 2)
  ctx.lineTo(2, size - 2)
  ctx.closePath()
  ctx.fillStyle = '#ffffff'  // tinted at render time via MapLibre icon-color
  ctx.fill()

  const imageData = ctx.getImageData(0, 0, size, size)
  map.addImage(BLIP_ICON_ID, { width: size, height: size, data: imageData.data }, { sdf: true })
}

// ── Tag offset: how far upper-right to push the data tag (pixels) ─
const TAG_OFFSET = [14, -22]

const RadarDisplay = forwardRef(function RadarDisplay(_, ref) {
  const mapContainer    = useRef(null)
  const mapRef          = useRef(null)
  const prevAircraftRef = useRef([])
  const zoomRef         = useRef(4)

  const selectedRegion   = useRadarStore((s) => s.selectedRegion)
  const aircraft         = useRadarStore((s) => s.aircraft)
  const altitudeFilter   = useRadarStore((s) => s.altitudeFilter)
  const showGround       = useRadarStore((s) => s.showGround)
  const selectedAircraft = useRadarStore((s) => s.selectedAircraft)
  const positionHistory  = useRadarStore((s) => s.positionHistory)
  const showRangeRings   = useRadarStore((s) => s.showRangeRings)
  const showAirspace     = useRadarStore((s) => s.showAirspace)
  const airspaceFilter   = useRadarStore((s) => s.airspaceFilter)
  const showNavaids          = useRadarStore((s) => s.showNavaids)
  const selectNavaid         = useRadarStore((s) => s.selectNavaid)
  const clearNavaid          = useRadarStore((s) => s.clearNavaid)
  const showAirports         = useRadarStore((s) => s.showAirports)
  const selectAirport        = useRadarStore((s) => s.selectAirport)
  const clearAirport         = useRadarStore((s) => s.clearAirport)
  const airportCategories    = useRadarStore((s) => s.airportCategories)
  const conflicts            = useRadarStore((s) => s.conflicts)
  const advancedFeatures     = useRadarStore((s) => s.advancedFeatures)
  const showFreq             = useRadarStore((s) => s.showFreq)
  const showTerminator       = useRadarStore((s) => s.showTerminator)
  const showWeather      = useRadarStore((s) => s.showWeather)
  const wxFilter         = useRadarStore((s) => s.wxFilter)
  const wxData           = useRadarStore((s) => s.wxData)
  const selectWx         = useRadarStore((s) => s.selectWx)
  const clearWx          = useRadarStore((s) => s.clearWx)

  const filteredAircraft = useMemo(() =>
    aircraft.filter((a) => {
      if (!showGround && a.onGround) return false
      if (altitudeFilter === 'LOW'  && a.baroAltitude != null && a.baroAltitude > 5486) return false
      if (altitudeFilter === 'HIGH' && (a.baroAltitude == null || a.baroAltitude <= 5486)) return false
      return true
    }),
  [aircraft, altitudeFilter, showGround])
  const selectAircraft   = useRadarStore((s) => s.selectAircraft)
  const clearSelection   = useRadarStore((s) => s.clearSelection)

  // Expose the MapLibre map instance to parent via ref
  useImperativeHandle(ref, () => ({ current: mapRef.current }), [])

  // ── Map init ────────────────────────────────────────────────
  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: blankStyle,
      center: [-100, 40],
      zoom: 4,
      attributionControl: false,
      pitchWithRotate: false,
    })

    map.on('load', () => {
      createBlipIcon(map)
      addStaticLayers(map)
      addAircraftLayers(map)
    })

    // Click on blip → select
    map.on('click', LAYER.BLIP, (e) => {
      const props = e.features?.[0]?.properties
      if (!props) return
      e.preventDefault()
      // Rebuild aircraft object from stored properties
      const ac = {
        icao24:       props.icao24,
        callsign:     props.callsign,
        originCountry:props.originCountry,
        lon:          props.lon,
        lat:          props.lat,
        baroAltitude: props.baroAltitude,
        velocity:     props.velocity,
        heading:      props.heading,
        verticalRate: props.verticalRate,
        squawk:       props.squawk,
        onGround:     props.onGround,
      }
      posthog.capture('aircraft_selected', { callsign: ac.callsign })
      selectAircraft(ac)
    })

    // Hover cursor
    map.on('mouseenter', LAYER.BLIP, () => { map.getCanvas().style.cursor = 'crosshair' })
    map.on('mouseleave', LAYER.BLIP, () => { map.getCanvas().style.cursor = '' })

    // Click on navaid → show popover
    map.on('click', LAYER.NAVAID, (e) => {
      const props = e.features?.[0]?.properties
      if (!props) return
      e.preventDefault()
      selectNavaid(props)
    })
    map.on('mouseenter', LAYER.NAVAID, () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', LAYER.NAVAID, () => { map.getCanvas().style.cursor = '' })

    // Click on WX polygon → show popover
    map.on('click', LAYER.WX_FILL, (e) => {
      const feat = e.features?.[0]
      if (!feat) return
      e.preventDefault()
      selectWx({ ...feat.properties, lngLat: e.lngLat })
    })
    map.on('mouseenter', LAYER.WX_FILL, () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', LAYER.WX_FILL, () => { map.getCanvas().style.cursor = '' })

    // Click on conflict line → select aircraft A from the pair
    map.on('click', LAYER.CONFLICT_LINE, (e) => {
      const props = e.features?.[0]?.properties
      if (!props) return
      e.preventDefault()
      const ac = useRadarStore.getState().aircraft.find((a) => a.icao24 === props.icao24A)
      if (ac) selectAircraft(ac)
    })
    map.on('mouseenter', LAYER.CONFLICT_LINE, () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', LAYER.CONFLICT_LINE, () => { map.getCanvas().style.cursor = '' })

    // Click on airport pin → open airport panel
    const onAirportClick = (e) => {
      const props = e.features?.[0]?.properties
      if (!props) return
      e.preventDefault()
      posthog.capture('airport_selected', { icao: props.ident })
      selectAirport({
        ident:         props.ident,
        name:          props.name,
        type:          props.type,
        latitude_deg:  props.latitude_deg,
        longitude_deg: props.longitude_deg,
      })
    }
    map.on('click', LAYER.AIRPORT_DOT,            onAirportClick)
    map.on('click', LAYER.AIRPORT_DOT + '-medium', onAirportClick)
    map.on('mouseenter', LAYER.AIRPORT_DOT,            () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', LAYER.AIRPORT_DOT,            () => { map.getCanvas().style.cursor = '' })
    map.on('mouseenter', LAYER.AIRPORT_DOT + '-medium', () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', LAYER.AIRPORT_DOT + '-medium', () => { map.getCanvas().style.cursor = '' })

    // Click on empty radar → deselect all
    map.on('click', (e) => {
      const blips    = map.queryRenderedFeatures(e.point, { layers: [LAYER.BLIP, LAYER.CONFLICT_LINE] })
      const wx       = map.queryRenderedFeatures(e.point, { layers: [LAYER.WX_FILL] })
      const navaids  = map.queryRenderedFeatures(e.point, { layers: [LAYER.NAVAID] })
      const aptPins  = map.queryRenderedFeatures(e.point, { layers: [LAYER.AIRPORT_DOT, LAYER.AIRPORT_DOT + '-medium'] })
      if (!blips.length)   clearSelection()
      if (!wx.length)      clearWx()
      if (!navaids.length) clearNavaid()
      if (!aptPins.length) clearAirport()
    })

    // Keep zoom ref in sync and redraw leader lines on every zoom step
    map.on('zoom', () => {
      zoomRef.current = map.getZoom()
      updateLeaderLines(map, prevAircraftRef.current, zoomRef.current)
    })

    mapRef.current = map
    // Update imperative handle after map is created
    if (ref && typeof ref === 'object') ref.current = { current: map }

    // Resize map when container dimensions change
    const ro = new ResizeObserver(() => map.resize())
    ro.observe(mapContainer.current)

    return () => { ro.disconnect(); map.remove(); mapRef.current = null }
  }, [selectAircraft, clearSelection, selectWx, clearWx, selectNavaid, clearNavaid, selectAirport, clearAirport, ref])

  // ── Region change → fly + reload boundary / rings ──────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedRegion) return

    const go = () => {
      map.flyTo({ center: selectedRegion.center, zoom: selectedRegion.defaultZoom, duration: 800, essential: true })
      loadCenterBoundary(map, selectedRegion)
      loadRangeAndAzimuth(map, selectedRegion)
    }
    map.isStyleLoaded() ? go() : map.once('load', go)
  }, [selectedRegion])

  // ── Airspace → load on region change ──────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedRegion) return

    const load = async () => {
      const fc = await fetchAirspaces(selectedRegion.bounds, selectedRegion.id).catch(() => null)

      if (fc && fc.features.length > 0) {
        console.log(`[Airspace] OpenAIP: ${fc.features.length} features for ${selectedRegion.id}`)
        map.getSource(SOURCE.AIRSPACE)?.setData(fc)
      } else {
        // Fallback: 30 NM rings around approach airports, styled as Class D
        const fallbackFeatures = (selectedRegion.approachAirports ?? [])
          .map((ident) => airports.find((a) => a.ident === ident))
          .filter(Boolean)
          .map((ap) => ({
            ...circleNM([ap.longitude_deg, ap.latitude_deg], TRACON_RADIUS_NM),
            properties: { name: `${ap.ident} [APPROX]`, airspaceType: 'D', icaoClass: null },
          }))
        console.log(`[Airspace] Fallback: ${fallbackFeatures.length} circles for ${selectedRegion.id}`)
        map.getSource(SOURCE.AIRSPACE)?.setData({ type: 'FeatureCollection', features: fallbackFeatures })
      }
    }

    map.isStyleLoaded() ? load() : map.once('idle', load)
  }, [selectedRegion])

  // ── Aircraft data update → refresh all aircraft layers ─────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    updateAircraftLayers(map, filteredAircraft, selectedAircraft, positionHistory, zoomRef.current)
    prevAircraftRef.current = filteredAircraft
  }, [filteredAircraft, selectedAircraft, positionHistory])

  // ── Selected aircraft change → update highlight only ───────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    updateAircraftLayers(map, prevAircraftRef.current, selectedAircraft, positionHistory, zoomRef.current)
  }, [selectedAircraft, positionHistory])

  // ── Range rings visibility toggle ──────────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const vis = showRangeRings ? 'visible' : 'none'
    if (map.getLayer(LAYER.RANGE_RINGS))   map.setLayoutProperty(LAYER.RANGE_RINGS,   'visibility', vis)
    if (map.getLayer(LAYER.AZIMUTH_LINES)) map.setLayoutProperty(LAYER.AZIMUTH_LINES, 'visibility', vis)
  }, [showRangeRings])

  // ── Airspace visibility + class filter ─────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return

    const vis = showAirspace ? 'visible' : 'none'
    const allLayers = [LAYER.AIRSPACE_FILL, LAYER.AIRSPACE_BORDER, LAYER.AIRSPACE_BORDER_DASHED, LAYER.AIRSPACE_LABEL]
    allLayers.forEach((id) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis)
    })

    if (showAirspace) {
      const visibleTypes = Object.entries(airspaceFilter).filter(([, v]) => v).map(([k]) => k)
      const baseFilter   = visibleTypes.length > 0
        ? ['match', ['get', 'airspaceType'], visibleTypes, true, false]
        : ['boolean', false]

      const visibleSolid  = visibleTypes.filter((t) => t !== 'MOA' && t !== 'WARNING')
      const visibleDashed = visibleTypes.filter((t) => t === 'MOA' || t === 'WARNING')
      const solidFilter   = visibleSolid.length  > 0 ? ['match', ['get', 'airspaceType'], visibleSolid,  true, false] : ['boolean', false]
      const dashedFilter  = visibleDashed.length > 0 ? ['match', ['get', 'airspaceType'], visibleDashed, true, false] : ['boolean', false]

      if (map.getLayer(LAYER.AIRSPACE_FILL))          map.setFilter(LAYER.AIRSPACE_FILL,          baseFilter)
      if (map.getLayer(LAYER.AIRSPACE_BORDER))        map.setFilter(LAYER.AIRSPACE_BORDER,        solidFilter)
      if (map.getLayer(LAYER.AIRSPACE_BORDER_DASHED)) map.setFilter(LAYER.AIRSPACE_BORDER_DASHED, dashedFilter)
      if (map.getLayer(LAYER.AIRSPACE_LABEL))         map.setFilter(LAYER.AIRSPACE_LABEL,         baseFilter)
    }
  }, [showAirspace, airspaceFilter])

  // ── WX data update → push to map source ────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const data = wxData ?? { type: 'FeatureCollection', features: [] }
    map.getSource(SOURCE.WX)?.setData(data)
  }, [wxData])

  // ── WX visibility + type filter ─────────────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return

    const vis = showWeather ? 'visible' : 'none'
    ;[LAYER.WX_FILL, LAYER.WX_BORDER, LAYER.WX_LABEL].forEach((id) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis)
    })

    if (showWeather) {
      const visible = Object.entries(wxFilter).filter(([, v]) => v).map(([k]) => k)
      const f = visible.length > 0
        ? ['match', ['get', 'wxType'], visible, true, false]
        : ['boolean', false]
      if (map.getLayer(LAYER.WX_FILL))   map.setFilter(LAYER.WX_FILL,   f)
      if (map.getLayer(LAYER.WX_BORDER)) map.setFilter(LAYER.WX_BORDER, f)
      if (map.getLayer(LAYER.WX_LABEL))  map.setFilter(LAYER.WX_LABEL,  f)
    }
  }, [showWeather, wxFilter])

  // ── Navaids visibility toggle ───────────────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const vis = showNavaids ? 'visible' : 'none'
    if (map.getLayer(LAYER.NAVAID)) map.setLayoutProperty(LAYER.NAVAID, 'visibility', vis)
  }, [showNavaids])

  // ── Airports visibility toggle ──────────────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const vis = showAirports ? 'visible' : 'none'
    const aptLayers = [LAYER.AIRPORT_DOT, LAYER.AIRPORT_DOT + '-medium', LAYER.AIRPORT_LABEL]
    aptLayers.forEach((id) => { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis) })
  }, [showAirports])

  // ── Airport categories → update feature state for pin colours
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    AIRPORTS_FC.features.forEach((f) => {
      const cat = airportCategories[f.properties.ident]
      if (cat) map.setFeatureState({ source: SOURCE.AIRPORTS, id: f.id }, { flightCategory: cat })
    })
  }, [airportCategories])

  // ── Conflicts → update line + ring sources ──────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const apply = () => {
      // Only show conflicts where both aircraft are currently visible (altitude filter)
      const visibleIcaos = new Set(filteredAircraft.map((a) => a.icao24))
      const visibleConflicts = conflicts.filter((c) => visibleIcaos.has(c.a) && visibleIcaos.has(c.b))

      const lineFeatures = visibleConflicts.map((c) => ({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: [c.posA, c.posB] },
        properties: { icao24A: c.a, icao24B: c.b, distanceNM: c.distanceNM, vertSepFt: c.vertSepFt },
      }))

      const conflictingIcaos = new Set(visibleConflicts.flatMap((c) => [c.a, c.b]))
      const ringFeatures = Array.from(conflictingIcaos).flatMap((icao) => {
        const conflict = visibleConflicts.find((c) => c.a === icao || c.b === icao)
        const pos = conflict?.a === icao ? conflict.posA : conflict?.posB
        if (!pos) return []
        return [{ type: 'Feature', geometry: { type: 'Point', coordinates: pos }, properties: { icao24: icao } }]
      })

      map.getSource(SOURCE.CONFLICT)?.setData({ type: 'FeatureCollection', features: lineFeatures })

      const ringFC = { type: 'FeatureCollection', features: ringFeatures }
      if (!map.getSource('conflict-rings')) {
        map.addSource('conflict-rings', { type: 'geojson', data: ringFC })
        // Only specify before-layer if BLIP layer already exists
        const beforeLayer = map.getLayer(LAYER.BLIP) ? LAYER.BLIP : undefined
        map.addLayer({
          id: LAYER.CONFLICT_RING, type: 'circle', source: 'conflict-rings',
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 10, 10, 18],
            'circle-color': 'transparent',
            'circle-stroke-color': '#ff9900',
            'circle-stroke-width': 1.5,
            'circle-stroke-opacity': 0.8,
          },
        }, beforeLayer)
      } else {
        map.getSource('conflict-rings').setData(ringFC)
      }
    }

    map.isStyleLoaded() ? apply() : map.once('idle', apply)
  }, [conflicts, filteredAircraft])

  // ── Track vectors ───────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return

    const { trackVectors, trackVectorMinutes } = advancedFeatures
    const vis = trackVectors ? 'visible' : 'none'
    if (map.getLayer(LAYER.TRACK_VECTOR))       map.setLayoutProperty(LAYER.TRACK_VECTOR,       'visibility', vis)
    if (map.getLayer(LAYER.TRACK_VECTOR_DOT))   map.setLayoutProperty(LAYER.TRACK_VECTOR_DOT,   'visibility', vis)
    if (map.getLayer(LAYER.TRACK_VECTOR_LABEL)) map.setLayoutProperty(LAYER.TRACK_VECTOR_LABEL, 'visibility', vis)

    if (!trackVectors) return

    const lineFeatures = []
    const ptFeatures   = []
    for (const ac of filteredAircraft) {
      const result = projectPosition(ac, trackVectorMinutes)
      if (!result) continue
      lineFeatures.push(result.line)
      ptFeatures.push(result.terminus)
    }
    map.getSource(SOURCE.TRACK_VECTOR)?.setData({ type: 'FeatureCollection', features: lineFeatures })
    map.getSource(SOURCE.TRACK_VECTOR_PTS)?.setData({ type: 'FeatureCollection', features: ptFeatures })
  }, [advancedFeatures, filteredAircraft])

  // ── Separation rings ────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return

    const { separationRings, separationRingNM } = advancedFeatures
    const vis = separationRings ? 'visible' : 'none'
    if (map.getLayer(LAYER.SEP_RING)) map.setLayoutProperty(LAYER.SEP_RING, 'visibility', vis)

    if (!separationRings) return

    const conflictingIcaos = new Set(conflicts.flatMap((c) => [c.a, c.b]))
    const features = filteredAircraft
      .map((ac) => generateRing(ac, separationRingNM, conflictingIcaos.has(ac.icao24)))
      .filter(Boolean)
    map.getSource(SOURCE.SEP_RING)?.setData({ type: 'FeatureCollection', features })
  }, [advancedFeatures, filteredAircraft, conflicts])

  // ── Center frequency label visibility toggle ─────────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const vis = showFreq ? 'visible' : 'none'
    if (map.getLayer(LAYER.FREQ_LABEL)) map.setLayoutProperty(LAYER.FREQ_LABEL, 'visibility', vis)
  }, [showFreq])

  // ── Day/Night terminator — 10-min auto-refresh ──────────────
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const applyVisibility = (vis) => {
      if (map.getLayer(LAYER.TERMINATOR_FILL))  map.setLayoutProperty(LAYER.TERMINATOR_FILL,  'visibility', vis)
      if (map.getLayer(LAYER.TERMINATOR_LINE))  map.setLayoutProperty(LAYER.TERMINATOR_LINE,  'visibility', vis)
      if (map.getLayer(LAYER.TERMINATOR_LABEL)) map.setLayoutProperty(LAYER.TERMINATOR_LABEL, 'visibility', vis)
    }

    const updateData = () => {
      const fc = getTerminatorGeoJSON()
      map.getSource(SOURCE.TERMINATOR)?.setData(fc)
    }

    const apply = () => {
      if (showTerminator) {
        updateData()
        applyVisibility('visible')
      } else {
        applyVisibility('none')
      }
    }

    map.isStyleLoaded() ? apply() : map.once('idle', apply)

    if (!showTerminator) return
    const interval = setInterval(updateData, 10 * 60 * 1000)  // 10 min
    return () => clearInterval(interval)
  }, [showTerminator])

  return (
    <div className={styles.wrapper}>
      <div ref={mapContainer} className={styles.map} />
      <div className={styles.scanlines} aria-hidden="true" />
    </div>
  )
})

export default RadarDisplay

// ── Static geography layers ───────────────────────────────────

function addStaticLayers(map) {
  const emptyFC = { type: 'FeatureCollection', features: [] }

  map.addSource(SOURCE.GEO_COUNTRIES, { type: 'geojson', data: neCountries })
  // Land fill — sits over the navy water background
  map.addLayer({ id: 'geo-land', type: 'fill', source: SOURCE.GEO_COUNTRIES,
    paint: { 'fill-color': '#060e06', 'fill-opacity': 1 } })
  map.addLayer({ id: LAYER.GEO_COUNTRIES, type: 'line', source: SOURCE.GEO_COUNTRIES,
    paint: { 'line-color': '#1a5c1a', 'line-width': 0.8, 'line-opacity': 0.7 } })

  map.addSource(SOURCE.GEO_STATES, { type: 'geojson', data: neStates })
  map.addLayer({ id: LAYER.GEO_STATES, type: 'line', source: SOURCE.GEO_STATES,
    paint: { 'line-color': '#1a5c1a', 'line-width': 0.4, 'line-opacity': 0.5 } })

  map.addSource(SOURCE.CENTER_BOUNDARY, { type: 'geojson', data: emptyFC })
  map.addLayer({ id: LAYER.CENTER_FILL, type: 'fill', source: SOURCE.CENTER_BOUNDARY,
    paint: { 'fill-color': '#0d2e0d', 'fill-opacity': 0.15 } })
  map.addLayer({ id: LAYER.CENTER_BORDER, type: 'line', source: SOURCE.CENTER_BOUNDARY,
    paint: { 'line-color': '#1a5c1a', 'line-width': 1.5, 'line-opacity': 0.9 } })

  // ── Center frequency label (ARTCC centroid point) ─────────────
  map.addSource(SOURCE.FREQ_LABEL, { type: 'geojson', data: emptyFC })
  map.addLayer({
    id: LAYER.FREQ_LABEL, type: 'symbol', source: SOURCE.FREQ_LABEL,
    minzoom: 5,
    layout: {
      visibility: 'none',
      'text-field': ['get', 'label'],
      'text-font': ['Open Sans Regular'],
      'text-size': 11,
      'text-anchor': 'center',
      'text-allow-overlap': false,
      'text-ignore-placement': false,
    },
    paint: {
      'text-color': '#66aaff',
      'text-halo-color': '#060e06',
      'text-halo-width': 1.5,
      'text-opacity': 0.85,
    },
  })

  // ── Day/Night terminator (above geography, below airspace) ──
  map.addSource(SOURCE.TERMINATOR, { type: 'geojson', data: emptyFC })

  map.addLayer({
    id: LAYER.TERMINATOR_FILL, type: 'fill', source: SOURCE.TERMINATOR,
    filter: ['==', ['get', 'layer'], 'fill'],
    layout: { visibility: 'none' },
    paint: { 'fill-color': '#000033', 'fill-opacity': 0.35 },
  })

  map.addLayer({
    id: LAYER.TERMINATOR_LINE, type: 'line', source: SOURCE.TERMINATOR,
    filter: ['==', ['get', 'layer'], 'line'],
    layout: { visibility: 'none' },
    paint: { 'line-color': '#ff990060', 'line-width': 1.5, 'line-opacity': 0.7 },
  })

  map.addLayer({
    id: LAYER.TERMINATOR_LABEL, type: 'symbol', source: SOURCE.TERMINATOR,
    filter: ['==', ['get', 'layer'], 'label'],
    layout: {
      visibility: 'none',
      'text-field': ['get', 'text'],
      'text-font': ['Open Sans Regular'],
      'text-size': 9,
      'text-anchor': 'center',
      'text-allow-overlap': false,
      'text-ignore-placement': false,
    },
    paint: {
      'text-color': '#8899bb',
      'text-halo-color': '#060e06',
      'text-halo-width': 1.5,
      'text-opacity': 0.75,
    },
  })

  // ── Airspace (Class A/B/C/D + MOA/Restricted/Prohibited/Warning) ──
  const TYPE_FILL_COLOR = ['match', ['get', 'airspaceType'],
    'A', '#ff6b35',  'B', '#4da6ff',  'C', '#66ff99',  'D', '#4da6ff',
    'MOA', '#ff9900', 'RESTRICTED', '#ff4444', 'PROHIBITED', '#ff0000', 'WARNING', '#ffff00',
    '#ffffff',
  ]
  const TYPE_BORDER_COLOR = TYPE_FILL_COLOR   // same hues, opacity differs
  const TYPE_LABEL_COLOR  = ['match', ['get', 'airspaceType'],
    'A', '#ff6b35',  'B', '#4da6ff',  'C', '#66ff99',  'D', '#8ab8d4',
    'MOA', '#ff9900', 'RESTRICTED', '#ff4444', 'PROHIBITED', '#ff6666', 'WARNING', '#ffff00',
    '#a0c4a0',
  ]
  const TYPE_FILL_OPACITY = ['match', ['get', 'airspaceType'],
    'A', 0.08, 'B', 0.07, 'C', 0.06, 'D', 0.04,
    'MOA', 0.07, 'RESTRICTED', 0.08, 'PROHIBITED', 0.12, 'WARNING', 0.05,
    0.04,
  ]

  // Default visible classes — must match radarStore initial airspaceFilter
  const DEFAULT_VISIBLE = ['B', 'C', 'D']
  const defaultFilter   = ['match', ['get', 'airspaceType'], DEFAULT_VISIBLE, true, false]
  const noneFilter      = ['boolean', false]   // always false — for layers hidden by default

  map.addSource(SOURCE.AIRSPACE, { type: 'geojson', data: emptyFC })

  map.addLayer({
    id: LAYER.AIRSPACE_FILL, type: 'fill', source: SOURCE.AIRSPACE,
    filter: defaultFilter,
    paint: { 'fill-color': TYPE_FILL_COLOR, 'fill-opacity': TYPE_FILL_OPACITY },
  })

  // Solid borders — B/C/D by default (MOA/WARNING excluded, and off by default anyway)
  map.addLayer({
    id: LAYER.AIRSPACE_BORDER, type: 'line', source: SOURCE.AIRSPACE,
    filter: defaultFilter,
    paint: { 'line-color': TYPE_BORDER_COLOR, 'line-width': 1, 'line-opacity': 0.7 },
  })

  // Dashed borders — MOA/Warning, hidden by default
  map.addLayer({
    id: LAYER.AIRSPACE_BORDER_DASHED, type: 'line', source: SOURCE.AIRSPACE,
    filter: noneFilter,
    paint: { 'line-color': TYPE_BORDER_COLOR, 'line-width': 1, 'line-opacity': 0.7, 'line-dasharray': [4, 3] },
  })

  map.addLayer({
    id: LAYER.AIRSPACE_LABEL, type: 'symbol', source: SOURCE.AIRSPACE,
    filter: defaultFilter,
    minzoom: 7,
    layout: {
      'text-field': ['match', ['get', 'airspaceType'],
        'A', ['concat', 'CL A — ', ['get', 'name']],
        'B', ['concat', 'CL B — ', ['get', 'name']],
        'C', ['concat', 'CL C — ', ['get', 'name']],
        'D', ['concat', 'CL D — ', ['get', 'name']],
        'MOA',        ['concat', 'MOA — ',        ['get', 'name']],
        'RESTRICTED', ['concat', 'RESTRICTED — ', ['get', 'name']],
        'PROHIBITED', ['concat', 'PROHIBITED — ', ['get', 'name']],
        'WARNING',    ['concat', 'WARNING — ',    ['get', 'name']],
        ['get', 'name'],
      ],
      'text-font': ['Open Sans Regular'],
      'text-size': 9,
      'text-anchor': 'center',
      'symbol-placement': 'point',
      'text-allow-overlap': false,
    },
    paint: {
      'text-color': TYPE_LABEL_COLOR,
      'text-halo-color': '#060e06',
      'text-halo-width': 1,
      'text-opacity': 0.85,
    },
  })

  // ── Weather (SIGMET / AIRMET) — hidden by default ──────────
  const WX_FILL_COLOR = ['match', ['get', 'hazard'],
    'CONVECTIVE', '#ff2222',
    'TURB',       '#ff9900',
    'ICE',        '#99ccff',
    'IFR',        '#ff66ff',
    'MT-OBSC',    '#999999',
    'SFC-WIND',   '#ffaa00',
    '#ff2222',
  ]
  const WX_BORDER_COLOR = WX_FILL_COLOR
  const WX_FILL_OPACITY = ['match', ['get', 'wxType'], 'SIGMET', 0.18, 0.10]

  map.addSource(SOURCE.WX, { type: 'geojson', data: emptyFC })

  map.addLayer({
    id: LAYER.WX_FILL, type: 'fill', source: SOURCE.WX,
    layout: { visibility: 'none' },
    paint: { 'fill-color': WX_FILL_COLOR, 'fill-opacity': WX_FILL_OPACITY },
  })

  map.addLayer({
    id: LAYER.WX_BORDER, type: 'line', source: SOURCE.WX,
    layout: { visibility: 'none' },
    paint: {
      'line-color': WX_BORDER_COLOR,
      'line-width': 1.2,
      'line-opacity': 0.8,
      'line-dasharray': [5, 3],
    },
  })

  map.addLayer({
    id: LAYER.WX_LABEL, type: 'symbol', source: SOURCE.WX,
    minzoom: 5,
    layout: {
      visibility: 'none',
      'text-field': ['get', 'label'],
      'text-font': ['Open Sans Regular'],
      'text-size': 9,
      'text-anchor': 'center',
      'symbol-placement': 'point',
      'text-allow-overlap': false,
    },
    paint: {
      'text-color': WX_BORDER_COLOR,
      'text-halo-color': '#060e06',
      'text-halo-width': 1,
      'text-opacity': 0.9,
    },
  })

  // ── Navaids (static, loaded once) ──────────────────────────
  const navaidFeatures = navaidsData.map((n) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [n.longitude_deg, n.latitude_deg] },
    properties: {
      ident:         n.ident,
      name:          n.name,
      type:          n.type,
      frequency_khz: n.frequency_khz,
      iso_country:   n.iso_country,
    },
  }))

  const NAVAID_ICON = ['match', ['get', 'type'],
    'VOR', '⬡', 'VOR-DME', '⬡', 'VORTAC', '✦',
    'NDB', '◉', 'DME', '▪',
    '·',
  ]
  const NAVAID_COLOR = ['match', ['get', 'type'],
    'VOR', '#a0c4a0', 'VOR-DME', '#a0c4a0', 'VORTAC', '#a0c4a0',
    'NDB', '#c4a0a0',
    'DME', '#a0a0c4',
    '#a0c4a0',
  ]

  map.addSource(SOURCE.NAVAIDS, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: navaidFeatures },
  })

  map.addLayer({
    id: LAYER.NAVAID, type: 'symbol', source: SOURCE.NAVAIDS,
    minzoom: 7,
    layout: {
      visibility: 'none',
      'text-field': ['concat', NAVAID_ICON, '\n', ['get', 'ident']],
      'text-font': ['Open Sans Regular'],
      'text-size': 10,
      'text-anchor': 'center',
      'text-allow-overlap': false,
      'text-ignore-placement': false,
    },
    paint: {
      'text-color': NAVAID_COLOR,
      'text-halo-color': '#060e06',
      'text-halo-width': 1,
      'text-opacity': 0.9,
    },
  })

  // ── Airports (static, loaded once) ────────────────────────
  map.addSource(SOURCE.AIRPORTS, { type: 'geojson', data: AIRPORTS_FC, generateId: false })

  // Large airports: zoom ≥ 5 | medium airports: zoom ≥ 7
  map.addLayer({
    id: LAYER.AIRPORT_DOT, type: 'circle', source: SOURCE.AIRPORTS,
    minzoom: 5,
    filter: ['==', ['get', 'type'], 'large_airport'],
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 5, 10, 8],
      'circle-color': [
        'case',
        ['==', ['feature-state', 'flightCategory'], 'LIFR'], '#ff66ff',
        ['==', ['feature-state', 'flightCategory'], 'IFR'],  '#ff4444',
        ['==', ['feature-state', 'flightCategory'], 'MVFR'], '#4da6ff',
        ['==', ['feature-state', 'flightCategory'], 'VFR'],  '#00ff41',
        '#ff6a00',
      ],
      'circle-opacity': 1,
      'circle-stroke-color': '#ff6a00',
      'circle-stroke-width': 1,
    },
  })

  // Medium airports layer (separate minzoom)
  map.addLayer({
    id: LAYER.AIRPORT_DOT + '-medium', type: 'circle', source: SOURCE.AIRPORTS,
    minzoom: 7,
    filter: ['==', ['get', 'type'], 'medium_airport'],
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 4, 10, 6],
      'circle-color': [
        'case',
        ['==', ['feature-state', 'flightCategory'], 'LIFR'], '#ff66ff',
        ['==', ['feature-state', 'flightCategory'], 'IFR'],  '#ff4444',
        ['==', ['feature-state', 'flightCategory'], 'MVFR'], '#4da6ff',
        ['==', ['feature-state', 'flightCategory'], 'VFR'],  '#00ff41',
        '#2d6b2d',
      ],
      'circle-opacity': 1,
      'circle-stroke-color': '#00ff41',
      'circle-stroke-width': 0.8,
    },
  })

  map.addLayer({
    id: LAYER.AIRPORT_LABEL, type: 'symbol', source: SOURCE.AIRPORTS,
    minzoom: 7,
    layout: {
      'text-field': ['get', 'ident'],
      'text-font': ['Open Sans Regular'],
      'text-size': 9,
      'text-anchor': 'top',
      'text-offset': [0, 0.6],
      'text-allow-overlap': false,
    },
    paint: {
      'text-color': '#ff6a00',
      'text-halo-color': '#060e06',
      'text-halo-width': 1,
      'text-opacity': 0.8,
    },
  })

  // ── Conflict lines + rings ─────────────────────────────────
  map.addSource(SOURCE.CONFLICT, { type: 'geojson', data: emptyFC })

  map.addLayer({
    id: LAYER.CONFLICT_LINE, type: 'line', source: SOURCE.CONFLICT,
    layout: { 'line-cap': 'round' },
    paint: {
      'line-color': '#ff4444',
      'line-width': 1.5,
      'line-opacity': 0.7,
      'line-dasharray': [4, 3],
    },
  })

  // Conflict ring source is created dynamically on first conflict update
  // LAYER.CONFLICT_RING is added lazily so we don't need a placeholder here

  map.addSource(SOURCE.RANGE_RINGS, { type: 'geojson', data: emptyFC })
  map.addLayer({ id: LAYER.RANGE_RINGS, type: 'line', source: SOURCE.RANGE_RINGS,
    paint: { 'line-color': '#2e2e2e', 'line-width': 1.0, 'line-opacity': 0.75 } })

  map.addSource(SOURCE.AZIMUTH_LINES, { type: 'geojson', data: emptyFC })
  map.addLayer({ id: LAYER.AZIMUTH_LINES, type: 'line', source: SOURCE.AZIMUTH_LINES,
    paint: { 'line-color': '#2e2e2e', 'line-width': 0.6, 'line-opacity': 0.55 } })
}

// ── Aircraft layers (added once, data updated on every poll) ──

function addAircraftLayers(map) {
  const emptyFC = { type: 'FeatureCollection', features: [] }

  // ── Separation rings (below everything, very subtle) ──────
  map.addSource(SOURCE.SEP_RING, { type: 'geojson', data: emptyFC })
  map.addLayer({
    id: LAYER.SEP_RING, type: 'line', source: SOURCE.SEP_RING,
    layout: { visibility: 'none' },
    paint: {
      'line-color': ['case', ['get', 'inConflict'], '#ff4444', '#0d4d0d'],
      'line-width': 0.8,
      'line-opacity': ['case', ['get', 'inConflict'], 0.6, 0.5],
    },
  })

  // ── Track vectors ─────────────────────────────────────────
  map.addSource(SOURCE.TRACK_VECTOR, { type: 'geojson', data: emptyFC })
  map.addLayer({
    id: LAYER.TRACK_VECTOR, type: 'line', source: SOURCE.TRACK_VECTOR,
    layout: { visibility: 'none', 'line-cap': 'round' },
    paint: {
      'line-color': '#00802b',
      'line-width': 1,
      'line-opacity': 0.8,
      'line-dasharray': [6, 3],
    },
  })

  // Track vector terminus dots
  map.addSource(SOURCE.TRACK_VECTOR_PTS, { type: 'geojson', data: emptyFC })
  map.addLayer({
    id: LAYER.TRACK_VECTOR_DOT, type: 'circle', source: SOURCE.TRACK_VECTOR_PTS,
    layout: { visibility: 'none' },
    paint: {
      'circle-radius': 3,
      'circle-color': '#00802b',
      'circle-opacity': 0.8,
    },
  })

  // Track vector +Xmin label at terminus
  map.addLayer({
    id: LAYER.TRACK_VECTOR_LABEL, type: 'symbol', source: SOURCE.TRACK_VECTOR_PTS,
    minzoom: 7,
    layout: {
      visibility: 'none',
      'text-field': ['get', 'label'],
      'text-font': ['Open Sans Regular'],
      'text-size': 8,
      'text-anchor': 'bottom-left',
      'text-offset': [0.3, -0.2],
      'text-allow-overlap': false,
    },
    paint: {
      'text-color': '#00e639',
      'text-halo-color': '#060e06',
      'text-halo-width': 1,
      'text-opacity': 0.85,
    },
  })

  // Trail dots
  map.addSource(SOURCE.TRAIL, { type: 'geojson', data: emptyFC })
  map.addLayer({
    id: LAYER.TRAIL, type: 'circle', source: SOURCE.TRAIL,
    paint: {
      'circle-color': '#004d14',
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 2, 10, 5],
      'circle-opacity': ['get', 'opacity'],
      'circle-stroke-color': '#00802b',
      'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 8, 0, 9, 0.8],
      'circle-stroke-opacity': ['get', 'opacity'],
    },
  })

  // Tag leader lines
  map.addSource(SOURCE.TAG_LEADER, { type: 'geojson', data: emptyFC })
  map.addLayer({
    id: LAYER.TAG_LEADER, type: 'line', source: SOURCE.TAG_LEADER,
    layout: { 'line-cap': 'round' },
    paint: { 'line-color': '#00802b', 'line-width': 0.8, 'line-opacity': 0.7 },
  })

  // Aircraft blips — main source holds all aircraft as GeoJSON points
  map.addSource(SOURCE.AIRCRAFT, { type: 'geojson', data: emptyFC })

  // Standard blips
  map.addLayer({
    id: LAYER.BLIP, type: 'symbol', source: SOURCE.AIRCRAFT,
    filter: ['!', ['get', 'isSelected']],
    layout: {
      'icon-image': BLIP_ICON_ID,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 5, 0.45, 10, 0.65],
      'icon-rotate': ['get', 'heading'],
      'icon-rotation-alignment': 'map',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: {
      'icon-color': ['case', ['get', 'isEmergency'], '#ff4444', '#00ff41'],
      'icon-opacity': 1,
    },
  })

  // Selected blip (white)
  map.addLayer({
    id: LAYER.BLIP_SELECTED, type: 'symbol', source: SOURCE.AIRCRAFT,
    filter: ['==', ['get', 'isSelected'], true],
    layout: {
      'icon-image': BLIP_ICON_ID,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 5, 0.55, 10, 0.75],
      'icon-rotate': ['get', 'heading'],
      'icon-rotation-alignment': 'map',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: { 'icon-color': '#ffffff', 'icon-opacity': 1 },
  })

  // Selection ring (yellow circle behind selected blip)
  map.addLayer({
    id: LAYER.SELECT_RING, type: 'circle', source: SOURCE.AIRCRAFT,
    filter: ['==', ['get', 'isSelected'], true],
    paint: {
      'circle-color': 'transparent',
      'circle-stroke-color': '#ffff00',
      'circle-stroke-width': 1.5,
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 8, 10, 14],
      'circle-opacity': 0,
      'circle-stroke-opacity': 0.85,
    },
  }, LAYER.BLIP_SELECTED)

  // Data tags — text symbol layer, hidden below zoom 6
  map.addLayer({
    id: LAYER.TAG_TEXT, type: 'symbol', source: SOURCE.AIRCRAFT,
    minzoom: 6,
    layout: {
      'text-field': ['get', 'tagText'],
      'text-font': ['Open Sans Regular'],   // MapLibre fallback font
      'text-size': 10,
      'text-offset': [TAG_OFFSET[0] / 8, TAG_OFFSET[1] / 8],  // em units
      'text-anchor': 'left',
      'text-allow-overlap': false,
      'text-ignore-placement': false,
    },
    paint: {
      'text-color': ['case', ['get', 'isEmergency'], '#ff4444', '#00e639'],
      'text-halo-color': '#060e06',
      'text-halo-width': 1,
    },
  })
}

// ── Update aircraft source data on every poll ─────────────────

function buildTagText(ac) {
  const callsign = ac.callsign ?? ac.icao24
  const alt      = formatAltitude(ac.baroAltitude) ?? '———'
  const spd      = ac.velocity != null ? `${msToKnots(ac.velocity)}KT` : '——KT'
  const hdg      = ac.heading  != null ? `${Math.round(ac.heading)}°` : '—°'
  return `${callsign}\n${alt}  ${spd}\n${hdg}`
}

function updateAircraftLayers(map, aircraft, selectedAircraft, positionHistory, zoom = 4) {
  const selectedId = selectedAircraft?.icao24 ?? null

  // ── Main aircraft GeoJSON source ─────────────────────────
  const features = aircraft.map((ac) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [ac.lon, ac.lat] },
    properties: {
      icao24:        ac.icao24,
      callsign:      ac.callsign ?? ac.icao24,
      originCountry: ac.originCountry,
      lon:           ac.lon,
      lat:           ac.lat,
      baroAltitude:  ac.baroAltitude,
      velocity:      ac.velocity,
      heading:       ac.heading ?? 0,
      verticalRate:  ac.verticalRate,
      squawk:        ac.squawk,
      onGround:      ac.onGround,
      isEmergency:   isEmergency(ac.squawk),
      isSelected:    ac.icao24 === selectedId,
      tagText:       buildTagText(ac),
    },
  }))

  map.getSource(SOURCE.AIRCRAFT)?.setData({ type: 'FeatureCollection', features })

  // ── Trail dots ────────────────────────────────────────────
  const trailFeatures = []
  for (const ac of aircraft) {
    const history = positionHistory[ac.icao24] ?? []
    // Skip the most recent position (it's the blip itself)
    const trail = history.slice(0, -1)
    trail.forEach((pos, i) => {
      // Older entries = more transparent
      const opacity = 0.75 - (trail.length - 1 - i) * 0.12
      trailFeatures.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [pos.lon, pos.lat] },
        properties: { opacity: Math.max(opacity, 0.25) },
      })
    })
  }
  map.getSource(SOURCE.TRAIL)?.setData({ type: 'FeatureCollection', features: trailFeatures })

  updateLeaderLines(map, aircraft, zoom)
}

// ── Tag leader lines — zoom-aware ─────────────────────────────
// TAG_OFFSET = [14, -22] px. Leader ends at ~45% of that offset
// so the line points into the tag without overshooting it.

function updateLeaderLines(map, aircraft, zoom) {
  const leaderFeatures = aircraft.map((ac) => {
    // Convert pixel offset to geographic degrees at this zoom + latitude
    const cosLat = Math.cos(ac.lat * Math.PI / 180)
    const metersPerPixel = 156543.03392 * cosLat / Math.pow(2, zoom)
    const dLonPerPx = metersPerPixel / (111320 * cosLat)
    const dLatPerPx = metersPerPixel / 111320

    const SCALE = 0.45   // end the line 45% of the way to the tag
    const dLon =  TAG_OFFSET[0] * SCALE * dLonPerPx
    const dLat = -TAG_OFFSET[1] * SCALE * dLatPerPx  // screen-y is inverted vs geo-lat

    return {
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: [[ac.lon, ac.lat], [ac.lon + dLon, ac.lat + dLat]] },
      properties: {},
    }
  })
  map.getSource(SOURCE.TAG_LEADER)?.setData({ type: 'FeatureCollection', features: leaderFeatures })
}

// ── ARTCC boundary ────────────────────────────────────────────

async function loadCenterBoundary(map, region) {
  let data = { type: 'FeatureCollection', features: [] }
  try {
    const mod = await import(`../../data/geojson/centers/${region.id}.json`)
    data = mod.default ?? mod
  } catch { /* no boundary file for this center yet */ }
  map.getSource(SOURCE.CENTER_BOUNDARY)?.setData(data)

  // Place freq label at ARTCC centroid if frequency data is known
  const freqInfo = CENTER_FREQUENCIES[region.id]
  const emptyPt  = { type: 'FeatureCollection', features: [] }
  if (freqInfo?.freq && data.features.length > 0) {
    const centroid = turf.centroid(data)
    centroid.properties = {
      label: `${region.id} CTR\n${freqInfo.freq}`,
    }
    map.getSource(SOURCE.FREQ_LABEL)?.setData({ type: 'FeatureCollection', features: [centroid] })
  } else {
    map.getSource(SOURCE.FREQ_LABEL)?.setData(emptyPt)
  }
}

// ── Range rings + azimuth lines ───────────────────────────────

function loadRangeAndAzimuth(map, region) {
  const rings = rangeRings(region.center, [50, 100, 150])
  const ringLines = {
    type: 'FeatureCollection',
    features: rings.features.map((f) => turf.polygonToLine(f)),
  }
  map.getSource(SOURCE.RANGE_RINGS)?.setData(ringLines)
  map.getSource(SOURCE.AZIMUTH_LINES)?.setData(azimuthLines(region.center, 160))
}
