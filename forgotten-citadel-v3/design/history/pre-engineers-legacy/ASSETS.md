> First-person update: the runtime uses the environment GLB and original synthesized Web Audio ambience/foley. The old explorer is retained only in authoring files and is not downloaded. Character sourcing was cancelled by the user. No Uncharted game models, recordings, music or logos are used; a visible inspiration credit identifies Uncharted.

# The Forgotten Citadel — asset register and pipeline

## Actual integration status

**Current integration, 2026-11-27:** the approved portfolio design is implemented with original Blender-authored environment and explorer GLBs, generated material textures and the user's existing resume. The latest geometry pass adds closed gables, roof seams, facade ivy and coastal headlands through the same source pipeline. No third-party character pack, architecture kit, scanned PBR library, HDRI or audio has been acquired. Historical candidate sources below remain unacquired. The approved reference, full texture prompt, source paths and processing are recorded in `design/asset-manifest.json`.

| Current asset | Source / creator | Format / provenance |
| --- | --- | --- |
| Coastal citadel environment | Original `src/world/architecture.ts` and Blender Python, authored for this project | `public/assets/models/citadel-environment.glb`; Meshopt-compressed geometry and embedded WebP |
| Rigged explorer and five clips | Original `scripts/build-blender-assets.py`, authored for this project | `public/assets/models/explorer.glb`; skinned mesh with Idle, Walk, Run, Jump and Fall |
| Editable scene | Blender 5.3.0, generated from the above source | `design/blender/forgotten-citadel.blend`; packed images, rig, camera/lights, collision references |
| Material atlas | Built-in image generation; exact prompt in asset manifest | `public/assets/textures/coastal-material-atlas.png`; sandstone, terracotta, timber, paving |
| Material normal maps | Luminance-derived approximations generated during Blender processing | Authoring tiles in `design/blender/textures/`; not measured or scanned PBR maps |
| Resume | Unmodified copy of user's existing PDF | `public/assets/Dinuvishruth_NV_AI_Engineer.pdf`; working download |
| UI/icons | Original CSS/SVG and local Georgia/Segoe UI/system fonts | No font CDN, icon library, or third-party imagery required |

The table below records retained Phase 1 source, not the active final art:

| Included asset | Source | Creator | License / attribution | Format | Use |
| --- | --- | --- | --- | --- | --- |
| Test courtyard, platforms, walls and boxes | `src/world/course.ts`, `src/world/World.tsx` | Original code authored for this project | Project-owned source; no third-party visual asset attribution | Procedural meshes/cuboids | Phase 1 collision/movement course |
| Explorer placeholder | `src/player/PlaceholderExplorer.tsx` | Original code authored for this project | Project-owned source; no third-party model attribution | Procedural meshes | Replaceable Phase 1 avatar; no skeleton |
| Test labels | `src/world/World.tsx` | Original code authored for this project | No downloaded font; uses browser monospace font | Runtime CanvasTexture | Test-site identification |
| UI artwork/type | `src/styles.css` | Original CSS; local system fonts | No third-party image or font downloads | CSS / system font stack | Phase 1 menu/HUD |

Legacy forest artwork and compass remain in the original portfolio and are not used by the new scenery. Only the user's existing resume was copied, unchanged, to a working public asset path.

## Researched candidates — not acquired

Official source pages were checked on 2026-11-25. Exact files, individual artist names not exposed by readable pages, downloaded license copies and attribution strings must be recorded at acquisition. Candidate status does not grant approval to integrate a file with unknown rights.

