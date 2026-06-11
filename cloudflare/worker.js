const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': '*',
}

const UA = { 'User-Agent': 'CenterScope/1.3' }

async function tryFetch(url) {
  const res = await fetch(url, { headers: UA })
  if (!res.ok) throw new Error(`${res.status}`)
  return res
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS })
    }

    const url = new URL(request.url)

    // Aircraft — 3-source failover: adsb.lol v2 → adsb.fi v2 → adsb.lol legacy
    if (url.pathname.startsWith('/aircraft/')) {
      const lat  = url.searchParams.get('lat')
      const lon  = url.searchParams.get('lon')
      const dist = url.searchParams.get('dist') ?? '250'

      const sources = [
        { url: `https://api.adsb.lol/v2/lat/${lat}/lon/${lon}/dist/${dist}`,         name: 'adsb.lol' },
        { url: `https://opendata.adsb.fi/api/v2/lat/${lat}/lon/${lon}/dist/${dist}`, name: 'adsb.fi' },
        { url: `https://api.adsb.lol/aircraft/?lat=${lat}&lon=${lon}&dist=${dist}`,  name: 'adsb.lol-legacy' },
      ]

      let lastError
      for (const src of sources) {
        try {
          const res  = await tryFetch(src.url)
          const json = await res.json()
          // Normalize: adsb.lol uses 'ac', adsb.fi uses 'aircraft'
          const ac = json.ac ?? json.aircraft ?? []
          return new Response(JSON.stringify({ ac }), {
            status: 200,
            headers: { ...CORS, 'Content-Type': 'application/json', 'X-Source': src.name },
          })
        } catch (err) {
          lastError = err
        }
      }

      return new Response(JSON.stringify({ error: 'all sources unavailable', detail: lastError?.message }), {
        status: 503,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      })
    }

    // Flight enrichment — adsbdb.com (free, no key) for route + operator + aircraft type
    if (url.pathname === '/enrich') {
      const callsign = url.searchParams.get('callsign')
      const hex      = url.searchParams.get('hex')

      if (!callsign) {
        return new Response(JSON.stringify({ flightroute: null, aircraft: null }), {
          status: 200,
          headers: { ...CORS, 'Content-Type': 'application/json' },
        })
      }

      const [csData, acData] = await Promise.all([
        fetch(`https://api.adsbdb.com/v0/callsign/${encodeURIComponent(callsign)}`, { headers: UA })
          .then(r => r.ok ? r.json() : null).catch(() => null),
        hex
          ? fetch(`https://api.adsbdb.com/v0/aircraft/${encodeURIComponent(hex)}`, { headers: UA })
              .then(r => r.ok ? r.json() : null).catch(() => null)
          : Promise.resolve(null),
      ])

      const flightroute = csData?.response?.flightroute ?? null
      const rawAc       = acData?.response?.aircraft ?? null
      const aircraft    = rawAc
        ? { icao_type: rawAc.ICAOTypeCode ?? null, type: rawAc.Type ?? null }
        : null

      return new Response(JSON.stringify({ flightroute, aircraft }), {
        status: 200,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      })
    }

    // Airspace — OpenAIP key kept server-side
    if (url.pathname === '/airspace') {
      if (!env.OPENAIP_KEY) {
        return new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { ...CORS, 'Content-Type': 'application/json' },
        })
      }

      const upstream = new URL('https://api.core.openaip.net/api/airspaces')
      upstream.searchParams.set('bbox',  url.searchParams.get('bbox')  ?? '')
      upstream.searchParams.set('limit', url.searchParams.get('limit') ?? '500')
      upstream.searchParams.set('page',  url.searchParams.get('page')  ?? '1')

      const res  = await fetch(upstream.toString(), {
        headers: { ...UA, 'x-openaip-api-key': env.OPENAIP_KEY },
      })
      const body = await res.text()
      return new Response(body, {
        status: res.status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      })
    }

    // METAR — single airport
    if (url.pathname === '/wx/metar') {
      const id = url.searchParams.get('id') ?? ''
      const res  = await fetch(`https://aviationweather.gov/api/data/metar?ids=${id}&format=json`, { headers: UA })
      const body = await res.text()
      return new Response(body, {
        status: res.status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      })
    }

    // TAF — single airport
    if (url.pathname === '/wx/taf') {
      const id = url.searchParams.get('id') ?? ''
      const res  = await fetch(`https://aviationweather.gov/api/data/taf?ids=${id}&format=json`, { headers: UA })
      const body = await res.text()
      return new Response(body, {
        status: res.status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      })
    }

    // Weather — SIGMET
    if (url.pathname === '/wx/sigmet') {
      const res  = await fetch('https://aviationweather.gov/api/data/sigmet?format=geojson', { headers: UA })
      const body = await res.text()
      return new Response(body, {
        status: res.status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      })
    }

    // Weather — AIRMET
    if (url.pathname === '/wx/airmet') {
      const res  = await fetch('https://aviationweather.gov/api/data/airmet?format=geojson', { headers: UA })
      const body = await res.text()
      return new Response(body, {
        status: res.status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      })
    }

    return new Response('Not found', { status: 404, headers: CORS })
  },
}
