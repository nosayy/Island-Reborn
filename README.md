# Island Reborn

Original mobile-first tropical island restoration game. Version 0.0.4.0 adds the mango grove, production recipes and reef puzzles, not a finished release.

## Run
No bundler or paid service required. Serve this folder via Acode, GitHub Pages or `python3 -m http.server 8080`. Open the URL in a browser. `npm test` runs the built-in Node tests (Node 20+).

## First chapter
18 fixed level definitions with seeded randomized boards, goals, moves, cascades, score, dead-board recovery, hints and free retries. First completion awards exactly one star. The island economy also awards stars for cumulative guest orders. Eight sequential restoration projects have two style choices each. The 3D scene changes after restoration. Touch swipes, taps and keyboard buttons are implemented; device playtesting remains pending. Local progress persists between reloads, not an unfinished puzzle. Three.js 0.180.0 is loaded from a pinned CDN; a 2D canvas scene is available when it fails. No full offline install yet.

## Adventure loop
Choose Preskúmať ostrov. Tap the map or hold directional buttons (keyboard WASD/arrow keys). Approach a resource station and collect coconuts, limes or wood. Each resource replenishes after 3.5 seconds. Craft a drink from one coconut and one lime, then visit the beach stand to sell it. Earn coins and one-time stars for 18 cumulative guest milestones; all eight renovations can be funded without Match-3. Two upgrades improve inventory capacity, sales proceeds and later harvesting yield. Inventory, sales, upgrades and rewards persist in the existing save; existing puzzle/renovation progress is migrated without reset. The exploration map is a separate 2D screen, not a fully navigable 3D world yet. Position resets on reload.

## Living resort
Guests join a queue of up to four, walk from the shore, order drinks or (as the resort grows) raw fruit, and eventually leave if not served. Orders consume the requested item exactly once. Two farm plots convert one seed and two coins into four resources after 22 active exploration seconds. Unlock the cook after eight served guests (48 coins and four wood), then the vendor after 18 guests (112 coins and eight wood). The cook consumes real ingredients; the vendor needs existing products and a waiting guest. Staff do not gather raw materials. Simulation uses fixed one-second steps only while the adventure screen is active, with no offline catch-up. Queues, crop timers and staff persist; old saves get a fresh queue without losing existing coins, stars or renovation state.

## Mango grove and reef puzzles
Restore the dock then unlock the grove for free after 12 completed Match-3 levels, or after 10 served guests with 40 coins and 6 wood. Travel between distinct 2D maps using the area buttons. The grove has seven stations, mango crops and two recipes: mango + coconut yields a fruit salad; mango + lime yields a smoothie. Both products are sold at the bay market, and new customer orders appear after the expansion opens. Three grove renovation projects have two styles each. Levels 13–18 feature persistent sand layers under cells and fixed wave cells that clear a 3×3 neighborhood on activation. Each layer requires a clearing event, including cascades. Existing puzzle and economy saves remain compatible. The 3D overview is still limited to the bay; the grove is explored in 2D.

## Architecture
- `src/core`: pure puzzle logic, level catalog, validated/versioned progress and storage boundary.
- `src/adventure`: top-down Canvas exploration, tap-to-walk, directional controls, crafting, customers and inventory.
- `src/world`: procedural Three.js island with independent renderer fallback.
- `src/main.js`: screen routing, animations, command dispatch, input.
- `src/ui`: responsive styling.
- Future multiplayer: implement a server-authoritative repository/command service with authenticated world membership, revision checks, idempotency keys and server-verified puzzle outcomes. Client local saves are never authoritative online.
- Future Capacitor: static web directory can be copied into an Android shell; vendor Three.js and add platform lifecycle/storage adapters before native packaging. No native build or cloud sync yet.

## Next
More puzzle mechanics and balanced levels, original art assets, island navigation, story, audio, localization, offline PWA and multiplayer. Requires phone playtesting.
