/**
 * Conflict proximity detection.
 *
 * Standard en-route separation:
 *   Horizontal: < 5 NM
 *   Vertical:   < 1000 ft
 *
 * Runs O(n²) over airborne aircraft. With typical region traffic
 * (~200-300 aircraft) this is ~30k-45k comparisons — well within
 * the 12s poll budget.
 */

import * as turf from '@turf/turf'

const SEP_HORIZ_NM = 5       // nautical miles
const SEP_VERT_M   = 304.8   // 1000 ft in metres (altitudes stored in metres)
const KM_TO_NM     = 0.539957

/**
 * @param {Aircraft[]} aircraft — full aircraft list from store
 * @returns {Conflict[]}
 */
export function detectConflicts(aircraft) {
  const airborne = aircraft.filter(
    (a) => !a.onGround && a.lat != null && a.lon != null && a.baroAltitude != null
  )

  const conflicts = []

  for (let i = 0; i < airborne.length; i++) {
    for (let j = i + 1; j < airborne.length; j++) {
      const a = airborne[i]
      const b = airborne[j]

      const distKm = turf.distance([a.lon, a.lat], [b.lon, b.lat], { units: 'kilometers' })
      const distNM = distKm * KM_TO_NM
      if (distNM >= SEP_HORIZ_NM) continue

      const vertSepM = Math.abs(a.baroAltitude - b.baroAltitude)
      if (vertSepM >= SEP_VERT_M) continue

      conflicts.push({
        a:          a.icao24,
        b:          b.icao24,
        distanceNM: Math.round(distNM * 10) / 10,
        vertSepFt:  Math.round(vertSepM * 3.28084),
        posA:       [a.lon, a.lat],
        posB:       [b.lon, b.lat],
      })
    }
  }

  return conflicts
}

/**
 * @typedef {Object} Conflict
 * @property {string}   a           icao24 of aircraft A
 * @property {string}   b           icao24 of aircraft B
 * @property {number}   distanceNM  horizontal separation in NM
 * @property {number}   vertSepFt   vertical separation in feet
 * @property {number[]} posA        [lon, lat] of aircraft A
 * @property {number[]} posB        [lon, lat] of aircraft B
 */
