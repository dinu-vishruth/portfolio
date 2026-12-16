# Required rope crossing and timber search — 2026-12-01

The mission now requires the rope to cross between rooftops. Repair timber is
stored away from the damaged steps, and must be found, taken and carried back.
This follows the user's request to make traversal useful and leave discovery time.

## Changes

- Removed the lower cross-gap walkway from both collision and private GLB
  geometry. Rebuilt the western building with its edge at x=-6, seven metres
  from the eastern roof at x=1. The climbable ruin and rope were repositioned
  and retuned for this wider gap. There is no invisible floor under the old route.
- Moved timber and its low rack to the harbor supply corner, roughly 17 metres
  from the stair interaction. Nearby crates frame the supplies. Nothing at the
  broken steps offers a placement prompt until the timber has been found.
- Added E/prompt pickup, a visible first-person carry pose and local placement
  back at the break. Pickup records timberCollected; it does not remotely place
  the bridge. The pause placement helper requires the found timber at the stairs.
  Reduced motion skips the animation while preserving the search/carry steps.
- Added a dedicated timber-search objective. A general hint appears after
  35 active seconds, with the supply location after 80. Requested hints remain
  available. No artificial wait or countdown prevents solving it sooner.
- Added ropeCrossed after an intentional swing release and safe grounded landing
  on the far roof. Valid return-arc landings count too. Later checkpoints and the
  clock require that crossing. Misses/recovery clear transient ropeFlight.
  Durable found timber and successful crossings survive recovery/reload.
- Migrated already-earned legacy repair/far-side/summit saves without resetting
  them. Start a new expedition to experience the revised puzzles from scratch.
  Quick Portfolio remains independent of the mission.

## Verification and captures

`npm.cmd test`: **92 passed**, comprising 61 core/state/geometry cases and
31 real-Rapier cases. New coverage includes source/floor/active pickup guards,
separate pickup/placement, remote-helper rejection, hint timing, persistence,
intentional release/far-roof landing and legacy migration. Actual Rapier routes
climb, swing and finish the summit at walking/sprinting speeds. Natural, pumped
and return-arc releases land safely. Nine sprint/coyote attempts from the lower
roof and launch ledge fail to replace the rope.

The actual compressed GLB is decoded in a geometry test. Downward rays that hit
the old building/walkway at x=-4.5 and x=-1, z=-21 hit no remaining surface after
the private crop. The source remains unchanged and cropping is idempotent.

`npm.cmd run build` passes strict TypeScript and the production Vite build.
Existing large-engine-chunk and Rapier-initialization warnings remain.

Full browser route results and captures:

| Evidence | Link |
| --- | --- |
| Desktop mission | [Medium result](../../../test-results/required-rope/medium-verified/result.json) |
| Low/reduced motion mission | [Low result](../../../test-results/required-rope/low-verified-retry/result.json) |
| Bare broken steps | [Search begins](../../../test-results/required-rope/medium-verified/damaged-stair-search.png) |
| Separate harbor supplies | [Stored timber](../../../test-results/required-rope/medium-verified/harbor-timber-detail.png) |
| First-person carrying | [Timber in hand](../../../test-results/required-rope/medium-verified/carrying-timber.png) |
| Widened gap | [Required crossing](../../../test-results/required-rope/medium-verified/rope-required-gap.png) |
| Rope crossing | [Swing](../../../test-results/required-rope/medium-verified/rope-swing.png), [landing](../../../test-results/required-rope/medium-verified/rope-landing.png) |

The in-app Browser had no connected browser. The existing installed headless
Chrome harness drives a disposable profile using real keyboard/pointer inputs.
Full runs assert the missing placement prompt, find/take/carry/place sequence,
pause/Q during placement and traversal, required rope save fact, clock,
three workshop projects, summit, persistence/reset and professional access.

Browser review caught two integration issues: the retuned rope's interaction
point needed to match its visible tip, and a safe landing after release on the
return arc was initially rejected by an overly strict forward-only check.
Both were corrected; regression tests cover return-arc landing. Final Medium and
Low full routes pass with empty browser-error arrays. One Low attempt timed out
waiting for the harness's braking diagnostic; its complete retry passed. The
walker also now accepts automatic Contact opening while waiting to brake.
Earlier failed runs remain under `test-results/required-rope/` for diagnosis.

## Preservation and limits

[Preservation hashes](preservation.json) compare 38 protected files with the
Phase 0 baseline: legacy application, public/Blender assets and dependency
lockfile. No dependency, downloaded asset or third-party model was added.
Geometry changes are original project code using existing shared maps and
cloned materials; owned private geometry/materials are disposed explicitly.
[Provenance](../../asset-manifest.json) records the new source files.

Pre-change source/tests/scripts/docs are protected by the CRC-verified 89-file
archive `backups/required-rope/20261201-before-route-change.zip`. Original assets
remain protected by the full Phase 0 archive. No deployment was performed.

The latest request prioritizes exploration over the earlier 2-3 minute target.
Human discovery time and real touch-device usability still need playtesting.
Local Chrome diagnostics are functional evidence and point samples, not a
sustained performance or real-device acceptance result.
