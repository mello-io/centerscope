import * as turf from '@turf/turf'

/**
 * Project an aircraft's future position as a LineString + terminus Point.
 * Returns null if position/velocity/heading data is missing or aircraft is on ground.
 *
 * @param {object} ac       - aircraft from radarStore
 * @param {number} minutes  - lookahead window in minutes
 * @returns {{ line: Feature<LineString>, terminus: Feature<Point> } | null}
 */
export function projectPosition(ac, minutes) {
  if (
    ac.lat == null || ac.lon == null ||
    ac.velocity == null || ac.heading == null ||
    ac.onGround
  ) return null

  const distKm = (ac.velocity * minutes * 60) / 1000
  if (distKm <= 0) return null

  const origin  = turf.point([ac.lon, ac.lat])
  const dest    = turf.destination(origin, distKm, ac.heading, { units: 'kilometers' })

  const line = turf.lineString(
    [origin.geometry.coordinates, dest.geometry.coordinates],
    { icao24: ac.icao24 }
  )

  dest.properties = { icao24: ac.icao24, label: `+${minutes}'` }

  return { line, terminus: dest }
}
