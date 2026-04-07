import SunCalc from 'suncalc'

/**
 * Find the subsolar point (lat, lon) for a given date.
 * - Latitude  = solar declination  (north pole trick: altitude at 90°N = declination)
 * - Longitude = longitude where sun altitude is maximum (binary search, ~20 iterations)
 */
function getSubsolarPoint(date) {
  const declRad = SunCalc.getPosition(date, 90, 0).altitude
  const declDeg = declRad * 180 / Math.PI

  // Binary search for maximum altitude longitude
  let lo = -180, hi = 180
  for (let i = 0; i < 30; i++) {
    const m1 = lo + (hi - lo) / 3
    const m2 = hi - (hi - lo) / 3
    const a1 = SunCalc.getPosition(date, declDeg, m1).altitude
    const a2 = SunCalc.getPosition(date, declDeg, m2).altitude
    if (a1 < a2) lo = m1
    else hi = m2
  }
  return [declDeg, (lo + hi) / 2]
}

/**
 * Build a GeoJSON FeatureCollection for the day/night terminator.
 * Returns one Polygon (night-side fill) and one LineString (terminator boundary).
 *
 * @param {Date} [date=new Date()] - UTC moment to compute for
 * @returns {GeoJSON.FeatureCollection}
 */
export function getTerminatorGeoJSON(date = new Date()) {
  const [sunLat, sunLon] = getSubsolarPoint(date)
  const declRad   = sunLat * Math.PI / 180
  const subLonRad = sunLon * Math.PI / 180

  // Terminator line: 360 samples from -180° to +180° longitude
  const terminatorPts = []
  for (let i = 0; i <= 360; i++) {
    const lon    = -180 + i
    const H      = lon * Math.PI / 180 - subLonRad
    const latRad = Math.atan2(-Math.cos(H) * Math.cos(declRad), Math.sin(declRad))
    terminatorPts.push([lon, latRad * 180 / Math.PI])
  }

  // Night-side polygon: terminator + the pole that is in darkness
  const northPoleInNight = SunCalc.getPosition(date, 90, 0).altitude < 0
  const poleLat          = northPoleInNight ? 90 : -90

  const nightPoly = [
    ...terminatorPts,
    [180,  poleLat],
    [-180, poleLat],
    terminatorPts[0],
  ]

  // DAY / NIGHT labels: placed either side of the line at several longitudes.
  // Night is toward the dark pole; day is the opposite direction.
  const LABEL_LONS   = [-150, -90, -30, 30, 90, 150]
  const LABEL_OFFSET = 9   // degrees of latitude from the line
  const nightDir     = northPoleInNight ? +LABEL_OFFSET : -LABEL_OFFSET
  const dayDir       = -nightDir

  const labelFeatures = []
  for (const lon of LABEL_LONS) {
    const H      = lon * Math.PI / 180 - subLonRad
    const latRad = Math.atan2(-Math.cos(H) * Math.cos(declRad), Math.sin(declRad))
    const lat    = latRad * 180 / Math.PI

    // Skip positions where the terminator is too close to the poles —
    // the labels would stack up or fall off the visible map area.
    if (Math.abs(lat) > 70) continue

    labelFeatures.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lon, lat + nightDir] },
      properties: { layer: 'label', text: 'NIGHT' },
    })
    labelFeatures.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lon, lat + dayDir] },
      properties: { layer: 'label', text: 'DAY' },
    })
  }

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: { type: 'Polygon',    coordinates: [nightPoly] },
        properties: { layer: 'fill' },
      },
      {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: terminatorPts },
        properties: { layer: 'line' },
      },
      ...labelFeatures,
    ],
  }
}
