# CENTERSCOPE

> **ATC-themed live flight radar — built for aviation nerds.**

![CenterScope Radar](docs/screenshots/radar-overview.png)
<!-- Screenshot: full app with blips, sweep line, and data tags visible over ZNY or ZLA -->

A real-time aircraft tracking display styled after FAA STARS/ERAM en-route radar. Select an ARTCC Center from the animated landing page, watch the sweep spin up, and see live flights populate with callsign, altitude, speed, and heading tags — exactly how it looks in an ATC facility.

**Live:** [mello-io.github.io/centerscope](https://mello-io.github.io/centerscope)

---

## What's New in v1.1

- **Animated landing page** — phosphor glow radar logo with rotating sweep and blip animations; region selector dropdown on the splash screen
- **Airspace overlay** — real Class A/B/C/D, MOA, Restricted, Prohibited, and Warning airspace boundaries from OpenAIP (toggle per class)
- **SIGMET / AIRMET weather** — live hazardous weather polygons (icing, turbulence, IFR, MTN obscuration, etc.) from aviationweather.gov via Cloudflare Worker; refreshes every 5 minutes
- **VOR / Navaid overlay** — 10,000+ VORs, VOR-DMEs, VORTACs, NDBs, and DMEs from OurAirports; click any navaid for ident, frequency, and name
- **Water / land differentiation** — dark navy water, dark radar-green land so geography is immediately readable
- **About modal** — version, data sources, and project info accessible from the header
- **Footer** — disclaimer and security notice modals

---

## Features

| | |
|---|---|
| **Animated landing page** | Phosphor radar sweep animation; region picker before entering the scope |
| **Live ADS-B data** | Real aircraft positions updated every 12 seconds via adsb.lol |
| **8 ATC regions** | ZLA · ZNY · ZSE · ZDV · ZJX (US) · London · Paris · Melbourne |
| **Radar sweep** | Rotating phosphor sweep line with authentic 4s rotation |
| **Data tags** | Callsign, flight level, speed, and heading per aircraft |
| **ARTCC boundaries** | Real FAA boundary data from ArcGIS — not approximations |
| **Airspace overlay** | Class A/B/C/D, MOA, Restricted, Prohibited, Warning (toggle per class) |
| **SIGMET / AIRMET** | Live hazardous weather polygons; colour-coded by hazard type |
| **VOR / Navaid overlay** | 10,000+ VORs, NDBs, DMEs from OurAirports; click for details |
| **Flight detail** | Squawk, vertical rate, lat/lon, enriched airline + route data |
| **Emergency alerts** | Automatic 7500 / 7600 / 7700 squawk detection + flash |
| **Altitude filter** | ALL / LOW (surface–FL180) / HIGH (FL180+) |
| **Callsign search** | Find and fly to any aircraft by callsign or ICAO hex |
| **Position trails** | Last 5 position history per aircraft |
| **Water / land colour** | Dark navy water, dark green land for immediate geographic context |

---

## Screenshots

### Landing Page

![Landing Page](docs/screenshots/landing-page.png)
<!-- Animated radar splash with rotating sweep, blip dots, and region selector -->

### Full Radar Overview
![Radar Overview](docs/screenshots/full-radar-overview.png)
<!-- Full radar with blips, sweep line, range rings, data tags, airspace overlays -->

### Flight Detail Panel
![Flight Detail Panel](docs/screenshots/flight-detail.png)
<!-- Right-side panel open on a selected aircraft showing enriched data -->

---

## Stack

```
React 18 + Vite 5        — SPA framework
MapLibre GL JS           — WebGL radar canvas (no tile server)
Zustand                  — Global state
@turf/turf               — Range rings, azimuth lines, NM circles
CSS Modules              — Scoped component styles
CSS Custom Properties    — Design token system
adsb.lol                 — Live ADS-B aircraft data
OpenAIP                  — Airspace boundaries (Class A/B/C/D, MOA, Restricted, etc.)
AviationStack            — Flight enrichment (airline, route, aircraft type)
aviationweather.gov      — SIGMET / AIRMET hazardous weather data
OurAirports              — VOR / NDB / DME navaid data (static)
Cloudflare Workers       — CORS proxy for adsb.lol + aviationweather.gov
GitHub Actions           — CI/CD → GitHub Pages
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
VITE_WORKER_URL=https://your-worker.workers.dev
VITE_OPENAIP_KEY=your_openaip_key
VITE_AVIATIONSTACK_KEY=your_aviationstack_key
```

```bash
npm run dev
```

> **Note:** `VITE_OPENAIP_KEY` and `VITE_AVIATIONSTACK_KEY` are optional — the app falls back gracefully to no airspace and blank enrichment if absent. `VITE_WORKER_URL` is required for live flight data and SIGMET/AIRMET weather.

### Cloudflare Worker

The Worker proxies two external APIs that don't send CORS headers on browser requests:

- `GET /aircraft/?lat=…` → adsb.lol live positions
- `GET /wx/sigmet` → aviationweather.gov SIGMETs
- `GET /wx/airmet` → aviationweather.gov AIRMETs

Deploy the Worker from the `cloudflare/` directory and paste the URL into `VITE_WORKER_URL`.

---

## Architecture

```
Browser
  └── React SPA (GitHub Pages)
        ├── LandingPage — animated splash, region picker
        ├── MapLibre GL — WebGL radar canvas
        ├── Zustand store — aircraft, airspace, weather, navaid state + filters
        ├── useAircraftPolling — 12s poll loop
        │     └── Cloudflare Worker ──► adsb.lol (ADS-B aggregator)
        ├── useWeatherPolling — 5-min poll loop
        │     └── Cloudflare Worker ──► aviationweather.gov (SIGMET/AIRMET)
        ├── OpenAIP — Class A/B/C/D + MOA/Restricted/Prohibited/Warning
        │             (on region select, cached in localStorage)
        ├── navaids.json — 10,431 VOR/NDB/DME (bundled static)
        └── AviationStack — flight enrichment (on aircraft select)
```

**Why a Cloudflare Worker?** External APIs don't send CORS headers on browser requests. The Worker proxies requests server-side and injects `Access-Control-Allow-Origin: *`. Free tier covers 100k requests/day — well above any realistic usage.

---

## Data Sources

| Source | Data | Notes |
|--------|------|-------|
| [adsb.lol](https://api.adsb.lol/) | Live ADS-B positions | Via Cloudflare Worker proxy |
| [OpenAIP](https://www.openaip.net/) | Airspace boundaries | Class A–D, MOA, Restricted, Prohibited, Warning |
| [AviationStack](https://aviationstack.com/) | Flight enrichment | Airline, route, aircraft type; 100 req/month free |
| [aviationweather.gov](https://aviationweather.gov/) | SIGMET / AIRMET | Via Cloudflare Worker proxy; refreshed every 5 min |
| [OurAirports](https://ourairports.com/data/) | VOR / NDB / DME navaids | Bundled statically (~10,400 navaids) |
| [FAA ArcGIS](https://adds-faa.opendata.arcgis.com/) | ARTCC boundaries | Bundled statically |
| [Natural Earth](https://www.naturalearthdata.com/) | Country / land outlines | Bundled statically |

---

## Design

Styled after **FAA STARS** (Standard Terminal Automation Replacement System) and **ERAM** (En Route Automation Modernization) — the actual radar displays used in US ATC facilities. Dark phosphor green palette, monospace data tags, pulsing sweep.

```
Background (water):  #060c14   — deep radar navy
Land fill:           #060e06   — dark radar green
Blip:                #00ff41   — phosphor green
Emergency:           #ff4444   — alert red
Geo outline:         #1a5c1a   — dark geo green
Class B airspace:    #4fc3f7   — light blue
Class C airspace:    #81c784   — soft green
SIGMET:              #ff4444   — red
AIRMET:              #ffaa00   — amber
```

---

## License

[Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0)](LICENSE)

You are free to view, use, and share this project with attribution. You may not use it for commercial purposes or redistribute modified versions as your own product. Contributions via pull request are welcome — forking to contribute back does not constitute redistribution.

---

*Built with obsessive attention to ATC aesthetics.*
