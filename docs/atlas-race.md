# Atlas Race — implementation preview

Run `npm start`, open http://localhost:8000 and select Multiplayer. For four devices, use the server's reachable LAN address or deploy the same repository to a Node-capable host with HTTPS. Create a room and share its code with exactly three other players. The existing GitHub Pages site can serve the menu and solo mode but cannot execute this server.

Implemented: four-player private rooms; hidden votes and weighted global ban; independent five-of-seven scroll drafts; same chapter roster for all living players; server-authoritative placement, binding, retention, pathfinding, combat and integrity; immediate first eligible seal; overlapping waves and endless existing wave scaling; last-standing result or simultaneous elimination draw. The server uses built-in Node HTTP JSON polling (250ms in the browser, 50ms simulation tick) without added dependencies.

Prototype decisions: players receive the next hand immediately after a global launch, may build during combat off all active routes, and must clear all of their own waves and retain a defender before triggering the next. If another player launches first, unplaced draws are forfeited and a deterministic keeper is retained if possible. Drafts wait for all four players; no automatic timeout yet. The session token is stored in the tab for reconnecting. Rooms expire after 30 minutes without requests. No persistent accounts or room matchmaking.

The multiplayer screen is a functional top-down canvas prototype with rotated maps and a central ink pool, not the final shared Three.js tabletop. Existing solo visuals are unchanged. Next: integrate the 3D scene and recipe inspector, improve polling/transport and connection recovery, add draft timers and deployment configuration, and test multiplayer balance on real devices.

Tests: `npm test`.
