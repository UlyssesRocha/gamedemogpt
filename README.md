# Mazequill — The Living Atlas

**Playable single-player browser prototype** (working title; brand/domain not yet cleared).

The game combines Gem TD–style maze construction with a miniature parchment-and-origami world. The actual gameplay is **solo** in this version, while three static opponent panels preview the future four-player Race layout. **There is no opponent AI or multiplayer server yet.**

## Play locally on Windows

1. Install [Node.js LTS](https://nodejs.org/).
2. Open this repository in VS Code or a terminal.
3. Run `npm start` (no `npm install` required for this version).
4. Open **http://localhost:8000** in Chrome, Edge or another modern browser.

The browser needs internet access to load the pinned Three.js module from jsDelivr. No build tools, database or online account is required to play locally.

To run the logic tests: `npm test`.

## Play the hosted mobile demo

[Open Mazequill](https://ulyssesrocha.github.io/gamedemogpt/). The updated interface is **landscape-only**. Turn your phone sideways to reveal the full-screen 3D board. Use the game menu's Fullscreen control where your browser supports it. GitHub Pages must complete deployment of the current main branch before the update is visible.

## How to play

1. **Place 5** randomly drawn Atlas elements on empty cells of the 17×17 board. Tap an empty cell to preview the next random element; use **Draw** to inspect or cycle through unused draws individually. Tap the same cell again or press **Place element** to confirm. An invalid placement that blocks the monster path is rejected.
2. **Keep 1** by selecting any of the five new elements on the board, then choosing **Keep selected**.
3. The **other 4** are converted to inert folded-paper maze barriers.
4. Across subsequent rounds, keep different basic elements. Select two existing defenders and **Bind** them if the Atlas Codex has a valid recipe. One tile becomes the crafted tower; the second remains blocked by a paper barrier.
5. Choose **Seal the Page** to trigger a monster wave. Ink creatures must travel **Start → seals 1, 2, 3, 4, 5 → Exit**. Towers attack automatically. Keep your Scroll Integrity (your remaining life) above zero.

Controls:
- **Tap/click:** Preview an element on an empty cell, or select a defender. Tap the same valid preview again (or press Place element) to commit.
- **Q/E** or top rotation buttons: Rotate the **camera horizontally** in 90° steps, leaving the map and towers stationary.
- **Mouse wheel or pinch:** Zoom.
- **One-finger drag or mouse drag:** Pan. Pinching/two-finger gestures do not place elements.
- **R:** Reset the camera.
- **P:** Toggle monster path preview.
- **Enter:** Start the wave, when building is finished.

## Current prototype scope

- 17×17 playable grid, **five ordered checkpoints**, start and exit.
- Four-directional shortest-path routing with validation for every placement.
- **Eight starter elements**: Paper, Ink, Ember, Wax, Compass, Thread, Glass, Feather.
- Place five per wave, retain one, convert four to walls.
- **Ten initial two-element crafted recipes** in the Atlas Codex.
- Local waves, basic target selection, simple damage/status effects, lives, kills and automatic progression.
- Original **procedural geometric models** in Three.js (temporary art), parchment-inspired UI, 90° horizontal orbiting orthographic camera.
- **Three mock opponent panels**, purely visual, no opponent simulation.
- Landscape-only board-first layout, floating HUD and hand, on-demand recipe/menu overlays, touch pan and pinch zoom, and a collapsed hand during combat. Portrait displays a rotate-phone prompt; combat pauses in portrait.

## What is NOT implemented yet

- Real online multiplayer, player accounts, synchronized Race behavior or server authority.
- The full 6-grade element-quality system or the planned 47 crafted towers.
- Dedicated asset pipeline, finished illustrations/models, sound, advanced enemy diversity, persistent progression, gameplay economy or recipe balance.
- Production-ready UI / performance tuning or browser-device testing.

## Next iteration priorities

1. Test and refine maze layout and checkpoint coordinates, path visibility and tower range.
2. Improve moment-to-moment placement and keeping/combination interactions.
3. Introduce craftsmanship grades, first advanced recipes, enemy varieties and better balance.
4. Replace placeholder procedural meshes with authored assets after the art direction is settled.
5. Add Colyseus-based four-player Race multiplayer after the solo mechanics are proven.

## GitHub Pages

This is a static-site-friendly project: `index.html`, `style.css`, and `src/` can be hosted directly from the **main branch / root** without building assets. In GitHub, open **Settings → Pages → Deploy from a branch → main / (root) → Save**. Availability of Pages hosting for a **private** repository depends on your GitHub account/organization plan and configuration. If the Pages section doesn't permit the configuration, use another static host or adjust visibility only if you're comfortable publishing the repository.

GitHub Pages does not run `server.mjs`; that Node file is only for local development. The production browser site loads the same static files.

## Game design reference

See [docs/atlas-elements-and-combinations.md](docs/atlas-elements-and-combinations.md) for the agreed 8-element foundation and proposed 95-variant expansion target. Prototype recipes are provisional and intentionally simpler than the long-term design.

Copyright: This implementation is an original prototype; it does not include copied art or code from Gem TD or Isle of Arrows.

## Prototype v0.4 — contextual inspector and demolition

- During all building phases, select a defender or barrier from an older chapter and choose **Destroy**. Confirm to remove it permanently, without refund, and reopen its cell. Current-round tiles and checkpoint cells are protected. Demolition is disabled during waves.
- The bottom-center inspector now shows only the selected element/tower/barrier, or the current building-phase instructions when nothing is selected.
- The five random draws are still generated each round. Tap an empty tile to preview the next unused draw; **Draw** reveals/cycles through unused materials one at a time. Keep a new defender by tapping it on the board.
- In combat the inspector reports the number of defenders and barriers, wave progress, active enemies and live HP/speed of a mob. It follows the leading mob by default; tap a mob to inspect it instead.

## Prototype v0.6 — animated camera rotation

- The existing 90° buttons and Q/E shortcuts orbit smoothly around the current camera focus over 380 ms, preserving zoom and elevation. The board and all gameplay coordinates remain stationary.
- Repeated presses queue up to four additional net quarter-turns. Map tapping, panning and zooming are temporarily disabled during a turn; combat continues. Fit Board cancels the animation and restores the default view.
- The animation respects the system's reduced-motion preference.

## Prototype v0.7 — binding indicators

- Eligible new placements or retained defenders display a floating, pulsing gold double-diamond rune in their respective binding phases. Tap the rune or defender to select it. All eligible partners are marked, regardless of camera angle.
- Indicators disappear immediately when binding is unavailable, including combat, demolition of the only partner, and consumption of ingredients. The inspector labels eligible defenders Bindable. Reduced-motion preferences disable pulsing while preserving the rune.

## Prototype v0.8 — temporary placement upgrades

- Place all five new elements, then compatible temporary pairs receive the animated binding rune. Select two and press **Bind** before choosing a keeper.
- The first selected cell holds the crafted temporary result; the consumed second cell becomes a paper barrier. The result is selected automatically and can be kept or passed over for another remaining new element.
- You still retain exactly one new defender per chapter, with four new barriers. Two disjoint pairs may be bound before keeping one result; all non-kept results become barriers.
- Temporary binding cannot use older defenders. The existing retained-only binding phase remains separate after keeping. The crafting guide highlights the ingredients eligible in the current phase.

## Prototype v0.9–0.11 — focused binding and visual refinement

- Binding runes follow the selected defender and its legal partners. Selecting a single eligible piece reveals a prominent **Bind** button. Choose a partner from the dialog, or select both pieces on the board and press **Bind now**. Each choice is validated against the current binding pool.
- The tower art is now generated by `src/tower-art.js`: eight distinct base artifacts (folded book, inkwell, ember brazier, wax stamp, compass, thread spool, crystal and quill) and ten recipe-specific crafted variants. Brass-bound parchment pedestals, faceted materials and gold detailing unify the visual style. No external art assets or changes to tower stats.
- The contextual inspector uses the selected material's colour. The new models remain in the same one-tile footprint and use raised animated binding markers.

## Prototype v0.12 — route heatmap and full staged recipe catalogue

- Route heat is the predicted number of passages per mob through each cell on the complete ordered checkpoint path. Gold = one, orange = two, red = three, deeper red = four or more. Placement previews use the proposed route; the Heat toggle controls both fill and line. No combat damage changes are implied by the heatmap.
- The prototype now implements all 47 named crafted entries: 13 first-stage, 13 second-stage, 13 third-stage, and 8 legendary recipes. Exact ingredients, combat stats and pair-only recipe rules are provisional; the full list is in `src/logic.js` and the Atlas Codex. Only the eight basic types are rolled. Craftsmanship grades, grade requirements and recipes with three or more simultaneous ingredients remain unimplemented.
- Each family progresses from two basic materials to a crafted construct, then uses another basic material at each of stages two and three. Legendary constructs use two stage-three constructs. For example: Paper + Feather → Crane Fold; Crane Fold + Compass → Whisper Crane; Whisper Crane + Feather → Thousand-Wing Guardian. A legal temporary chain can be crafted before choosing one keeper; retained-only crafting remains separate.
- Upgrade models reuse the family's first-stage silhouette with increasingly elaborate gold ornamentation; legendary models have a shared signature design. The crafting guide displays both incoming and outgoing recipes for crafted ingredients.

## Prototype v0.13 — animated combat art

- Eight basic materials have distinct idle movements and projectile styles; crafted families inherit their visual identity, with larger effects on higher stages. Light Lens and Ink Mirror families use beams. Chain hits draw a secondary link only when the game actually damages a second mob.
- Visual shot flight, trails, impact rings and tower firing motion do not change the underlying instant-hit combat calculations. Effects persist independently of the short-lived game shot events and are capped at 96 active effects.
- Five cosmetic enemy variants rotate in spawn order across waves: Ink Blot, Blot Crawler, Ink Wisp, Paper Scarab and Stain Serpent. All share the current wave's HP, speed and gameplay rules. Their names appear in the combat inspector.
- Reduced-motion preferences suppress decorative idle loops and shorten the visual projectile motion.

## Prototype v0.14 — selection, icons and automatic combat

- Selected towers and valid placement previews display outlined grid cells whose centers fall inside the actual attack radius. The radius boundary is shown separately; path heat remains visible. During combat tap a tower to inspect its range, or a mob/empty cell to resume wave information.
- Shared SVG icons and family colours identify all 55 tower types, with stage markings and distinct legendary motifs. Recipe choosers and codex use visual equations.
- Confirming Keep begins combat immediately. Retained-only binding is now available in the placement phase; after the fifth placement, only temporary pieces may bind. No extra Seal action.
- Matching recipe letters and colours identify legal binding groups; magenta stars identify pieces with multiple legal partners. Selecting two compatible pieces narrows the indication to that pair.

## Prototype v0.15 — living chapter seals

The five numbered waypoints are low-profile brass-and-wax seals with distinct muted colours, legible Roman numerals, engraved ring details, and a brief ripple when first reached. Start and exit use S/E emblems. During building all seals remain dormant. During combat the next unreached objective (based on the furthest living mob progress recorded during the wave) pulses; reached seals retain a softer glow, even if the leading mob dies. The exit becomes the next objective after seal V. All reset for the next wave. Reduced motion removes the pulse, rotation and ripple while retaining brightness differences. No routing, targeting or enemy balance changes.

## Prototype v0.16 — stronger mobs

Wave health now starts at 16 and rises by a quadratic curve (16 + 5n + floor(0.8n²), n = wave - 1). Wave size starts at five, grows gradually to a 35-mob cap, and spawn intervals fall from 0.60 to 0.42 seconds. Movement starts at 5 tiles/s and caps at 6.8. Tower stats, lives and the five cosmetic creature variants remain unchanged. These are provisional difficulty values, not a fully playtested progression balance.

## Prototype v0.17 — chapter-scaled rarity and enemy categories

The five existing mob silhouettes now represent real categories: Easy Ink Blot (1× base HP, 0.90× speed), Standard Crawler (1.15× HP, 1× speed), Swift Wisp (0.90× HP, 1.22× speed), Heavy Scarab (1.65× HP, 0.78× speed), Elite Serpent (2.10× HP, 1.05× speed). Weighted independent spawn draws shift from 70/25/5/0/0 percent in chapter 1 to 5/10/20/35/30 percent in chapter 30. The v0.16 base scaling remains intact.

Material tiers: Common (Paper, Ink, Wax), Refined (Ember, Thread, Feather), Rare (Compass, Glass), Relic (Stage 1 constructs), Exalted (Stage 2 constructs). Independent tier rolls interpolate between chapter milestones; within-tier outcomes are uniform. Relics become possible in chapter 6 and Exalted in chapter 15. Stage 3 and Legendary towers always require binding. All basic types remain available. Pre-crafted finds occupy one draw/placement, use the same binding rules and one-keeper limit, and are not awarded on enemy kills. The Codex shows the current chapter's odds and actual enemy HP/speed. Odds are provisional; six planned craftsmanship grades remain unimplemented.


## Prototype v0.18 — floating atlas and patchwork barriers

- The battlefield is now a continuous, original illustrated parchment map over a floating open book. Decorative rivers, trees, mountains and repairs do not affect placement or movement. The 17×17 grid, coordinates, five seals, route heatmap and all rules are unchanged. The grid fades during combat.
- Cardinally adjacent walls connect automatically as low layered paper barricades, with twelve deterministic scrap variants and pasted joints. Demolition recalculates neighbouring connections. Diagonal walls remain separate.
- Added pure wall-connectivity tests for all sixteen shapes, demolition and stable paper variants. No external artwork or additional dependencies required. This is the first procedural art pass; final illustrated assets and device visual validation remain follow-up work.


## Prototype v0.19 — portal landmarks and clearer maze geometry

- Entry is a violet ink portal and exit is a gold portal, both labelled and readable in all camera orientations. Numbered seal progression stays unchanged.
- Diagonally touching isolated wall pairs meet at a grid vertex and share a small decorative pasted strap. Four-directional mob routing and cell occupancy are unchanged.
- World-space ink grid strips and subtle alternating tile tint improve mobile placement readability. Grid contrast remains visible in combat; picking now intersects the actual map surface.


## Prototype v0.20 — crossing checkpoint layout

- Start is in the upper-left, seals I and II sit on the left and right of the middle row, III is upper-right, IV is upper-middle, V is lower-middle, and Exit is lower-right in unrotated map coordinates. The central crossing is traversed twice on the empty board, encouraging reusable kill zones. The initial route has 48 movement steps (previously 64).
- Portal arrows and arches face the first/last movement direction of the actual route. The 17×17 board starts empty; no fixed barriers, new protected areas or enemy stat changes were introduced. Players still determine the maze through placement.


## Prototype v0.21 — corner entry and exit

- Entry and Exit occupy the exact opposite corners, (1,1) and (17,17) in one-based map coordinates. All five intermediate checkpoints remain unchanged. The empty route now has 56 movement steps and still crosses the central cell twice. Both corners are protected, and placements that close their last access tile are rejected.


## Prototype v0.22 — animated 2×2 corner portals

- Entry and Exit reserve four cells each at the opposite corners, with tinted plaza floors, enlarged animated gateways and orbiting motes. Their exact logical start and finish remain (1,1) and (17,17); only the first and last route legs use their respective plazas. No building or demolition inside the plazas. Five numbered seals remain in place, leaving 276 buildable cells at the start. Reduced-motion mode disables portal mote motion.


## Prototype v0.23 — area-based portal routing

- The entire 2×2 entrance and exit plazas are protected and walkable. The first and last route legs choose the shortest legal path across all four possible portal cells; closing the last accessible perimeter connection is rejected. The gateways move to the selected route endpoints, while the plazas stay fixed. The heatmap and actual creature movement use the same route. Intermediate seals, board dimensions and combat stats are unchanged. The empty route now has 52 movement steps.


## Prototype v0.24 — continuous tower and wall foundations

- Walls connect to adjacent retained towers and temporary placed elements, including diagonal corner joins. Connected towers have low laminated parchment foundations, and mixed-height corner straps slope between walls and foundations. Adjacent towers also connect. Isolated towers retain their original pedestal. Connections update automatically when building, binding, keeping or demolishing. The logical maze and tower statistics are unchanged.


## Prototype v0.25 — ten discrete route heat levels

- Route heat uses a fixed, distinct colour for every pass count from 1 through 9 and a final 10+ colour. The HUD legend and board share the same palette; preview and live routes use identical count mapping. The Heat toggle still controls both. With the current six shortest-path legs, a cell can be visited at most six times per mob; higher colours are reserved for future routes. No gameplay changes.


## Prototype v0.26 — living route ink and unobtrusive portals

- The heatmap is now a continuous, grain-textured brush mark with feathered edges, retaining all ten pass-count colours. Placement previews add a fine dashed teal guide. Numbered seals are always walkable but cannot be built on; required visits still occur in sequence, and early crossings do not advance a later seal. Portal labels are shown only during Chapter 1; all other portal art and animation remain. No changes to damage or enemy stats.


## Prototype v0.27 — boss chapters

- Every fifth chapter replaces normal enemies with Ink Sovereigns: one on chapter 5, two on chapter 10, three from chapter 15 onwards. Combined boss HP is approximately 115% of the equivalent normal wave’s weighted health budget, rounded up per boss. Bosses move at 85% of normal base speed and spawn 1.8 seconds apart. They retain normal vulnerability to all effects and deal 2–12 points of Scroll Integrity damage per escape depending on remaining health. Non-boss scaling, draw odds and building rules are unchanged. The HUD and Codex identify boss chapters before combat; bosses have crowned ink models and larger gold health bars. Balance values are provisional.


## Prototype v0.28 — live atlas minimap

- A fixed north-up 17×17 minimap shows the current heat route (including valid placement previews), walls, tower family colours, temporary pieces, numbered seals, portal areas and live enemy dots. Bosses use larger gold dots. It starts visible and can be toggled independently of the main heat overlay using the bottom-left Map button. It is read-only, stays fixed when the 3D camera rotates, and renders at approximately 12 updates per second with cached static terrain. No gameplay changes.


## Prototype v0.29 — mob status foundation

- Independent timed statuses: slow (45% for 1.7s), corrosion (5.5 DPS for 2.6s), burn (5.5 DPS for 1.5s), freeze (0.8s immobilisation) and stun (0.55s immobilisation). Same effect refreshes; burn and corrosion stack. Glass and the Ink Mirror family freeze; Seal Press family and Folded Citadel stun as well as slow. Hard control shares a 1.5s recovery window after expiry. Bosses receive half slow/freeze/stun durations and 25% slowdown, with full damage-over-time vulnerability. Mobs show colour-coded physical effects, and inspector shows active status timers and actual movement speed. Tower details list statuses. Existing base damage, ranges, wave counts and routing remain unchanged. Flying, underground travel, invisibility and other inherent mob traits are deferred.

## Prototype v0.30 — layered charcoal route ink
- Route ink now uses a single charcoal pigment with translucent brush layers, feathered edges and existing parchment grain. Each traversal deposits its own mark, so overlapping centres and shared edges become darker while singly traversed branches remain faint. The minimap uses the same cumulative opacity for its cell fills. Removed the ten-colour HUD legend and renamed the existing independent route toggle to Ink. Placement previews retain their dashed guide; route calculation, movement and construction rules are unchanged.

## Prototype v0.31 — next wave HUD
- A compact read-only panel below the top-left chapter stats lists the exact upcoming roster by enemy name, category, count and individual HP. Boss waves use a gold border. During construction it shows the wave being prepared; during combat it previews the following chapter. It hides on game over and resets with a new game.
- Enemy rosters are rolled once in advance using the existing weighted category odds, and retained when advancing chapters. The spawn sequence consumes the announced roster, without changing enemy stats, counts, spawn intervals or boss rules. Random-number consumption order changes compared with the previous spawn-time rolling system.

## Prototype v0.32 — calligraphy and ink deposits
- The route is drawn as narrower continuous calligraphic strokes with directional width variation, tangent-aligned droplets and fine dry-brush scratches. Wet deposits collect at turns and endpoints; repeated traversals still accumulate the same charcoal pigment. Details are seeded by cell and direction, so they stay stable across previews. The minimap keeps its simplified opacity scale for legibility. No changes to movement, route generation, combat or placement.


## Wave composition and population pacing
- The Next Wave HUD lists the most numerous creature first, with creature roster order breaking equal-count ties. The exact cached roster is still used for combat.
- Normal chapters start with eight mobs and increase by one per chapter, reaching the cap of sixteen at chapter 9, before the chapter 10 boss. Opening chapters 1–14 (excluding bosses) focus on a single creature family; one to three scouts introduce the following family. Chapters 16–24 retain a weighted dominant family, and chapter 26 onward uses fully mixed weighted spawns (every fifth chapter remains a boss chapter).
- Existing speed, spawn timing, creature modifiers and boss rules remain; when the previous population curve would exceed sixteen, base HP compensates for the lower count to preserve its approximate health budget. Opening roster shares and later expected shares are shown in the Codex. These values require gameplay tuning.

## Tower Atlas v1.1 — three-piece crafting

All 52 crafted tower recipes require exactly three distinct board pieces of the specified grades. Refinement remains two identical base materials into the next grade. Select ingredients in order on the board or use the binding chooser; only complete recipes can execute. The first selected tile retains the result and the other consumed tiles become paper barriers. Temporary and retained pools remain separate. The 48 base variants, 40 refinements and five-placement/one-keeper rule are unchanged. Third ingredients and resulting stats are provisional pending playtesting.

## Tower motion v2

Material-specific local animation rigs, cooldown-driven anticipation, event-driven recoil, target-facing motion, grade-scaled details, trails, impact particles, short parchment marks and binding convergence effects. All effects are visual only. Reduced-motion mode suppresses choreography and particles. Attack objects are bounded and reused. Combat stats, targeting, damage timing and binding rules are unchanged.


## Five-scroll recipe coverage rebalance

The eight-scroll catalogue retains all 52 original crafted tower identities and adds 10 four-stage hybrid families (92 crafted towers, 48 base grades, 140 combat identities). Stage I / II / III / IV totals: 26 / 26 / 22 / 18. Existing Stage I recipes are unchanged. Higher-stage recipes preserve the three-scroll dependency of their parent family instead of accumulating inaccessible fourth-to-seventh roots. Each still requires three exact-grade pieces; Stage III uses Stage II + Stage I + grade IV, and Stage IV uses Stage III + grade VI + grade V. New variants use existing family art and abilities; combat stats derive from the existing formula.

Exhaustive enumeration of all 56 five-scroll drafts: Stage I 3–7, Stage II 3–7, Stage III 2–6, Legendary 2–5; 10–23 hybrid towers total, 2–6 grade-I starter choices. Every selected scroll participates in at least one grade-I hybrid. Regression tests enforce minimums and verify every crafted tower's three required roots. This guarantees recipe access, not equal win rates; combat tuning and visual differentiation remain playtest work.

### Checking the 3D miniatures

With `npm start` running, open [the browser model checks](http://localhost:8000/tests/miniatures.html).
The page exercises a firing pose for each tower and a movement pose for each enemy tier,
checks mesh bounds and vertex data, and renders the eight starter designs with WebGL.
The normal `npm test` suite remains independent of the browser.
