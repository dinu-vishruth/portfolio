# The Engineer's Legacy: asset inventory and technical-art plan

> Phase 0 clarification (2026-11-29): this is an asset plan, including unacquired candidates and proposed budgets. The current exported GLB is 8,964,996 bytes, 32 meshes, 16 materials and 138,998 triangles; runtime adventure dressing adds 123,076 source triangles. Earlier 14-batch/134,958 counts are pre-export figures. See [PHASE0_BASELINE](PHASE0_BASELINE.md) for measurements; no new asset is integrated in Phase 0.

Inventory date: 2026-11-27. Existing assets and researched candidates are deliberately labeled separately. No external art pack is downloaded or integrated in Increment 1. Final scene quality remains an art deliverable, not a consequence of choosing a source URL.

## Existing assets and reuse decisions

| ID | Existing source | Present role | Decision |
| --- | --- | --- | --- |
| ENV-BASE | `public/assets/models/citadel-environment.glb` | About 8.96 MB environment; embedded WebP and Meshopt. Source static geometry is 134,958 triangles in 14 material batches before clock additions. | Keep as playable baseline and background/blockout. Replace close-up hero architecture selectively rather than wholesale rebuilding collision. |
| ENV-AUTHOR | `design/blender/forgotten-citadel.blend`; `src/world/architecture.ts`; Blender/export scripts | Editable original environment with repeatable generation. | Reuse workflow; preserve a last-good export before regeneration. Separate new interactive parts from static batches. |
| MAT-ATLAS | `public/assets/textures/coastal-material-atlas.png` | Generated sandstone, roof, wood and paving source atlas; about 3.72 MB. Its tiles/normals are embedded in exported GLBs. | Retain for background. Replace hero surfaces with coherent PBR sets; luminance-derived normals are insufficient for final close-ups. Do not count this source PNG as an additional initial request when only the GLB uses embedded tiles. |
| SKY-SEA | `src/world/Atmosphere.tsx` | Shader sky/clouds, moving water, marine haze and dusk transition. | Reuse, then calibrate exposure, fog/sky color agreement and the final view. No extra playable islands. |
| LIGHT | `src/game/GameCanvas.tsx` | ACES tone mapping, warm directional shadow, hemisphere fill and quality presets. | Reuse infrastructure. Replace overly uniform illumination with scene-specific contrast, AO/baked indirect fill and stable shadow coverage. |
| COLLISION | `src/world/mission.ts`, `src/physics/characterMotor.ts` | Shared primitive proxies, stairs, bridge, gate and checkpoints. | Preserve motor and manifest-driven tests; change only the affected layout proxies per increment. |
| CLOCK-BASE | `ClockGate.tsx`, `ClockInscription.tsx`, static brass meshes | Simple animated metal gate and inscription; dialog cipher. | Keep as temporary test output. Replace final gate, gear/chain assembly and drums with authored separate objects. |
| AUDIO-BASE | `src/game/ExpeditionAudio.tsx` | Original synthesized surf/wind, footsteps, landing and mechanism thud. | Keep optional audio lifecycle. Add a proper bell, stone scrape, chain and plank contact in the reveal stage. No Uncharted recordings. |
| UI | `src/ui`, inline SVG, local system fonts | Native journal/settings dialogs, touch controls, resume/contact. | Reuse focus/input behavior and professional content. Reduce adventure-facing website language and global counters over later stages. |
| RESUME | `public/assets/Dinuvishruth_NV_AI_Engineer.pdf` | User's existing unmodified PDF. | Reuse and verify response; never gate Quick Portfolio access to it. |
| AVATAR-OLD | `public/assets/models/explorer.glb`; older explorer sources | Retained authoring asset only, about 0.49 MB; not requested by the first-person runtime. | Do not integrate, download or prioritize character work. First person remains mandatory. |

Artifact sizes are decimal on-disk figures, not measured cold transfer, GPU allocation or frame-time results.

## Asset work order

