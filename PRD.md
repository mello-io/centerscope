# PRD.md — CenterScope
> ATC-Themed Live Flight Radar
> Version: v1.0 | April 2026
> See also: [DESIGN.md](./DESIGN.md) · [TECH_STACK.md](./TECH_STACK.md)

---

## 1. Problem Statement

Aviation enthusiasts, sim pilots, and ATC fans have no lightweight, open-source tool that presents real-world live flight data with authentic ATC radar aesthetics — particularly one that respects the distinction between **Center** (ARTCC/ACC) and **Approach/Departure** (TRACON) airspace coverage zones. Existing tools like FlightAware or Flightradar24 prioritize consumer map UX over operational radar fidelity. VATSIM Radar is network-specific. There's a gap for a real-world, ATC-accurate scope viewer.

---

## 2. Goals & Success Metrics

| Goal | Metric |
|---|---|
| Display live aircraft in a selected Center ATC region | ≥95% of flights visible within OpenSky coverage area |
| Render distinct radar zones (Center vs Approach) | Both zones visually distinguishable at a glance |
| Provide actionable flight detail on selection | Full flight panel opens within 300ms of click |
| Support region switching without page reload | Region change completes in <3s |
| Protect any API credentials from client exposure | No keys exposed in client bundle or public repo |

---

## 3. Scope

### In Scope (v1.0)
- Live radar display pulling from OpenSky Network
- Center ATC region selector (preset list of major Centers)
- Geographic boundary overlay for selected Center region
- Approach/Departure zone ring with distinct visual treatment
- Aircraft blips with data tags (callsign, altitude, speed, heading)
- Click-to-expand Flight Detail Panel for selected aircraft
- Radar sweep animation (rotating sweep line)
- Auto-polling / live refresh of flight data
- API key management via `.env` (no keys in source)

### Out of Scope (v1.0)
- Custom domain (GitHub Pages)
- User auth / saved preferences (Clerk not connected)
- Historical flight playback
- Voice/radio simulation
- Filing or submitting flight plans
- Monetization

---

## 4. Feature List

### P0 — Core / Must Have

| ID | Feature | Description |
|---|---|---|
| F-01 | Live Radar Display | Render aircraft positions in real-time on a radar-styled map canvas |
| F-02 | Center Region Selector | Dropdown or UI control to select a Center ATC (e.g. ZLA, ZNY, EGCC) |
| F-03 | Geographic Boundary Overlay | Highlight the selected Center's airspace footprint on the radar |
| F-04 | Approach Zone Ring | Render a distinct light-color ring/boundary for Approach/Departure coverage around major airports in the region |
| F-05 | Aircraft Blip + Data Tag | Display directional aircraft icon with callsign, altitude (FL), speed (kts), and heading |
| F-06 | Flight Detail Panel | On aircraft click: show full data — callsign, aircraft type, origin, destination, squawk, altitude, speed, vertical rate, coordinates |
| F-07 | Auto Refresh | Poll OpenSky Network API every 10–15 seconds to update positions |
| F-08 | API Key Protection | All third-party keys loaded via `.env`, never committed or bundled client-side |

### P1 — Enhanced / Should Have

| ID | Feature | Description |
|---|---|---|
| F-09 | Radar Sweep Animation | Rotating sweep line with phosphor fade effect on radar canvas |
| F-10 | Aircraft Trails | Short position history trail behind each aircraft blip |
| F-11 | Altitude Filter | Toggle filter to show only aircraft within altitude bands (surface, low, high) |
| F-12 | Search by Callsign | Type a callsign and snap the radar to that aircraft |

### P2 — Nice to Have / Future

| ID | Feature | Description |
|---|---|---|
| F-13 | Multiple Region Overlay | View adjacent Centers simultaneously |
| F-14 | Flight Enrichment | Pull airline name, aircraft photo, and scheduled route via AviationStack |
| F-15 | OpenAIP Airspace Layers | Import official airspace GeoJSON for more accurate sector boundaries |

---

## 5. User Stories

**As an aviation enthusiast,**
- I want to see live aircraft on a radar-accurate display so I can experience what a real ATC scope looks like.
- I want to select a Center ATC region (e.g. Los Angeles Center / ZLA) so I can monitor the traffic relevant to that area.
- I want to click on any aircraft and see its full flight data so I can understand exactly what it is and where it's headed.

**As a sim pilot,**
- I want to see Approach/Departure zone overlays so I can understand where transitions between Center and TRACON control occur.
- I want auto-refreshing data so the radar stays live without me doing anything.

**As a developer maintaining this project,**
- I want all API keys stored in `.env` so nothing sensitive ever reaches the public repo.
- I want the region selector to use a defined config list so new Centers can be added cleanly without UI changes.

---

## 6. Proposed Additional Data Sources (Pending Approval)

These are beyond OpenSky Network and could enrich the build:

| Source | What It Adds | Cost | Status |
|---|---|---|---|
| **OpenAIP API** | Official airspace boundary GeoJSON (Class A/B/C/D, sectors, TRACON zones) | Free tier (API key required) | ✅ Approved |
| **AviationStack API** | Airline name, aircraft ICAO type, scheduled origin/destination | Free tier (100 req/mo, API key required) | ✅ Approved |
| **OurAirports (static)** | Airport coordinates, ICAO codes, runway data — no API needed | Free / public domain | ✅ Active |
| **Natural Earth GeoJSON** | Country/region geographic outlines for boundary rendering | Free / no key needed | ✅ Active |
| **FAA ArcGIS Open Data** | US ARTCC + airspace boundaries as direct GeoJSON download — no key, no registration | Free / US government open data | ✅ Approved |
| **FAA NASR 28-Day** | Full aeronautical dataset in shapefile format — supplemental if ArcGIS is insufficient | Free / government data | ✅ Approved (supplemental) |

---

*Document maintained per [FRAMEWORK.md](../../FRAMEWORK.md) conventions.*
