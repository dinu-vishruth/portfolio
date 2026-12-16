> Latest implementation: first-person viewpoint. Player renders an empty interpolation anchor, not Explorer. FollowCamera stays at eye height inside the capsule. Pointer lock releases on journal/pause; drag/touch remains available. ClockGate binds its animated gate and collider to project discovery. ExpeditionAudio synthesizes optional original ambience/foley. The bridge now has a real jump gap. Older third-person/asset notes below are historical.

# The Forgotten Citadel — architecture

## Scope and implementation status

V3 is a continuous explorable portfolio for static hosting, implemented locally against the user-approved `design/concepts/portfolio-exploration-v2.png`. About, Skills, Projects and Contact unlock through ordered physical discoveries; locked journal tabs show clues. The 2026-11-27 user revision supersedes the former always-open information plan. There is no separate portfolio mode. An original Blender environment and skinned explorer replace the mission blockout visuals. All 34 core/geometry/lifecycle/discovery/real Rapier tests and strict production build pass. In-app Browser is unavailable; a separate disposable headless Chrome is used for actual production rendering/input checks. See README for exact evidence and limits. The repository inspection below is the historical Phase 1 baseline, not the current asset inventory.

### Current integration boundaries

- `portfolio/discoveries.ts` defines notebook locations and height-aware proximity checks. `portfolio/content.ts` is the verified content source.
- `ui/FieldJournal.tsx` supplies About, Skills, project tabs/architecture/case studies, working resume and contact links in a native dialog. Closing restores canvas focus without checkpoint loss. Journal opening clears input and freezes physics.
- `ui/Interface.tsx` composes arrival identity, contextual read prompts, a restrained header, settings and summit contact. The J/header journal preserves discovered pages and shows clues for locked sections. Technical diagnostics/lab are hidden under settings.
- `portfolio/expedition.ts` defines chapter order, clues, the clock cipher and resilient local discovery saves. `game/store.ts` enforces physical proximity, progression order and cipher completion; opening a tab never grants discovery.
- `game/store.ts` adds `sceneReady`, `journalSection`, visited section bookkeeping and journal open/close actions. The scene stays mounted under the arrival screen. Completion presents Contact; closing returns exploration control.
- `world/architecture.ts` is the original batched geometry source; `scripts/prepare-blender-source.mjs` exports its authoring input. `scripts/build-blender-assets.py` creates packed Blender source, PBR-compatible material setup, clock meshes, original skinned explorer/actions and runtime GLBs. `scripts/optimize-glb.mjs` removes redundant image fallbacks, repacks buffers and verifies every Meshopt stream.
- `world/MissionWorld.tsx` loads the exported environment while retaining explicit tested Rapier colliders. `player/Explorer.tsx` loads a separate rig and crossfades in-place clips from locomotion state. It never owns capsule translation.
- `world/assetLoader.ts` bundles the Meshopt decoder locally. `world/Atmosphere.tsx` provides runtime sky/water; `game/GameCanvas.tsx` owns quality-aware lighting/shadows. The Blender preview's authoring ocean/lights are not duplicated in the runtime environment export.
- The original portfolio and movement tuning remain preserved. Additional colliders cover the new building, desks/bench and bridge rails; the real route suite passes with them.

## Repository inspection

Inspected on 2026-11-25 before edits:

| Existing item | Finding | Reuse decision |
| --- | --- | --- |
| Workspace `package.json` | Delegates all commands to `uncharted-portfolio` | Leave unchanged |
| `uncharted-portfolio/package.json` | Dependency-free native ES modules; custom Node HTTP server | Preserve its commands and output |
| `dist/world-gl.js` | Handwritten WebGL renderer and procedural mesh builder | Reference only; unsuitable for a skeletal/PBR production pipeline |
| `dist/world-scene.js` | Forest, explorer, fixed camera bearing, planar terrain-constrained movement | Reference experience; do not transplant controller |
| `dist/world.js` | Input, scene orchestration, markers, movement, rendering | Responsibilities split into modules in V3 |
| `dist/app.js` | Discoveries, dialog, stored journal, UI | Reuse content and interaction principles later; no React components to reuse directly |
| `dist/index.html` | Six portfolio note templates, identity and links | Extract verified facts into `src/portfolio/content.ts` |
| Existing assets | Generated forest WebP (~412 KB), compass SVG, resume PDF (~72 KB); no GLBs, rigs, animation clips, PBR sets or audio | Keep original assets untouched; reference resume source for Phase 5 |
| Existing validation | Syntax/content/asset checks, trail movement tests, HTTP smoke checks | Passed baseline tests and build |
| Git | Nested `.git` has no commits, branch `main`; existing files are untracked | No branch/worktree can safely isolate from a committed baseline |

Only one forest implementation is present. No distinct V1/V2 history or separate V1 source can be identified, and `uncharted-portfolio.zip` was left untouched. Do not assume absent versions have been recovered.

