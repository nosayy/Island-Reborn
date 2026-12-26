# Island Reborn

Original mobile-first tropical island restoration game. Version 0.0.14.0 uses an edge-to-edge portrait-only 3D mobile game interface, not a finished release.

## Run
No bundler or paid service required. Serve this folder via Acode, GitHub Pages or `python3 -m http.server 8080`. Open the URL in a browser. `npm test` runs the built-in Node tests (Node 20+).

## Gameplay
Island Reborn is a resort exploration, restoration and management game. There are no match-three or puzzle levels. Choose Hrať. Tap the map or hold directional buttons (keyboard WASD/arrow keys). Gather resources, craft products, serve tourists, farm crops and manage employees. Earn renovation points from 18 guest milestones, nine story quests and five special deliveries (two points each). Spend them on eight sequential restoration projects with two visual choices each. Existing earned rewards from previous versions are migrated exactly once to legacy renovation points, so existing renovations are preserved. No new puzzle rewards can be earned.

Three.js 0.180.0 provides the bay overview and all four playable exploration maps from the bundled, MIT-licensed Three.js r180 files, with a 2D fallback. Switch between 3D and 2D from the pause menu; the preference is saved. The original gameplay coordinates, commands and progression are unchanged. A versioned service worker caches local game files after first successful HTTPS/localhost loading. Three.js is cached with the shell, so 3D works offline after a successful installation on WebGL-capable devices. It is not yet a full installable PWA or APK. Use Skontrolovať aktualizáciu to activate an installed update, or close old tabs. Player position resets on reload.

## Living resort
Guests join a queue of up to four, walk from the shore, order drinks or (as the resort grows) raw fruit, and eventually leave if not served. Orders consume the requested item exactly once. Two farm plots convert one seed and two coins into four resources after 22 active exploration seconds. Unlock the cook after eight served guests (48 coins and four wood), then the vendor after 18 guests (112 coins and eight wood). The cook consumes real ingredients; the vendor needs existing products and a waiting guest. Staff do not gather raw materials. Simulation uses fixed one-second steps only while the adventure screen is active, with no offline catch-up. Queues, crop timers and staff persist; old saves get a fresh queue without losing existing coins, stars or renovation state.

## Mango grove
Restore the dock then unlock the grove after 10 served guests with 40 coins and 6 wood. Travel between distinct maps using the area buttons. The grove has seven stations, mango crops and two recipes: mango + coconut yields a fruit salad; mango + lime yields a smoothie. Both products are sold at the bay market, and new customer orders appear after expansion. Three grove renovation projects have two styles each.

## Hotel Lagoon and story
Finish the grove renovations to unlock the hotel: with at least 25 market guests, 80 coins and 10 wood. The lagoon is a third exploration map with reception, housekeeping, expansion and wood stations. Guests reserve rooms and request a welcome drink or food. Check-in consumes the product and occupies a clean room for 36 active seconds; checkout pays exactly once, makes the room dirty, and housekeeping takes seven active seconds. Two starting rooms can expand to four after 3 and 8 completed stays, using coins and wood. Bookings, rooms and earnings are saved. No offline hotel income.

The journal introduces Mara (caretaker), Teo (boatman), Lina (grower), Nika (chef) and Ari (receptionist). Nine sequential quests and five one-time multi-item deliveries grant coins and renovation points. Delivery supplies are consumed atomically and rewards cannot be collected twice. All quests, hotel progression and existing campaign saves use the shared command boundary. The story is text dialogue with simple initial avatars, not voice acting or full animated cutscenes.

## Fishing harbor
After three completed hotel stays, invest 120 coins and eight wood in the fourth area. Five stations support fishing, smoking, cargo handling, ship upgrades and wood gathering. A fishing net takes 12 active seconds and yields three fish; smoking consumes two fish and one wood and yields two smoked fish after ten active seconds. A full inventory does not destroy a pending batch.

