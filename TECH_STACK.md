# TECH_STACK.md — CenterScope
> ATC-Themed Live Flight Radar
> Version: v1.0 | April 2026
> See also: [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md)

---

## 1. Stack Overview

| Layer | Tool | Status |
|---|---|---|
| Framework | React + Vite | `Active` |
| Map Rendering | MapLibre GL JS | `Active` |
| Radar Canvas | HTML5 Canvas + SVG overlay | `Active` |
| Flight Data | OpenSky Network REST API | `Active` |
| Airspace Boundaries | OurAirports (static GeoJSON) + Natural Earth | `Active` |
| Styling | CSS Modules + CSS Custom Properties | `Active` |
| Fonts | Google Fonts (JetBrains Mono, Space Grotesk) | `Active` |
| Environment Config | Vite `.env` + `import.meta.env` | `Active` |
| Hosting | GitHub Pages | `Active` |
| Version Control | GitHub | `Active` |
| Airspace Sector Data | OpenAIP API | `Active` *(approved)* |
| Flight Enrichment | AviationStack API | `Active` *(approved)* |
| US ARTCC Boundaries | FAA ArcGIS Open Data (direct GeoJSON) | `Active` *(approved — no key needed)* |
| US Airspace Supplemental | FAA NASR 28-Day Subscription (shapefile) | `Active` *(approved — supplemental)* |
| Analytics | PostHog | `Not Needed` *(v1.0)* |
| Backend / DB | Supabase | `Not Needed` *(no persistence required v1.0)* |
| Auth | Clerk | `Not Needed` *(no auth in scope)* |
| Payments | Stripe | `Not Needed` |
| Deployment | Vercel | `Not Needed` *(GitHub Pages sufficient)* |

---

## 2. System Architecture

```
┌────────────────────────────────────────────────────────────┐
│                     USER BROWSER                           │
│                                                            │
│   ┌──────────────────────────────────────────────────┐    │
│   │              React + Vite SPA                    │    │
│   │                                                  │    │
│   │  ┌───────────────┐    ┌────────────────────┐    │    │
│   │  │  Radar Canvas  │    │  Flight Detail     │    │    │
│   │  │  (MapLibre GL) │    │  Panel (React)     │    │    │
│   │  │  + SVG Overlay │    │                    │    │    │
│   │  └───────────────┘    └────────────────────┘    │    │
│   │                                                  │    │
│   │  ┌─────────────────────────────────────────┐    │    │
│   │  │         State Management (Zustand)       │    │    │
│   │  │  selectedRegion · aircraft[] · selected  │    │    │
│   │  └─────────────────────────────────────────┘    │    │
│   │                                                  │    │
│   │  ┌──────────────┐   ┌────────────────────────┐  │    │
│   │  │  API Service  │   │  GeoJSON Data Service  │  │    │
│   │  │  (polling)    │   │  (static imports)      │  │    │
│   │  └──────────────┘   └────────────────────────┘  │    │
│   └──────────────────────────────────────────────────┘    │
└─────────────────┬──────────────────────┬──────────────────┘
                  │                      │
                  ▼                      ▼
    ┌─────────────────────┐   ┌──────────────────────────┐
    │  OpenSky Network    │   │  Static GeoJSON Assets   │
    │  REST API           │   │  (bundled at build time) │
    │  (live flight data) │   │  OurAirports · Nat.Earth │
    └─────────────────────┘   └──────────────────────────┘
```

---

## 3. Project File Structure

