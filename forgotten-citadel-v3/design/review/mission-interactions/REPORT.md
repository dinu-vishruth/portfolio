# Mission interaction pass — 2026-11-30

Continues the completed Phase 0 baseline with the first correctness slice of
the active roadmap's mission interaction stage. This is local work.

## Behavior

- Prompts and E use one priority rule: grounded traversal, unplaced plank, then
  the nearby discovery. Targets update from live motor state each render frame;
  only a changed target is published to React. Diagnostics stay at about 4 Hz.
- Placement, an existing attachment, reading, Q and inactive session modes
  suppress new targets. Action handlers retain their live position checks.
- A newly solved gate waits for reading to close, freezes during Q/pause and
  resumes from the same angle. The full-width passage blocker remains until the
  visible hinge reaches 90 degrees. Reduced motion opens on the first active
  frame. A restored solved save mounts fully open; replay closes the gate.
- F3 includes the gate angle. Diagnostics continue sampling during pause so
  the displayed state can verify that movement and the hinge have stopped.

The existing proximity/elevation rules remain; facing and visibility targeting,
the 2–3 minute pacing playtest, physical drums/reveal/workshop and visual refinement
remain open. There is no moving gate-leaf collider: this slice conservatively
blocks the whole passage throughout the swing and clears it on completion.

## Validation

- `npm.cmd test`: 38 core/state/content/geometry/interaction checks and 21 real
  Rapier checks, all passing. New coverage includes inactive/paused hinge time,
  bounded long frames, reset/reduced motion, live target boundaries, interaction
  suppression and closed/partial/open gate collision with the actual capsule.
- `npm.cmd run build`: strict TypeScript and production Vite build pass.
  The existing large engine-chunk and Rapier initialization warnings remain.
- Chrome full route: **PASS on Medium/normal motion and Low/reduced motion**,
  with zero application errors. [Medium result](desktop-result.json),
  [Low result](low-result.json), [combined record](result.json).
  Both verify Q/pause during the gate opening and visible completion before
  ascent, preserving the climb/rope, save/reload/reset, Contact and resume route.
  Low's `plankPauseAndQuick: false` denotes the intentionally immediate plank
  placement under reduced motion, as in Phase 0; it is not a failed assertion.

Final screenshots and full harness logs are in
`test-results/mission-interactions/desktop-verified/` and
`test-results/mission-interactions/low/` (V3-relative). Representative captures:
[Medium gate diagnostics](../../../test-results/mission-interactions/desktop-verified/gate-open.png),
[narrow climb controls](../../../test-results/mission-interactions/desktop-verified/climbing-mobile.png),
[Low summit](../../../test-results/mission-interactions/low/summit-contact.png).

The first Medium browser attempt stopped at the rope-pause assertion because it
captured the old 4 Hz position before the final pre-pause motor step was reported.
Continuing diagnostics during pause exposed the stale sample. The harness now
waits 300 ms for the current sample before comparing frozen positions. Its failed
attempt remains in `test-results/mission-interactions/desktop/`.

The in-app Browser returned no connections. Verification uses the existing
standalone headless Chrome harness with disposable profiles. These local desktop
checks do not establish real touch behavior, representative GPU budgets or human
mission duration.

## Recovery and preservation

Before source edits, 66 source/test/script/document files were ZIP-archived and
read back successfully at
`backups/mission-interactions/pre-change-20261130T120623.zip` (workspace-relative).
The Phase 0 archive still protects the complete earlier application/assets.

[preservation.json](preservation.json) verifies 37 unchanged legacy, public asset
and Blender authoring files against the Phase 0 hashes. This pass changes no dependency or
lockfile and does not alter hosting. Root Git still has no commits; the archives
remain the recovery points.
