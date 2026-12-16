# Third-person restoration — approved free-only scope

The user approved the targeted five-phase plan on 3 December 2026 and restricted character sourcing to free assets. This changes character presentation and camera behavior within V3; the existing expedition is the integration baseline.

## Preservation and audit

Before implementation, the current source, assets, authoring files and built application were archived in `../../backups/third-person/pre-third-person-20261203T031720Z.zip`. The verified archive contains 235 files (70,508,669 bytes). Its SHA-256 is `a2e4c8a184da0794c2daafcfee6379640fbe0c05bfba64f3ba299e652df172c2`; the adjacent `baseline-20261203T031720Z.json` records individual hashes. Dependencies and temporary browser results are excluded. This is a filesystem backup, not a Git commit.

Both available repositories have no commits. `git status` shows V3 as untracked, so removed implementations cannot be recovered from Git history. Retained source, authoring scripts, review documents and archives were inspected instead. `src/player/Explorer.tsx` retained the previous Three AnimationMixer/SkeletonUtils adapter, but Player no longer mounted it. `src/camera/collision.ts` retained the fixed-collider sphere sweep. Saved camera snapshots reflected the subsequent first-person implementation, rather than an intact earlier third-person controller.

The old `public/assets/models/explorer.glb` is 485,556 bytes with 35,736 triangles, 21,137 vertices, 16 bones, eight material primitives, no embedded images and five clips (Idle, Walk, Run, Jump, Fall). `scripts/build-blender-assets.py` generated it from lofts and ellipsoids. Sparse anatomy, rigid/approximate weights, missing clavicles/toes/finger chains, flat materials and simple generated cycles account for the mannequin appearance and mechanical motion. The old adapter also guessed playback speed, reset actions on transitions and offered no traversal or inspection poses. The original file remains a rollback asset and is never requested by the restored player.

The capsule motor, fixed 60 Hz physics, acceleration/braking, gravity, checkpoint recovery, climb/mantle and pendulum trajectories remain the authority. In-place animation is appropriate here: applying root translation would compete with tested collision and attachment movement. A new optional precision-walk modifier uses the same motor; the existing 3.6 m/s default and 6.2 m/s sprint remain.

## Targeted implementation

1. Restore shoulder orbit, zoom, follow, swept camera collision and a Third person default. Preserve a selectable first-person fallback. Use actual lens position and FOV for aiming while retaining character reach and visibility checks.
2. Replace only the character mesh/rig with a free, licensed, textured anatomical human. Keep authoring sources and provenance separately from shipped assets. Do not substitute the old primitive human if the replacement fails.
3. Use a locomotion blend state, phase-aligned in-place clips, measured source calibration and bounded two-bone contact corrections. Reading, pause and Quick Portfolio must not replay stale movement. Hand contacts are presentation only.
4. Attach timber and rope to character presentation; frame journal inspection and ease the existing coastal summit reveal. Keep native journal, puzzle controls, captions and all professional content intact.
5. Run strict build, meaningful blend/contact tests, existing real-Rapier route tests and full actual-input browser routes with the replacement visible. Inspect screenshots and retain explicit quality/performance limits.

## Integration boundaries

Do not replace the environment GLB or its Blender authoring source. Do not change missionCourse, puzzle rules/code, search timing, required rope credit, checkpoint guards, persistence schemas, portfolio facts or legacy application files to accommodate the character. The existing first-person hands remain confined to the optional fallback. New full-body arm/leg corrections cannot move the capsule or grant progress.

## Performance and acceptance

The replacement adds one humanoid skeleton, skinned meshes, embedded textures, one mixer, two fixed-collider foot rays per grounded frame and a small number of limb solves. Camera sphere sweeps reuse the existing Rapier world. Exact geometry, transfer size and source licenses must come from the exported asset manifest; no AAA fidelity or fixed FPS guarantee follows from the source choice. Low graphics keeps the same gameplay and can disable character shadow work with the renderer preset. Sustained frame-time, memory and real touch-device testing are separate from the harness's rounded 4 Hz point samples.

The phase-one camera-only Chrome run passed the complete route with no browser errors (`test-results/third-person/phase1/result.json`). It explicitly set `EXPECT_CHARACTER=0`; that evidence does not validate a mesh, animation quality or character overhead. Subsequent character runs must require `adventurer.glb` and inspect the rendered result.