| Priority / ID | Asset set and quantity | Source strategy / status | Runtime treatment and acceptance |
| --- | --- | --- | --- |
| P0 HARBOR-KIT | 2 wall variants, 1 deep arch, corner/quoin set, door/shutters, roof/eaves, damaged stair supports | Original Blender hero kit or a demonstrably licensed coherent architecture kit; no external kit selected yet. | Match meter scale and texel density. Real jamb/reveal thickness, beveled wear and grounded contact. Reuse components instead of a monolithic city pack. |
| P0 PLANK | One loose/placed timber, two supports, controlled splinters | Original Blender object; not authored yet. | Named pivot, final endpoints and separate final collision proxy. Placement actor is not merged into the static stone mesh. |
| P0 HARBOR-PROPS | Journal, lantern, 2 barrel variants, rope/cleats, 1 crate cluster | Existing original notebook/lantern can be refined. Barrel candidate below; other exact downloads pending. | At most a few functional clusters. Collision only where the player can reach them; keep circulation clear. Instance repeats. |
| P1 WORKBENCH | One bench, drawers, 3-5 tool/sketch props | Refine/replace original desk with a purpose-built original or licensed set. | One readable hero cluster in shade. Share an atlas; high-detail tool backs are culled/omitted when unseen. |
| P1 CLOCK-PUZZLE | 3 symbol drums, crank, inscription slab, shaft housing | Original authored mechanical assembly; pending. | Consistent glyph orientation, named pivots/targets, detent rotations and generous interaction volumes. Inscription transcription matches symbols exactly. |
| P1 MECHANISM | 3-5 meshing gears, 2 guided chain runs, bell/yoke, stone doorway/recess | Original mechanical hero assembly; pending. | Separate animated parts, physically plausible gear ratios and chain attachment. Use instanced links; collision only on the moving doorway/swept boundary. |
| P1 WORKSHOP | Enclosure modules, 3 artifact alcoves, side stair, a few storage props | Reuse modular kit and new original room layout; not implemented. | True interior behind the door, with a clear route to the balcony. Bake or simplify indirect lighting and occlude hidden rooms. |
| P1 ARTIFACTS | Examly indexer, optical sentinel device, DealerDesk ledger/drawer mechanism | Three original bespoke artifacts; not implemented. | Distinct recognizable silhouettes, truthful short labels and separate inspect volumes. No arbitrary collectible look or modern generic glowing screens. |
| P1 ROCK-COAST | 2-3 near-coast rock meshes and a few distant silhouette variants | Licensed scan candidates or original refined meshes; shortlist below. | Decimate/LOD aggressively, remove unseen undersides, retain silhouette near the harbor and balcony. Background mountains stay cheap and hazed. |
| P2 FOLIAGE | Ivy sections, roots/vines, 1-2 planter species | Refine original foliage or licensed atlas; exact external set pending. | Rooted growth and supporting stems, limited alpha overdraw; no floating leaf columns. Cap shadow casters and small foliage density on Low. |
| P2 DRESSING | Ropes, lantern variants, chipped coping, small decals, restrained tower cloth | Original/refined kit; new imported sources must be recorded. | Dirt/salt/dampness follow exposure and gravity; avoid uniform repetition and unrelated clutter. Cloth animation is subtle and optional. |
| P2 AUDIO | Bell, chain rattle, stone scrape, timber contact, sheltered workshop ambience | Original synthesis/recording or selected CC0/compatible recordings. No exact downloads acquired. | Short mono positional effects, controlled tails, global opt-in/mute, no logic dependence on sound. |

## Verified source shortlist, not acquired

These primary pages were checked during planning. Source-file inspection, exact variant choice, author credits, download hashes and optimization are still required at acquisition.

