# Driftline version history

## v0.018 · 2026-12-12

- **Fix directed by the user.** Starting the game from the Veyra shelf forced a fullscreen that needed an Esc and "felt real funny" (user's words). The cause was the game's own code: the first dispatch of a session requested document fullscreen, and inside Veyra's frame that request takes over the whole screen. The request is now gated to top-level play only (`window.self === window.top`): the standalone file and the direct guest page keep the behavior; embedded play in Veyra never requests it. Nothing else changed — v0.017's waypoint chains and all prior behavior carry over, and the save key `driftline.campaign` and its format are untouched. v0.017 remains the rollback.
- **Checks.** Forty-eight repeatable Node.js checks passed locally and from the extracted archive: all 47 prior checks plus one new check proving the gate both ways — embedded play dispatches normally but never attempts fullscreen, top-level play still does. The checks use a simulated DOM — they are not a substitute for the user's playtest.
- **Release status.** Built at the user's direction with the Veyra mount in the same instruction: mounted to Veyra on release and pushed to GitHub as the v0.018 release, tagged `v0.018`. The user's device verdict on the fix is the final word.
- [Playable HTML](Drift-Line-v0.018.html) · [Archived ZIP](archive/Drift-Line-v0.018.zip)

## v0.017 · 2026-12-12

- **Build approved.** Waypoint chains arrive, Solaris-style. Two toolbar toggles join the game: **Route** and **Loop**. With forces selected and Route on, each destination tap appends a stop instead of dispatching (the hint narrates the growing chain, and a dashed line draws the draft on the map); pressing Route again launches every selected source along the chain. En route semantics: a stop at your own station or an open-space point is a pass-through (nothing deposited or parked); a stop at a neutral or rival station is fought with the full fleet — if it falls, the fleet leaves a one-ship garrison and flies on with the rest; if the defenders hold, the fleet is gone and the route ends. The final stop is a normal arrival (capture-and-hold, reinforcement, or parking), unless Loop is on, in which case the fleet wraps to the first stop and cycles until it is destroyed or redirected; redirecting a routed fleet clears its route, and a selected routed fleet shows its remaining path as a dashed line. Rival fleets never route — the AI is unchanged. No balance or save changes; the save key `driftline.campaign` and its format are untouched, and v0.016 remains the rollback.
- **Checks.** Forty-seven repeatable Node.js checks passed locally and from the extracted archive: all 43 prior checks plus four new ones covering a two-stop chain (garrison left behind, final capture with the projected survivors), a looping route still cycling after both captures, pass-through at an owned station without depositing, and cancelling route mode without launching. The checks use a simulated DOM — they are not a substitute for the user's playtest.
- **Playtest accepted · 2026-12-12.** The user tested the candidate and accepted v0.017, directing the fullscreen fix next and the Veyra mount with it. Released on GitHub (tag `v0.017`); the Veyra mount went straight to v0.018 — this version plus the fullscreen fix — at his direction.
- [Playable HTML](Drift-Line-v0.017.html) · [Archived ZIP](archive/Drift-Line-v0.017.zip)

## v0.016 · 2026-12-12

- **Build approved.** The hint line becomes the stats readout for the player's own forces, extending the v0.015 preview surface. Selecting one of your stations shows its ships, tier, and production rate ("Your station 1 — 28 ships · tier 1 · builds 1/s"); selecting a fleet in flight shows its size, destination, and arrival time; selecting a parked fleet (a fleet that arrived at an open-space point and waits there as a group) shows its size and its full-send rule; selecting several shows the totals and what the current send percentage would dispatch. Hovering or focusing any station now reports on it: your own stations give their stats line, other stations give the v0.015 preview or scout report. One correction found while building: fleets sent to a friendly station join its garrison directly — parked groups form only at open-space destinations, and the readout words it that way. Display only: no rules, balance, dispatch, or save changes; the save key `driftline.campaign` and its format are untouched, and v0.015 remains the rollback.
- **Checks.** Forty-three repeatable Node.js checks passed locally and from the extracted archive: all 38 prior checks plus five new ones covering the station stats line, hover-without-selecting, the in-flight fleet readout, the parked fleet readout, and the multi-select totals. The checks use a simulated DOM — they are not a substitute for the user's playtest.
- **Playtest accepted · 2026-12-12.** The user tested the candidate and approved v0.016. Per his standing instruction it was held back from Veyra and from a GitHub release until this test; on approval it was mounted to Veyra and pushed to GitHub as the v0.016 release, tagged `v0.016`.
- [Playable HTML](Drift-Line-v0.016.html) · [Archived ZIP](archive/Drift-Line-v0.016.zip)

## v0.015 · 2026-12-12

- **Build approved (design by the user).** An outcome preview joins the game, informational only: one-tap dispatch is unchanged. Drawing the selection box over an enemy or neutral station — the same drag already used to select forces — shows the projected result in the hint line instead of clearing the selection: the real dispatch total (send share, parked fleets in full, in-flight fleets at their redirected arrival times, plus fleets already bound for that station) against the garrison at arrival, with production during flight counted and arrivals resolved in order, 1-for-1 like the real combat. With nothing selected, the same drag scouts the station: garrison, tier, production rate, and the ships needed to capture it. On desktop, hovering or focusing a non-player station shows the same preview. An empty box over open space still clears the selection, exactly as before. Every preview carries the honest caveat that an interception on the way could change the result. No rules, balance, dispatch, or save changes; the save key `driftline.campaign` and its format are untouched, and v0.014 remains the rollback.
- **Checks.** Thirty-eight repeatable Node.js checks passed locally and from the extracted archive: all 33 prior checks plus five new ones covering the drag preview (selection preserved, nothing dispatched), the hover preview, the scout report, open-space deselect, and preview-versus-reality agreement in stepped simulations with and without production growth. The checks use a simulated DOM — they are not a substitute for the user's playtest.
- **Playtest accepted · 2026-12-12.** The user tested the candidate and accepted v0.015. Per his standing instruction it was held back from Veyra and from a GitHub release until this test; on acceptance it was mounted to Veyra and pushed to GitHub as the v0.015 release, tagged `v0.015`.
- [Playable HTML](Drift-Line-v0.015.html) · [Archived ZIP](archive/Drift-Line-v0.015.zip)

## v0.014 · 2026-11-24

- **Build approved.** The campaign grows from five to 50 missions. The first five retain their original starting maps. The 45 new maps have fixed layouts per mission, with small one-rival starts progressing to 28-planet finales with three independent rivals. Rivals capture territory and intercept fleets belonging to other factions. Easy remains the default. The campaign retains its save key and sequential unlocks.
- **Checks.** Thirty-three repeatable Node.js checks passed locally and from the extracted archive. They validate map layouts, map bounds at simulated desktop and mobile sizes, rival-versus-rival combat, victory conditions, and migration of five-mission saves. An automated pilot cleared all 50 missions on Easy. Live browser layout and human difficulty pacing await playtesting.
- **Playtest status.** Awaiting the user's playtest and separate acceptance.
- [Playable HTML](Drift-Line-v0.014.html) · [Archived ZIP](archive/Drift-Line-v0.014.zip)

## v0.013 · 2026-11-24

- **Build approved.** Ships peel away from their individual orbit positions at staggered times, then gather into an uneven, forward-stretched swarm. Pause freezes the transition. The animation leaves travel and combat timing unchanged.
- **Checks.** Twenty-nine repeatable Node.js checks passed locally and from the extracted archive. The new checks cover the visual handoff from orbit, stagger, pause and resume, short trips at all four speeds, and identical combat outcomes and arrival timing with and without animation. Layout is unchanged. Live browser visuals await playtesting.
- **Playtest status.** Awaiting the user's playtest and separate acceptance.
- [Playable HTML](Drift-Line-v0.013.html) · [Archived ZIP](archive/Drift-Line-v0.013.zip)

## v0.012 · 2026-11-24

- **Build approved.** Capture replaces the former owner's tier with the highest tier earned by the surviving ships. The new size and production multiplier apply immediately, including the hub bonus.
- **Checks.** Twenty-seven repeatable Node.js checks passed locally and from the extracted archive. The new checks cover player and rival captures, neutral planets, exact thresholds and the counts just below them, immediate hub production, and tier retention on dispatch. The layout was unchanged. Live browser playtesting is pending.
- **Playtest accepted · 2026-11-24.** The user verified that captured planets immediately earned the correct tier based on the surviving ships and accepted v0.012.
- [Playable HTML](Drift-Line-v0.012.html) · [Archived ZIP](archive/Drift-Line-v0.012.zip)

## v0.011 · 2026-11-24

- **Build approved.** Difficulty defaults to Easy and applies on mission start or restart. Easy first allows attacks against the player on the third rival decision and commits 50% of the source fleet. Normal opens on the second decision and commits 62%. The same spacing applies between subsequent attacks. Hard uses v0.010's original behavior. Neutral expansion remains available at the existing decision cadence, and speed is a separate control.
- **Checks.** Twenty-five repeatable Node.js checks passed locally and from the extracted archive. A separate comparison matched all 116 Hard orders to v0.010 across 15 simulations covering the five missions. Live desktop and mobile toolbar layout and the feel of the difficulty settings await playtesting.
- **Playtest accepted · 2026-11-24.** The user playtested v0.011, confirmed that the difficulty settings worked as expected, and accepted the release.
- [Playable HTML](Drift-Line-v0.011.html) · [Archived ZIP](archive/Drift-Line-v0.011.zip)

## v0.010 · 2026-11-24

- **Build approved.** Ships and background dots are drawn directly into a viewport-sized canvas at the display's pixel density. Zoom and pan are applied when drawing instead of enlarging the canvas bitmap. Planet buttons and map inputs retain their existing behavior.
- **Checks.** Twenty-two repeatable Node.js checks passed locally and from the extracted archive. The new check verifies viewport-sized buffers, display-density changes, and direct canvas transforms through 3× zoom at simulated desktop and mobile sizes. Live browser sharpness remains unverified because the preview tool blocks local HTML files.
- **Playtest accepted · 2026-11-24.** The user verified that ships and background dots stayed sharp at 3× zoom and accepted v0.010.
- [Playable HTML](Drift-Line-v0.010.html) · [Archived ZIP](archive/Drift-Line-v0.010.zip)

## v0.009 · 2026-11-24

- **Build approved.** Wheel and pinch zoom range from 1× to 3× and anchor to the pointer or pinch midpoint. Right-drag and two-finger drag pan within map bounds. Fit map restores the full view. Station clicks, box selection, and open-space orders use the corresponding map coordinates at each zoom level.
- **Checks.** Twenty-one repeatable Node.js checks passed locally and from the extracted archive. The new checks cover desktop wheel and right-drag input, simulated mobile gestures, anchored zoom, pan bounds, fit reset, station clicks, selection, and order placement. Live desktop and mobile visuals and touch behavior remain unverified because the browser preview blocks local HTML files.
- **Playtest accepted · 2026-11-24.** The user playtested v0.009, confirmed that zoom, panning, and the Fit map button worked as expected, and accepted the release.
- [Playable HTML](Drift-Line-v0.009.html) · [Archived ZIP](archive/Drift-Line-v0.009.zip)

## v0.008 · 2026-11-24

- **Build approved.** A Speed selector beside Pause offers 1×, 1.5×, 2×, and 2.5×, with v0.007's pace as the 1× default. Changes apply immediately to fleet travel, production, and rival timing. The choice carries across restarts and mission changes while the page remains open. Decorative orbit timing is unchanged.
- **Checks.** Eighteen repeatable Node.js checks passed locally and from the extracted archive. The new check verifies the four options, default, gameplay timing, steady orbit timing, changes made while paused, and retention across missions. The toolbar uses responsive wrapping. Live desktop and mobile layout verification was unavailable because the browser preview blocks local HTML files.
- **Playtest accepted · 2026-11-24.** The user playtested v0.008, confirmed that the speed selector worked as expected, and accepted the release.
- [Playable HTML](Drift-Line-v0.008.html) · [Archived ZIP](archive/Drift-Line-v0.008.zip)

## v0.007 · 2026-11-24

- **Build approved.** Player and rival planets grow to double, triple, and quadruple diameter and production at garrisons of 30, 55, and 80 ships. The hub bonus multiplies each tier. Dispatch and damage preserve the tier. Capture resets the tier to 1×, and a later upgrade requires crossing a threshold from below. Starting garrisons qualify for their initial tiers.
- **Checks.** Seventeen repeatable Node.js checks passed locally and from the extracted archive. The new checks cover production and reinforcement thresholds, dispatch retention, capture reset, hub output, the production cap, and expanded planet and orbit bounds at simulated desktop and mobile sizes. Live browser visuals and campaign balance were not playtested.
- **Playtest accepted · 2026-11-24.** The user verified that planet upgrades, production bonuses, and capture resets worked as expected, and accepted v0.007.
- [Playable HTML](Drift-Line-v0.007.html) · [Archived ZIP](archive/Drift-Line-v0.007.zip)

## v0.006 · 2026-11-24

- **Build approved.** Gameplay advances at 20% of the previous speed. Fleet travel, station production, and rival decisions use the same slower clock. Decorative orbits retain their previous speed, and controls respond immediately. Pause still freezes both clocks.
- **Checks.** Fourteen repeatable Node.js checks passed in the release folder and from the extracted archive. The new timing check verifies that five seconds advance gameplay by one second and orbits by five seconds, confirms immediate selection and dispatch, and checks pause and arrival after resuming. No layout changed. Browser feel was not independently playtested.
- **Playtest status.** Awaiting the user's playtest and separate acceptance.
- [Playable HTML](Drift-Line-v0.006.html) · [Archived ZIP](archive/Drift-Line-v0.006.zip)

## v0.005 · 2026-11-24

- **Build approved.** Stationed ships keep stable orbit positions as production adds ships or dispatch removes them. Moving fleets use loose formations with individual ships facing their destination. Pause freezes both animations. Parked formations, combat, and production rules are unchanged.
- **Checks.** Thirteen repeatable Node.js checks passed in the release folder and from the extracted archive. The new checks verify stable positions across production and dispatch, loose formations at launch and after redirection, and in-flight pause and resume. Simulated desktop and mobile rendering passed. Live browser visuals remain unverified because the browser preview blocks local file URLs.
- **Playtest accepted · 2026-11-24.** The user playtested v0.005, confirmed that the orbits were smooth and the moving swarms looked good, and accepted the release.
- [Playable HTML](Drift-Line-v0.005.html) · [Archived ZIP](archive/Drift-Line-v0.005.zip)

## v0.004 · 2026-11-24

- **Build approved.** Smaller glowing planet cores sit inside tighter swarms with uneven spacing and gentle variation in each ship's orbit. Planet hit areas and moving and parked formations are unchanged. Pause freezes the swarms.
- **Checks.** Eleven repeatable Node.js checks passed in the release folder and from the extracted archive. Checks cover compact and uneven spacing, orbit clearance at desktop and mobile dimensions, and pause and resume. Live browser visuals remain unverified because the browser preview blocks local file URLs.
- **Playtest accepted · 2026-11-24.** The user playtested v0.004, confirmed that the smaller glowing planets and tighter swarms looked good, and accepted the release.
- [Playable HTML](Drift-Line-v0.004.html) · [Archived ZIP](archive/Drift-Line-v0.004.zip)

## v0.003 · 2026-11-24

- **Build approved.** Stationed ships orbit outside player, rival, and neutral planets. Larger garrisons fill up to three rings, and the orbit animation freezes while paused and resumes from the same position.
- **Checks.** Ten repeatable Node.js checks passed in the release folder and from the extracted archive. The new checks verify orbit clearance and map bounds at desktop, portrait mobile, and short landscape sizes, plus animation continuity across pause and resume. Desktop and mobile visuals were checked with simulated dimensions. Live browser verification was unavailable because the browser tool blocks local file URLs.
- **Playtest accepted · 2026-11-24.** The user verified that ships orbit outside the planets and freeze when paused, and accepted v0.003.
- [Playable HTML](Drift-Line-v0.003.html) · [Archived ZIP](archive/Drift-Line-v0.003.zip)

## v0.002 · 2026-11-24

- **Build approved.** Every ship now appears as a small craft in its moving fleet, parked fleet, or station formation. Ship totals were removed from map labels and accessible names. Formations update as ships are produced, dispatched, or lost.
- **Checks.** Eight repeatable Node.js checks passed in the release folder and from the extracted archive. The new check verifies one marker per ship, no numeric ship labels, casualty updates, and formation bounds at desktop and mobile widths. Browser policy blocked the local file preview, so visual verification in a desktop or mobile browser remains pending.
- **Playtest accepted · 2026-11-24.** The user playtested v0.002, confirmed that the individual ships looked good, and accepted the release.
- [Playable HTML](Drift-Line-v0.002.html) · [Archived ZIP](archive/Drift-Line-v0.002.zip)

## v0.001 · 2026-11-24

- **Build approved.** Opposing moving fleets and parked fleets trade ships one for one on contact in open space. Moving survivors continue to their destinations. Parked survivors hold position. Contacts are checked along the crossing paths, within two units on the 0–100 map axes. The station arrival rules and rival decision logic are unchanged.
- **Checks.** Seven repeatable Node.js checks passed in the release folder and from the extracted archive. They cover game initialization, dispatch, capture, production, pause and restart, group orders, interceptions, station arrivals, and campaign persistence. Chrome headless failed to start in this environment. Desktop and mobile browser play were not verified. No layout rules changed.
- **Playtest accepted · 2026-11-24.** The user playtested v0.001, confirmed that open-space combat worked as expected, and accepted the release.
- [Playable HTML](Drift-Line-v0.001.html) · [Archived ZIP](archive/Drift-Line-v0.001.zip)

## Unversioned baseline

- Preserved [the original standalone game](../Driftline.html) in place. SHA-256 `85CDAD144A0925B67E2BABC0CDEB974942F86F47EFFF1BD76A01744D5F72A8BC`.
- Five campaign missions, direct fleet movement and parking, box selection, station capture and production, pause and restart, full-screen request on first dispatch, and browser-local campaign progress.
- Baseline established by source review. It has no versioned ZIP or recorded release acceptance.
