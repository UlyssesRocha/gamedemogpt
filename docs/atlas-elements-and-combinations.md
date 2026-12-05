# The Living Atlas — Elements and Combination System

**Status:** Approved direction / initial content design. Recipe details and balance are provisional.  
**Last documented:** 2026-12-05  
**Purpose:** Durable design reference for the first part of the game's mechanics and theme.

## 1. Game identity and agreed framework

- **Working theme:** The Living Atlas — an enchanted, handmade atlas-world of parchment, origami, ink and papercraft.
- **Visual language:** Original low-poly 3D miniature-diorama artwork, with warm paper, embossed marks, brass, wax and fluid ink creatures. Inspired by the *presentation approach* of Isle of Arrows, not its assets.
- **Camera:** Orthographic/three-quarter perspective, rotating **horizontally** around the board in 90-degree increments. Fixed downward angle; map/grid coordinates never rotate in game logic.
- **Map:** 17 × 17 logical cells per player (289 tiles), with a START, five fixed checkpoints visited **in order**, and an EXIT.
- **Core challenge:** Build a winding maze using occupied cells (combat towers and inert paper barriers), keeping the entire ordered path traversable. Monsters use shortest-path routing between checkpoints.
- **Match destination:** Four players, each on a fully independent map within one future shared match. First player to end building starts the next wave simultaneously for everyone. No sending monsters and no shared build area.
- **Near-term implementation:** Playable **single-player browser version**, visually framed as a four-player match with **three static mock opponent panels**, no opponent AI and no live multiplayer yet.
- **Frontend target:** HTML/CSS/TypeScript with Three.js for 3D rendering; future authoritative multiplayer architecture can add Node.js/Colyseus.
- **Visual goal:** Maintain maze-grid legibility, accessible placement controls, path previews, and clear silhouettes on mobile landscape as well as desktop.

## 2. The guiding design shift: raw elements become crafted constructs

Do **not** roll complete animal/tower designs like Crane or Fox as the basic random drops. Roll **simple atlas materials/objects**, each of which is already a modest functional defensive tower. Different materials combine into recognizable intermediate objects, which can in turn combine into advanced signature constructs.

Progression:
1. **Basic Atlas Elements** (randomly generated raw elements).
2. **Refinement / craftsmanship** (higher-grade versions of the same element).
3. **Crafted Constructs** (recipes combining distinct elements).
4. **Advanced and legendary constructs** (recipes using crafted constructs and other prerequisites).

Combinations must feel thematically motivated: paper folds into structures; ink writes/marks; ember illuminates/burns; wax seals/binds; compass guides/tracks; thread connects; glass focuses; feather moves swiftly.

## 3. Eight Basic Atlas Elements

| Element | World identity and silhouette | Initial combat identity |
| --- | --- | --- |
| **Paper** | Folded parchment sheet; ivory | Fast paper darts / piercing / physical structure |
| **Ink** | Ink bottle or swirling droplet; indigo | Damage over time, marked enemies, splash |
| **Ember** | Tiny wick/flame; amber | Heat, direct damage, burning pulses |
| **Wax** | Red wax stick or puddle; burgundy | Binding, slowing, enemy vulnerability |
| **Compass** | Brass needle/rose; bronze | Guided/chain targeting and range |
| **Thread** | Thread spool; sage green | Ally links, support aura, synergy |
| **Glass** | Clear prism/lens; cyan | Focused shots, critical hits, detection |
| **Feather** | Animated plume; lavender | Fast attacks, wind, anti-air |

Design rules:
- All eight basics should do **something useful in combat** when kept, rather than requiring a recipe to attack.
- Every placed basic element occupies **one grid tile** and blocks monster movement.
- Each has a distinct silhouette and readable visual color, not only a different label.
- Generic maze barriers are **Folded Paper Barriers** (inert, occupy one grid tile).

## 4. Six craftsmanship grades

Each basic element has six grades:

| Grade | Name | Obtained via |
| --- | --- | --- |
| I | Rough | Random discovery |
| II | Refined | Random discovery |
| III | Inscribed | Random discovery |
| IV | Illuminated | Random discovery |
| V | Masterwork | Random discovery |
| VI | Mythic | **Combine/refine only** (not random) |

**Catalogue:** 8 element families × 6 grades = **48 base-element variants**.

