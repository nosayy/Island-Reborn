# Island Reborn

Original mobile-first tropical island restoration game. Version 0.0.1.0 is the first playable development block, not a finished release.

## Run
No bundler or paid service required. Serve this folder via Acode, GitHub Pages or `python3 -m http.server 8080`. Open the URL in a browser. `npm test` runs the built-in Node tests (Node 20+).

## First chapter
12 fixed level definitions with seeded randomized boards, goals, moves, cascades, score, dead-board recovery, hints and free retries. First completion awards exactly one star. Five sequential restoration projects have two style choices each. The 3D scene changes after restoration. Touch swipes, taps and keyboard buttons work. Local progress persists between reloads, not an unfinished puzzle. Three.js 0.180.0 is loaded from a pinned CDN; a 2D canvas scene is available when it fails. No full offline install yet.

## Architecture
- `src/core`: pure puzzle logic, level catalog, validated/versioned progress and storage boundary.
- `src/world`: procedural Three.js island with independent renderer fallback.
- `src/main.js`: screen routing, animations, command dispatch, input.
- `src/ui`: responsive styling.
- Future multiplayer: implement a server-authoritative repository/command service with authenticated world membership, revision checks, idempotency keys and server-verified puzzle outcomes. Client local saves are never authoritative online.
- Future Capacitor: static web directory can be copied into an Android shell; vendor Three.js and add platform lifecycle/storage adapters before native packaging. No native build or cloud sync yet.

## Next
More puzzle mechanics and balanced levels, original art assets, island navigation, story, audio, localization, offline PWA and multiplayer. Requires phone playtesting.
