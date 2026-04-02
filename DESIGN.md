# DESIGN.md — CenterScope
> ATC-Themed Live Flight Radar
> Version: v1.0 | April 2026
> See also: [PRD.md](./PRD.md) · [TECH_STACK.md](./TECH_STACK.md)

---

## 1. Visual Identity

### Name & Tone
- **Product name:** CenterScope
- **Tone:** Precise, functional, minimal — this is an instrument, not a consumer app
- **Feel:** Operational. A controller sitting down at a real scope should feel at home. A sim pilot should feel immersed.

### Inspiration
- Real-world STARS/ERAM ATC radar scopes
- VATSIM Radar (vatsim-radar.com) — experience benchmark
- Cold War-era radar room aesthetics filtered through a modern clean UI

---

## 2. Color System

### Core Radar Palette

| Role | Token | Hex | Usage |
|---|---|---|---|
| Radar Background | `--radar-bg` | `#060e06` | Main display area — near-black green |
| Radar Grid / Range Rings | `--radar-grid` | `#0d2e0d` | Concentric rings, azimuth lines |
| Geographic Boundary | `--geo-outline` | `#1a5c1a` | Center region outline on radar |
| Aircraft Blip | `--blip-center` | `#00ff41` | Primary phosphor green — Center aircraft |
| Data Tag Text | `--tag-text` | `#00e639` | Callsign, alt, speed annotation |
| Data Tag Line | `--tag-line` | `#00802b` | Leader line from blip to data tag |
| Selected Aircraft | `--blip-selected` | `#ffffff` | White highlight on clicked aircraft |
| Selection Ring | `--select-ring` | `#ffff00` | Pulsing ring around selected blip |
| Aircraft Trail | `--trail` | `#004d14` | Fading position history dots |

### Approach / Departure Zone Palette

| Role | Token | Hex | Usage |
|---|---|---|---|
| TRACON Border | `--tracon-border` | `#b0d4f1` | Light steel-blue ring around Approach zone |
| TRACON Fill | `--tracon-fill` | `#b0d4f108` | Very faint tint inside Approach zone |
| TRACON Label | `--tracon-label` | `#8ab8d4` | Muted blue — approach zone identifier text |

### UI Shell Palette (outside the radar)

| Role | Token | Hex | Usage |
|---|---|---|---|
| Shell Background | `--shell-bg` | `#0a0f0a` | Page background surrounding the radar |
| Panel Background | `--panel-bg` | `#0d1a0d` | Flight detail panel, sidebar |
| Panel Border | `--panel-border` | `#1a3d1a` | Subtle dividers |
| UI Text Primary | `--ui-text` | `#a0c4a0` | Labels, panel data |
| UI Text Secondary | `--ui-text-muted` | `#4d7a4d` | Secondary labels, timestamps |
| UI Accent | `--ui-accent` | `#00ff41` | Active state, selected highlights |
| Destructive / Alert | `--alert` | `#ff4444` | Emergency squawk (7500/7600/7700) |

---

## 3. Typography

| Role | Font | Weight | Size |
|---|---|---|---|
| Data Tags (radar) | `JetBrains Mono` | 400 | 10–11px |
| Flight Detail Panel | `JetBrains Mono` | 400 | 13px |
| UI Labels / Controls | `Space Grotesk` | 500 | 13–14px |
| Region Selector / Headings | `Space Grotesk` | 600 | 14–16px |

> Both fonts are Google Fonts — free, no license overhead.
> Monospace throughout the radar display reinforces the operational aesthetic.

---

## 4. UX Principles

1. **The radar is the UI.** Controls are peripheral. Nothing should pull attention away from the scope.
2. **Information on demand.** Data tags are compact. Full detail only appears on click — no cluttered overlays.
3. **Layered clarity.** Center zone is primary (bright green). Approach zone is secondary (light blue border). Geography is tertiary (dark green outline). Never compete.
4. **Instrument-first, friendly second.** Abbreviations (FL, KTS, HDG) are fine. This is a scope, not a passenger app.
5. **No loading skeletons, no spinners.** Use the radar sweep animation as the living "data is refreshing" signal.

---

## 5. Screen & View Inventory

