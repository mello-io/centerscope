/**
 * OpenAIP API service — airspace boundaries (Class B/C/D / TRACON zones).
 * Docs: https://www.openaip.net/docs
 *
 * Requires VITE_OPENAIP_KEY in .env.
 * Responses are cached in sessionStorage per region to avoid re-fetching on every poll.
 */

const BASE_URL = 'https://api.core.openaip.net/api/airspaces'

// OpenAIP icaoClass values for Approach/TRACON zones
const TRACON_CLASSES = new Set(['B', 'C', 'D'])

// Cache key prefix
const CACHE_PREFIX = 'centerscope_openaip_'

/**
 * Fetch Class B/C/D airspace polygons for a bounding box.
 * Returns a GeoJSON FeatureCollection, or null if key is absent.
 *
 * @param {{ lamin: number, lamax: number, lomin: number, lomax: number }} bounds
 * @param {string} regionId  used as cache key
 * @returns {Promise<GeoJSON.FeatureCollection|null>}
 */
export async function fetchAirspaces(bounds, regionId) {
  const key = import.meta.env.VITE_OPENAIP_KEY
  if (!key) return null

  const cacheKey = `${CACHE_PREFIX}${regionId}`
  const cached = sessionStorage.getItem(cacheKey)
  if (cached) {
    try { return JSON.parse(cached) } catch { /* stale / corrupt — re-fetch */ }
  }

  const { lamin, lamax, lomin, lomax } = bounds
  const url = new URL(BASE_URL)
  url.searchParams.set('bbox',    `${lomin},${lamin},${lomax},${lamax}`)
  url.searchParams.set('icaoClass', [...TRACON_CLASSES].join(','))
  url.searchParams.set('limit',   '200')
  url.searchParams.set('page',    '1')

  const res = await fetch(url.toString(), {
    headers: { 'x-openaip-api-key': key },
    signal: AbortSignal.timeout(10_000),
  })

  if (!res.ok) {
    console.warn(`[OpenAIP] ${res.status} — skipping TRACON layer`)
    return null
  }

  const data = await res.json()

  // OpenAIP returns { items: [...] } — convert to GeoJSON FeatureCollection
  const features = (data.items ?? [])
    .filter((item) => TRACON_CLASSES.has(item.icaoClass))
    .map((item) => ({
      type: 'Feature',
      geometry: item.geometry,
      properties: {
        id:        item._id,
        name:      item.name,
        icaoClass: item.icaoClass,
        country:   item.country,
      },
    }))

  const fc = { type: 'FeatureCollection', features }

  try { sessionStorage.setItem(cacheKey, JSON.stringify(fc)) } catch { /* storage full */ }

  return fc
}
