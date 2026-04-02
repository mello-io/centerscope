/**
 * Aircraft data service — powered by adsb.fi (open ADS-B, no auth, CORS-enabled).
 * Docs: https://api.adsb.fi/
 *
 * Returns the same Aircraft object shape used throughout the app so no other
 * files need to change.
 */

const BASE_URL = 'https://opendata.adsb.fi/api/v2'

/**
 * Normalise a raw adsb.fi aircraft object into the app's Aircraft shape.
 * @param {object} ac
 * @returns {Aircraft}
 */
function normalizeAc(ac) {
  return {
    icao24:        ac.hex?.toLowerCase().trim() ?? null,
    callsign:      ac.flight?.trim() || null,
    originCountry: null,
    lon:           ac.lon       ?? null,
    lat:           ac.lat       ?? null,
    baroAltitude:  ac.alt_baro === 'ground' ? 0 : (ac.alt_baro ?? null),
    onGround:      ac.alt_baro === 'ground' || ac.on_ground === true,
    velocity:      ac.gs        ?? null,
    heading:       ac.track     ?? null,
    verticalRate:  ac.baro_rate ?? null,
    squawk:        ac.squawk    ?? null,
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

  // adsb.fi bounding box: lo1=west, la1=south, lo2=east, la2=north
  const url = new URL(`${BASE_URL}/bounds`)
  url.searchParams.set('lo1', lomin)
  url.searchParams.set('la1', lamin)
  url.searchParams.set('lo2', lomax)
  url.searchParams.set('la2', lamax)

  const res = await fetch(url.toString(), {
    signal: AbortSignal.timeout(10_000),
  })

  if (!res.ok) {
    const err = new Error(`adsb.fi ${res.status}`)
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
 */
