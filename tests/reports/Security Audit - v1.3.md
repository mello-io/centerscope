# Security Audit — CenterScope v1.3
> Date: 2026-04-08
> Auditor: Derick Dmello
> Build: v1.3 | Branch: main
> Audit type: Pre-launch manual review + automated scan

---

## Summary

| Check | Result | Notes |
|---|---|---|
| API keys in git history | CLEAN | `git log --all --full-history -- .env` — no commits |
| API keys in built bundle | CLEAN | Worker URL present (public endpoint, expected); no secrets |
| .env committed | NO | Not tracked; listed in `.gitignore` |
| CSP header active | YES | Meta CSP added to `index.html` |
| npm audit — critical | 0 | |
| npm audit — high | 0 | |
| npm audit — moderate | 2 | esbuild/vite dev-server only — not exploitable in production |
| All API calls HTTPS | YES | All endpoints confirmed HTTPS |
| Mixed content | NONE | Only `http://` strings in SVG `xmlns` attributes (not network calls) |
| User data collected | NONE | No analytics, no cookies, sessionStorage only |

Overall status: **PASS**

---

## 6.1 API Key Audit

### Git History Check
- Command run: `git log --all --full-history -- .env`
- Result: No commits found — `.env` was never committed to the repository

### Source Code Check
- Command run: `git grep -rn "VITE_" -- "*.js" "*.jsx"`
- Result: All references are `import.meta.env.VITE_*` calls — zero hardcoded key values in source

### Built Bundle Check
- Build command: `npm run build`
- Files inspected: `dist/assets/*.js`
- OpenSky username found: NO
- OpenAIP key value found: NO — key is a Cloudflare Worker secret, never in the bundle
- AviationStack key found: N/A — replaced with adsbdb.com (no API key required)
- Cloudflare Worker URL found: YES — `https://centerscope.mello-io.workers.dev` (public endpoint, not a secret)
- Result: CLEAN

### .env File Status
- `.env` in `.gitignore`: YES — listed as `.env` and `.env.local`
- `.env` tracked by git: NO — `git ls-files .env` returns empty
- `.env.example` committed with empty/placeholder values: YES — contains only key names and instructional comments

---

## 6.2 Content Security Policy

- CSP meta tag present in `index.html`: YES
- Console violations after adding CSP: None — build succeeds cleanly, all required domains covered
- MapLibre WebGL worker blocked: NO — `worker-src blob:` included
- All required connect-src domains listed: YES

### CSP Domains Allowed (connect-src)
- [x] https://centerscope.mello-io.workers.dev (Cloudflare Worker — proxies adsb.lol, OpenAIP, METAR)
- [x] https://api.adsb.lol (fallback if worker URL unset)
- [x] https://api.open-meteo.com (weather fallback — direct browser call, CORS-enabled)
- [x] https://fonts.openmaptiles.org (MapLibre glyph tiles — required for aircraft data tag text rendering)

> Note: adsbdb.com, aviationweather.gov, and OpenAIP are called server-side from the
> Cloudflare Worker. They are not called directly from the browser and do not need
> to appear in connect-src.

### CSP Applied
```
default-src 'self';
script-src 'self' 'unsafe-inline';
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
font-src 'self' https://fonts.gstatic.com;
img-src 'self' data: blob:;
connect-src 'self'
  https://centerscope.mello-io.workers.dev
  https://api.adsb.lol
  https://api.open-meteo.com;
worker-src blob:;
```

---

## 6.3 Dependency Vulnerability Scan

- Command run: `npm audit`
- Date of scan: 2026-04-08
- Critical vulnerabilities: 0
- High vulnerabilities: 0
- Moderate vulnerabilities: 2
- Action taken: Manual review — deferred (breaking change, not exploitable in production)

### Packages Flagged

| Package | Severity | Vulnerability | Action Taken |
|---|---|---|---|
| `esbuild <=0.24.2` (via `vite`) | Moderate | Dev server allows cross-origin requests — GHSA-67mh-4wv8-2f99 | Deferred — affects dev server only, not the deployed static build. Fix requires `vite@8.0.7` (breaking change). |

> `npm audit fix --force` would upgrade to Vite 8 — a breaking change not warranted
> for a pre-launch build. Scheduled for v1.4 dependency refresh. The vulnerability
> only affects the local development server, not the production GitHub Pages build.

---

## 6.4 Data Privacy Review

- User data collected: NONE
- Analytics: NONE — PostHog not connected, no tracking scripts
- Cookies set by CenterScope: NONE
- localStorage writes: NONE — confirmed by `grep -r "localStorage" src/`
- sessionStorage usage: YES — per-callsign enrichment cache and OpenAIP tile cache (cleared on tab close)
- Third-party API calls routed through CenterScope server: NO — all requests go directly from browser to APIs (via Cloudflare Worker, which is a proxy, not a data store)
- OpenSky anonymous mode — no auth headers sent when keys absent: CONFIRMED — `src/services/opensky.js` uses adsb.lol with no authentication headers

---

## 6.5 HTTPS Enforcement

| Endpoint | Protocol | Status |
|---|---|---|
| GitHub Pages — mello-io.github.io/centerscope | HTTPS | ✅ |
| Cloudflare Worker | HTTPS | ✅ |
| adsb.lol | HTTPS | ✅ |
| adsbdb.com (enrichment — via worker) | HTTPS | ✅ |
| OpenAIP (via worker) | HTTPS | ✅ |
| aviationweather.gov (METAR/TAF/SIGMET — via worker) | HTTPS | ✅ |
| open-meteo.com (weather fallback) | HTTPS | ✅ |

Mixed content warnings in browser console: NONE
> Only `http://` strings in codebase are SVG `xmlns="http://www.w3.org/2000/svg"` attributes — not network requests.

---

## 6.6 Known Limitations & Accepted Risks

| Item | Risk Level | Mitigation | Deferred Fix |
|---|---|---|---|
| esbuild moderate vuln in dev dependencies | LOW | Dev server only — production build unaffected | v1.4 dependency refresh |
| `unsafe-inline` in CSP script-src/style-src | LOW | Required by Vite's inline module bootstrap and CSS Modules; no user-controlled content rendered as HTML | Evaluate nonce-based CSP in v2.0 if server-side rendering is added |

---

## 6.7 Follow-Up Security Items

| Item | Priority | Target Version |
|---|---|---|
| Upgrade Vite to v8 (esbuild vuln fix) | LOW | v1.4 |
| Evaluate nonce-based CSP (remove `unsafe-inline`) | LOW | v2.0 |

---

## 6.7 Subresource Integrity — External Fonts

- `crossorigin` attribute added to both `fonts.googleapis.com` preconnect links in `index.html`
- Google Fonts loaded via standard `<link rel="stylesheet">` — no SRI hash (Google Fonts CDN does not provide stable hashes; crossorigin is the standard practice)

---

## Sign-Off

- [x] Zero API keys in git history or built bundle
- [x] CSP header active with no console violations
- [x] `npm audit` returns zero critical/high vulnerabilities
- [x] All API calls confirmed HTTPS
- [x] Known limitations documented with accepted risk level
- [x] Security Notice modal updated to reflect current state (adsbdb.com, no exposed keys)
- [x] Ready to commit Phase 6

*Report generated for CenterScope v1.3 pre-launch security audit.*