Craftsmanship changes combat statistics and gradually enriches the model's fold complexity, engraving, light effects and ornamentation. Exact grade probabilities, stat curves and number of duplicate ingredients per upgrade remain to be balanced.

## 5. Proposed 47 crafted towers

**Target:** 13 three-stage crafting families (39) plus 8 legendary constructs = **47 crafted entries**, with a total target of **95 combat variants** when combined with the 48 base-grade variants. This is a scope/volume target inspired by expanded Gem TD adaptations, **not** a claim that each variant needs a unique model.

| Family | Stage 1 | Stage 2 | Stage 3 |
| --- | --- | --- | --- |
| Scriptorium | Quill Stand | Glyph Printer | Calligraphy Cannon |
| Illumination | Paper Lantern | Beacon Tower | Dawn Archive |
| Sealcraft | Seal Press | Bastion Crest | Royal Bulwark |
| Origami | Crane Fold | Whisper Crane | Thousand-Wing Guardian |
| Cartography | Map Marker | Survey Engine | Grand Atlas Engine |
| Binding | Binding Spool | Stitch Net | Living Tapestry |
| Prismcraft | Light Lens | Prism Lantern | Sevenfold Prism |
| Tracking | Tracing Needle | Wayfinder Quill | Constellation Array |
| Redaction | Black Seal | Binding Sigil | Redaction Press |
| Firewriting | Cinder Script | Burning Manuscript | Inferno Palimpsest |
| Windfolding | Wind Kite | Gale Fan | Paper Tempest |
| Reflection | Ink Mirror | Reflection Plate | Nightglass Observatory |
| Resonance | String Prism | Resonance Bell | Crystal Loom |

Eight **provisional** legendary constructs:
1. Eternal Codex — Scriptorium + Illumination
2. Folded Citadel — Sealcraft + Binding
3. Skybound Scribe — Origami + Tracking
4. Meridian Engine — Cartography + Tracking
5. Solar Palimpsest — Firewriting + Prismcraft
6. Erasure Engine — Redaction + Reflection
7. Storm Loom — Windfolding + Resonance
8. Keeper's Atlas — multiple advanced support constructs

**Important:** These are initial names/roles and catalogue slots, NOT yet a validated complete recipe dependency graph. Exact ingredient grades, placement constraints, numerical stats, recipe availability and endgame crafting balance need dedicated design and playtesting.

### Example crafting progression (illustrative)

- Paper II + Feather II → **Crane Fold**
- Crane Fold + Compass III → **Whisper Crane**
- Whisper Crane + Feather IV + Ink III → **Thousand-Wing Guardian**

This shows the intended transformation from basic ingredients into recognizable paper-world devices. It is not yet a locked recipe balance sheet.

## 6. Build/combat loop (planned, with pending decisions)

Candidate Gem TD–style sequence:
1. Place **five** randomly generated basic elements on available cells.
2. Retain a chosen element or perform an eligible combination; unselected placements become inert Folded Paper Barriers.
3. Allow eligible upgrades and crafting from the player's accumulated constructs.
4. **Seal the Page** to finish building and start the next monster wave.
5. Defend against ink creatures traversing START → checkpoint 1 → 2 → 3 → 4 → 5 → EXIT.

In the future four-player Race mode, the **first** player to Seal the Page closes building for all players and starts the shared wave. Each map fights its own monsters.

Pending gameplay decisions:
- Whether and when combinations can replace the one-element retention choice.
- Exact random drop distribution, initial economy, grade odds and wave difficulty.
- Whether combining consumes 2/3/4 items for a given recipe and which tile receives the result.
- Proposed maze-preserving transformation: when combining, chosen output stays on one contributing tile, and other consumed tiles become inert paper barriers (needs validation/testing).
- The system should check every placement/transformation against full checkpoint-route connectivity.
- Creature classes, tower damage types, special enemy resistances, anti-air behavior and recipe statistics.

## 7. Enemy / environment themes

Defenders = origami folds, inkwork machinery, enchanted stationery, seals and cartographic instruments.  
Enemies = ink droplets, blot beasts, living brushstrokes, stain serpents, redaction spirits; eventual large boss forms such as The Great Blot.

