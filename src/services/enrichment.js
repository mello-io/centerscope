/**
 * Flight enrichment service — powered by adsbdb.com (free, no key required).
 * Calls adsbdb directly from the browser (CORS-enabled public API).
 *
 * adsbdb.com endpoints:
 *   /v0/callsign/{cs}   → airline name + origin/dest with full airport names
 *   /v0/aircraft/{hex}  → ICAO type designator + registered owner
 *
 * Results are cached in sessionStorage by callsign for the session lifetime.
 */

const ADSBDB  = 'https://api.adsbdb.com'
const CACHE_KEY = 'centerscope_enrich_cache'

function getCache() {
  try { return JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? '{}') } catch { return {} }
}

function setCache(cache) {
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(cache)) } catch { /* storage full */ }
}

/**
 * Enrich a flight with airline, aircraft type, and route from adsbdb.com.
 * Returns null gracefully on any failure.
 *
 * @param {string}      callsign  ICAO callsign e.g. "AAL123"
 * @param {string|null} icao24    Mode-S hex e.g. "a4c2d7" (optional — for aircraft type lookup)
 * @returns {Promise<EnrichedFlight|null>}
 */
export async function enrichFlight(callsign, icao24 = null) {
  if (!callsign) return null

  const key = callsign.trim().toUpperCase()

  const cache = getCache()
  if (cache[key]) return cache[key]

  try {
    const hex = icao24?.trim().toLowerCase() ?? null

    const [csData, acData] = await Promise.all([
      fetch(`${ADSBDB}/v0/callsign/${encodeURIComponent(key)}`, {
        signal: AbortSignal.timeout(8_000),
      }).then(r => r.ok ? r.json() : null).catch(() => null),
      hex
        ? fetch(`${ADSBDB}/v0/aircraft/${encodeURIComponent(hex)}`, {
            signal: AbortSignal.timeout(8_000),
          }).then(r => r.ok ? r.json() : null).catch(() => null)
        : Promise.resolve(null),
    ])

    const fr    = csData?.response?.flightroute ?? null
    const rawAc = acData?.response?.aircraft    ?? null

    const result = {
      aircraftType: rawAc?.ICAOTypeCode                  ?? null,
      airline:      fr?.airline?.name                    ?? null,
      originIata:   fr?.origin?.iata_code                ?? null,
      originName:   fr?.origin?.name                     ?? null,
      destIata:     fr?.destination?.iata_code           ?? null,
      destName:     fr?.destination?.name                ?? null,
    }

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
 * @property {string|null} originName    e.g. "San Francisco International Airport"
 * @property {string|null} destIata      e.g. "JFK"
 * @property {string|null} destName      e.g. "John F Kennedy International Airport"
 */
