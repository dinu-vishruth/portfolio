# Timber weight and climbing contacts

The accepted free character is retained. This pass addresses the user's feedback that carrying the repair timber and climbing the wall looked weightless. It changes movement under load and character presentation within the existing mission; it does not replace the environment, character asset or puzzles.

## Carrying

The panel is carried upright and close to the body. Both wrists target its actual top edge in world space after its transform updates, and the fingers orient around that edge. They no longer aim at independent offsets while the panel follows another pose. Small, critically damped angular responses communicate starting/stopping/turning forces without making the panel floppy.

The existing motor receives a temporary load parameter only while carrying mission timber: normal intent caps around 1.66 m/s, acceleration and turning become slower, Shift cannot force a sprint, and jump input is suppressed until the timber is placed. Precision walking remains available. The load value is animation/controller tuning, not a measured rigid-body mass for the asset. Ordinary locomotion and the movement lab retain their previous behavior.

Carried timber remains visible during pause, Quick Portfolio and journal reading. The character keeps both hands on it while the native journal UI remains usable. Placement hand targets follow the rotating panel and release near the end; its previous large floating arc is reduced. The final bridge collider, dimensions, placement range, collection/persistence rules and assistance remain unchanged.

## Wall climbing and pull-up

A short approach replaces the instantaneous snap to the wall. Climbing uses an input-paced contact cycle: one hand transfers to a measured existing hold, the body pulls, then one boot transfers while the remaining three contacts stay planted. Releasing movement freezes body motion and contact targets. Hands are positioned on the staggered pale ledges or coping; boots use the existing masonry courses. No geometry or shortcuts are added.

Bounded body balance places the chest/hips within reach of the planted contacts before solving the limbs. Knee direction adapts with clearance in front of the stone face. Lateral movement is paced to the available reach rather than sliding the whole body past locked hands.

The pull-up lasts 1.2 seconds. Its visible body crouches over a lead boot, keeps palms on the coping, clears the toes before moving onto the roof, releases the hands and unfolds. The tested capsule still lifts clear before crossing the wall; the character no longer stays in a standing idle pose through that trajectory. This is contact-driven animation over the existing kinematic controller, not a ragdoll or a new dynamic mesh-physics system.

## Preservation and verification

Pre-change source/tests/scripts are CRC-verified in `backups/weight-and-climb/before-20261203T094527Z.zip` at workspace root, with adjacent SHA-256 manifest. The accepted character GLB, original environment GLB/Blender file, dependency lock, mission geometry, puzzle/progression modules and portfolio content remain unchanged.

Strict TypeScript/Vite build and 108 automated checks pass (75 core, 33 actual Rapier). New cases cover load speed/acceleration/jump behavior, entry continuity, three planted world contacts, stopping/resuming, bounded load response, contact placement and the actual loaded route from the supplies to the stair.

`npm run check:contacts` uses the shipped rig and animations with images removed only from an in-memory audit copy. Straight, left and right ascending samples verify reachable wrist/ankle targets, planted coping contacts and knee clearance. All joint-target errors are below the 2.5 cm acceptance bound; this does not imply every skin vertex is a collision surface.

Full actual-input Chrome mission routes passed on Medium and Low (Low with reduced motion), with zero browser errors. They cover timber discovery/carry/placement, climbing and pull-up, the required rope crossing, the clock puzzle, workshop exhibits, summit contact and saved-progress recovery. The browser harness also checks loaded Shift behavior, paused timber visibility, a stopped supported climb and a paused pull-up. Navigation uses normal pointer/WASD/precision-walk input and explicit routes around the bench/exhibits; it does not change player position or grant progression.

Selected captures, results and diagnostics are in [medium](medium/) and [low](low/); [verification.json](verification.json) records the final checks. [preservation.json](preservation.json) confirms 12 protected files and all 19 legacy files retain their expected hashes. Performance captures came from concurrent headless functional runs and are not a controlled FPS benchmark. Runtime work adds bounded four-limb contact solving and small load-response calculations, with no new models, textures, dependencies or dynamic rigid bodies.
