# CENTERSCOPE

> **ATC-themed live flight radar — built for aviation nerds.**

![CenterScope Radar](docs/screenshots/radar-overview.png)

A real-time aircraft tracking display styled after FAA STARS/ERAM en-route radar. Select an ARTCC Center from the animated landing page, watch the sweep spin up, and see live flights populate with callsign, altitude, speed, and heading tags — exactly how it looks in an ATC facility.

**Live:** [mello-io.github.io/centerscope](https://mello-io.github.io/centerscope)

---

## Update Log

### `v1.3` — April 2026

| | |
| --- | --- |
| 🗺️ **Full US ARTCC coverage** | All 21 continental US Centers + Canadian FIR reference regions |
| 🎬 **Radar boot animation** | CRT startup sequence on region select — scan lines, boot text, sweep spin-up |
| 📱 **Full responsive layout** | Tablet, Android, iPhone (390px) — bottom sheet panels, controls drawer, safe-area support |
| 🌐 **Cross-browser compatibility** | Chrome, Firefox, Safari, Edge, Samsung Internet — WebGL fallback for unsupported browsers |
| ✈️ **Unlimited flight enrichment** | Replaced AviationStack (100 req/month) with adsbdb.com — no quota, no key required |
| 🔒 **Content Security Policy** | CSP meta header — scoped connect-src, worker-src blob: for WebGL |

### `v1.2` — April 2026

| | |
| --- | --- |
| 🛫 **Airport detail panel** | Live METAR / TAF per airport — flight category, winds, visibility, ceiling, altimeter. Backup weather via open-meteo.com |
| ⚠️ **Conflict proximity alert** | Real-time separation check — dashed alert lines between proximate aircraft + amber conflict rings |
| 🎛️ **Advanced display panel** | Track vectors (projected flight path, 1–3 min) + separation rings (3 / 5 / 10 NM) — ADV toggle |
| 🌍 **Day / Night terminator** | Solar terminator overlay with night-side fill, amber boundary line, DAY / NIGHT labels — 10-min auto-refresh |
| 📻 **Center frequency labels** | ARTCC primary frequency label at each center's geographic centroid — FREQ toggle |

### `v1.1` — April 2026

| | |
| --- | --- |
| 🔐 **Cloudflare Worker proxy** | All external API calls routed through a Worker — no API keys exposed in the browser |
| 📡 **3-source ADS-B failover** | adsb.lol → adsb.fi → airplanes.live — automatic fallback if a source is unavailable |
| 🌥️ **SIGMET / AIRMET overlay** | Live hazardous weather polygons (icing, turbulence, IFR, MTN obscuration) from aviationweather.gov |
| 📍 **VOR / Navaid overlay** | 10,000+ VORs, VOR-DMEs, VORTACs, NDBs, DMEs — click any navaid for ident and frequency |
| 🟢 **Airspace overlay** | Real Class A / B / C / D, MOA, Restricted, Prohibited, Warning boundaries — toggle per class |
| 🔄 **Range rings + altitude filter** | 50 / 100 / 150 NM rings · ALL / LOW (<FL180) / HIGH (≥FL180) filter · position trail dots |
| 📊 **Data status indicator** | Live / stale / rate-limited / no-traffic state shown in footer |

### `v1.0` — April 2026

| | |
| --- | --- |
| ✈️ **Live ATC radar** | Real aircraft positions every 12 seconds via ADS-B aggregator |
| 🎯 **Radar sweep** | Rotating phosphor sweep with authentic 4s rotation |
| 🏷️ **Data tags** | Callsign, flight level, speed, heading per aircraft with zoom-aware leader lines |
| 🚨 **Emergency alerts** | Automatic 7500 / 7600 / 7700 squawk detection + animated flash |
| 🔍 **Callsign search** | Find and fly to any aircraft by callsign or ICAO hex |
| 🛬 **Flight detail panel** | Squawk, vertical rate, lat/lon, enriched airline + route data |
| 🌐 **Animated landing page** | Phosphor glow radar logo with rotating sweep, blip animations, region picker |

---

## Features

| | |
| --- | --- |
| **Live ADS-B data** | Real aircraft positions updated every 12 seconds via adsb.lol |
| **21 US ARTCC regions** | Full continental US coverage + Canadian FIR reference regions |
| **Radar boot animation** | CRT startup sequence on every region select |
| **Radar sweep** | Rotating phosphor sweep line with authentic 4s rotation |
| **Data tags** | Callsign, flight level, speed, and heading per aircraft |
| **ARTCC boundaries** | Real FAA boundary data from ArcGIS — not approximations |
| **Airspace overlay** | Class A/B/C/D, MOA, Restricted, Prohibited, Warning (toggle per class) |
| **SIGMET / AIRMET** | Live hazardous weather polygons; colour-coded by hazard type |
| **VOR / Navaid overlay** | 10,000+ VORs, NDBs, DMEs from OurAirports; click for details |
| **Airport detail panel** | METAR / TAF, flight category, winds, ceiling — click any airport pin |
| **Conflict proximity alert** | Real-time separation detection — alert lines + amber rings |
| **Track vectors** | Projected flight path lines (1 / 2 / 3 min) — Advanced panel |
| **Separation rings** | Per-aircraft NM radius rings (3 / 5 / 10 NM) — Advanced panel |
| **Day / Night terminator** | Solar overlay with 10-min auto-refresh — D/N toggle |
| **Center frequencies** | ARTCC primary frequency label at centroid — FREQ toggle |
| **Flight detail** | Squawk, vertical rate, lat/lon, enriched airline + route data |
| **Emergency alerts** | Automatic 7500 / 7600 / 7700 squawk detection + flash |
| **Altitude filter** | ALL / LOW (surface–FL180) / HIGH (FL180+) |
| **Callsign search** | Find and fly to any aircraft by callsign or ICAO hex |
| **Position trails** | Last 5 position history per aircraft |
| **Responsive** | Full mobile support — bottom sheet panels, controls drawer, touch targets |
| **WebGL fallback** | Graceful degradation for unsupported browsers |

---

## Screenshots

### Landing Page

![Landing Page](docs/screenshots/landing-page.png)

### Full Radar Overview

![Radar Overview](docs/screenshots/full-radar-overview.png)

### Flight Detail Panel

![Flight Detail Panel](docs/screenshots/flight-detail.png)

### Emergency Squawk 7700 — Live Capture

> WIRE31 — a Raytheon T-6A Texan II over Kansas City Center — squawking 7700 on 2026-04-08.

![Emergency Squawk 7700](docs/screenshots/flight-emergency.png)

---

## Browser Support

| Browser | Status |
| --- | --- |
| Chrome 90+ | ✅ Full support |
| Firefox 88+ | ✅ Full support |
| Safari 14+ | ✅ Full support (iOS safe-area, dvh fix applied) |
| Edge 90+ | ✅ Full support |
| Samsung Internet | ✅ Full support |
| WebGL unavailable | ⚠️ Fallback screen shown |

---

## Stack

```text
React 18 + Vite 5        — SPA framework
MapLibre GL JS           — WebGL radar canvas (no tile server)
Zustand                  — Global state
@turf/turf               — Range rings, azimuth lines, NM circles, track vectors
suncalc                  — Solar terminator calculation (local, no API)
CSS Modules              — Scoped component styles
CSS Custom Properties    — Design token system
adsb.lol                 — Live ADS-B aircraft data
OpenAIP                  — Airspace boundaries (Class A/B/C/D, MOA, Restricted, etc.)
adsbdb.com               — Flight enrichment (airline, route, aircraft type) — no quota
aviationweather.gov      — METAR / TAF + SIGMET / AIRMET hazardous weather
open-meteo.com           — Backup weather (METAR fallback, no key required)
OurAirports              — VOR / NDB / DME navaid data (static)
Cloudflare Workers       — CORS proxy for external APIs
GitHub Actions           — CI/CD → GitHub Pages
```

---

## Regions

All 21 continental US Air Route Traffic Control Centers, plus Canadian FIR reference regions.

| Code | Center |
| --- | --- |
| ZSE | Seattle Center |
| ZOA | Oakland Center |
| ZLA | Los Angeles Center |
| ZLC | Salt Lake City Center |
| ZAB | Albuquerque Center |
| ZDV | Denver Center |
| ZFW | Fort Worth Center |
| ZKC | Kansas City Center |
| ZMP | Minneapolis Center |
| ZAU | Chicago Center |
| ZID | Indianapolis Center |
| ZOB | Cleveland Center |
| ZNY | New York Center |
| ZBW | Boston Center |
| ZDC | Washington Center |
| ZTL | Atlanta Center |
| ZME | Memphis Center |
| ZJX | Jacksonville Center |
| ZMA | Miami Center |
| ZHU | Houston Center |
| ZAN | Anchorage Center |

> Canadian FIRs (CZV, CZE, CZW, CZU, CZY) shown as read-only reference regions.

---

## Architecture

```
Browser
  └── React SPA (GitHub Pages)
        ├── LandingPage — animated splash, region picker
        ├── MapLibre GL — WebGL radar canvas
        ├── Zustand store — aircraft, airspace, weather, navaid, conflict state
        ├── useAircraftPolling — 12s poll loop
        │     └── Cloudflare Worker ──► adsb.lol → adsb.fi → airplanes.live
        ├── useWeatherPolling — 5-min poll loop
        │     └── Cloudflare Worker ──► aviationweather.gov (SIGMET/AIRMET)
        ├── weather.js — METAR/TAF fetch (aviationweather.gov + open-meteo fallback)
        ├── conflict.js — O(n²) separation check on every poll cycle
        ├── terminator.js — solar position math (suncalc, local calculation)
        ├── OpenAIP — Class A/B/C/D + MOA/Restricted/Prohibited/Warning
        │             (on region select, cached in sessionStorage)
        ├── navaids.json — 10,431 VOR/NDB/DME (bundled static)
        ├── airports.json — large + medium airports (bundled static)
        └── adsbdb.com — flight enrichment (on aircraft select, cached in sessionStorage)
```

**Why a Cloudflare Worker?** External APIs don't send CORS headers on browser requests. The Worker proxies requests server-side and injects `Access-Control-Allow-Origin: *`. Free tier covers 100k requests/day — well above any realistic usage.

---

## Data Sources

| Source | Data | Notes |
|--------|------|-------|
| [adsb.lol](https://api.adsb.lol/) | Live ADS-B positions | Via Cloudflare Worker; failover to adsb.fi + airplanes.live |
| [aviationweather.gov](https://aviationweather.gov/) | METAR / TAF + SIGMET / AIRMET | Via Cloudflare Worker; refreshed every 5 min |
| [open-meteo.com](https://open-meteo.com/) | Backup weather | METAR fallback; no API key required |
| [OpenAIP](https://www.openaip.net/) | Airspace boundaries | Class A–D, MOA, Restricted, Prohibited, Warning |
| [adsbdb.com](https://www.adsbdb.com/) | Flight enrichment | Airline, route, aircraft type; no quota, no key required |
| [OurAirports](https://ourairports.com/data/) | VOR / NDB / DME navaids | Bundled statically (~10,400 navaids) |
| [FAA ArcGIS](https://adds-faa.opendata.arcgis.com/) | ARTCC boundaries | Bundled statically |
| [IVAO US SOP / FAA NASR](https://www.faa.gov/) | Center frequencies | Bundled statically |
| [suncalc](https://github.com/mourner/suncalc) | Solar terminator | Local calculation, no API |
| [Natural Earth](https://www.naturalearthdata.com/) | Country / land outlines | Bundled statically |

---

## Design

Styled after **FAA STARS** (Standard Terminal Automation Replacement System) and **ERAM** (En Route Automation Modernization) — the actual radar displays used in US ATC facilities. Dark phosphor green palette, monospace data tags, pulsing sweep.

```
Background (water):  #060c14   — deep radar navy
Land fill:           #060e06   — dark radar green
Blip:                #00ff41   — phosphor green
Emergency:           #ff4444   — alert red
Conflict:            #ff9900   — amber
Geo outline:         #1a5c1a   — dark geo green
Class B airspace:    #4fc3f7   — light blue
Class C airspace:    #81c784   — soft green
SIGMET:              #ff4444   — red
AIRMET:              #ffaa00   — amber
Terminator line:     #ff990060 — amber (dawn/dusk glow)
Center freq label:   #66aaff   — steel blue
```

---

## License

[Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International (CC BY-NC-ND 4.0)](LICENSE)

You are free to view, use, and share this project with attribution. You may not use it for commercial purposes or redistribute modified versions as your own product. Contributions via pull request are welcome — forking to contribute back does not constitute redistribution.

---

*Built with obsessive attention to ATC aesthetics.*
