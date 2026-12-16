# Repository audit: The Engineer's Legacy

> Historical audit (2026-11-27). Current commands, Git protection, architecture and fresh checks are in [PHASE0_BASELINE](PHASE0_BASELINE.md) and [ARCHITECTURE](../ARCHITECTURE.md). Do not interpret old counts or repository state below as current.

Inspection date: 2026-11-27. Scope: `forgotten-citadel-v3`, with read-only verification of project metadata through connected GitHub. The workspace parent is not a Git repository. `uncharted-portfolio` is the older separate portfolio; its integrity test passes and its source/hosting are outside this change.

## Baseline evidence

Before changes, `npm.cmd test` passed 34 tests (19 core/content/geometry/lifecycle, 15 real Rapier cases) and `npm.cmd run build` passed TypeScript and Vite. The build reports the existing large engine chunk; Rapier reports an initialization deprecation notice. The saved browser baseline records first-person rendering, pointer lock, sound startup, full route and zero application console errors. These checks establish the baseline, not AAA visual quality or target mission duration.

Package manifest: React 19, Three.js 0.181, React Three Fiber 9, React Three Rapier 2.2, Rapier compat 0.19.2, Zustand 5, TypeScript 5.9 and Vite 7. The lockfile is present. The preview route is `127.0.0.1:5174`; restricted-session dev prebundling can fail, so build/preview is used for verification.

## Rendering, assets and generation

`App.tsx` lazy-loads `GameCanvas.tsx` behind a game error boundary. The scene uses a WebGL Canvas, ACES tone mapping, hemisphere fill, a moving-target directional shadow, and three quality presets. `Atmosphere.tsx` renders original sky/cloud/water shaders and a checkpoint-driven dusk presentation. `Telemetry.tsx` reports 4 Hz diagnostics and can reduce DPR after sustained slow frames.

`MissionWorld.tsx` loads one environment GLB through `CitadelAssetLoader`, which installs a locally bundled Meshopt decoder. Environment render meshes are separate from explicit Rapier collision proxies. `architecture.ts` builds original geometry batched by material; `prepare-blender-source.mjs` exports it into Blender input; `build-blender-assets.py` creates the editable packed scene and runtime GLBs; `optimize-glb.mjs` strips fallback images, repacks and verifies compressed streams. The generator overwrites generated assets, so preserve last-good authoring/export copies before an art pass.

Current art is a useful working blockout with textures, not a final Mediterranean hero kit. Repeated slabs, thin/open architectural treatment, primitive-looking gear rings and faceted near cliffs are the primary visual weaknesses. The generated atlas uses approximate normals rather than scanned PBR data. The scene has no enclosed hidden workshop, full stone-door reveal, moving chains, bell or authored dust sequence.

## Movement, collision and camera

`Player.tsx` runs a kinematic capsule in fixed-step Rapier. `movement.ts` handles acceleration, braking, camera-relative intent, jump buffering, coyote time and vertical response. `characterMotor.ts` owns slide, slope, autostep and snap-to-ground configuration. Preserve these tested constants and one-owner displacement architecture.

`FollowCamera.tsx` places the eye inside the interpolated capsule at about 1.65 m standing height, 72-degree FOV, with limited walking bob. `useInput.ts` supplies pointer lock, drag fallback, keyboard controls, blur/pause handling and clear-on-modal transitions. Touch stick/jump input exists; actual touch hardware validation is outstanding. No runtime character model is loaded. The older Explorer source/GLB is authoring history only.

`world/mission.ts` supplies render/collision boxes, smooth proxies beneath visual stairs, a real broken bridge and five ordered checkpoints. `checkpoints.ts` advances only at the next grounded landmark and correct elevation. `Player` recovers through its existing teleport path. Its legacy `Level` union is MISSION/LAB; LAB is a technical test course, not a mission chapter. Keep the redesigned adventure in the single MISSION scene.

## Puzzle and UI limitations