Four rotating cargo orders combine these products with goods from the bay and grove. Dispatch consumes the entire order atomically; the boat sails for 32 active seconds and payment is collected at the cargo station, only once. Four collected deliveries unlock a second boat for 180 coins and 12 wood. Both voyages can progress concurrently. Processing and voyage timestamps persist across reloads and use the shared active clock, not real-world offline time. No paid services and no online trading. Mobile controls are overlaid on the full-screen world; inventory is a separate in-game dialog.

## Graphics renderer
Four original procedural environments feature irregular meshed shorelines, foliage, timber structures, paths and area-specific props. Perspective and orthographic cameras both project station markers back to the same validated gameplay coordinates. Static geometry is instanced by shape and surface with individual instance colors, rebuilt only when the zone or visible renovations/room states change. A cached directional shadow map and contact shadows add depth. A small pool of 3D characters and boats updates inside the existing controller frame, with wave accents. Three saved graphics profiles cap both device pixel ratio and total render pixels: eco (1.0, 450k, no directional shadows), balanced (1.35, 850k, 1024 shadow map), high (1.65, 1.35M, 1536 shadow map). Eco also freezes the procedural atmosphere. Animated pieces respect reduced motion. The renderer is created only when exploring and disposed on exit, mode switch or WebGL context loss. Loading and runtime failures revert to the preexisting canvas renderer without resetting gameplay. A small FPS counter reports the exploration animation-loop cadence (not GPU benchmark data). A Chromium software-WebGL smoke test renders all four areas, checks touch harvesting, toggles 2D/3D and induces a context loss. Actual phone GPU performance still requires device testing. To repeat: install optional Playwright with `npm install --no-save playwright`, run `npx playwright install chromium`, start the local server with `npm start`, then run `npm run test:browser` in another terminal. No Playwright dependency is needed for routine Node tests.

## Living world and detail camera
The default view is now a true perspective camera behind the player. Drag the scene to orbit, use the on-screen joystick or WASD/arrow keys for camera-relative movement, Q/R to rotate with a keyboard, and E or the action button to interact. Tap a visible station marker or ground to walk there. **Mapa** switches to the orthographic overview; **3D** returns to perspective. Old saves migrate to the new default without changing economy. The preference persists, and fallback 2D uses the original map view.
Basic rectangular footprints prevent walking through station buildings, trees and key decorative huts; tap navigation uses bounded A* and collision-checked simplification, then approaches interaction stations within reach. Camera height is raised when a nearby footprint would obstruct the view. This is not a full physics engine or mesh-level collision system.
Procedural canvases supply original grass, sand, wood, roof and water textures, with moving water, horizon fog, distant island silhouettes, thicker palm foliage and an in-scene mobile HUD. No external art assets or paid services.
The 3D player and NPCs now have individual skin/hair/clothes, facial details, hats, bags, hinged limbs and procedural poses. Approved player actions trigger short visual animations, without delaying or repeating the transaction. Real queue arrivals, departures, hotel bookings, room occupancy/cleaning and hired workers drive NPC activity and order bubbles. Gardeners, sailors and birds are decorative only, not additional economic actors. A fixed pool batches character parts into four instanced meshes; static scenery remains instanced. Buildings gain roof ridges, shutters, flower planters, terraces and furniture. Farm models reflect actual empty/growing/ripe state; harbor smoke appears while processing. Reduced motion suppresses procedural movement and action animation. The renderer remains procedural, with no imported character models or skeletal motion clips.

## Architecture
- `src/core`: economy, hotel, harbor, story, restoration catalog, validated/versioned progress and storage boundary.
- `src/adventure`: perspective/orthographic Three.js and fallback Canvas exploration, tap-to-walk, directional controls, crafting, customers and inventory.
- `src/world`: procedural Three.js island with independent renderer fallback.
- `src/main.js`: screen routing, animations, command dispatch, input.
- `src/ui`: responsive styling.
- Future multiplayer: implement a server-authoritative repository/command service with authenticated world membership, revision checks, idempotency keys and server-verified simulation and transactions. Client local saves are never authoritative online.
- Future Capacitor: static web directory can be copied into an Android shell; add platform lifecycle/storage adapters before native packaging. No native build or cloud sync yet.

