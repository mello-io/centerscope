# CENTERSCOPE

> **ATC-themed live flight radar — built for aviation nerds.**

![CenterScope Radar](docs/screenshots/radar-overview.png)
<!-- Screenshot: full app with blips, sweep line, and data tags visible over ZNY or ZLA -->

A real-time aircraft tracking display styled after FAA STARS/ERAM en-route radar. Select an ARTCC Center, watch the sweep spin up, and see live flights populate with callsign, altitude, speed, and heading tags — exactly how it looks in an ATC facility.

**Live:** [mello-io.github.io/centerscope](https://mello-io.github.io/centerscope)

---

## Features

| | |
|---|---|
| **Live ADS-B data** | Real aircraft positions updated every 12 seconds via adsb.lol |
| **8 ATC regions** | ZLA · ZNY · ZSE · ZDV · ZJX (US) · London · Paris · Melbourne |
| **Radar sweep** | Rotating phosphor sweep line with authentic 4s rotation |
| **Data tags** | Callsign, flight level, speed, and heading per aircraft |
| **ARTCC boundaries** | Real FAA boundary data from ArcGIS — not approximations |
| **TRACON zones** | Approach control airspace (Class B/C/D) per region |
| **Flight detail** | Squawk, vertical rate, lat/lon, enriched airline + route data |
| **Emergency alerts** | Automatic 7500 / 7600 / 7700 squawk detection + flash |
| **Altitude filter** | ALL / LOW (surface–FL180) / HIGH (FL180+) |
| **Callsign search** | Find and fly to any aircraft by callsign or ICAO hex |
| **Position trails** | Last 5 position history per aircraft |

---

## Screenshots

### Radar Overview
![Radar Overview](docs/screenshots/radar-overview.png)
<!-- Full radar with blips, sweep line, range rings, data tags, TRACON outlines -->

### Flight Detail Panel
![Flight Detail Panel](docs/screenshots/flight-detail.png)
<!-- Right-side panel open on a selected aircraft showing enriched data -->

---

## Stack

```
React 18 + Vite 5       — SPA framework
MapLibre GL JS          — WebGL radar canvas (no tile server)
Zustand                 — Global state
@turf/turf              — Range rings, azimuth lines, NM circles
CSS Modules             — Scoped component styles
CSS Custom Properties   — Design token system
adsb.lol                — Live ADS-B aircraft data
OpenAIP                 — TRACON / Class B/C/D airspace boundaries
AviationStack           — Flight enrichment (airline, route, aircraft type)
Cloudflare Workers      — CORS proxy for adsb.lol
GitHub Actions          — CI/CD → GitHub Pages
```

---

## Regions

| Code | Center | Group |
|------|--------|-------|
| ZLA | Los Angeles Center | North America |
| ZNY | New York Center | North America |
| ZSE | Seattle Center | North America |
| ZDV | Denver Center | North America |
| ZJX | Jacksonville Center | North America |
| EGTT | London Centre (NATS) | Europe |
| LFPG | Paris Centre (CRNA Nord) | Europe |
| YSSY | Melbourne Centre | Asia-Pacific |

---

## Running Locally

```bash
git clone https://github.com/mello-io/centerscope.git
cd centerscope
npm install
```

Create a `.env` file (see `.env.example`):

```env
VITE_WORKER_URL=https://centerscope.mello-io.workers.dev
VITE_OPENAIP_KEY=your_openaip_key
VITE_AVIATIONSTACK_KEY=your_aviationstack_key
```

```bash
npm run dev
```

> **Note:** `VITE_OPENAIP_KEY` and `VITE_AVIATIONSTACK_KEY` are optional — the app falls back gracefully to estimated TRACON rings and blank enrichment fields if absent. Only `VITE_WORKER_URL` is required for live flight data.

---

## Architecture

```
Browser
  └── React SPA (GitHub Pages)
        ├── MapLibre GL — WebGL radar canvas
        ├── Zustand store — aircraft state, selection, filters
        ├── useAircraftPolling — 12s poll loop
        │     └── Cloudflare Worker ──► adsb.lol (ADS-B aggregator)
        ├── OpenAIP — TRACON airspace (on region select, cached)
        └── AviationStack — flight enrichment (on aircraft select)
```

**Why a Cloudflare Worker?** ADS-B aggregator APIs don't send CORS headers on browser requests. The Worker proxies the request server-side and injects `Access-Control-Allow-Origin: *` on the response. Free tier covers 100k requests/day — well above any realistic usage.

---

## Data Sources

| Source | Data | Notes |
|--------|------|-------|
| [adsb.lol](https://api.adsb.lol/) | Live ADS-B positions | Via Cloudflare Worker proxy |
| [OpenAIP](https://www.openaip.net/) | Airspace boundaries | Class B/C/D TRACON zones |
| [AviationStack](https://aviationstack.com/) | Flight enrichment | Airline, route, aircraft type |
| [FAA ArcGIS](https://adds-faa.opendata.arcgis.com/) | ARTCC boundaries | Bundled statically |
| [Natural Earth](https://www.naturalearthdata.com/) | Country/state outlines | Bundled statically |
| [OurAirports](https://ourairports.com/data/) | Airport locations | Bundled statically |

---

## Design

Styled after **FAA STARS** (Standard Terminal Automation Replacement System) and **ERAM** (En Route Automation Modernization) — the actual radar displays used in US ATC facilities. Dark phosphor green palette, monospace data tags, pulsing sweep.

```
Background:   #060e06   — deep radar black-green
Blip:         #00ff41   — phosphor green
Emergency:    #ff4444   — alert red
Geo outline:  #1a5c1a   — dark geo green
TRACON:       #b0d4f1   — light blue
```

---

## License

MIT — do whatever you want with it.

---

*Built with obsessive attention to ATC aesthetics.*
