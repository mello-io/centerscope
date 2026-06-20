# Threat Model — CenterScope v1.3
> Date: 2026-06-14
> Auditor: Derick G. Dmello
> Methodology: STRIDE
> Reference: NIST SP 800-154
> Build: v1.3 | Branch: main

---

## Architecture Summary

CenterScope is a static React SPA hosted on GitHub Pages with a Cloudflare Worker proxy.
There is no backend, no database, and no user authentication.

| Component | Technology | Hosting |
|---|---|---|
| Frontend SPA | React + Vite | GitHub Pages |
| Proxy | Cloudflare Worker | cloudflare.com |
| Analytics | PostHog Cloud | posthog.com (memory persistence) |
| Aircraft data | adsb.lol (primary) / adsb.fi (fallback) | Via Worker |
| Enrichment | adsbdb.com | Direct browser call (keyless) |
| Airspace | OpenAIP | Via Worker (key in Worker secret) |
| Weather | aviationweather.gov | Via Worker |

---

## STRIDE Threat Table

| # | Threat | Component | Applicable | Control | Status |
|---|---|---|---|---|---|
| S-01 | **Spoofing** — impersonating adsb.lol / adsb.fi API responses | API data flow via Worker | YES | HTTPS enforced on all API calls. Worker → upstream over TLS. Certificate pinning N/A for browser apps. | ✅ PASS |
| S-02 | **Spoofing** — impersonating CenterScope to users (typosquatting) | Domain | YES | HTTPS via GitHub Pages confirmed. HSTS verification deferred to §5.4. Typosquatting on third-party domains: documented as accepted risk. | ⚠️ PARTIAL |
| T-01 | **Tampering** — modifying flight data in transit | adsb.lol / adsb.fi API response | LOW | TLS 1.2+ on all endpoints enforced. HTTPS prevents MITM. | ✅ PASS |
| T-02 | **Tampering** — modifying static JS bundle | GitHub Pages delivery | LOW | GitHub Pages delivers over HTTPS. No external CDN scripts — all deps bundled via Vite. SRI N/A. | ✅ PASS |
| R-01 | **Repudiation** — no audit trail of API calls | OpenAIP, general | LOW | sessionStorage caches exist as a performance side-effect, not audit logs. PostHog captures user events. Accepted structural limitation of serverless architecture. | ⚠️ PARTIAL |
| I-01 | **Information Disclosure** — API keys in bundle | Client JS bundle | HIGH | VITE_OPENAIP_KEY not used in src/ — key lives only in Cloudflare Worker secret. PostHog key is write-only analytics (accepted). Bundle confirmed clean via code review. | ✅ PASS |
| I-02 | **Information Disclosure** — .env committed to git | GitHub repo | HIGH | git ls-files confirms .env untracked. git log confirms never committed on any branch. | ✅ PASS |
| I-03 | **Information Disclosure** — PII in PostHog events | Analytics | LOW | persistence: 'memory', person_profiles: 'anonymous' confirmed in main.jsx. No cookies, no PII. | ✅ PASS |
| D-01 | **Denial of Service** — adsb.lol quota exhaustion | adsb.lol polling via Worker | MEDIUM | 12s poll interval ✅. 30s backoff on 429 ✅. Visibility-based pause ❌ not yet implemented — open item. | ⚠️ PARTIAL |
| D-02 | **Denial of Service** — adsbdb.com enrichment overuse | adsbdb.com (direct, keyless) | LOW | Keyless API — no personal quota at risk. Results cached in sessionStorage by callsign. On-demand only (not polling). | ✅ PASS |
| E-01 | **Elevation of Privilege** | All | N/A | No auth system, no user roles or privilege levels exist. Structural N/A. | N/A |

---

## Summary

| Result | Count |
|---|---|
| ✅ PASS | 7 |
| ⚠️ PARTIAL | 3 |
| ❌ FAIL | 0 |
| N/A | 1 |

**No HIGH-severity items outstanding.**

---

## Accepted Risks

| Risk | Rationale | Review Date |
|---|---|---|
| S-02 — Typosquatting on third-party domains | No practical mitigation available. HTTPS + HSTS is the only control. | v2.0 |
| R-01 — No server-side audit trail | Serverless architecture. PostHog provides best-effort event tracking. Full logging requires a backend. | v2.0 |
| D-01 — Visibility-based pause not implemented | Existing 12s interval and 30s backoff provide partial protection. Visibility pause is a follow-up item. | v1.4 |

---

## Open Items

| ID | Item | Severity | Target |
|---|---|---|---|
| D-01 | Implement visibility-based polling pause in useAircraftPolling.js | MEDIUM | v1.4 |
| F-INFO-01 | Remove stale VITE_OPENAIP_KEY comment from openaip.js and CLAUDE.md | INFORMATIONAL | v1.4 |

---

*Threat model generated from SECURITY-CHECKLIST.md v1.0 — Section 1*
*Next review: v1.4 release*
