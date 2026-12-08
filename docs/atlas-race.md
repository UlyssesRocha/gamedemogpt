# Atlas Race — implementation preview

Run `npm start`, open http://localhost:8000 and select Multiplayer. For four devices, use the server's reachable LAN address or deploy the same repository to a Node-capable host with HTTPS. Create a room and share its code with exactly three other players. The existing GitHub Pages site can serve the menu and solo mode but cannot execute this server.

Implemented: four-player private rooms; hidden votes and weighted global ban; independent five-of-seven scroll drafts; same chapter roster for all living players; server-authoritative placement, binding, retention, pathfinding, combat and integrity; immediate first eligible seal; overlapping waves and endless existing wave scaling; last-standing result or simultaneous elimination draw. The server uses built-in Node HTTP JSON polling (250ms in the browser, 50ms simulation tick) without added dependencies.

Prototype decisions: players receive the next hand immediately after a global launch, may build during combat off all active routes, and must clear all of their own waves and retain a defender before triggering the next. If another player launches first, unplaced draws are forfeited and a deterministic keeper is retained if possible. Drafts lock when all players finish or when the 20-second ban / 45-second draft timeout expires. The session token is stored in the tab for reconnecting. Rooms expire after 30 minutes without requests. No persistent accounts or room matchmaking.

The multiplayer screen uses the shared Three.js tabletop described below, with a top-down canvas fallback. Existing solo visuals are unchanged. Next: integrate the 3D scene and recipe inspector, improve polling/transport and connection recovery, add draft timers and deployment configuration, and test multiplayer balance on real devices.

Tests: `npm test`.

## Shared 3D table

Race embeds four copies of the existing Atlas renderer in one Three.js scene with a single WebGL renderer, one camera and the original desk art. The local book has canonical orientation; all start plazas face the central animated ink nexus. Use All Atlases or player buttons to change camera focus; pan and zoom with the usual controls. If WebGL or the Three.js CDN is unavailable, the 2D live view remains available. Draft timers are 20/45 seconds and missing selections are randomized by the server. Recipes show exact grades and owned ingredients from the selected loadout. The game uses HTTP snapshot polling; animations and network interpolation need real-device profiling.

Deployment: build the included Dockerfile and run the container with port 8000 exposed. The browser and API are served by the same Node process. Use an HTTPS reverse proxy or a container host that provides HTTPS for internet play. No live cloud instance has been provisioned.
