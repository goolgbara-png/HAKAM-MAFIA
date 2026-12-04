# HAKAM MAFIA — Multi-device rooms

## What this adds
- Cloudflare Worker API with Durable Objects for room coordination.
- Five-character room codes, host/player bearer tokens, lobby presence and reconnection.
- Server-side validation of host-only actions, seat/role count, role IDs and vote targets.
- Private role delivery: a player's role is sent only to that player's authenticated WebSocket; public room snapshots never contain role assignments.
- Live phase/announcement updates and remote votes.
- The existing local single-device game remains the default and does not require a server.

## Important deployment requirement
GitHub Pages cannot run the room server. Deploy `worker/index.js` to Cloudflare Workers with Durable Objects, set `APP_ORIGIN` to the exact site origin, and bind the Durable Object as in `wrangler.toml`. Then enter the Worker HTTPS URL from **الغرف متعددة الأجهزة → إعداد الخادم**.

This repository change does not publish a Cloudflare Worker or create Cloudflare credentials. Until deployment is complete, the room UI will correctly report that a Worker URL is required; local play remains available.

## Security notes
- Do not put the host token in a QR code or share it with players.
- Player tokens are stored locally to allow reconnection. Anyone with access to that browser profile may reconnect as that seat.
- Room codes are not authentication; the per-device token is.
- Roles are deliberately excluded from public room state and roster responses.
- The host remains the game judge. The remote room layer synchronizes private role delivery, phase/announcement, player presence and votes; it does not replace the established local rules engine.
- Rooms expire after four hours. Never use a room for sensitive personal information.