### Isolation

V3 lives in the sibling directory `forgotten-citadel-v3/`, outside the original nested Git repository. It has its own package file, output, dev server (5173), and preview server (5174). V1/V2 commands still use the original directory and port 4173. Nothing routes production traffic to V3. No deployment, Git commit, branch mutation, old dependency installation, or root-script change was performed. `legacy-integrity.json` records original file hashes; its test resolves them relative to the workspace for portability. Back up/commit each project deliberately when ready; V3 is not automatically tracked by the nested legacy repository.

## Stack and module boundaries

React 19 + TypeScript + Vite, Three.js + React Three Fiber 9, React Three Rapier 2, Rapier 0.19.2, and Zustand 5. The direct Rapier version matches the wrapper to avoid duplicate WASM engines. This is a new renderer alongside a dependency-free legacy renderer. Drei, GSAP and postprocessing are deferred until a milestone actually needs them.

```text
src/
  core/config.ts                  units, tuning, camera and quality settings
  game/store.ts                   low-frequency game/UI state (Zustand)
  game/runtime.ts                 mutable per-frame input/player/camera data
  game/GameCanvas.tsx             renderer, lighting, physics composition
  game/Telemetry.tsx              4 Hz metrics and adaptive DPR
  player/movement.ts              pure intent, acceleration, jump, gravity, state
  player/useInput.ts              keyboard/drag/scroll input and focus lifecycle
  player/Player.tsx               fixed-step Rapier adapter and respawn lifecycle
  player/PlaceholderExplorer.tsx  independent visual adapter
  physics/characterMotor.ts       capsule sweep/slide controller configuration
  camera/collision.ts             shared sphere-sweep query
  camera/FollowCamera.tsx         orbit, follow, interpolation and clearance
  checkpoints/checkpoints.ts     checkpoint definitions and progress rules
  world/course.ts                 visible geometry and collision source of truth
  world/World.tsx                  blockout, colliders and test markers
  ui/                            menu, HUD, diagnostics, native pause dialog
  portfolio/content.ts            sourced content; no gameplay integration yet
```

Add `traversal/`, `animation/`, `missions/`, `cinematics/`, `environment/` and `audio/` with their first concrete implementation. Avoid empty subsystems or a single giant game component.

## Simulation and ownership

The physics world runs at 60 Hz with render interpolation. A position-based kinematic capsule has radius 0.32 m and cylinder half-height 0.56 m (total height 1.76 m). The pure movement module returns desired displacement; Rapier's character controller sweeps it against explicit colliders and returns actual movement and grounding. Actual displacement drives speed/pose telemetry. The visual adapter never owns collision or movement.

Tune speed, acceleration, braking, gravity, air control, jump, terminal fall speed and camera limits centrally. Diagonal input is normalized. Turning follows the shortest angle with exponential easing. Jumps use a 120 ms buffer and 100 ms ledge grace period. Ground snap is 0.18 m; autostep is limited to 0.22 m, so larger test platforms require jumping. Upward collisions cancel ascent. This controller supports static collision; pushing dynamic bodies, crouching, moving platforms and complex slopes are not acceptance claims in Phase 1.

React state is not written on every rendered frame. `runtime` holds input and visual state; the HUD gets snapshots four times per second. All listeners and character-controller resources have cleanup paths. Scene geometries/materials use R3F ownership; locally created label textures are explicitly disposed.

### State contracts

Current flow: `MENU → LOADING → EXPLORING ↔ PAUSED`, `EXPLORING → RESPAWNING → EXPLORING`, and summit-only `EXPLORING → COMPLETED`. The scene prewarms under the HTML arrival overlay; MENU freezes physics. Starting waits for the player reset before accepting movement. Completion opens Contact; closing returns exploration control. Journal reading pauses physics independently of the route state. Native dialog cleanup restores canvas focus after modal inertness is removed. Blur/hidden tabs clear input and pause. Level changes remount the canvas, while the GLB loader cache retains reusable resources.

Movement states are `IDLE`, `WALKING`, `SPRINTING`, `JUMPING`, `FALLING`, `LANDING`. `Explorer.tsx` maps them to the exported Idle/Walk/Run/Jump/Fall clips and crossfades with AnimationMixer. The capsule remains the sole translation owner. The old procedural placeholder is retained as reference source.

Future state transitions add `INTRO_CINEMATIC`, `CLIMBING`, `LEDGE_HANGING`, `GRAPPLING`, `SWINGING`, `INTERACTING`, `FINAL_CINEMATIC` and `COMPLETED`. Each traversal action must own capsule movement exclusively, suppress locomotion input, publish its animation intent, and return control through one transition. Keep UI pause state separate from traversal phase so resuming preserves the active action.

### Character replacement contract