| Candidate | Primary source / rights | Intended use | Status |
| --- | --- | --- | --- |
| Sandstone Blocks 05 | [Poly Haven material](https://polyhaven.com/a/sandstone_blocks_05), under [Poly Haven CC0 terms](https://polyhaven.com/license) | Hero masonry material candidate; evaluate block scale against the custom arch/stone kit. | Page verified; maps not downloaded or applied. |
| Wood Planks | [Poly Haven material](https://polyhaven.com/a/wood_planks), same CC0 terms | Weathered timber candidate for the bridge, plank and workbench. Diffuse, OpenGL normal and roughness/ARM maps are listed. | Page verified; maps not downloaded or applied. |
| Wine Barrel 01 | [Poly Haven model](https://polyhaven.com/a/wine_barrel_01), creator James Ray Cock; same CC0 terms | Real barrel prop candidate. Listing offers glTF and other formats and approximately 11K source triangles. | Source listing verified; inspect and simplify before use. Source triangle count is not the shipping budget. |
| Other PBR materials/models | [ambientCG license](https://docs.ambientcg.com/license/) states its downloadable assets use CC0 | Alternate coherent material source where a specific selected item suits stone/metal/paving. | Library rights verified; no individual replacement asset selected. |

Poly Haven's license permits use and redistribution of its assets, including commercial projects; attribution is appreciated rather than required. Retain source/author records anyway. A texture source does not provide a Mediterranean architecture kit. Do not label unsourced marketplace previews, paid assets or game extractions as included.

## Per-asset provenance record

Before integration, extend the JSON manifest with: ID, source URL, creator, exact license/version and archived terms path, attribution text if required, acquisition date, original files, SHA-256, format, triangles, texture dimensions/color space, intended consumer/zone, conversion/decimation steps and final bytes/hash. Separate source archives from runtime exports. Include a screenshot from the actual browser consumer, not just the marketplace render.

## Proposed browser budgets

These are acceptance targets to measure on named test hardware, not results already achieved. Prefer replacing existing bytes/detail with better assets over increasing total density.

| Resource | Initial target |
| --- | --- |
| First interactive harbor transfer | <=12 MB compressed network transfer on a cold cache; measure engine/model/texture/audio separately |
| Full mission art transfer | <=22 MB total, with workshop art prefetched after early progress; never block Quick Portfolio |
| Main visible geometry | Desktop roughly <=350K triangles, brief mechanism peak <=500K; Low/touch target <=200K through LOD/culling |
| Draw submissions | Desktop <=100 during exploration, <=140 at reveal; Low/touch <=70, with shadow pass cost reported separately |
| Texture allocation | Budget <=192 MiB desktop and <=96 MiB Low/touch, plus explicitly measured framebuffer/shadow overhead |
| Texture sizes | 1K shared prop maps; 2K only for close hero sets that justify it; no routine 4K/8K downloads |
| Dynamic shadows | One shadow-casting key at most; 1024-2048 map by preset; local practical lights use emissive/baked fill before additional shadow lights |
| Reveal effects | About 128 dust particles on Low / 256 on High; instanced chain links, no unconstrained rigid-body gear simulation |
| Audio | Stream/decode a small selected set; aim <=1 MB compressed initial optional audio and <=12 MiB decoded working set |
| Frame time | Proposed desktop 60 FPS with p95 <=16.7 ms; touch/Low 30 FPS with p95 <=33.3 ms on the chosen devices |

Native GLB/WebP plus local Meshopt works today. KTX2/Basis and progressive zone loading are future optimizations and need an actual loader/export integration; do not mark them implemented. Keep base color in sRGB, normals/ORM linear, use OpenGL normal convention, apply scale and validate bounds/pivots/UVs. Pack AO/roughness/metal channels when suitable. Do not ship displacement or full-resolution HDR sources in runtime folders.

## Quality and validation gate

Review the same eye-level harbor, workbench, clock and balcony frames after every art replacement. Inspect close-up scale, tiling, normal strength, silhouettes, believable support/contact and lighting contrast. Validate each GLB with the actual local decoder before replacing the last good file. Measure cold transfer and frame-time percentiles rather than treating a high headless FPS snapshot as a benchmark. Real touch devices and broader GPUs remain an explicit validation task.
