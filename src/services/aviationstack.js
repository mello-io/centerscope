/**
 * AviationStack API service — flight enrichment.
 * Docs: https://aviationstack.com/documentation
 *
 * Free tier: 100 requests/month.
 * Called ONLY when Flight Detail Panel opens — never on polling loop.
 * Call count tracked in sessionStorage; warns at 80 calls.
 */

const BASE_URL = 'https://api.aviationstack.com/v1/flights'
const QUOTA_KEY = 'centerscope_avstack_calls'
const QUOTA_WARN = 80
const QUOTA_MAX  = 100

/**
 * Enrich a flight with airline, aircraft type, and route from AviationStack.
 * Returns null gracefully on any failure (quota, network, bad response).
 *
 * @param {string} callsign  ICAO callsign e.g. "AAL123"
 * @returns {Promise<EnrichedFlight|null>}
 */
export async function enrichFlight(callsign) {
  const apiKey = import.meta.env.VITE_AVIATIONSTACK_KEY
  if (!apiKey || !callsign) return null

  // Quota guard
  const count = parseInt(sessionStorage.getItem(QUOTA_KEY) ?? '0', 10)
  if (count >= QUOTA_MAX) {
    console.warn('[AviationStack] Monthly quota reached — skipping enrichment')
    return null
  }
  if (count >= QUOTA_WARN) {
    console.warn(`[AviationStack] Approaching quota (${count}/${QUOTA_MAX} calls used)`)
  }

  try {
    const url = new URL(BASE_URL)
    url.searchParams.set('access_key',    apiKey)
    url.searchParams.set('flight_icao',   callsign.trim().toUpperCase())
    url.searchParams.set('limit',         '1')

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8_000) })
    if (!res.ok) return null

    const data = await res.json()
    const flight = data.data?.[0]
    if (!flight) return null

    // Increment quota counter
    sessionStorage.setItem(QUOTA_KEY, String(count + 1))

    return {
      aircraftType: flight.aircraft?.iata      ?? null,
      airline:      flight.airline?.name       ?? null,
      originIata:   flight.departure?.iata     ?? null,
      originName:   flight.departure?.airport  ?? null,
      destIata:     flight.arrival?.iata       ?? null,
      destName:     flight.arrival?.airport    ?? null,
    }
  } catch (err) {
    console.warn('[AviationStack] Enrichment failed:', err.message)
    return null
  }
}

/**
 * @typedef {Object} EnrichedFlight
 * @property {string|null} aircraftType  IATA aircraft code e.g. "738"
 * @property {string|null} airline       e.g. "American Airlines"
 * @property {string|null} originIata    e.g. "LAX"
 * @property {string|null} originName    e.g. "Los Angeles International"
 * @property {string|null} destIata      e.g. "JFK"
 * @property {string|null} destName      e.g. "John F Kennedy International"
 */
