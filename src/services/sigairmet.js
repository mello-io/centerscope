/**
 * SIGMET / AIRMET service — fetches from aviationweather.gov via Cloudflare Worker.
 * Direct browser requests to aviationweather.gov are CORS-blocked; the worker adds the header.
 *
 * Returns a merged GeoJSON FeatureCollection with normalized properties:
 *   wxType    — 'SIGMET' | 'AIRMET'
 *   hazard    — 'CONVECTIVE' | 'TURB' | 'ICE' | 'IFR' | 'MT-OBSC' | 'SFC-WIND'
 *   label     — short display string
 *   validFrom — ISO string
 *   validTo   — ISO string
 *   altLow    — feet (number | null)
 *   altHigh   — feet (number | null)
 */

const WORKER_BASE = import.meta.env.VITE_WORKER_URL ?? ''

async function fetchOne(path) {
  const url = `${WORKER_BASE}${path}`
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`${res.status} from ${path}`)
  return res.json()
}

function normalizeSigmet(feature) {
  const p = feature.properties ?? {}
  return {
    ...feature,
    properties: {
      wxType:    'SIGMET',
      hazard:    p.hazard ?? 'SIGMET',
      label:     `SIGMET · ${p.hazard ?? ''} · ${p.seriesId ?? ''}`.trim(),
      validFrom: p.validTimeFrom ?? null,
      validTo:   p.validTimeTo   ?? null,
      altLow:    p.altitudeLow1  ?? null,
      altHigh:   p.altitudeHi1   ?? null,
    },
  }
}

function normalizeAirmet(feature) {
  const p = feature.properties ?? {}
  const hazard = (p.hazard ?? 'AIRMET').toUpperCase()
    .replace('MT-OBSC', 'MT-OBSC')
    .replace('SFC-WIND', 'SFC-WIND')
  return {
    ...feature,
    properties: {
      wxType:    'AIRMET',
      hazard,
      label:     `AIRMET · ${hazard}`,
      validFrom: p.validTimeFrom ?? null,
      validTo:   p.validTimeTo   ?? null,
      altLow:    null,
      altHigh:   null,
    },
  }
}

/**
 * Fetch active SIGMETs + AIRMETs, merged into a single FeatureCollection.
 * Filters out any features whose validTo has already passed.
 * @returns {Promise<GeoJSON.FeatureCollection>}
 */
export async function fetchWx() {
  const now = Date.now()
  const [sigmetData, airmetData] = await Promise.allSettled([
    fetchOne('/wx/sigmet'),
    fetchOne('/wx/airmet'),
  ])

  const sigmets = sigmetData.status === 'fulfilled'
    ? (sigmetData.value.features ?? []).map(normalizeSigmet)
    : []

  const airmets = airmetData.status === 'fulfilled'
    ? (airmetData.value.features ?? []).map(normalizeAirmet)
    : []

  const features = [...sigmets, ...airmets].filter((f) => {
    const to = f.properties.validTo
    return !to || new Date(to).getTime() > now
  })

  return { type: 'FeatureCollection', features }
}