Replace only `PlaceholderExplorer` with a GLB component. Use meters, feet at local -0.88 m, forward local -Z, pivot at capsule center. Retarget animations in Blender, use in-place locomotion, and consume speed, facing, grounding and semantic state. Crossfade with `AnimationMixer`; do not feed independent root motion into a body already driven by the motor. Add climb/swing animation states later. Imported bone axes may require a wrapper rotation; do not change controller orientation to accommodate the model.

### Camera

Drag-to-orbit (no pointer-lock dependency), bounded pitch, wheel distance, smooth position interpolation, and a look target based on the interpolated player transform. A 0.24 m sphere sweeps toward the intended camera, then a second sweep clamps the interpolated result. It queries fixed course colliders and ignores the player. Inward clearance correction is immediate; outward recovery eases. Reduced-motion mode shortens follow easing; no shake or head bob is present. Dynamic occluders and cinematic camera overrides are future work. Extremely tight spaces may bring the camera close enough to obscure the avatar; this needs manual visual review.

### Checkpoints

The lab retains courtyard and upper terrace checkpoints. The mission defines harbor street, western rooftop, tower crossing, clockwork chamber and summit in `world/mission.ts`. Checkpoint lookup/reach functions accept an explicit level and default to the lab. Mission unlocks must be sequential, grounded and at the correct height. Progress cannot regress. Reaching the summit freezes physics and shows completion/replay. Falling below -9 m or leaving safety bounds briefly enters recovery, teleports to the saved checkpoint, clears velocity/input, resets camera interpolation and faces the route north. R restarts locally. No persistent save or portfolio discovery state is implemented.

Mission surfaces share one manifest across rendering and headless physics tests, including rotation, visibility and collision flags. Stair visuals use smooth 18-degree collision ramps extending into approach/landing floors. `resolveMotion` retains horizontal intent during grounded upward movement; otherwise feeding projected uphill speed back into acceleration could stall against the grounding probe. Wall and airborne momentum resolution remains in place. Movement tuning and Rapier motor configuration are unchanged. Decorative coastal silhouettes are intentionally non-playable and do not have collision.

## Content, accessibility and fallback

Current HTML establishes identity, skills, two project descriptions/live URLs, GitHub, LinkedIn, email and a resume source. It does not establish education/certification/achievement lists or individual repository URLs. `Examly` is mentioned in the brief, while the source calls its project MCQ Generator; preserve the known name until verified. Do not fill missing fields with invented qualifications. The centralized config is prepared for Phase 5 and is not a journal implementation.

The current HTML-first field journal is keyboard accessible and independent of WebGL and route progress. It supplies all verified content inside the same portfolio experience, with no separate Recruiter Mode. The live scene prewarms under the arrival identity. Scenery failures retain journal/project/contact access. A responsive dialog and coarse-pointer movement controls are implemented; actual touch-device validation and screen-reader gameplay are not claimed.

## Performance and deployment strategy

Current measures: explicit cuboid collision meshes, one reusable level manifest, fixed-step physics, no texture downloads or audio, capped DPR, 512/1024/2048 shadow presets, optional disabled shadows, restrained lighting/fog, lazy engine import, and a sustained-low-FPS DPR downshift to a floor of 0.75. No FPS, frame-time, payload or memory target has been measured in a browser in this session.

Future targets: 60 FPS capable desktop; 30 FPS supported low-end; initial compressed transfer under 10–15 MB where feasible. Track actual cold transferred bytes, median/p95 frame time, draw calls, triangles, texture memory, and peak WASM/JS/GPU memory. Profile representative GTX/RTX/integrated hardware and an actual mobile device. Treat budgets as hypotheses until measured. Warm-up and shaders must be included in reports.

Asset pipeline: Blender source → normalized meter-scale GLBs and simple named colliders → Meshopt/Draco geometry and KTX2 textures → self-hosted decoders → progressive level chunks. See ASSETS.md. Use instancing for background reuse, LOD/culling for non-playable scenery, baked indirect/AO, one tuned shadow light, texture atlases, limited transparent effects, and explicit disposal on level unload. Add postprocessing only after frame-time evidence permits it.

Vite output is static `dist/` with relative asset paths. Netlify can use this directory as base, `npm run build`, publish `dist`; another static host works too. No backend, secrets or API keys are required. Do not replace the legacy Site manifest before V3 release is authorized. WebGL2, WASM, JS and a current browser are required for the course.

## Technical references

- [React Three Rapier compatibility and fixed-step API](https://pmndrs.github.io/react-three-rapier/).
- [Rapier character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/) for swept movement and grounded contact.
- [Rapier scene queries](https://rapier.rs/docs/user_guides/javascript/scene_queries/) for camera clearance; pinned package types take precedence over newer online API versions.

## Validation gate

See README.md and `test-results/browser/` for current verification evidence. Automated physics and rendering checks do not establish final art fidelity or hardware performance. The implementation follows the approved explorable-portfolio direction; future art refinement should use the same board. Original portfolio integrity remains tested, and no hosting change was made. Assisted rope/climb mechanics and final device profiling remain separate outstanding work.
