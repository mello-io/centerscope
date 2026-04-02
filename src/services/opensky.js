/**
 * OpenSky Network REST API service.
 * Docs: https://opensky-network.org/apidoc/
 *
 * Anonymous access: ~10s rate limit.
 * Authenticated: higher limits — set VITE_OPENSKY_USER + VITE_OPENSKY_PASS in .env
 */

const BASE_URL = 'https://opensky-network.org/api'

// OpenSky states array indices
const IDX = {
  ICAO24:          0,
  CALLSIGN:        1,
  ORIGIN_COUNTRY:  2,
  TIME_POSITION:   3,
  LAST_CONTACT:    4,
  LONGITUDE:       5,
  LATITUDE:        6,
  BARO_ALTITUDE:   7,
  ON_GROUND:       8,
  VELOCITY:        9,
  TRUE_TRACK:      10,
  VERTICAL_RATE:   11,
  SENSORS:         12,
  GEO_ALTITUDE:    13,
  SQUAWK:          14,
  SPI:             15,
  POSITION_SOURCE: 16,
}

/**
 * Build Basic Auth header from env vars, or return empty object for anonymous.
 */
function authHeaders() {
  const user = import.meta.env.VITE_OPENSKY_USER
  const pass = import.meta.env.VITE_OPENSKY_PASS
  if (!user || !pass) return {}
  return {
    Authorization: 'Basic ' + btoa(`${user}:${pass}`),
  }
}

/**
 * Normalize a raw OpenSky state vector into a clean aircraft object.
 * @param {Array} state
 * @returns {Aircraft}
 */
function normalizeState(state) {
  return {
    icao24:        state[IDX.ICAO24]?.trim() ?? null,
    callsign:      state[IDX.CALLSIGN]?.trim() || null,
    originCountry: state[IDX.ORIGIN_COUNTRY] ?? null,
    lon:           state[IDX.LONGITUDE],
    lat:           state[IDX.LATITUDE],
    baroAltitude:  state[IDX.BARO_ALTITUDE],   // meters
    onGround:      state[IDX.ON_GROUND],
    velocity:      state[IDX.VELOCITY],         // m/s
    heading:       state[IDX.TRUE_TRACK],       // degrees (0–360, clockwise from north)
    verticalRate:  state[IDX.VERTICAL_RATE],    // m/s (positive = climbing)
    squawk:        state[IDX.SQUAWK],
  }
}

/**
 * Fetch live aircraft states for a given bounding box.
 * Returns a normalized aircraft array, filtered to airborne aircraft with valid positions.
 *
 * @param {{ lamin: number, lamax: number, lomin: number, lomax: number }} bounds
 * @param {{ includeGround?: boolean }} [options]
 * @returns {Promise<Aircraft[]>}
 */
export async function fetchAircraft(bounds, { includeGround = false } = {}) {
  const { lamin, lamax, lomin, lomax } = bounds

  const url = new URL(`${BASE_URL}/states/all`)
  url.searchParams.set('lamin', lamin)
  url.searchParams.set('lamax', lamax)
  url.searchParams.set('lomin', lomin)
  url.searchParams.set('lomax', lomax)

  const res = await fetch(url.toString(), {
    headers: authHeaders(),
    signal: AbortSignal.timeout(10_000),
  })

  if (!res.ok) {
    const err = new Error(`OpenSky ${res.status}`)
    err.status = res.status
    throw err
  }

  const data = await res.json()
  const states = data.states ?? []

  return states
    .map(normalizeState)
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
