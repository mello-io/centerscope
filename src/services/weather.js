/**
 * Airport weather service — METAR + TAF.
 *
 * Primary:  aviationweather.gov (via Cloudflare Worker — CORS-blocked otherwise)
 * Backup:   open-meteo.com (forecast wind/visibility — no auth, CORS-enabled)
 *           Used only when primary fails; returns partial data (no ceiling, no altimeter).
 */

const WORKER_BASE = import.meta.env.VITE_WORKER_URL ?? ''

// ── Primary: aviationweather.gov ─────────────────────────────

async function fetchMetarRaw(icao) {
  const res = await fetch(`${WORKER_BASE}/wx/metar?id=${icao}`, {
    signal: AbortSignal.timeout(8_000),
  })
  if (!res.ok) throw new Error(`metar ${res.status}`)
  const data = await res.json()
  return data?.[0] ?? null
}

async function fetchTafRaw(icao) {
  const res = await fetch(`${WORKER_BASE}/wx/taf?id=${icao}`, {
    signal: AbortSignal.timeout(8_000),
  })
  if (!res.ok) throw new Error(`taf ${res.status}`)
  const data = await res.json()
  return data?.[0] ?? null
}

// ── Backup: open-meteo.com ────────────────────────────────────

async function fetchOpenMeteoFallback(lat, lon) {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.searchParams.set('latitude',       lat)
  url.searchParams.set('longitude',      lon)
  url.searchParams.set('current',        'wind_speed_10m,wind_direction_10m,visibility')
  url.searchParams.set('wind_speed_unit','kn')
  url.searchParams.set('timezone',       'UTC')

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8_000) })
  if (!res.ok) throw new Error(`open-meteo ${res.status}`)
  const data = await res.json()
  const c = data.current

  return {
    source:         'open-meteo',
    flightCategory: null,          // can't derive without ceiling
    wind:           { direction: c.wind_direction_10m, speedKt: Math.round(c.wind_speed_10m), gustKt: null },
    visibility:     c.visibility != null ? `${(c.visibility / 1609.34).toFixed(1)} SM` : null,
    ceiling:        null,
    clouds:         [],
    temp:           null,
    dewp:           null,
    altimeter:      null,
    rawOb:          null,
    obsTime:        null,
    partial:        true,          // signal to panel that data is incomplete
  }
}

// ── Normalise aviationweather.gov METAR JSON ─────────────────

function normalizeMetar(raw) {
  // wind direction can be "VRB" for variable
  const wdir = raw.wdir === 'VRB' || raw.wdir == null ? null : Number(raw.wdir)
  const wspd = raw.wspd != null ? Number(raw.wspd) : null
  const wgst = raw.wgst != null ? Number(raw.wgst) : null

  // visibility — API returns string like "6.00" or "1/4"
  const vis = raw.visib != null ? `${raw.visib} SM` : null

  // clouds array from API: [{cover, base}] where base is in feet
  const clouds = Array.isArray(raw.clouds)
    ? raw.clouds.map((c) => ({ cover: c.cover, baseFt: c.base }))
    : []

  // ceiling = lowest BKN or OVC layer
  const ceilingLayer = clouds.find((c) => c.cover === 'BKN' || c.cover === 'OVC')
  const ceiling = ceilingLayer
    ? `${ceilingLayer.cover} ${String(Math.round(ceilingLayer.baseFt / 100)).padStart(3, '0')}`
    : null

  const obsTime = raw.obsTime
    ? new Date(raw.obsTime * 1000).toISOString().replace('T', ' ').substring(0, 16) + 'Z'
    : null

  return {
    source:         'aviationweather.gov',
    flightCategory: raw.fltcat ?? null,      // 'VFR' | 'MVFR' | 'IFR' | 'LIFR'
    wind: {
      direction: wdir,
      variable:  raw.wdir === 'VRB',
      speedKt:   wspd,
      gustKt:    wgst,
    },
    visibility:  vis,
    ceiling,
    clouds,
    temp:        raw.temp  != null ? Number(raw.temp.toFixed(1))  : null,
    dewp:        raw.dewp  != null ? Number(raw.dewp.toFixed(1))  : null,
    altimeter:   raw.altim != null ? Number(raw.altim.toFixed(2)) : null,
    rawOb:       raw.rawOb ?? null,
    obsTime,
    partial:     false,
  }
}

// ── Normalise aviationweather.gov TAF JSON ────────────────────

function normalizeTaf(raw) {
  return {
    rawTAF:    raw.rawTAF ?? null,
    validFrom: raw.validTime ?? null,
    validTo:   raw.fcsts?.[raw.fcsts.length - 1]?.timeGroup ?? null,
  }
}

// ── Public API ────────────────────────────────────────────────

/**
 * Fetch METAR for an airport.
 * Falls back to open-meteo if primary unavailable.
 *
 * @param {string} icao   e.g. 'KLAX'
 * @param {{ lat: number, lon: number }} [coords]  needed for fallback
 * @returns {Promise<MetarResult|null>}
 */
export async function fetchMetar(icao, { lat, lon } = {}) {
  try {
    const raw = await fetchMetarRaw(icao)
    if (!raw) return null
    return normalizeMetar(raw)
  } catch {
    if (lat != null && lon != null) {
      try { return await fetchOpenMeteoFallback(lat, lon) } catch { /* fall through */ }
    }
    return null
  }
}

/**
 * Fetch TAF for an airport. Returns null on any failure.
 *
 * @param {string} icao   e.g. 'KLAX'
 * @returns {Promise<TafResult|null>}
 */
export async function fetchTaf(icao) {
  try {
    const raw = await fetchTafRaw(icao)
    if (!raw) return null
    return normalizeTaf(raw)
  } catch {
    return null
  }
}

/**
 * @typedef {Object} MetarResult
 * @property {'aviationweather.gov'|'open-meteo'} source
 * @property {'VFR'|'MVFR'|'IFR'|'LIFR'|null} flightCategory
 * @property {{ direction: number|null, variable: boolean, speedKt: number|null, gustKt: number|null }} wind
 * @property {string|null} visibility
 * @property {string|null} ceiling
 * @property {Array<{cover: string, baseFt: number}>} clouds
 * @property {number|null} temp
 * @property {number|null} dewp
 * @property {number|null} altimeter
 * @property {string|null} rawOb
 * @property {string|null} obsTime
 * @property {boolean} partial   true when data is from open-meteo (incomplete)
 */
