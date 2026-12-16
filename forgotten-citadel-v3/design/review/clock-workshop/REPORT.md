# Arrival, clock mechanism and hidden workshop — 2026-11-30

Implemented locally for review. This completes the central mechanism/destination
roadmap stage and includes a larger arrival revision following feedback that the
previous visual changes were too small. Art acceptance remains with the user.

## What visibly changed

The opening now leads with Dinuvishruth NV, AI Engineer and the supplied
professional introduction. A closer camera places the notebook in the foreground,
with new facade framing, teal louvered shutters, eaves, canvas canopy and finer
pointed ivy. The old chunky exported leaves/flowers are hidden on a private scene
clone. Broken perimeter columns now have contacting, tapered courses. Portrait
layout keeps Start mission visible without scrolling at 390x844.

The clock desk has three physical symbol drums and a crank. E and the prompt
rotate the aimed drum; the journal controls share the same alignment. Wrong
submissions retain the symbols. Correct alignment starts an eight-second active
sequence: gears, guided chain links, damped bell, restrained dust and a lifting
stone doorway. Optional audio includes an original synthesized bell. There is no
forced camera cut or reading dialog after using the physical crank.

The doorway opens into a real room with timber ceiling beams, stone columns,
warm fixtures and three authored project exhibits: a card index for Examly,
optical apparatus for Drowsiness Detection System and drawers/ledger for
DealerDesk. Each selects the matching existing project detail. Reading them is
optional; entering the room is required before Contact. The right-hand stair has
a real roof/balcony void, handrail and continuous collision ramp.

## Captures

These are actual Chrome renders. Arrival framing changed deliberately; this is
a comparison of compositions rather than a pixel-aligned material comparison.

| View | Capture |
| --- | --- |
| Previous arrival | [Before](../../../test-results/harbor-reference/medium-final/arrival.png) |
| Revised arrival | [Desktop](../../../test-results/clock-workshop/layout-final/arrival.png) |
| Revised phone layout | [390x844](../../../test-results/clock-workshop/layout-final/arrival-mobile.png) |
| Physical clock | [Drums/crank](../../../test-results/clock-workshop/medium-final-retry/physical-clock.png) |
| Hidden room | [Workshop](../../../test-results/clock-workshop/medium-final-retry/hidden-workshop.png) |
| Selected project details | [Examly](../../../test-results/clock-workshop/medium-final-retry/workshop-project-0.png), [Vision](../../../test-results/clock-workshop/medium-final-retry/workshop-project-1.png), [DealerDesk](../../../test-results/clock-workshop/medium-final-retry/workshop-project-2.png) |
| Low preset room | [Low/reduced motion](../../../test-results/clock-workshop/low-final/hidden-workshop.png) |

## State, recovery and collision

One bounded simulation clock owns the reveal. Q, journal and pause freeze it,
including the gears, bell and chains. The full passage collider remains until
the complete reveal; it is never removed by a wall-clock timer. Skip opening and
reduced motion finish at safe clearance. Only the solved fact persists;
recovery/reload restores a solved passage fully open. Replay clears alignment,
attempts, assisted solve, workshop entry and reveal.

Version-two saves add clockAssisted and workshopEntered. Normalization preserves
previously earned summit Contact while rejecting unearned flags. The seven
existing checkpoints, movement motor and optional climb/rope route remain.
Artifacts require local range and the correct floor; exterior walls block their
interaction rays. Quick Portfolio remains available independently of the route.

## Verification

- `npm.cmd test`: **83 passed**, comprising 54 core/state/geometry cases and
  29 real-Rapier cases. New coverage includes all 27 symbol combinations, shared
  controls, assistance, bounded reveal timing/pause/reset/recovery, old saves,
  room entry, artifact range, door solidity, rays and stair ascent/descent.
- `npm.cmd run build`: strict TypeScript and production Vite build pass.
  The existing engine-chunk size warning remains; Rapier tests still emit their
  existing initialization deprecation notice.
- [Medium full route](../../../test-results/clock-workshop/medium-final-retry/result.json)
  and [Low/reduced-motion full route](../../../test-results/clock-workshop/low-final/result.json)
  pass with empty browser-error arrays. Both include the optional climb/rope,
  physical wrong/correct crank, shared journal controls, reveal pause/Q,
  three artifact details, summit, persistence/reset, audio and pointer lock.
- A subsequent [layout check](../../../test-results/clock-workshop/layout-final/result.json)
  validates the rebuilt portrait CTA, journal, Quick Portfolio and base movement
  after the final CSS correction. No gameplay code changed after the full routes.
- [Preservation check](preservation.json): **38 files unchanged**, checked against
  the Phase 0 SHA-256 manifest: legacy application, public/Blender assets and
  dependency lockfile. The exact check is [reproducible](check-preservation.mjs).

The first final Medium attempt caught the automated walker diagonally against
the solid notebook bench. Its failure evidence remains in
`test-results/clock-workshop/medium-final/`. Routing the walker around the open
south side passed; no collision was disabled. The final phone review also caught
the oversized introduction hiding Start mission; the CSS now anchors the card
above the bottom edge, and the harness checks button bounds and hit testing.

## Sources, cost and remaining work

Editable new sources are ArrivalArchitecture.tsx, ClockMechanism.tsx,
WorkshopArchitecture.tsx, workshopLayout.ts, mission/mechanism.ts and
ui/ClockControls.tsx. New geometry uses material batches; 80 chain links share one
instanced draw. Local warm lights add no shadow maps. Explicit cleanup owns new
geometry/materials/Canvas maps while preserving shared GLB textures.

The symbol atlas is 1024x256; each of three nameplates is 768x192. Their base
RGBA sizes total 2,818,048 bytes before mipmaps/driver allocation. These are
generated in the browser, with no downloaded texture, recording or new dependency.
[Provenance](../../asset-manifest.json) records the original code/Canvas work.
Private paving cropping removes exactly 264 old chamber-floor/stair/summit
triangles without mutating the loader cache or original export.

Browser performance files contain rounded diagnostic point samples, including
automation/capture overhead on one local AMD Radeon/Chrome host. Medium and Low
were initially launched concurrently; these runs establish functional evidence,
not sustained frame-time, transfer, memory or real-device acceptance. The room,
facades and older distant masses remain stylized procedural art. Further
environment polish, unfamiliar-user pacing, touch hardware and measured
optimization remain open. No deployment was performed.

Recovery: `backups/clock-workshop/pre-change-20261130T161805.zip` protects 82
pre-change source/test/script/document files; original assets remain protected by
the full Phase 0 archive. Extract into a separate directory to compare/restore.