`game/store.ts` currently mixes session mode, unlocked-page IDs and a `clockSolved` flag. `expedition.ts` restores a contiguous prefix of page IDs. `discover` validates physical proximity and chapter order; `solveClock` validates a dialog's three numeric values. This works for the current four-page route but cannot represent plank placement, assisted physical puzzle completion, an interrupted eight-second reveal or optional artifact inspections.

`ClockGate.tsx` reads project discovery to open a simple hinged metal gate, with a delayed collider removal. `ClockInscription.tsx` renders a canvas-texture clue. Neither is the requested physical drum mechanism or thick moving stone doorway. Static gears are merged into environment art and cannot be animated independently without an export change.

`FieldJournal.tsx` supplies native dialogs, project tabs, case studies and contact actions. Opening/closing preserves the current checkpoint and focus. This is valuable shared content/access infrastructure. It should not be the sole interaction surface for the physical puzzle, nor should reading project details be a mandatory mission gate.

The current arrival displays professional identity immediately. It needs the game/mission premise first, with identity naturally revealed by the journal. The current outdoor route/stair-to-summit structure needs an enclosed threshold and workshop within its existing envelope, not another level.

## Reuse / replace decisions

| Component | Decision | Reason / migration boundary |
| --- | --- | --- |
| React/R3F/Three/Vite stack | Reuse | Already renders and builds; engine migration adds risk without solving art direction. |
| Rapier motor, movement constants, recovery | Reuse | Validated physics, stable first person and checkpoints. Adapt geometry to it. |
| First-person camera/input | Reuse | Pointer lock and fallback work; preserve no-avatar requirement and modal focus safety. |
| Checkpoint system | Extend | Add stair/workshop safe points and future versioned mission restoration. |
| Environment manifest/export pipeline | Reuse | Strong collision/render separation; hero modules can replace static art incrementally. |
| Current near-camera architecture/material atlas | Selectively replace | Needed for authored arches, surface scale, wear, believable thickness and close detail. |
| Current broken bridge | Temporarily retain, then retire as mandatory obstacle | New brief calls for a contextual plank at the collapsed stair. Restore a safe crossing when that is validated. |
| Four-page progression / local save | Replace as authoritative mission progression | Retain discovered entries, migrate to explicit facts/beat contract; old page flags must not open redesigned geometry automatically. |
| Dialog cipher | Rebind as accessible equivalent | Physical drums/crank become the default, sharing one solution state. |
| Simple gate and merged static gears | Replace | Final stone doorway and coupled mechanical sequence require independent animated actors. |
| Native journal/content/contact | Reuse and refactor | Share one truthful content source with Quick Portfolio and future optional artifacts. |
| Shader sea/sky, quality/DPR handling | Reuse and tune | Maintain compact atmosphere; profile before adding expensive effects. |
| Synthesized optional audio | Reuse lifecycle, extend effects | Add proper mechanism/bell response without copied game audio. |

## Verified project content

- Examly is the existing MCQ Generator: explicit user confirmation in this conversation. Existing demo remains `https://mcq-silk.vercel.app/`; [repository README](https://github.com/dinu-vishruth/mcq/blob/main/README.md) confirms the project and deployment setup.
- Drowsiness Detection System uses the existing portfolio's browser-vision facts and established demo URL. No new repository URL is asserted.
- [DealerDesk README](https://github.com/dinu-vishruth/DealerDesk/blob/main/README.md) describes a Django/DRF/PostgreSQL distributor platform, dealer portal, order lifecycle, cited tool-calling assistant and forecasting. The portfolio uses these descriptive facts, not unreplicated benchmark/test claims. No public live deployment was verified.

## Increment 1 boundary

This increment introduces the narrative title/premise and harbor journal framing, correct three-project content and an independent Quick Portfolio dialog. Q/header/menu access does not grant discoveries; it pauses motor/input/audio activity and returns to the prior context. Graphics failure can open it outside the game boundary. Existing collision, bridge, cipher and gate remain as the tested baseline. Physical plank/drums/reveal/workshop actors remain future increments in the roadmap.
