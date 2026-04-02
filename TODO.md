# TODO.md — CenterScope
> ATC-Themed Live Flight Radar
> Version: v1.0 | April 2026
> See also: [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [TECH_STACK.md](./TECH_STACK.md)

---

## How to Use This File

- Work top to bottom — each phase depends on the one before it
- Check off items as completed: `- [x]`
- Never skip a phase to "come back to it" — foundation must be solid before UI
- **Every phase ends with a git commit + push** — each phase = one clean checkpoint in the repo
- Phase markers: 🏗️ Foundation · 🗺️ Map & Data · ✈️ Aircraft · 🎛️ UI · 🔌 Enrichment · 🔒 Polish & Safety · 📦 Git

---

## Phase 1 — 🏗️ Project Scaffold

### 1.1 Repo & Tooling
- [ ] Create GitHub repo: `centerscope`
- [ ] Init Vite + React project: `npm create vite@latest centerscope -- --template react`
- [ ] Install core dependencies:
  - [ ] `maplibre-gl` — map rendering
  - [ ] `zustand` — global state
  - [ ] `@turf/turf` — geo calculations (bearing, distance, bbox)
- [ ] Install dev dependencies:
  - [ ] `vite-plugin-svgr` — SVG as React components (aircraft icons)
- [ ] Set up `.gitignore` — confirm `.env` is included
- [ ] Create `.env` file (local only, never committed):
  ```
  VITE_OPENSKY_USER=
  VITE_OPENSKY_PASS=
  VITE_OPENAIP_KEY=
  VITE_AVIATIONSTACK_KEY=
  ```
- [ ] Create `.env.example` (committed — key names only, no values)
- [ ] Copy `PRD.md`, `DESIGN.md`, `TECH_STACK.md`, `TODO.md` into repo root

### 1.2 Folder Structure
- [ ] Create folder structure as defined in `TECH_STACK.md §3`:
  ```
  src/
    components/
      RadarDisplay/
      FlightDetailPanel/
      RegionSelector/
      SweepLine/
      DataTag/
    services/
    data/
      geojson/
        centers/
    store/
    styles/
    utils/
  ```

### 1.3 Design Tokens
- [ ] Create `src/styles/tokens.css` with all CSS custom properties from `DESIGN.md §2`
- [ ] Create `src/styles/global.css` — reset, base body styles, font imports
- [ ] Add Google Fonts link: `JetBrains Mono` + `Space Grotesk`
- [ ] Import `tokens.css` and `global.css` in `main.jsx`
- [ ] Verify tokens render correctly (quick visual check in browser)

### 1.4 State Store
- [ ] Create `src/store/radarStore.js` with Zustand
- [ ] Define initial state shape:
  ```js
  {
    selectedRegion: null,       // current Center ATC region config object
    aircraft: [],               // normalized aircraft array from OpenSky
    selectedAircraft: null,     // clicked aircraft object
    isLoading: false,
    lastUpdated: null,          // UTC timestamp of last successful poll
    alertAircraft: [],          // icao24s with emergency squawks
  }
  ```
- [ ] Define actions: `setRegion`, `setAircraft`, `selectAircraft`, `clearSelection`, `setLoading`, `setLastUpdated`

### 📦 Phase 1 — Git Commit
- [ ] Confirm app runs: `npm run dev` — blank radar background visible in browser
- [ ] Confirm `.env` is NOT tracked: `git status` should not show it
- [ ] Stage and commit:
  ```
  git add .
  git commit -m "phase 1: scaffold — vite, zustand store, design tokens, folder structure"
  git push origin main
  ```

---

## Phase 2 — 🗺️ Map & Boundary Layer

### 2.1 Region Config
- [ ] Create `src/data/regions.js` — region config array
- [ ] Define initial regions (minimum 8 on launch):
  - [ ] `ZLA` — Los Angeles Center
  - [ ] `ZNY` — New York Center
  - [ ] `ZSE` — Seattle Center
  - [ ] `ZDV` — Denver Center
  - [ ] `ZJX` — Jacksonville Center
  - [ ] `EGCC` — Manchester (UK — Shanwick/Scottish)
  - [ ] `LFPG` — Paris (France — CRNA Nord)
  - [ ] `YSSY` — Sydney (Australia — Melbourne Centre)
- [ ] Each region entry must include:
  ```js
  {
    id: 'ZLA',
    name: 'Los Angeles Center',
    icaoCode: 'ZLA',
    group: 'North America',
    bounds: { lamin, lamax, lomin, lomax },
    center: [lon, lat],
    defaultZoom: 7,
    approachAirports: ['KLAX', 'KSAN', 'KONT', 'KSNA', 'KVNY'],
  }
  ```

### 2.2 Static GeoJSON — FAA Boundaries (US Regions)
- [ ] Download US ARTCC boundary GeoJSON from FAA ArcGIS Open Data:
  `https://adds-faa.opendata.arcgis.com/datasets/faa::airspace-boundary-1`
- [ ] Filter to ARTCC features only (type = `ARTCC`)
- [ ] Split into per-center GeoJSON files → `src/data/geojson/centers/ZLA.json`, `ZNY.json`, etc.
- [ ] Verify geometries render correctly (paste into geojson.io to inspect)

### 2.3 Static GeoJSON — Natural Earth (Geography)
- [ ] Download Natural Earth Admin-0 countries + Admin-1 states/provinces (1:10m scale)
  `https://www.naturalearthdata.com/downloads/10m-cultural-vectors/`
- [ ] Simplify geometry with `mapshaper` to reduce file size
- [ ] Place at `src/data/geojson/ne_countries.json` and `ne_states.json`

### 2.4 Static Data — OurAirports
- [ ] Download `airports.csv` from `https://ourairports.com/data/`
- [ ] Convert to JSON, filter to `large_airport` and `medium_airport` types
- [ ] Keep fields: `ident`, `name`, `latitude_deg`, `longitude_deg`, `iso_country`
- [ ] Place at `src/data/airports.json`

### 2.5 MapLibre Radar Canvas
- [ ] Create `src/components/RadarDisplay/RadarDisplay.jsx`
- [ ] Initialize MapLibre GL map:
  - [ ] Style: use a blank/dark custom style (no tile server) — serve `src/data/blank-style.json`
  - [ ] Create `src/data/blank-style.json` — empty MapLibre style spec with dark background `#060e06`
  - [ ] Set initial center and zoom from `selectedRegion`
- [ ] Add Natural Earth geography as a `line` layer (`--geo-outline` color)
- [ ] Add Center boundary GeoJSON as a `fill` + `line` layer (`--radar-grid` fill, `--geo-outline` border)
- [ ] Add concentric range rings (50 / 100 / 150 NM) as GeoJSON circles via Turf.js
- [ ] Add azimuth lines (8 radial lines from center) as GeoJSON
- [ ] Confirm radar background renders correctly before moving to aircraft

### 2.6 Region Selector Component
- [ ] Create `src/components/RegionSelector/RegionSelector.jsx`
- [ ] Render a styled dropdown grouped by `group` field (North America, Europe, Asia-Pacific)
- [ ] On change: update `radarStore.selectedRegion` → map re-centers + boundary reloads
- [ ] Style with `tokens.css` design tokens (dark panel, green accent)
- [ ] Add keyboard accessibility (arrow keys, enter to select)

### 📦 Phase 2 — Git Commit
- [ ] Confirm radar canvas renders: map background, geo outlines, Center boundary, and range rings all visible
- [ ] Confirm region selector switches regions and map re-centers correctly
- [ ] Stage and commit:
  ```
  git add .
  git commit -m "phase 2: map layer — maplibre radar canvas, faa boundaries, geojson layers, region selector"
  git push origin main
  ```

---

## Phase 3 — ✈️ Aircraft Layer

### 3.1 OpenSky Service
- [ ] Create `src/services/opensky.js`
- [ ] Implement `fetchAircraft(bounds)` function:
  - [ ] Build URL: `https://opensky-network.org/api/states/all?lamin=&lamax=&lomin=&lomax=`
  - [ ] Add Basic Auth header if `VITE_OPENSKY_USER` is set (else anonymous)
  - [ ] Parse `states` array → normalize to aircraft objects:
    ```js
    {
      icao24, callsign, originCountry,
      lon, lat, baroAltitude, velocity,
      heading, verticalRate, squawk, onGround
    }
    ```
  - [ ] Filter out `onGround: true` aircraft (optional toggle — Phase 3 default: filter)
  - [ ] Filter out aircraft with null `lat`/`lon`
- [ ] Implement polling loop in a custom hook `src/hooks/useAircraftPolling.js`:
  - [ ] Poll every 12 seconds
  - [ ] On success: call `setAircraft()` + `setLastUpdated()`
  - [ ] On error: log, do not crash — retain last known positions
  - [ ] Respect `selectedRegion` bounds — re-fetch immediately on region change

### 3.2 Aircraft Blip Rendering
- [ ] Create aircraft blip layer in `RadarDisplay` as a MapLibre `symbol` layer
- [ ] Use SVG triangle icon (`▲`) rotated to `heading` via `icon-rotate` property
- [ ] Color: `--blip-center` (`#00ff41`) for standard aircraft
- [ ] Color: `--alert` (`#ff4444`) for emergency squawks (7500 / 7600 / 7700)
- [ ] Size: 8×8px base, 12×12px on hover

### 3.3 Squawk Detection
- [ ] Create `src/utils/squawk.js`
- [ ] Implement `isEmergency(squawk)` → returns `true` for `7500`, `7600`, `7700`
- [ ] Implement `getSquawkLabel(squawk)`:
  - `7500` → `HIJACK`
  - `7600` → `RADIO FAILURE`
  - `7700` → `EMERGENCY`
- [ ] Apply emergency styling in blip layer — red color + CSS flash animation
- [ ] Update `radarStore.alertAircraft` with emergency icao24s on each poll

### 3.4 Data Tags
- [ ] Create `src/components/DataTag/DataTag.jsx`
- [ ] Render as MapLibre `symbol` layer (text) positioned upper-right of blip
- [ ] Tag format (3 lines):
  ```
  AAL123
  FL240  420KT
  082°↗
  ```
- [ ] Font: `JetBrains Mono`, 10px, `--tag-text` color
- [ ] Leader line: thin line from blip to tag, `--tag-line` color
- [ ] Hide tags at zoom < 6 to prevent clutter (MapLibre zoom-based visibility)

### 3.5 Aircraft Trails
- [ ] Maintain a position history buffer per `icao24` in `radarStore` (last 5 positions)
- [ ] Render trail as MapLibre `circle` layer — 4 dots, decreasing opacity (0.6 → 0.1)
- [ ] Color: `--trail` (`#004d14`)
- [ ] Clear trail on region change

### 3.6 Selected Aircraft State
- [ ] Add click handler to aircraft blip layer
- [ ] On click: call `selectAircraft(aircraft)` in store
- [ ] Change blip: white fill + yellow pulsing outer ring (`--blip-selected`, `--select-ring`)
- [ ] Clicking empty radar area: call `clearSelection()`

### 📦 Phase 3 — Git Commit
- [ ] Confirm live aircraft blips appear on radar with correct heading rotation
- [ ] Confirm data tags render with callsign, altitude, speed, heading
- [ ] Confirm position trails follow aircraft
- [ ] Confirm emergency squawk blips turn red (test with mock squawk if needed)
- [ ] Stage and commit:
  ```
  git add .
  git commit -m "phase 3: aircraft layer — opensky polling, blips, data tags, trails, squawk detection"
  git push origin main
  ```

---

## Phase 4 — 🎛️ UI Panels & Controls

### 4.1 Sweep Line Animation
- [ ] Create `src/components/SweepLine/SweepLine.jsx`
- [ ] Render as HTML5 Canvas overlay on top of the MapLibre map
- [ ] Implement rotating sweep: bright green tip → transparent fade over 90° arc
- [ ] Rotation speed: 4-second full rotation (360°)
- [ ] Canvas must resize with window (ResizeObserver)
- [ ] Phosphor fade effect: each pass leaves a brief afterglow on blips (CSS glow filter)

### 4.2 Flight Detail Panel
- [ ] Create `src/components/FlightDetailPanel/FlightDetailPanel.jsx`
- [ ] Trigger: render when `radarStore.selectedAircraft !== null`
- [ ] Position: fixed right panel, slides in from right (CSS transform transition)
- [ ] Display (from OpenSky data):
  - [ ] Callsign (large header)
  - [ ] ICAO24 hex code
  - [ ] Altitude (`FL XXX` if above 18,000ft, else `XXXX ft`)
  - [ ] Speed (`XXX KTS`)
  - [ ] Heading (`XXX°`)
  - [ ] Vertical speed (`+/- XXXX FPM`)
  - [ ] Squawk code (red + label if emergency)
  - [ ] Lat / Lon (4 decimal places)
  - [ ] Last updated timestamp (UTC)
- [ ] Display placeholders for enriched fields (populated in Phase 5):
  - [ ] Aircraft type
  - [ ] Airline / operator
  - [ ] Origin airport
  - [ ] Destination airport
- [ ] Close button (✕) → calls `clearSelection()`
- [ ] Clicking outside panel → calls `clearSelection()`
- [ ] Emergency state: show `⚠ EMERGENCY — [SQUAWK LABEL]` banner in `--alert` red at top of panel

### 4.3 Header Bar
- [ ] Create `src/components/Header/Header.jsx`
- [ ] Left: `CENTERSCOPE` wordmark in `Space Grotesk` 600
- [ ] Center: active region display (`ZLA — LOS ANGELES CENTER`)
- [ ] Right: `RegionSelector` dropdown + live clock (UTC)
- [ ] Live data indicator: pulsing green dot + `LIVE` label (turns amber when stale >30s)

### 4.4 Bottom Controls Bar
- [ ] Render below radar:
  - [ ] Range ring toggle (show/hide 50/100/150 NM rings)
  - [ ] Aircraft on ground toggle (show/hide ground traffic)
  - [ ] Last updated timestamp
  - [ ] Aircraft count in view: `XX AIRCRAFT`

### 4.5 Altitude Filter
- [ ] Dropdown filter (PRD F-11):
  - [ ] `ALL` — show everything
  - [ ] `LOW` — surface to FL180
  - [ ] `HIGH` — FL180 and above
- [ ] Filter applied client-side (no new API call)

### 4.6 Callsign Search
- [ ] Search input (PRD F-12) in header or side panel
- [ ] On match: pan map to aircraft, select it (opens Flight Detail Panel)
- [ ] On no match: brief "NOT FOUND" error in `--alert` color

### 📦 Phase 4 — Git Commit
- [ ] Confirm sweep line animates correctly across radar
- [ ] Confirm flight detail panel slides in on aircraft click and shows all OpenSky fields
- [ ] Confirm header shows active region, UTC clock, and live indicator
- [ ] Confirm altitude filter and callsign search both function
- [ ] Stage and commit:
  ```
  git add .
  git commit -m "phase 4: ui panels — sweep line, flight detail panel, header, controls, altitude filter, search"
  git push origin main
  ```

---

## Phase 5 — 🔌 Data Enrichment & Airspace

### 5.1 OpenAIP Integration
- [ ] Create `src/services/openaip.js`
- [ ] Implement `fetchAirspaces(bounds)` using `VITE_OPENAIP_KEY`
- [ ] Filter response to:
  - [ ] Class B, C, D airspace (Approach/TRACON zones)
  - [ ] Only within `selectedRegion` bounds
- [ ] Render as MapLibre `fill` + `line` layer:
  - [ ] Fill: `--tracon-fill` (`#b0d4f108`)
  - [ ] Border: `--tracon-border` (`#b0d4f1`), dashed
  - [ ] Label: zone identifier in `--tracon-label` color
- [ ] Cache response per region (sessionStorage) — avoid re-fetching on every poll

### 5.2 AviationStack Enrichment
- [ ] Create `src/services/aviationstack.js`
- [ ] Implement `enrichFlight(callsign)` using `VITE_AVIATIONSTACK_KEY`
- [ ] Call only when Flight Detail Panel opens (not on every poll)
- [ ] Map response fields:
  - [ ] `flight.aircraft.iata` → aircraft type display
  - [ ] `airline.name` → operator
  - [ ] `departure.iata` + `departure.airport` → origin
  - [ ] `arrival.iata` + `arrival.airport` → destination
- [ ] Populate enriched fields in Flight Detail Panel
- [ ] Graceful fallback: if call fails or quota exceeded, show `—` in enriched fields
- [ ] Track call count in `sessionStorage` — warn in console if approaching free limit

### 5.3 Approach Zone Fallback (No OpenAIP Key)
- [ ] If `VITE_OPENAIP_KEY` is absent, generate estimated TRACON rings from OurAirports data:
  - [ ] Draw 30 NM radius circle around each `approachAirports` in region config
  - [ ] Style with `--tracon-border` dashed line
- [ ] Label fallback rings as `[APPROX]` to distinguish from real OpenAIP data

### 📦 Phase 5 — Git Commit
- [ ] Confirm OpenAIP TRACON zones render with correct light-blue border style
- [ ] Confirm AviationStack enrichment populates aircraft type, airline, and route in panel
- [ ] Confirm fallback rings appear correctly when `VITE_OPENAIP_KEY` is absent
- [ ] Stage and commit:
  ```
  git add .
  git commit -m "phase 5: enrichment — openaip tracon zones, aviationstack flight data, approach fallback rings"
  git push origin main
  ```

---

## Phase 6 — 🔒 Polish, Safety & Deploy

### 6.1 Emergency Squawk Polish
- [ ] Verify 7500 / 7600 / 7700 detection fires correctly from OpenSky squawk field
- [ ] Confirm blip turns red and flashes at 1Hz
- [ ] Confirm panel shows `⚠ EMERGENCY` banner
- [ ] Test with mock squawk data (unit test)

### 6.2 Resilience & Error Handling
- [ ] Handle OpenSky API timeout (>10s) gracefully — retain last positions, show stale indicator
- [ ] Handle OpenSky 429 (rate limit) — back off 30s, show "RATE LIMITED" status
- [ ] Handle OpenSky returning empty `states` (no flights in area) — show "NO TRAFFIC" message
- [ ] Handle AviationStack quota exceeded — silent fallback, no user-facing error
- [ ] Handle OpenAIP API failure — fall back to estimated TRACON rings silently

### 6.3 Performance
- [ ] Confirm 60fps render on Chrome with 200+ aircraft visible
- [ ] Profile and fix any MapLibre layer re-render bottlenecks
- [ ] Debounce region selector — prevent rapid re-fetches if user scrolls through options
- [ ] Memoize aircraft normalization in `opensky.js`

### 6.4 API Key Audit
- [ ] Run `git grep -r "VITE_" --include="*.js" --include="*.jsx"` — confirm no hardcoded values
- [ ] Confirm `.env` is in `.gitignore` and not tracked
- [ ] Confirm `.env.example` has all key names but zero values
- [ ] Check built bundle (`npm run build` → inspect `dist/`) — confirm no keys appear in output

### 6.5 Responsive & Browser QA
- [ ] Test Chrome (latest)
- [ ] Test Firefox (latest)
- [ ] Test Safari (latest)
- [ ] Tablet view (1024px) — radar must remain functional
- [ ] Mobile view (375px) — acceptable degradation, radar still usable

### 6.6 Accessibility
- [ ] RegionSelector keyboard-navigable (tab, arrow, enter)
- [ ] Flight Detail Panel focusable and closeable via keyboard (Escape key)
- [ ] Header controls have `aria-label` attributes
- [ ] Emergency alerts have `role="alert"` for screen readers

### 6.7 GitHub Pages Deploy
- [ ] Install `gh-pages`: `npm install --save-dev gh-pages`
- [ ] Add to `package.json`:
  ```json
  "homepage": "https://<username>.github.io/centerscope",
  "scripts": {
    "predeploy": "npm run build",
    "deploy": "gh-pages -d dist"
  }
  ```
- [ ] Configure `vite.config.js` base path: `base: '/centerscope/'`
- [ ] Run `npm run deploy` — confirm live on GitHub Pages
- [ ] Test deployed build with real API keys in place

### 📦 Phase 6 — Git Commit (v1.0 Release)
- [ ] Run full QA pass across Chrome, Firefox, Safari
- [ ] Run API key audit — confirm zero keys in bundle or git history
- [ ] Confirm GitHub Pages deployment is live and functional
- [ ] Tag the release:
  ```
  git add .
  git commit -m "phase 6: polish + deploy — error handling, performance, browser qa, github pages"
  git tag v1.0
  git push origin main --tags
  ```

---

## Phase 7 — 🧪 Stretch Goals (Post v1.0)

- [ ] **F-13:** Multiple region overlay — render adjacent Centers simultaneously
- [ ] **F-15:** Full OpenAIP airspace layer — Class A/B/C/D + MOA + restricted zones
- [ ] Cloudflare Worker proxy — move AviationStack calls server-side to hide key from bundle
- [ ] Supabase — persist user's last selected region preference
- [ ] SIGMET / AIRMET overlay — weather hazard polygons from aviationweather.gov (free)
- [ ] VOR / Navaid overlay — from OurAirports navaid data (free static)

---

## Key Reference Links

| Resource | URL |
|---|---|
| OpenSky Network API | https://opensky-network.org/apidoc/ |
| OpenAIP API Docs | https://www.openaip.net/docs |
| AviationStack API Docs | https://aviationstack.com/documentation |
| FAA ArcGIS Airspace Boundary | https://adds-faa.opendata.arcgis.com/datasets/faa::airspace-boundary-1 |
| FAA NASR Subscription | https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/ |
| OurAirports Data | https://ourairports.com/data/ |
| Natural Earth Vectors | https://www.naturalearthdata.com/downloads/10m-cultural-vectors/ |
| MapLibre GL JS Docs | https://maplibre.org/maplibre-gl-js/docs/ |
| Turf.js Docs | https://turfjs.org/docs |
| Zustand Docs | https://docs.pmnd.rs/zustand |
| VATSIM Radar (reference) | https://vatsim-radar.com |
| OpenSky Map (reference) | https://map.opensky-network.org/ |

---

*Document maintained per [FRAMEWORK.md](../../FRAMEWORK.md) conventions.*
