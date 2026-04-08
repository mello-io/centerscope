/**
 * Flight enrichment service — powered by hexdb.io (free, no key required).
 * Replaces AviationStack (100 calls/month limit).
 *
 * hexdb.io endpoints used (via Cloudflare worker proxy):
 *   /callsign-route?callsign=  → origin/dest IATA codes
 *   /hex/{icao24}              → aircraft type + operator name
 *
 * Results are cached in sessionStorage by callsign for the session lifetime.
 */

const BASE_URL   = `${import.meta.env.VITE_WORKER_URL}/enrich`
const CACHE_KEY  = 'centerscope_enrich_cache'

function getCache() {
  try { return JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? '{}') } catch { return {} }
}

function setCache(cache) {
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(cache)) } catch { /* storage full */ }
}

/**
 * Enrich a flight with airline, aircraft type, and route from hexdb.io.
 * Returns null gracefully on any failure.
 *
 * @param {string}      callsign  ICAO callsign e.g. "AAL123"
 * @param {string|null} icao24    Mode-S hex e.g. "a4c2d7" (optional — for operator lookup)
 * @returns {Promise<EnrichedFlight|null>}
 */
export async function enrichFlight(callsign, icao24 = null) {
  if (!callsign) return null

  const key = callsign.trim().toUpperCase()

  // Return cached result if available
  const cache = getCache()
  if (cache[key]) return cache[key]

  try {
    const url = new URL(BASE_URL)
    url.searchParams.set('callsign', key)
    if (icao24) url.searchParams.set('hex', icao24.trim().toLowerCase())

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8_000) })
    if (!res.ok) return null

    const { route, aircraft } = await res.json()

    const result = {
      aircraftType: aircraft?.['ICAO Type Designator'] ?? aircraft?.Type ?? null,
      airline:      aircraft?.Operator                 ?? null,
      originIata:   route?.iata_dep                    ?? null,
      originName:   null,
      destIata:     route?.iata_arr                    ?? null,
      destName:     null,
    }

    // Only cache if we got at least one useful field
    if (result.aircraftType || result.airline || result.originIata || result.destIata) {
      cache[key] = result
      setCache(cache)
    }

    return result
  } catch (err) {
    console.warn('[Enrichment] Failed:', err.message)
    return null
  }
}

/**
 * @typedef {Object} EnrichedFlight
 * @property {string|null} aircraftType  ICAO type designator e.g. "B738"
 * @property {string|null} airline       e.g. "American Airlines"
 * @property {string|null} originIata    e.g. "LAX"
 * @property {null}        originName    not provided by hexdb.io
 * @property {string|null} destIata      e.g. "JFK"
 * @property {null}        destName      not provided by hexdb.io
 */
