# Free third-person restoration

Implemented in the existing V3 React/Three/Rapier game on 3 December 2026, following the user's approved free-only plan. This is a local build; no production deployment or Git baseline commit is claimed.

## What changed

The retained Explorer loader, skeleton cloning and AnimationMixer integration now mount a separate anatomical human at `public/assets/models/adventurer.glb`. The old primitive explorer is retained but never requested. The controller still owns translation, collision, jump, acceleration, braking, recovery and traversal. Hold **C** for precision walking (1.45 m/s); ordinary movement remains 3.6 m/s and Shift remains 6.2 m/s.

The free character is an original MakeHuman/MPFB adult male with an authored skin, hair, eyes, clothing and boots. It is 1.8 m tall with 53 bones, 46,674 triangles, 27,118 exported vertices, eight meshes, nine material primitives and eleven embedded WebP images. The shipped GLB is **5,087,756 bytes**, SHA-256 `b082058411c5baf26076fb005d083a3f2ae094b03829e206fe583fc1644bf087`. Skin/eyes/clothes are opaque; hair/brows/lashes use cutouts. This fixes the initial export's transparency sorting defects. White sock geometry intersecting the trouser cuff was removed.

Ten actual Quaternius Standard CC0 clips were retargeted through calibrated T-poses: Idle, Walk, Jog, Sprint, Inspect, PickUp, JumpStart, Jump, Land and Mechanical. Idle stance and finger flex were softened. Locomotion weights blend continuously, share a gait phase and use documented stride estimates. Cadence is bounded. Context clips blend with the locomotion base; deep source jump/landing poses have reduced influence. Pause and Quick Portfolio freeze presentation. Journal, carry, climb, mantle and rope states have explicit hand/foot corrections rather than falling or walking poses selected from stale velocity.

Feet raycast against fixed geometry and sample the visible stair tread above its smooth collision ramp. Bounded stance locks reduce sliding, retain ankle orientation and release before a leg must stretch. Hand targets and finger grips bind the rope to the full-body rig. Timber follows a body socket at its existing full dimensions. A journal prop and hand/head pose accompany the unchanged native portfolio journal. Clock and artifact presentation events do not grant progress or move the capsule.

The shoulder camera follows smoothly, orbits with the mouse, zooms with the wheel or Settings slider, and sweeps a sphere against fixed colliders. Compression is immediate; recovery is damped. Close camera positions fade the character. Journal shoulder framing and the existing summit reveal ease into place. Reduced motion settles immediately. A selectable first-person fallback remains. Interaction selection uses actual lens position/FOV, preserves character reach and checks visibility from both character and lens.

## Preservation

See [the audit and approved plan](../../THIRD_PERSON_OVERHAUL.md) and its verified pre-change archive. Hash checks confirm the environment GLB, environment Blender file, old explorer, environment generator, dependency lock, physics motor, authored mission geometry, attachment trajectories, mission progression/mechanism modules and professional content remain unchanged. All 19 archived legacy files remain byte-for-byte identical. Rebuilding replaces generated hashed JavaScript chunks in `dist`; the original build remains inside the backup.

## Verification

Strict TypeScript/Vite build passes. **101 automated checks pass** (69 core, 32 real Rapier). New checks cover continuous normalized blends, frozen presentation, contextual state selection, bounded limb reach, tread grounding, precision walking, actual camera targeting and swept shoulder-camera clearance at zoom/pitch limits across the route. `npm.cmd run check:character` validates the actual rig, normalized skin weights, textures, moving animation channels and stripped horizontal root motion.

The standalone installed-Chrome fallback is used because the in-app Browser returned no available browser. Separate disposable profiles exercise real pointer/keyboard controls and the full mission. Final Medium and Low/reduced-motion runs both passed with zero browser errors, including precision walk, sprint, jump, timber search/carry/repair, climb, required rope, clock, workshop, all projects, summit, persistence/recovery, pause/Q, pointer lock, first-person fallback and graphics-failure portfolio access. The latest Medium functional run shared the host briefly with Low; Low's final run was independent. These are functional runs, not comparative performance benchmarks. Pose capture uses the ordinary pause control, so saving a large screenshot cannot leave sprint held. The harness approaches within the existing reach boundary and refines aim from actual camera clearance/parallax using normal pointer input. Those harness refinements do not widen interaction range or bypass targeting.

Final evidence is under `test-results/third-person/final-medium/` and `final-low/`; the asset, motion and preservation audits are in their parent directory. Retained review evidence is copied here after the runs complete. Earlier camera-only and static-model previews are developmental evidence, not animation acceptance.

## Performance and remaining art acceptance

The export was reduced from roughly 23 MB to 5.09 MB. Its decoded RGBA image estimate is 44 MiB before mipmaps, about 58.7 MiB with a full mip chain; this is a format estimate, not measured GPU memory. The character adds one skeleton/mixer, two grounded foot rays, contact solves, skinning and shadow draws. Existing 4 Hz rounded FPS samples are useful diagnostics, not sustained benchmarks. Formal frame-time/memory budgets and real desktop/touch-device acceptance remain open. The existing engine chunk-size warning remains.

The free wardrobe is a collared long-sleeve shirt and regular trousers recolored to weathered stone/dark olive. It does **not** satisfy the bespoke rolled-sleeve Henley/cargo/stubble/accessory sculpt direction yet. This is an authored human replacement, not an AAA scan or facial-performance rig. The free animation library's locomotion is in-place; reference speeds are explicitly estimates. Bounded contacts reduce artifacts but do not establish zero foot sliding in every turn, stair or interaction. Climb/rope/journal contacts are procedural corrections, not newly acquired mocap. High-fidelity custom wardrobe, traversal animation and final character-art review remain further work within this same controller and environment.

## Licenses and source

[Exact provenance, hashes, clip mappings and authoring commands](../../character-source/FREE-ASSET-PROVENANCE.txt), both CC0 license texts, the packed mesh/animated Blender sources and calibration JSON are in `design/character-source/`. MakeHuman graphical assets and Quaternius Standard animation content are CC0. MPFB is used only as an offline authoring program; it is not a new runtime dependency. No paid edition or extracted Uncharted asset is used. Manual acquisition is unnecessary for running the checked-in GLB.