```
centerscope/
├── public/
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── RadarDisplay/          # MapLibre canvas + SVG aircraft overlay
│   │   ├── FlightDetailPanel/     # Slide-in flight info panel
│   │   ├── RegionSelector/        # Dropdown for Center ATC regions
│   │   ├── SweepLine/             # Canvas sweep animation
│   │   └── DataTag/               # Aircraft blip + label component
│   ├── services/
│   │   ├── opensky.js             # OpenSky API calls + polling logic
│   │   └── aviationstack.js       # (Planned) flight enrichment
│   ├── data/
│   │   ├── regions.js             # Center ATC region config (bounding boxes, names, ICAO codes)
│   │   ├── geojson/
│   │   │   ├── centers/           # Center ATC boundary GeoJSON files (one per region)
│   │   │   └── airports.json      # OurAirports — major airports with coordinates
│   ├── store/
│   │   └── radarStore.js          # Zustand global state
│   ├── styles/
│   │   ├── tokens.css             # All CSS custom properties (design tokens)
│   │   └── global.css
│   ├── utils/
│   │   ├── geo.js                 # Bearing calc, NM conversions, bounding box helpers
│   │   └── squawk.js              # Emergency squawk detection (7500/7600/7700)
│   ├── App.jsx
│   └── main.jsx
├── .env                           # API keys — never committed
├── .env.example                   # Key names only — safe to commit
├── .gitignore                     # Includes .env
├── vite.config.js
├── package.json
├── PRD.md
├── DESIGN.md
└── TECH_STACK.md
```

---

## 4. API & Integration Map

### 4.1 OpenSky Network (F-01, F-05, F-06, F-07)
- **Endpoint:** `https://opensky-network.org/api/states/all`
- **Params:** `lamin`, `lamax`, `lomin`, `lomax` — bounding box for selected Center region
- **Response fields used:** `icao24`, `callsign`, `origin_country`, `longitude`, `latitude`, `baro_altitude`, `velocity`, `true_track`, `vertical_rate`, `squawk`, `on_ground`
- **Auth:** Anonymous (free, rate-limited to ~10s intervals) — optionally enhanced with username/password in `.env` for higher rate limits
- **Polling interval:** 12 seconds
- **Key config:**
  ```
  VITE_OPENSKY_USER=your_username
  VITE_OPENSKY_PASS=your_password
  ```
  > Keys loaded via `import.meta.env` — never hardcoded. Anonymous access works without keys.

### 4.2 OurAirports (Static — F-04, F-06)
- **Source:** https://ourairports.com/data/ — `airports.csv` converted to JSON at build time
- **Fields used:** ICAO code, lat/lon, airport name, type (large/medium)
- **No API key required** — public domain dataset

### 4.3 Natural Earth (Static — F-03)
- **Source:** https://www.naturalearthdata.com — country/admin-1 GeoJSON
- **Used for:** Rendering geographic outlines on radar background
- **No API key required** — free, public domain

### 4.4 Center Region Bounding Boxes (Static Config — F-02, F-03)
- Defined in `src/data/regions.js` as a config object
- Each entry: `{ id, name, icaoCode, bounds: { lamin, lamax, lomin, lomax }, center: [lon, lat], zoom }`
- Initial regions shipped: ZLA, ZNY, ZSE, ZDV, EGCC, LFPG, EDGG, YSSY

### 4.5 OpenAIP (Approved — F-04, F-15)
- **Purpose:** Official airspace GeoJSON including Class B/C/D boundaries for Approach/TRACON zones and Center sector overlays
- **Endpoint:** `https://api.core.openaip.net/api/airspaces`
- **Auth:** Free tier API key (obtain at openaip.net)
- **Key config:**
  ```
  VITE_OPENAIP_KEY=your_key_here
  ```

### 4.6 AviationStack (Approved — F-14)
- **Purpose:** Enrich flight data with airline name, aircraft ICAO type, scheduled origin/destination
- **Endpoint:** `https://api.aviationstack.com/v1/flights`
- **Auth:** Free tier API key (100 req/month — used sparingly, only on panel open)
- **Key config:**
  ```
  VITE_AVIATIONSTACK_KEY=your_key_here
  ```

### 4.7 FAA ArcGIS Open Data (Approved — F-03)
- **Purpose:** US ARTCC boundary polygons as direct GeoJSON — no key or registration required
- **Download URL:** `https://adds-faa.opendata.arcgis.com/datasets/faa::airspace-boundary-1`
- **Strategy:** Downloaded once at build time, committed to `src/data/geojson/centers/` as static asset — no runtime API call needed
- **No API key required**

