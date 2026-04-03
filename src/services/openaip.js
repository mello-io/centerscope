/**
 * OpenAIP API service — full airspace layer (Class A/B/C/D + MOA/Restricted/Prohibited/Warning).
 * Docs: https://www.openaip.net/docs
 *
 * Requires VITE_OPENAIP_KEY in .env.
 * Responses cached in sessionStorage per region (cache key v2 to bust old B/C/D-only cache).
 */

const BASE_URL    = 'https://api.core.openaip.net/api/airspaces'
const CACHE_PREFIX = 'centerscope_openaip_v3_'

// OpenAIP returns icaoClass as an integer — map to letter
// 0=A  1=B  2=C  3=D  4=E  5=F  6=G  (8+ = special-use, handled via type)
const ICAO_CLASS_NUM = { 0: 'A', 1: 'B', 2: 'C', 3: 'D', 4: 'E', 5: 'F', 6: 'G' }

// ICAO classes we want to render
const KEEP_CLASSES = new Set(['A', 'B', 'C', 'D'])

// OpenAIP numeric type codes → normalized string (for special-use airspace)
// 1=Restricted  2=Danger/Warning  3=Prohibited  20=MOA
const TYPE_MAP = { 1: 'RESTRICTED', 2: 'WARNING', 3: 'PROHIBITED', 20: 'MOA' }

function getAirspaceType(item) {
  // Normalize numeric icaoClass to letter ('A'–'G')
  const icaoLetter = typeof item.icaoClass === 'number'
    ? ICAO_CLASS_NUM[item.icaoClass]
    : item.icaoClass
  if (icaoLetter && KEEP_CLASSES.has(icaoLetter)) return icaoLetter
  return TYPE_MAP[item.type] ?? null
}

/**
 * Fetch all relevant airspace polygons for a bounding box.
 * Returns a GeoJSON FeatureCollection with a normalized `airspaceType` property,
 * or null if the API key is absent.
 *
 * airspaceType values: 'A' | 'B' | 'C' | 'D' | 'MOA' | 'RESTRICTED' | 'PROHIBITED' | 'WARNING'
 *
 * @param {{ lamin, lamax, lomin, lomax }} bounds
 * @param {string} regionId  — used as cache key
 * @returns {Promise<GeoJSON.FeatureCollection|null>}
 */
export async function fetchAirspaces(bounds, regionId) {
  const key = import.meta.env.VITE_OPENAIP_KEY
  if (!key) return null

  const cacheKey = `${CACHE_PREFIX}${regionId}`
  const cached = sessionStorage.getItem(cacheKey)
  if (cached) {
    try { return JSON.parse(cached) } catch { /* corrupt — re-fetch */ }
  }

  const { lamin, lamax, lomin, lomax } = bounds
  const url = new URL(BASE_URL)
  url.searchParams.set('bbox',  `${lomin},${lamin},${lomax},${lamax}`)
  url.searchParams.set('limit', '500')
  url.searchParams.set('page',  '1')

  const res = await fetch(url.toString(), {
    headers: { 'x-openaip-api-key': key },
    signal: AbortSignal.timeout(10_000),
  })

  if (!res.ok) {
    console.warn(`[OpenAIP] ${res.status} — skipping airspace layer`)
    return null
  }

  const data = await res.json()

  const features = (data.items ?? [])
    .map((item) => {
      const airspaceType = getAirspaceType(item)
      if (!airspaceType) return null
      return {
        type: 'Feature',
        geometry: item.geometry,
        properties: {
          id:           item._id,
          name:         item.name,
          icaoClass:    item.icaoClass ?? null,
          airspaceType,
          country:      item.country,
        },
      }
    })
    .filter(Boolean)

  const fc = { type: 'FeatureCollection', features }
  try { sessionStorage.setItem(cacheKey, JSON.stringify(fc)) } catch { /* storage full */ }
  return fc
}
