# Movement responsiveness

The user clarified that walking and turning felt too slow. The previous timber refinement imposed excessive movement penalties: carrying capped speed at 1.66 m/s and reduced heading response from 14 to 6 per second. A 90-degree turn needed 400 ms to reach 90% of its heading. Normal free movement still reached its original 3.6 m/s; there was no global movement-speed reduction.

The fix keeps the existing controller and grounded animation, with these measured changes:

| Measurement | Before | After |
| --- | ---: | ---: |
| Timber travel speed | 1.66 m/s | 2.50 m/s |
| Carrying quarter-turn, 90% complete | 400 ms | 167 ms |
| Normal quarter-turn, 90% complete | 167 ms | 117 ms |
| Reach 90% travel speed, normal/carrying | 183 ms | 150 ms |

`PLAYER` now uses 24 m/s² grounded acceleration, 30 m/s² braking and a 20/s heading response. `CARRY_MOTION` centralizes a 2.5 m/s pace, 16 m/s² acceleration, 23 m/s² braking and 14/s heading response at the reference load. Rates vary continuously with load. Normal movement/sprint top speeds remain 3.6/6.2 m/s, and held-C precision walking remains 1.45 m/s. Carrying still occupies both hands and prevents sprinting/jumping; placing the timber restores them immediately.

The character mesh, hand grips, load settling, climbing contacts, mantle, camera, collisions, mission, puzzles and portfolio content are unchanged. No dependencies or assets were added.

## Evidence

The before/after timing files come from `node scripts/measure-movement.mjs` using the actual motor at fixed 60 Hz. These measurements describe movement response, not FPS. An isolated Chrome baseline also confirmed normal movement at 3.60 m/s. Its frame timings include profiler overhead and do not establish a rendering improvement; this change specifically addresses the clarified walking/turning feedback.

All 110 automated checks pass (77 core, 33 real Rapier), including new start/turn deadlines and restoration of sprint/jump after unloading. Strict TypeScript and Vite build pass. The full Medium browser mission passed with zero errors, including precision walk/sprint, loaded travel, pause, plank placement, climb/mantle, rope crossing, clock puzzle, all three workshop exhibits, summit Contact, saved-progress recovery and first-person fallback. See [verification.json](verification.json) and [mission captures](mission-medium/).

The browser speed check now starts in the clear harbor stair aisle. Previously, variable screenshot time left W held longer and could start the next check against the notebook backing wall. One rerun correctly slowed on that collision and failed the speed assertion; the test route was corrected without changing collision geometry or weakening the speed bounds.

The pre-change source/tests/scripts are preserved in workspace-root `backups/performance/before-20261204T050223Z.zip`, with an adjacent SHA-256 manifest and verified archive CRC.
