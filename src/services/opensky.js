/**
 * OpenSky Network REST API service.
 * Docs: https://opensky-network.org/apidoc/
 *
 * Auth: OAuth2 client credentials — set VITE_OPENSKY_CLIENT_ID + VITE_OPENSKY_CLIENT_SECRET in .env
 * Falls back to anonymous (no auth header) if credentials are absent.
 */

const BASE_URL   = 'https://opensky-network.org/api'
const TOKEN_URL  = 'https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token'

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

// ── OAuth2 token cache ────────────────────────────────────────
let _cachedToken   = null
let _tokenExpiresAt = 0   // epoch ms

async function getBearerToken() {
  const clientId     = import.meta.env.VITE_OPENSKY_CLIENT_ID
  const clientSecret = import.meta.env.VITE_OPENSKY_CLIENT_SECRET
  if (!clientId || !clientSecret) return null

  // Return cached token if still valid (with 30s buffer)
  if (_cachedToken && Date.now() < _tokenExpiresAt - 30_000) return _cachedToken

  try {
    const body = new URLSearchParams({
      grant_type:    'client_credentials',
      client_id:     clientId,
      client_secret: clientSecret,
    })

    const res = await fetch(TOKEN_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(8_000),
    })

    if (!res.ok) {
      console.warn('[OpenSky] Token fetch failed:', res.status)
      return null
    }

    const json = await res.json()
    _cachedToken    = json.access_token
    _tokenExpiresAt = Date.now() + (json.expires_in ?? 300) * 1000
    return _cachedToken
  } catch (err) {
    console.warn('[OpenSky] Token fetch error (falling back to anonymous):', err.message)
    return null
  }
}

async function authHeaders() {
  const token = await getBearerToken()
  if (!token) return {}
  return { Authorization: `Bearer ${token}` }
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
    headers: await authHeaders(),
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
