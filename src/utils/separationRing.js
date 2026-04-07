import * as turf from '@turf/turf'

/**
 * Generate a GeoJSON Polygon ring for an aircraft at the given separation radius.
 *
 * @param {object}  ac         - aircraft from radarStore
 * @param {number}  radiusNM   - ring radius in nautical miles
 * @param {boolean} inConflict - true when this aircraft is in a detected conflict pair
 * @returns {Feature<Polygon> | null}
 */
export function generateRing(ac, radiusNM, inConflict = false) {
  if (ac.lat == null || ac.lon == null || ac.onGround) return null
  const radiusKm = radiusNM * 1.852
  return turf.circle([ac.lon, ac.lat], radiusKm, {
    steps: 64,
    units: 'kilometers',
    properties: { icao24: ac.icao24, inConflict },
  })
}
