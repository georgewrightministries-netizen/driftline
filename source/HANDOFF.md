# Driftline handoff

Driftline is a standalone HTML game with inline CSS and JavaScript. Open a release in a browser. Select a station or drag a box around friendly units and click a destination.

The unversioned baseline was last verified at the root-level `Driftline.html` during v0.010. It was absent from the workspace when v0.011 was prepared. Preserve the baseline if recovered and preserve all prior releases. The newest build is `Drift-Line-v0.014.html`, with playtest acceptance pending. The user accepted v0.001 through v0.005 and v0.007 through v0.012. v0.006 and v0.013 have no recorded acceptance.

## Release workflow

1. Propose the smallest playable scope and identify any decisions. Wait for explicit approval before building. If balance testing was requested first, report the results before editing the game.
2. Copy the preceding playable file to the next sequential version. The next release after v0.014 is v0.015. Apply only the approved scope. Keep each HTML independently playable.
3. Run `node checks.cjs Drift-Line-v0.015.html` from the project folder for the next release. Carry the existing checks forward and cover the approved change. Verify desktop and mobile for layout changes, and report anything unverified.
4. Update the version history. Archive the matching playable file, checks, and both project docs in `archive/Drift-Line-v0.015.zip`. Extract to a separate folder, compare the playable file, and rerun the checks from that folder.
5. Present the playable HTML download in the handoff to the user — the download only. The release package is versioned on GitHub (repo `georgewrightministries-netizen/driftline`) and is not attached in chat unless the user asks for it (user's instruction, 2026-12-12). Record playtest acceptance only after the user provides it.

## Game state and saves

- `start`, `dispatch`, `step`, and `arrive` cover the main gameplay flow. `resolveInterceptions` applies fleet combat before station arrivals.
- The campaign keeps the original five maps first and appends 45 maps generated with fixed seeds in `buildMission`. Keep mission order stable because the save stores a count of sequential clears. Owners 2 through 4 are independent rivals, with separate attack cooldowns and shared decision cadence. A mission is won when all rivals lose their stations and fleets heading to stations.
- `frame` applies `gameplaySpeed` and the selected `speedMultiplier` only to the time passed into `step`. Decorative orbits and input use their original timing. The speed choice is page state and is not part of the campaign save.
- `start` applies the selected difficulty. `rivalMove` counts decision opportunities before permitting an attack on the player and uses the difficulty's attack share. Other orders keep the original fleet share and decision interval. Hard preserves v0.010 behavior.
- `setView` transforms the planet and parked-fleet button layer. `draw` applies the same camera transform directly to the viewport-sized canvas at the display's pixel density. The selection rectangle stays in screen coordinates. `toWorld` converts rectangle bounds and open-space clicks back into map coordinates. The view resets when a mission starts or Fit map is used.
- `earnedTier` calculates the tier from garrison thresholds. `addStationShips` only raises the permanent tier. On capture, `arrive` replaces the tier with the one earned by the surviving ships. `setPlanetTier` updates the core and ring diameters, and `productionRate` combines the tier and hub bonus. Campaign storage still records only the highest cleared mission.
- `drawSwarm` paints moving formations and `drawShips` paints parked formations. `orbitShip` gives stationed ships stable positions during production and dispatch. Station dispatches record the departing orbit slots for `drawSwarm` to blend into the moving formation. Fleet position, interceptions, and arrivals use the existing simulation clock. CSS pseudo-elements draw planet cores and hub rings independently of button hit areas.
- Campaign progress is the highest cleared mission count, stored under `driftline.campaign` in browser local storage. Keep the key and save format compatible. Browsers can isolate storage by local file URL, so progress from a differently named release may not appear when opening files directly. Releases served under the same web origin use the same storage key.
- The checks run the inline game script in Node.js with a simulated DOM and canvas. They do not replace a browser playtest.

## Queued (user, 2026-12-12 — after waypoint chains)

- **Veyra fullscreen-on-start feels forced.** When the game starts from the Veyra shelf, a forced fullscreen requires an Esc and "feels real funny" (user's words). Cause located 2026-12-12: the game's own `dispatch()` requests document fullscreen on the first dispatch of a session (`fullscreenAttempted`); inside Veyra's frame that takes over the whole screen. Not yet fixed — the user sequenced it after the v0.017 waypoint build. The fix decision (remove entirely, or gate to the standalone/guest copies) is the user's.
