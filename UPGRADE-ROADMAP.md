# HAKAM MAFIA — Product upgrade roadmap

This roadmap preserves the current burgundy / black / gold identity and existing game rules.

## Track A — Reliability and judge workflow
- [x] Validate backup structure and known role identifiers before import.
- [x] Roll back local records if a restore write fails.
- [x] Add a session-end print report suitable for browser “Save as PDF”.
- [x] Add regression coverage for backup validation and print reporting.
- [ ] Expand regression tests for every role interaction and interrupted-session recovery.
- [ ] Add a guided judge training / demo flow.
- [ ] Add exportable session history and tournament summaries.

## Track B — PWA and distribution
- [x] Version the Service Worker shell cache with the app release.
- [x] Add social title / description metadata.
- [ ] Add 192×192, 512×512 and maskable PNG icons.
- [ ] Add a 1200×630 Open Graph image.
- [ ] Bundle the production Arabic fonts locally and verify offline rendering.
- [ ] Add a release smoke test on Android Chrome and desktop Chromium.

## Track C — Multiplayer architecture
The current app stores all match state in localStorage. A real multi-device room therefore needs a server-authoritative state model; simply broadcasting localStorage would expose secret roles and allow conflicting writes.

Proposed implementation:
1. Cloudflare Worker API with Durable Objects as the single authoritative room coordinator.
2. Room creation with a high-entropy join code and QR link.
3. Separate judge and player capabilities; never send the full role map to player clients.
4. Deliver each player's private role only to that player's authenticated session.
5. Submit night actions and votes through validated server commands with phase / alive-player checks.
6. Persist only the minimum room state, expire abandoned rooms, and rate-limit joins and actions.
7. Add reconnect, host recovery, audit log, and two-browser / multi-device Playwright tests.

Deployment prerequisites: a Cloudflare account with Workers and Durable Objects enabled, a chosen production hostname, and configured deployment secrets. Until those are connected, the multiplayer service must remain un-deployed and the existing local mode remains the default.

## Track D — Experience and maintainability
- [ ] Add a consistent language layer for Arabic, English and French.
- [ ] Add licensed / original recorded voice prompts with Web Speech fallback.
- [ ] Migrate rendering incrementally into small UI components without changing game rules.
- [ ] Add keyboard, screen-reader and reduced-motion audits.
- [ ] Add performance budgets and production monitoring.

## Release rule
Do not merge or deploy a release until static checks and browser tests pass, a reviewer has inspected the diff, and the multiplayer security model has been tested independently.
