/**
 * Aircraft data service — powered by adsb.lol (open ADS-B, no auth, CORS-enabled).
 * Docs: https://api.adsb.lol/
 *
 * Returns the same Aircraft object shape used throughout the app so no other
 * files need to change.
 */

const BASE_URL = import.meta.env.VITE_WORKER_URL ?? 'https://api.adsb.lol'

/**
 * Normalise a raw adsb.fi aircraft object into the app's Aircraft shape.
 * @param {object} ac
 * @returns {Aircraft}
 */
function normalizeAc(ac) {
  // adsb.lol returns alt_baro in feet, gs in knots, baro_rate in ft/min.
  // All downstream utilities (formatAltitude, msToKnots, formatVerticalRate)
  // and conflict detection expect meters / m/s — convert at the source.
  const altFt = ac.alt_baro === 'ground' ? 0 : (typeof ac.alt_baro === 'number' ? ac.alt_baro : null)
  const gsKts = typeof ac.gs        === 'number' ? ac.gs        : null
  const vsFpm = typeof ac.baro_rate === 'number' ? ac.baro_rate : null

  return {
    icao24:        ac.hex?.toLowerCase().trim() ?? null,
    callsign:      ac.flight?.trim() || null,
    originCountry: null,
    lon:           ac.lon   ?? null,
    lat:           ac.lat   ?? null,
    baroAltitude:  altFt != null ? altFt / 3.28084  : null,  // ft  → m
    onGround:      ac.alt_baro === 'ground' || ac.on_ground === true,
    velocity:      gsKts != null ? gsKts / 1.94384  : null,  // kts → m/s
    heading:       ac.track     ?? null,
    verticalRate:  vsFpm != null ? vsFpm / 196.85   : null,  // ft/min → m/s
    squawk:        ac.squawk    ?? null,
    typeCode:      ac.t         ?? null,  // ICAO type designator e.g. "B738"
  }
}

/**
 * Fetch live aircraft states for a given bounding box.
 * Returns a normalised Aircraft array filtered to valid-position aircraft.
 *
 * @param {{ lamin: number, lamax: number, lomin: number, lomax: number }} bounds
 * @param {{ includeGround?: boolean }} [options]
 * @returns {Promise<Aircraft[]>}
 */
export async function fetchAircraft(bounds, { includeGround = false } = {}) {
  const { lamin, lamax, lomin, lomax } = bounds

  const centerLat = ((lamin + lamax) / 2).toFixed(4)
  const centerLon = ((lomin + lomax) / 2).toFixed(4)
  const url = `${BASE_URL}/aircraft/?lat=${centerLat}&lon=${centerLon}&dist=250`

  const res = await fetch(url, {
    signal: AbortSignal.timeout(10_000),
  })

  if (!res.ok) {
    const err = new Error(`adsb.lol ${res.status}`)
    err.status = res.status
    throw err
  }

  const data = await res.json()
  const aircraft = data.ac ?? []

  return aircraft
    .map(normalizeAc)
    .filter((a) => a.lat != null && a.lon != null)
    .filter((a) => includeGround || !a.onGround)
}

/**
 * @typedef {Object} Aircraft
 * @property {string}       icao24
 * @property {string|null}  callsign
 * @property {string|null}  originCountry
 * @property {number}       lon
 * @property {number}       lat
 * @property {number|null}  baroAltitude   meters
 * @property {boolean}      onGround
 * @property {number|null}  velocity       m/s
 * @property {number|null}  heading        degrees
 * @property {number|null}  verticalRate   m/s
 * @property {string|null}  squawk
 * @property {string|null}  typeCode    ICAO type designator e.g. "B738" (from ADS-B t field)
 */