| Candidate / source URL | Creator | License and required attribution | Required acquisition format | Intended usage / status |
| --- | --- | --- | --- | --- |
| [Mixamo character and animation catalog](https://www.mixamo.com/) | Adobe/Mixamo; record exact selected character/clip credits after sign-in | [Adobe FAQ](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) allows royalty-free personal/commercial/nonprofit project use. This is **not CC0**. Retain the applicable terms and do not distribute a standalone asset library. | Rigged FBX with skin once; matching animation FBX without skin; convert to GLB in Blender | Human explorer and in-place locomotion, later climb/swing clips. No specific character has been acquired or retargeted. Adobe ID/manual download required. |
| [Universal Animation Library](https://quaternius.itch.io/universal-animation-library) | Quaternius; retain pack's exact contributor credits | Inspect the selected download's actual license before integration; no pack contents downloaded or license file archived here | FBX/GLB as provided; normalize rig and export animation GLBs | Alternative retargeting source; compare realism and available clips before choosing. Do not assume every required traversal clip exists. |
| [Sandstone Blocks 05](https://polyhaven.com/a/sandstone_blocks_05) | Poly Haven; individual credited artist must be captured at acquisition | [CC0](https://polyhaven.com/license); attribution not required, source credit appreciated | 1K/2K base-color, OpenGL normal, AO/roughness/metal packed map; PNG/JPG originals, KTX2 runtime | Weathered sandstone surface; not an architecture mesh. Not downloaded. |
| [Wood Planks](https://polyhaven.com/a/wood_planks) | Poly Haven; individual credited artist must be captured at acquisition | [CC0](https://polyhaven.com/license); no required attribution | 1K/2K PBR maps, OpenGL normal, packed ORM; KTX2 runtime | Timber/roof/platform detail. Not downloaded. |
| [Rock Face 02](https://polyhaven.com/a/rock_face_02) | Poly Haven; individual credited artist must be captured at acquisition | [CC0](https://polyhaven.com/license); no required attribution | glTF/Blend, optimized GLB with simple colliders and 1K/2K maps | Coastal cliff/background mesh candidate. Not a building kit. Not downloaded. |
| [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | Greg Zaal (original), Jarod Guest (sky edits) | [CC0](https://polyhaven.com/license); no required attribution | 1K/2K HDR or EXR; prefilter for runtime | Test lighting reference; midday sky may not suit final golden hour. Not downloaded. |

No licensed Mediterranean building kit or clockwork pack has been selected. Select and verify one in Phase 4, or author original modular walls/arches/roofs/gears in Blender. Do not imply an entire city can be sourced from a sandstone texture. Sketchfab downloads require asset-specific license checks; a downloadable preview is not evidence of commercial-use rights.

## Manual acquisition instructions

1. For a human, open Mixamo with an Adobe ID and select a realistically proportioned adventure-compatible model with practical boots/clothing. Save its exact name, catalog/source URL, creator, terms and download date. Download a skinned T/A-pose FBX. Download Idle, Walking, Running/Sprinting, Jump, Fall and Landing clips on that same rig, using in-place variants where offered. Source climb, ledge and rope clips separately when Phase 3/4 requirements are clear. Do not fabricate unavailable clip coverage.
2. Import into Blender. Normalize meter scale, forward -Z and up +Y on export. Check bone names, rest pose, skin weights and backpack clipping. Strip unused materials/actions and keep one skeleton. Export a GLB with embedded textures and named clips; start with 25–50k character triangles and 1K/2K maps, then profile. No current code loads an `explorer.glb`; replace the visual adapter as part of the animation milestone.
3. Open each selected Poly Haven page, select 1K or 2K and the required maps/model format, record the displayed author and CC0 source in this register, and retain the download/license locally. High-resolution source archives are not browser payloads. For the HDRI choose the small resolution intentionally; the page's default download may be tens of MB.
4. Author/optimize architecture in Blender with reusable modules and coherent texel density. Export render geometry separately from named simple box/convex collision geometry. Apply scale, remove hidden faces, verify normals/tangents and create LODs/background silhouettes. Preserve the original `.blend` source outside runtime bundles.
5. Save runtime assets under `public/assets/` with an explicit consumer and provenance record. Current original exports are under `models/`, the generated source atlas under `textures/`, and the user's resume at the asset root. Add source/creator, license/attribution where relevant, format, bytes, use, modifications and date for any future acquisition. Do not describe the candidate downloads above as included.

## Runtime asset policy

- Prefer GLB with Meshopt or Draco compression after testing skin/animation compatibility. Self-host matching decoder files; do not rely on an undocumented CDN.
- Convert textures to KTX2/Basis, use sRGB for base-color and linear space for normal/ORM, and keep normal convention consistent (OpenGL). Avoid full-size EXR/displacement textures in browser scenes.
- Reuse materials and instance repeated modules; simplify shadow casters and all collision meshes. Bake AO/indirect light where possible; don't bake specular lighting into base color.
- Partition the mission for progressive load: menu/recruiter first, street/character next, tower/background detail later. Show progress and graceful retry rather than making contact information wait on a large asset pack.
- Audit compressed transfer, decoded texture memory and frame times. The 10–15 MB initial target remains a budget, not a measured result. Do not ship default 4K/8K libraries indiscriminately.
- Future audio must have exact source/license records. Use user-gesture opt-in, gain/mute controls and original or compatible licensed recordings. No audio is included now.

## Software versus visual assets

React, Three.js, Fiber, Rapier, Zustand, Vite and TypeScript are software dependencies, not third-party art. Preserve their license notices in distribution. Dependencies and a lockfile are present. Blender 5.3.0 at `D:\blender.exe` was used to create source and runtime files. Native-render preview and browser screenshots are separate artifacts and must not be presented as interchangeable performance evidence.
