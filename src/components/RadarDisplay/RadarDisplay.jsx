import { useEffect, useRef, useCallback } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import * as turf from '@turf/turf'

import useRadarStore from '../../store/radarStore'
import { rangeRings, azimuthLines } from '../../utils/geo'
import blankStyle from '../../data/blank-style.json'
import neCountries from '../../data/geojson/ne_countries.json'
import neStates from '../../data/geojson/ne_states.json'

import styles from './RadarDisplay.module.css'

// Layer IDs — kept as constants to avoid typos
const LAYER = {
  GEO_COUNTRIES:    'geo-countries',
  GEO_STATES:       'geo-states',
  CENTER_FILL:      'center-fill',
  CENTER_BORDER:    'center-border',
  RANGE_RINGS:      'range-rings',
  AZIMUTH_LINES:    'azimuth-lines',
}

const SOURCE = {
  GEO_COUNTRIES:  'ne-countries',
  GEO_STATES:     'ne-states',
  CENTER_BOUNDARY:'center-boundary',
  RANGE_RINGS:    'range-rings',
  AZIMUTH_LINES:  'azimuth-lines',
}

export default function RadarDisplay() {
  const mapContainer = useRef(null)
  const mapRef       = useRef(null)
  const selectedRegion = useRadarStore((s) => s.selectedRegion)

  // ── Map initialisation ──────────────────────────────────────
  useEffect(() => {
    if (!mapContainer.current) return
    if (mapRef.current) return // already initialised

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: blankStyle,
      center: [-100, 40],
      zoom: 4,
      attributionControl: false,
      // Disable default interactions that feel wrong on a radar
      pitchWithRotate: false,
    })

    map.on('load', () => {
      addStaticLayers(map)
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // ── Re-centre + load boundary when region changes ──────────
  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedRegion) return

    const flyTo = () => {
      map.flyTo({
        center: selectedRegion.center,
        zoom: selectedRegion.defaultZoom,
        duration: 800,
        essential: true,
      })
      loadCenterBoundary(map, selectedRegion)
      loadRangeAndAzimuth(map, selectedRegion)
    }

    if (map.isStyleLoaded()) {
      flyTo()
    } else {
      map.once('load', flyTo)
    }
  }, [selectedRegion])

  return (
    <div className={styles.wrapper}>
      <div ref={mapContainer} className={styles.map} />
      <div className={styles.scanlines} aria-hidden="true" />
    </div>
  )
}

// ── Static geography layers (added once on map load) ─────────

function addStaticLayers(map) {
  // Natural Earth countries
  map.addSource(SOURCE.GEO_COUNTRIES, {
    type: 'geojson',
    data: neCountries,
  })
  map.addLayer({
    id: LAYER.GEO_COUNTRIES,
    type: 'line',
    source: SOURCE.GEO_COUNTRIES,
    paint: {
      'line-color': '#1a5c1a',   // --geo-outline
      'line-width': 0.8,
      'line-opacity': 0.7,
    },
  })

  // Natural Earth states / provinces
  map.addSource(SOURCE.GEO_STATES, {
    type: 'geojson',
    data: neStates,
  })
  map.addLayer({
    id: LAYER.GEO_STATES,
    type: 'line',
    source: SOURCE.GEO_STATES,
    paint: {
      'line-color': '#1a5c1a',   // --geo-outline
      'line-width': 0.4,
      'line-opacity': 0.5,
    },
  })

  // Placeholders for dynamic layers — sources added empty so layers
  // can be safely updated on region change without re-adding
  const emptyFC = { type: 'FeatureCollection', features: [] }

  map.addSource(SOURCE.CENTER_BOUNDARY, { type: 'geojson', data: emptyFC })
  map.addLayer({
    id: LAYER.CENTER_FILL,
    type: 'fill',
    source: SOURCE.CENTER_BOUNDARY,
    paint: {
      'fill-color': '#0d2e0d',   // --radar-grid
      'fill-opacity': 0.15,
    },
  })
  map.addLayer({
    id: LAYER.CENTER_BORDER,
    type: 'line',
    source: SOURCE.CENTER_BOUNDARY,
    paint: {
      'line-color': '#1a5c1a',   // --geo-outline
      'line-width': 1.5,
      'line-opacity': 0.9,
    },
  })

  map.addSource(SOURCE.RANGE_RINGS, { type: 'geojson', data: emptyFC })
  map.addLayer({
    id: LAYER.RANGE_RINGS,
    type: 'line',
    source: SOURCE.RANGE_RINGS,
    paint: {
      'line-color': '#0d2e0d',   // --radar-grid
      'line-width': 0.6,
      'line-opacity': 0.4,
    },
  })

  map.addSource(SOURCE.AZIMUTH_LINES, { type: 'geojson', data: emptyFC })
  map.addLayer({
    id: LAYER.AZIMUTH_LINES,
    type: 'line',
    source: SOURCE.AZIMUTH_LINES,
    paint: {
      'line-color': '#0d2e0d',   // --radar-grid
      'line-width': 0.4,
      'line-opacity': 0.3,
    },
  })
}

// ── Dynamic: load ARTCC boundary for selected region ─────────

async function loadCenterBoundary(map, region) {
  let data = { type: 'FeatureCollection', features: [] }
  try {
    const mod = await import(`../../data/geojson/centers/${region.id}.json`)
    data = mod.default ?? mod
  } catch {
    // GeoJSON not yet available for this center — boundary skipped
  }
  map.getSource(SOURCE.CENTER_BOUNDARY)?.setData(data)
}

// ── Dynamic: range rings + azimuth lines ─────────────────────

function loadRangeAndAzimuth(map, region) {
  const rings = rangeRings(region.center, [50, 100, 150])
  // Convert filled circle polygons to outline rings (line layer)
  const ringLines = {
    type: 'FeatureCollection',
    features: rings.features.map((f) =>
      turf.polygonToLine(f)
    ),
  }
  map.getSource(SOURCE.RANGE_RINGS)?.setData(ringLines)

  const azimuths = azimuthLines(region.center, 160)
  map.getSource(SOURCE.AZIMUTH_LINES)?.setData(azimuths)
}
