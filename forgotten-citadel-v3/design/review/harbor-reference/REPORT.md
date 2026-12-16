# Harbor visual reference area — 2026-11-30

The next roadmap stage is implemented locally for review: one harbor area around
the entrance, notebook and damaged stair, with a shared lighting foundation.

## Visible changes

- Continuous wedge-shaped arch stones, layered piers, plinths and restrained
  rubble replace the disconnected box arch. Large pieces have solid proxies.
- A short masonry back frames the notebook. A smaller bronze lantern sits on
  its left, clearing the eastern approach. Curved pages carry original fictional
  clock/line sketches; brass corners and a darker cover finish the journal.
- The repair timber is a three-board panel with straps and nail heads, resting
  on a grounded, braced carpenter's rack. The original placement clock and final
  plank collider remain in charge of repair; its idle pose/aim point now match
  the rack instead of the former unsupported, steeply tilted panel.
- Warm limestone/wood tints and metric texture UVs establish the local material
  scale. Sky, sea highlights, directional sunlight, hemisphere fill and fog now
  share one sun direction, palette and bounded summit-dusk transition. The key
  shadow target still follows the player; Low still disables its shadows.

## Visual review

The concept remains the environment/material reference; its third-person avatar
is superseded by the established first-person brief. No character or new district
was added. The before/after arrival views use the same harness camera framing:

| View | Evidence |
| --- | --- |
| Harbor before this phase | [Previous harbor](../../../test-results/targeting-guidance/medium-pass/harbor-desktop.png) |
| Harbor after this phase | [Medium harbor](../../../test-results/harbor-reference/medium-final/harbor-desktop.png) |
| Low preset | [Low harbor](../../../test-results/harbor-reference/low-final/harbor-desktop.png) |
| Entrance masonry | [Entrance close-up](../../../test-results/harbor-reference/medium-final/harbor-entrance-detail.png) |
| Notebook sightline | [Notebook close-up](../../../test-results/harbor-reference/medium-final/harbor-notebook-detail.png) |
| Supported repair panel | [Timber close-up](../../../test-results/harbor-reference/medium-final/harbor-timber-detail.png) |
| Shared dusk at the destination | [Summit](../../../test-results/harbor-reference/medium-final/summit-contact.png) |

Canvas-only captures were inspected alongside normal UI/portrait screenshots.
This is a bounded original art refinement. The older foliage, facades and
distant masses remain an initial art pass; user art acceptance and photorealistic
close-up fidelity are not established by these captures.

## Assets, ownership and cost

Editable sources are `src/world/harborArt.ts`, `HarborReference.tsx`,
`harborDesign.ts`, `HarborRepair.tsx`, `SceneLighting.tsx` and `lighting.ts`.
The GLB and Blender sources remain unchanged. Private iron/glow geometry removes
exactly 80 + 12 old bench-lantern triangles; the cached source remains reusable.
The existing 38-triangle damaged-stair crop is unchanged.

[artifacts.json](artifacts.json) records **9,204 triangles**, eight static material
batches and two moving-panel batches, with **1,214,928 bytes of geometry
attributes**. These are replacement-batch artifact figures, not a net scene
increase, rendered-frame count, or total memory measurement. Nineteen fixed
proxies represent arch piers/stones, the short back wall and the rack; smaller
ornaments remain non-solid.

Existing embedded stone/wood/iron maps are shared. New bronze/clay/foliage/glass
materials and journal drawings are original project work. The 512x384 Canvas page
map has 786,432 base RGBA bytes, generated locally with no texture download.
Materials, geometry and the owned page map have explicit disposal; shared GLB
textures are not disposed by the new area. No new dependency, third-party visual
asset or recording was integrated. [Asset provenance](../../asset-manifest.json)
records the sources. The existing luminance-derived normals are not scanned PBR.

## Validation

- `npm.cmd test`: **74 pass**, comprising 48 core/state/content/geometry/visual
  checks and 26 real-Rapier cases. Added coverage verifies bounded batches/UVs,
  upward-facing pages, panel dimensions, lighting continuity/reset, exact private
  GLB cropping, solid piers, preserved target sightlines and safe notebook exit.
- `npm.cmd run build`: strict TypeScript and production Vite pass. The existing
  large engine-chunk warning and Rapier initialization deprecation remain.
- **Medium/normal-motion and Low/reduced-motion full Chrome routes pass**, with
  zero application errors: [Medium result](medium-result.json),
  [Low result](low-result.json), [combined record](result.json).
  Both include the plank, optional climb/mantle/rope, wrong/correct cipher,
  gate pause/Q, summit/contact, resume, reload/reset and graphics fallback.
  Low intentionally omits animated plank-pause checks because reduced motion
  settles the plank immediately; its `plankPauseAndQuick: false` is not a failure.

The first browser attempt stopped at an optional-climb camera aim: the coarse
walker had arrived away from its nominal x, while the harness still aimed at a
fixed x. It now aims at the authored handhold from the actual capsule position.
No climb range, movement constant or targeting rule was loosened.

A later browser run exposed a real layout regression: the original 2.9 m back
wall and existing bench trapped diagonal motion at approximately
`(-2.955, .904, 7.905)`. A real-Rapier test reproduced the failure before the fix.
Shortening the wall to 2.1 m and ending its cap earlier leaves the eastern exit
open. The regression test and both final routes pass afterward. Earlier browser
attempts remain under `test-results/harbor-reference/medium/`,
`medium-verified/` and `low/`; final evidence is in `medium-final/` and `low-final/`.

The in-app Browser exposed no connections, so the existing isolated headless
Chrome harness was used. The final variants ran concurrently on the same desktop
GPU. Their FPS/loading point samples are not a controlled performance benchmark,
real touch-device validation or evidence of a 2–3 minute human playtime.

## Preservation and next stage

The verified pre-change archive
`backups/harbor-reference/pre-change-20261130T141503.zip` (workspace-relative)
contains 75 source/test/script/document files. The Phase 0 archive remains the
complete earlier asset recovery point. [preservation.json](preservation.json)
verifies 37 legacy/public/Blender files and the lockfile unchanged against Phase
0 hashes. Hosting is unchanged and this pass remains local; the existing Git
metadata permission limitation still applies.

The next implementation stage is the central mechanism/destination: the physical
clock puzzle/payoff and workshop premise. Broad environmental art, unfamiliar-user
pacing, real-device/performance acceptance and intentional V3 release hosting
remain open. This pass does not claim those stages complete.
