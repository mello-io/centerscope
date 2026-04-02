import * as turf from '@turf/turf'

/**
 * Converts meters to nautical miles.
 * @param {number} meters
 * @returns {number}
 */
export function metersToNM(meters) {
  return meters / 1852
}

/**
 * Converts nautical miles to meters.
 * @param {number} nm
 * @returns {number}
 */
export function nmToMeters(nm) {
  return nm * 1852
}

/**
 * Converts barometric altitude in meters to flight level (hundreds of feet).
 * Returns null if altitude is null or negative.
 * @param {number|null} altMeters
 * @returns {string|null}  e.g. "FL240" or "8500 FT"
 */
export function formatAltitude(altMeters) {
  if (altMeters == null) return null
  const feet = altMeters * 3.28084
  if (feet >= 18000) {
    const fl = Math.round(feet / 100)
    return `FL${fl}`
  }
  return `${Math.round(feet)} FT`
}

/**
 * Converts m/s to knots.
 * @param {number|null} ms
 * @returns {number|null}
 */
export function msToKnots(ms) {
  if (ms == null) return null
  return Math.round(ms * 1.94384)
}

/**
 * Converts m/s vertical rate to ft/min.
 * @param {number|null} ms
 * @returns {number|null}
 */
export function msToFpm(ms) {
  if (ms == null) return null
  return Math.round(ms * 196.85)
}

/**
 * Formats a vertical speed value with sign prefix.
 * @param {number|null} ms  vertical rate in m/s
 * @returns {string}
 */
export function formatVerticalRate(ms) {
  if (ms == null) return '—'
  const fpm = msToFpm(ms)
  if (fpm > 0) return `+${fpm} FPM`
  if (fpm < 0) return `${fpm} FPM`
  return '0 FPM'
}

/**
 * Generates a GeoJSON circle (polygon) for a given center and radius.
 * @param {[number, number]} center  [lon, lat]
 * @param {number} radiusNM  radius in nautical miles
 * @param {object} [properties]
 * @returns {GeoJSON.Feature<GeoJSON.Polygon>}
 */
export function circleNM(center, radiusNM, properties = {}) {
  return turf.circle(center, radiusNM, {
    units: 'nauticalmiles',
    steps: 64,
    properties,
  })
}

/**
 * Generates 8 azimuth radial lines from a center point out to a given radius.
 * @param {[number, number]} center  [lon, lat]
 * @param {number} radiusNM
 * @returns {GeoJSON.FeatureCollection<GeoJSON.LineString>}
 */
export function azimuthLines(center, radiusNM) {
  const features = []
  for (let bearing = 0; bearing < 360; bearing += 45) {
    const dest = turf.destination(center, radiusNM, bearing, {
      units: 'nauticalmiles',
    })
    features.push(
      turf.lineString([center, dest.geometry.coordinates], { bearing })
    )
  }
  return turf.featureCollection(features)
}

/**
 * Generates concentric range rings as a GeoJSON FeatureCollection.
 * @param {[number, number]} center  [lon, lat]
 * @param {number[]} radiiNM  e.g. [50, 100, 150]
 * @returns {GeoJSON.FeatureCollection<GeoJSON.Polygon>}
 */
export function rangeRings(center, radiiNM) {
  const features = radiiNM.map((r) =>
    circleNM(center, r, { radiusNM: r })
  )
  return turf.featureCollection(features)
}

/**
 * Computes the bearing in degrees from point A to point B.
 * @param {[number, number]} from  [lon, lat]
 * @param {[number, number]} to    [lon, lat]
 * @returns {number}  0–360
 */
export function bearing(from, to) {
  return turf.bearing(from, to)
}
