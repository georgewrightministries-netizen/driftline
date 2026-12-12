# Driftline

George's fleet-strategy game: a single self-contained HTML file. Dispatch fleets
between stations, win interceptions, capture the sector. 50-mission campaign
(5 hand-made maps + 45 seeded), save key `driftline.campaign`.

## Layout
- `releases/` — immutable shipped versions, one per tag (`v0.014`, ...).
- `source/` — the living build copy: the current playable HTML, `checks.cjs`
  (run `node checks.cjs <file>`), `HANDOFF.md` (release workflow and game
  facts), `VERSION-HISTORY.md`.
- `SHA256SUMS.txt` — checksum of the latest release file.

Releases are cut only when George calls for them; the hosted Veyra copy is
built from the same source by the games-hosting build.
