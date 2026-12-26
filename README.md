# Island Reborn

Original mobile-first tropical island restoration game. Version 0.0.5.0 adds the lagoon hotel, story journal and multi-item deliveries, not a finished release.

## Run
No bundler or paid service required. Serve this folder via Acode, GitHub Pages or `python3 -m http.server 8080`. Open the URL in a browser. `npm test` runs the built-in Node tests (Node 20+).

## Gameplay
Island Reborn is a resort exploration, restoration and management game. There are no match-three or puzzle levels. Choose Preskúmať ostrov. Tap the map or hold directional buttons (keyboard WASD/arrow keys). Gather resources, craft products, serve tourists, farm crops and manage employees. Earn renovation points from 18 guest milestones, nine story quests and five special deliveries (two points each). Spend them on eight sequential restoration projects with two visual choices each. Existing earned rewards from previous versions are migrated exactly once to legacy renovation points, so existing renovations are preserved. No new puzzle rewards can be earned.

Three.js 0.180.0 provides the bay overview via a pinned CDN, with a 2D fallback. All three exploration maps are 2D. A versioned service worker caches local game files after first successful HTTPS/localhost loading. Three.js remains network-dependent on first use; the 2D fallback works without it. It is not yet a full installable PWA or APK. Close old tabs to activate the next cached release. Player position resets on reload.

## Living resort
Guests join a queue of up to four, walk from the shore, order drinks or (as the resort grows) raw fruit, and eventually leave if not served. Orders consume the requested item exactly once. Two farm plots convert one seed and two coins into four resources after 22 active exploration seconds. Unlock the cook after eight served guests (48 coins and four wood), then the vendor after 18 guests (112 coins and eight wood). The cook consumes real ingredients; the vendor needs existing products and a waiting guest. Staff do not gather raw materials. Simulation uses fixed one-second steps only while the adventure screen is active, with no offline catch-up. Queues, crop timers and staff persist; old saves get a fresh queue without losing existing coins, stars or renovation state.

## Mango grove
Restore the dock then unlock the grove after 10 served guests with 40 coins and 6 wood. Travel between distinct 2D maps using the area buttons. The grove has seven stations, mango crops and two recipes: mango + coconut yields a fruit salad; mango + lime yields a smoothie. Both products are sold at the bay market, and new customer orders appear after expansion. Three grove renovation projects have two styles each.

## Hotel Lagoon and story
Finish the grove renovations to unlock the hotel: with at least 25 market guests, 80 coins and 10 wood. The lagoon is a third 2D exploration map with reception, housekeeping, expansion and wood stations. Guests reserve rooms and request a welcome drink or food. Check-in consumes the product and occupies a clean room for 36 active seconds; checkout pays exactly once, makes the room dirty, and housekeeping takes seven active seconds. Two starting rooms can expand to four after 3 and 8 completed stays, using coins and wood. Bookings, rooms and earnings are saved. No offline hotel income.

The journal introduces Mara (caretaker), Teo (boatman), Lina (grower), Nika (chef) and Ari (receptionist). Nine sequential quests and five one-time multi-item deliveries grant coins and renovation points. Delivery supplies are consumed atomically and rewards cannot be collected twice. All quests, hotel progression and existing campaign saves use the shared command boundary. The story is text dialogue with simple initial avatars, not voice acting or full animated cutscenes.

## Architecture
- `src/core`: economy, hotel, story, restoration catalog, validated/versioned progress and storage boundary.
- `src/adventure`: top-down Canvas exploration, tap-to-walk, directional controls, crafting, customers and inventory.
- `src/world`: procedural Three.js island with independent renderer fallback.
- `src/main.js`: screen routing, animations, command dispatch, input.
- `src/ui`: responsive styling.
- Future multiplayer: implement a server-authoritative repository/command service with authenticated world membership, revision checks, idempotency keys and server-verified simulation and transactions. Client local saves are never authoritative online.
- Future Capacitor: static web directory can be copied into an Android shell; vendor Three.js and add platform lifecycle/storage adapters before native packaging. No native build or cloud sync yet.

## Next
More resort areas, production chains, original art assets, island navigation, story, audio, localization, offline PWA and multiplayer. Requires phone playtesting.