### 4.8 FAA NASR 28-Day Subscription (Approved — supplemental)
- **Purpose:** Full aeronautical shapefile dataset if ArcGIS GeoJSON coverage is insufficient
- **Source:** `https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/`
- **Format:** ESRI Shapefile → convert to GeoJSON via `ogr2ogr` or `mapshaper` at build time
- **Updated:** Every 28 days — re-download script included in project tooling
- **No API key required**

---

## 5. Data Flow

```
User selects region
        │
        ▼
regions.js config → extract bounding box (lamin/lamax/lomin/lomax)
        │
        ├── opensky.js → GET /states/all?lamin=...&lomax=...
        │       │
        │       ▼
        │   Parse response → normalize aircraft array:
        │   [ { icao24, callsign, lat, lon, altitude, speed, heading, vspeed, squawk, onGround } ]
        │       │
        │       ▼
        │   radarStore.js → setState(aircraft[])
        │       │
        │       ├── RadarDisplay → renders blip + data tag per aircraft
        │       └── squawk.js → flags emergency squawks → triggers alert styling
        │
        └── openAIP.js → GET /airspaces (bounding box, filtered by Center/TRACON)
                │
                ▼
            Render TRACON zone polygons (--tracon-border) over radar

        ── Static Assets (loaded once on region change) ──
        FAA ArcGIS GeoJSON → Center boundary polygon render (--geo-outline)
        Natural Earth GeoJSON → Geographic background outline
        OurAirports JSON → Major airport pin locations

User clicks blip
        │
        ▼
radarStore.js → setState(selectedAircraft)
        │
        ├── FlightDetailPanel → renders callsign, alt, speed, squawk, coords from OpenSky data
        │
        └── aviationstack.js → GET /v1/flights?flight_icao={icao24}
                │              (called once per selection — conserves free tier quota)
                ▼
            Enrich panel with: airline name, aircraft type, origin, destination
```

---

## 6. API Key Protection

All third-party credentials follow this pattern:

```
# .env (never committed — in .gitignore)
VITE_OPENSKY_USER=myusername
VITE_OPENSKY_PASS=mypassword
VITE_OPENAIP_KEY=abc123
VITE_AVIATIONSTACK_KEY=xyz789

# .env.example (committed — shows required keys, no values)
VITE_OPENSKY_USER=
VITE_OPENSKY_PASS=
VITE_OPENAIP_KEY=
VITE_AVIATIONSTACK_KEY=
```

> **OpenSky:** Anonymous access works without credentials — keys only needed for higher rate limits. App gracefully falls back to anonymous if absent.
> **OpenAIP:** Required for Approach/TRACON zone polygons. Without it, estimated rings are used as fallback.
> **AviationStack:** Called only on flight panel open, not on every poll — conserves the 100 req/month free limit.
> **FAA ArcGIS + NASR:** No keys required — data is bundled as static GeoJSON at build time.

---

## 7. Non-Functional Requirements

| Requirement | Target |
|---|---|
| Data refresh rate | Every 12 seconds (OpenSky limit) |
| Initial load time | < 3s on standard broadband |
| Radar render performance | 60fps on desktop Chrome/Firefox |
| Mobile support | Functional but not primary target (radar-heavy UI) |
| Browser support | Chrome, Firefox, Safari latest 2 versions |
| Accessibility | Keyboard-navigable region selector; ARIA labels on panels |
| API key exposure | Zero keys in source or git history |

---

## 8. Future Infrastructure Notes

| Concern | When Triggered | Solution |
|---|---|---|
| Server-side API proxy | If AviationStack or paid API keys need hiding from client | Cloudflare Worker (free tier) |
| Persistent user preferences | If region bookmarks / filters need saving | Supabase (from On-Deck stack) |
| Custom domain | When Namecheap domain is activated | Cloudflare DNS → GitHub Pages |
| Deployment upgrade | When GitHub Pages limits are hit | Vercel (from On-Deck stack) |

---

*Document maintained per [FRAMEWORK.md](../../FRAMEWORK.md) conventions.*