### 5.1 Main Radar View (Primary)
```
┌─────────────────────────────────────────────────────────┐
│ CENTERSCOPE                          [Region Selector ▼] │  ← Header bar
├─────────────────────────────────────────────────────────┤
│                                                         │
│          ·  ·  ·  Geographic boundary  ·  ·            │
│       ·                                         ·       │
│     ·      ╭──── Approach ring (light blue)────╮  ·    │
│    ·       │                                   │   ·   │
│   ·        │      △ AAL123  FL240 420kts        │    ·  │  ← Aircraft blip + data tag
│   ·        │           ↗ (trail)               │    ·  │
│    ·       ╰───────────────────────────────────╯   ·   │
│     ·                                           ·       │
│       ·       △ UAL456  FL350 480kts          ·         │
│          ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·           │
│                                                         │
│   ──── SWEEP LINE (rotating, phosphor fade) ────        │
│                                                         │
├─────────────────────────────────────────────────────────┤
│ [Range rings: 50 / 100 / 150 NM]   [Alt Filter ▼]      │  ← Bottom controls
└─────────────────────────────────────────────────────────┘
```

### 5.2 Flight Detail Panel (Slide-in on click)
```
┌──────────────────────────────┐
│ ✕   AAL123                  │  ← Callsign header
│ ─────────────────────────── │
│ TYPE      Boeing 737-800     │
│ ORIG      LAX / KLAX         │
│ DEST      JFK / KJFK         │
│ ALT       FL 240             │
│ SPD       420 kts            │
│ HDG       082°               │
│ V/S       +1200 fpm          │
│ SQUAWK    2341               │
│ ICAO24    aa1234             │
│ LAT/LON   33.8921 / -118.4   │
│ LAST UPD  14:32:05 UTC       │
└──────────────────────────────┘
```
> Panel slides in from the right. Does not obscure center radar. Clicking off or pressing ✕ dismisses.

### 5.3 Region Selector Dropdown
- Lists preset Center ATCs by code + name (e.g. `ZLA — Los Angeles Center`)
- Grouped by region: `North America`, `Europe`, `Asia-Pacific`
- On selection: radar re-centers, boundary re-renders, data re-fetches

### 5.4 Emergency State (Squawk Alert)
- Aircraft squawking 7500 / 7600 / 7700 blip turns `--alert` red
- Data tag flashes at 1Hz
- Flight detail panel shows `⚠ EMERGENCY SQUAWK` banner in red

---

## 6. Aircraft Blip Design

- Shape: small upward-pointing triangle `▲`, rotated to match heading
- Center aircraft: `--blip-center` green, 8×8px
- Selected aircraft: white fill + yellow pulsing outer ring
- Trail: 4–5 faded position dots behind the blip, decreasing opacity
- Data tag: offset upper-right of blip, leader line connecting them

---

## 7. Radar Canvas Details

| Element | Style |
|---|---|
| Range rings | Concentric circles at 50/100/150 NM, `--radar-grid`, 0.4 opacity |
| Azimuth lines | 8 radial lines from center, `--radar-grid`, 0.3 opacity |
| Sweep line | Rotating gradient line, bright green tip fading to transparent, 4-second rotation |
| Phosphor fade | Each aircraft blip has a slight glow `box-shadow` / SVG filter, simulating CRT phosphor |
| Scanline texture | Subtle CSS repeating-linear-gradient scanline overlay at 2px pitch, 3% opacity |

---

## 8. Design Decisions & Rationale

| Decision | Rationale |
|---|---|
| Dark green phosphor palette | Authentic to real STARS/ERAM scope aesthetics; immediately recognizable to aviation community |
| Light blue for Approach zone | Distinct from Center green without being garish — matches real-world overlay conventions |
| Monospace font throughout radar | Reinforces instrument feel; aligns with how real scopes render data tags |
| No basemap tiles | Pure geographic boundary lines only — keeps the radar feel clean; map tiles feel like a consumer app |
| Panel slides in, doesn't modal | Preserves radar visibility while viewing flight data — mirrors real multi-screen ATC setups |
| White + yellow for selection | Maximum contrast on a dark radar — must be visible immediately |
| Emergency squawk red flash | Safety-critical feature; universally understood color signal |

---

*Document maintained per [FRAMEWORK.md](../../FRAMEWORK.md) conventions.*