## Next
More resort areas, production chains, original art assets, island navigation, story, audio, localization, offline PWA and multiplayer. Requires phone playtesting.

### 0.0.10.0 – práca na ostrove

- Aktuálny projekt má vlastné pracovisko. Tlačidlo v dobrodružstve vypočíta trasu po ostrove, po príchode sprístupní výber vzhľadu. Samostatný príkaz kontroluje polohu, oblasť, poradie, body a variant; existujúce renovácie z menu ostávajú kompatibilné.
- Batoh zobrazuje skutočné zásoby (najviac štyri reprezentatívne predmety); pri úspešnej akcii sa získaný predmet vizuálne presunie od stanoviska k postave. Nejde o nový druh inventára ani samostatnú fyziku.
- Pohyb má ohyb lakťov a kolien, renovácia krátku animáciu kladiva a častíc. Obmedzenie pohybu vypína časované efekty.
- Pláž, poškodená chatka, opravené mólo a chodník v sade sa vizuálne menia podľa uloženého progresu. Osem pracovísk je testovaných na dosiahnuteľnosť.

### 0.0.11.0 – spoľahlivá aktualizácia

- Release query parameter on every first-party module import and stylesheet prevents an old service worker from injecting previous-release scripts. Run `node scripts/version-release.mjs 0.0.12.0` for the next release and keep the README current.
- Network-first navigation when online; complete cached shell when offline. An explicit update button activates a prepared worker without clearing localStorage. Player position still resets on reload.
- Three.js revision 180 is bundled unchanged under `vendor/three-r180/` (MIT). No external CDN required. Adds about 2 MB uncompressed to the offline shell.
- `npm run test:update` (optional Playwright) reproduces the old-worker/new-HTML mismatch, verifies saved coins and renovations, activates the new worker and loads offline 3D.

### 0.0.12.0 – celoobrazovková hra

- The 3D world fills the viewport in portrait, with no document scrolling while playing. Controls overlay the world: location, currency, compact renovation task, joystick, action, map, bag, journal and resort management.
- Travel, inventory, resort statistics, pause/settings and journal are explicit dialogs; simulation and movement are paused while they are open. Main menu has a 3D background and only game actions; project list is opened on demand.
- The game uses a single WebGL scene at a time; the menu preview is disposed when gameplay begins. An optional browser fullscreen control appears in pause where supported.
- Map camera and fallback use fitted aspect ratio instead of stretching; perspective overlays use viewport-proportional positions and fixed readable marker sizes. Browser smoke covers portrait fit and landscape pause, panels, all four areas, resource collection, renovation, 2D and context loss.
- The four areas are still distinct 3D maps, with travel via the location menu, not a single seamless world. Browser chrome may remain if the browser does not support Fullscreen API.

### 0.0.13.0 – iba na výšku

- In landscape an orientation notice replaces the playable scene, pauses input and simulation and skips rendering. Returning to portrait resumes the same game state. Supported browsers may lock orientation when the user enters fullscreen. No separate landscape HUD is maintained.

- 0.0.13.1 adds a safe margin between station approach points and neighboring stations; regression test covers routes from the upgrade station to the coconut palm.

### 0.0.14.0 – vizuálne prostredie

- Original coastal mesh with grass-to-sand gradients and shallow underwater slopes; the navigable surface remains flat. Each of the four areas has its own palette, deterministic shoreline and props.
- Procedural moving ocean foam, ripples, distant mist and sky; richer palm fronds, rock shapes, trees, ground and building textures. The grove features a decorative waterfall. No imported assets.
- Three saved graphics profiles change resolution budget, directional shadows and atmosphere motion without restarting. Existing saves preserve progress and default to balanced.
