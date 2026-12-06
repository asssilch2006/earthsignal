# EarthSignal — Privacy & Telemetry Policy

EarthSignal is designed as a public, read-only scientific exploration interface with a strict zero-tracking default:

- **No login or user accounts:** Users can explore all views and export reports without signing in.
- **No cookies:** EarthSignal sets no authentication, session, or advertising cookies.
- **No third-party analytics:** No analytics scripts, session recorders, or telemetry beacons are loaded by default.
- **Browser storage scope:** Only non-personal UI preferences (such as the developer mock scenario selector in local development) use browser storage.

## Adding Analytics (Post-MVP Only)

If privacy-preserving analytics are introduced after MVP, update this document before deployment to record:

1. The analytics provider and hosting region.
2. Exact events or aggregate metrics collected (no personally identifiable information or IP retention).
3. Required `Content-Security-Policy` (`connect-src` / `script-src`) updates in `vercel.json` and `public/_headers`.
4. User opt-out mechanism and data retention window.