Five waypoints are **Chapter Seals**, embossed into the parchment board. Maze walls appear as folded paper partitions, bound volumes, wax-fixed panels or other visually simple single-tile obstacles. They remain clear and unobstructed when the camera orbits.

Optional user-facing language:
- Build finish: **Seal the Page**
- Wave: **Chapter** (or keep Wave where clarity matters)
- Combination catalogue: **Atlas Codex**
- Health: **Page Integrity**

## 8. Visual design guardrails

- The board must read as a **17×17 tactical grid**, not a decorative illustration with arbitrary unbuildable scenery.
- The same simple material can evolve through crafted tiers, producing visible changes in form and function.
- Make the build phase easily readable: material identities, craftable combinations, retained vs discarded placements, valid paths, checkpoint order.
- Preserve clean light-colored parchment as the field against dark ink creatures. Keep combat effects short and limited so they do not obscure maze corridors.
- Horizontal camera orbit in 90-degree steps (not spinning the board like a 2D image).
- Aim for original papercraft assets rather than copying Gem TD or Isle of Arrows art.

## 9. Implementation stages

**Prototype A:** One active player, 17×17 board, five checkpoints, pathfinding, paper barriers, random basic materials, basic attacks, wave start and three static opponent panels.

**Prototype B:** All eight base types, craftsmanship progression, a few verified recipes, Atlas Codex, sprite/model upgrades, and path preview.

**Prototype C:** Expand toward 47 constructed entries, balance gameplay, mobile controls, performance, then add Colyseus multiplayer.

### Record of what is settled vs provisional

**Settled direction:** Atlas theme; raw elements instead of pre-made animals; eight basic element identities; 17×17; five ordered checkpoints; player-built mazes; four independent players in eventual Race; web solo prototype first; diorama camera with horizontal 90° orbit.

**Provisional design:** Six grade labels, 13 special families, legendary names, the exact crafting recipes and balancing. All are editable as we refine the game.

---

This document is the project's durable design-memory reference stored in GitHub. It is **not** a ChatGPT account Memory entry.

## Mobile interface — approved direction (landscape-only)

- Phone-first, **landscape orientation only**; the 3D board fills the entire viewport, with no permanent sidebars or separate board panel. Portrait shows a rotate-phone prompt, and combat pauses in portrait.
- Compact floating top HUD: chapter, lives, kills and four player status chips (three inert mocks).
- Bottom dock: five-element hand during building, contextual placement/keep/bind/seal controls and recipe/path shortcuts. The hand and crafting controls collapse during combat.
- Pan by dragging one finger; pinch to zoom; use dedicated 90° horizontal orbit controls and a fit-board reset. No free tilt or roll.
- Tap an empty cell to show an element ghost and revised route. Tap the same valid cell again or press Place element to commit; invalid tiles cannot be confirmed. Drags and multitouch gestures must never place elements.
- Atlas Codex and menu are temporary overlays. Original procedural 3D assets remain placeholders; no finished art or combat-rule rebalancing is included in this layout update.

## Prototype v0.12 — route heatmap and full staged recipe catalogue

- Route heat is the predicted number of passages per mob through each cell on the complete ordered checkpoint path. Gold = one, orange = two, red = three, deeper red = four or more. Placement previews use the proposed route; the Heat toggle controls both fill and line. No combat damage changes are implied by the heatmap.
- The prototype now implements all 47 named crafted entries: 13 first-stage, 13 second-stage, 13 third-stage, and 8 legendary recipes. Exact ingredients, combat stats and pair-only recipe rules are provisional; the full list is in `src/logic.js` and the Atlas Codex. Only the eight basic types are rolled. Craftsmanship grades, grade requirements and recipes with three or more simultaneous ingredients remain unimplemented.
- Each family progresses from two basic materials to a crafted construct, then uses another basic material at each of stages two and three. Legendary constructs use two stage-three constructs. For example: Paper + Feather → Crane Fold; Crane Fold + Compass → Whisper Crane; Whisper Crane + Feather → Thousand-Wing Guardian. A legal temporary chain can be crafted before choosing one keeper; retained-only crafting remains separate.
- Upgrade models reuse the family's first-stage silhouette with increasingly elaborate gold ornamentation; legendary models have a shared signature design. The crafting guide displays both incoming and outgoing recipes for crafted ingredients.
