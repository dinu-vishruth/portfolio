# The Engineer's Legacy: implementation roadmap

> Phase 0 status (2026-11-29): this is the earlier increment plan. The active roadmap is [ROADMAP](../ROADMAP.md), with a **2-3 minute** target. Opening, stair repair, Contact recovery and optional climb/rope are implemented; later clock/reveal/workshop stages are future work. Earlier test counts below are historical. See [PHASE0_BASELINE](PHASE0_BASELINE.md) for fresh checks.

The live starting point is the tested first-person citadel. Keep each increment independently reviewable and playable. Finish a stage's checks before connecting the next required gameplay sequence. Do not replace the engine, introduce a new playable district or change the approved movement constants to hide layout defects.

## Increment 1 - narrative opening and professional access

Scope in this change: mission/game title and harbor premise, fictional framing on the existing introduction journal, always-available Quick Portfolio through header/menu/Q, and reusable verified content for Examly, Drowsiness Detection System and DealerDesk. Quick reading pauses physics/inputs and preserves progression. Graphics failure can open the same professional view. The existing world and puzzles remain intact.

Reuse the native dialog and content renderer; do not duplicate career facts in another site. Verify keyboard/focus, pointer lock release, no discovery mutation, resume/contact links, three project tabs and narrow layout. Run core/physics tests, strict build and the full current browser route. Record this as the new baseline; do not label the collapsed stair, physical clock or workshop complete.

## Increment 2 - harbor composition and contextual plank

Create one polished harbor camera cone first: a believable entrance arch/facade, journal pocket and damaged stair. Import/optimize one candidate PBR material/prop at a time, with provenance in ASSETS. Preserve the existing environment export as a rollback artifact before a new art export.

Introduce the versioned mission facts/transition layer from MISSION_STATE_MACHINE. Split stair render/collision manifests around a short gap. Author the nearby plank, supports, interaction volume and a short placement animation. Add pre/post stair checkpoints and an explicit assistance finalizer. Once this works, fill the current bridge gap so the redesigned critical path has one contextual traversal obstacle.

Acceptance: no invisible floor before placement; settled plank reliably supports walk/sprint and has no snagging end cap; pause/reset/reload/duplicate input are safe; bypass uses the same actual collider; harbor journal still reveals the correct introduction. Test the full route with the new stair, plus reduced motion and low quality. Photograph the harbor at eye level under final-direction lighting before further dressing.

## Increment 3 - engineering workbench and navigation

Dress the workbench in a shaded alcove with authored tool/sketch clusters. Add its contextual inspection and concise skills entry, keeping detailed lists optional. Replace route rings and long objective prose with composition, a small interaction prompt and progressive hints. Keep the tower visible at key transitions; no collectible breadcrumb trail.

Acceptance: an unfamiliar tester can find the bench without a map; the short reveal does not require reading every skill; hints pause when reading/Q/paused; professional access still takes at most two interactions. Verify no clutter colliders intrude into the route and that licensed assets remain within budgets.

## Increment 4 - physical clock puzzle, without the full cinematic yet

Build three independently addressable symbol drums and an environmental inscription in the clock chamber. Add targeting, rotation detents and a crank, using one shared puzzle state. Rebind the existing dialog controls as an accessible equivalent. Add timed/requested hints and explicit bypass. Keep the current simple gate as a test output while the physical puzzle is validated.

Acceptance: all 27 symbol combinations are handled; only Sun/Compass/Moon opens the test passage without assistance; wrong answers keep control available; touch/keyboard can reach all controls; source flags distinguish solved and assisted; repeat submissions do not duplicate transitions. Run the current route through the physical puzzle before adding moving environmental effects.

## Increment 5 - mechanical reveal and safe stone doorway

Replace the simple hinged gate with the authored sliding stone doorway and its recess. Add meshing gears, guided chains, limited dust, a damped bell and original/licensed audio to one eight-second sequence clock. Use kinematic/scripted visuals, not a free rigid-body gear simulation. Keep look and Q; provide Skip and reduced motion. Move door collision only through the safe-open finalizer.

Acceptance: natural completion, skip, assistance and interruption/reload converge to the same safe-open state. Test pause, hidden tabs, low FPS, context loss and reset at every timeline phase. Test the capsule against closed, partial and clear positions. Capture frame-time/GPU/shadow cost during the peak effect; never trade away control/focus correctness for the reveal.

## Increment 6 - hidden workshop and three artifacts

Enclose the volume behind the doorway and move the final staircase to its side. Add three high-quality, purpose-built artifact stations for Examly, Drowsiness and DealerDesk. The path naturally passes all three, but individual case studies and external links remain optional. Entering the room records the creation overview; inspected IDs are optional reading history.

Acceptance: the room is physically contiguous with the doorway and balcony route; all three artifacts work independently; the player can finish without opening detailed inspections; labels and case studies use the verified content source; no false demo link or invented metric is added. Test occlusion, door retreat, stair recovery, collision headroom and Q from inside each inspection.

## Increment 7 - balcony ending, final art and performance pass

Frame the clock edge and coast from the existing upper platform. Reveal contact naturally on arrival; allow free look and continued exploration after closing it. Add final material/edge/detail passes only inside the camera cones that matter. Replace crude close-up architecture and faceted near cliffs before adding background density.

Acceptance: the complete first-time route targets 3-5 minutes in timed playtests; experienced players are not artificially delayed. Confirm all professional actions remain available through Quick Portfolio before mission start and after a WebGL failure. Run representative desktop and real touch tests; meet the proposed network/GPU/frame budgets in ASSETS or explicitly revise them using measurements.

## Increment 8 - release candidate, only after the experience passes

Validate a clean dependency install/build, verify local decoder and external links, render on the selected device/browser matrix, inspect license/provenance records and archive the editable scene plus runtime artifacts. Establish intentional source tracking before release; the workspace parent currently has no Git repository. Do not change the older portfolio or hosting as part of local incremental development. Publish only when requested.

## Per-increment completion record

For each stage save: changed state/interaction, affected collision shapes, input/focus behavior, automated checks and actual browser result, representative screenshots, asset bytes/hashes and measured performance if relevant. Label targets versus measurements and pre-existing warnings versus regressions. Preserve the last good export before regenerating Blender assets; the generator overwrites its generated scene.

## Current delivery boundary

The user subsequently requested an Uncharted-inspired environment with building climbing and rope swinging. That request authorizes a separate optional rooftop extension now: climb/mantle the ruined annex beside the western workbench, then use the timber-supported rope to cross to the east roof. The lower walkway stays available. This extension uses the existing scene, save checkpoints, motor and portfolio content; it does not implement or close the planned clock/workshop stages. Latest traversal, art and browser evidence: `review/adventure-traversal/result.json`.

Increment 2's gameplay slice is implemented: versioned mission facts, contextual plank placement/assistance, split stair collision, flat recovery checkpoints, entry arch and a continuous rooftop bridge. A follow-up recovers the Contact page from a validated summit save even if the legacy page cache is missing or corrupt. All 46 automated checks and the strict production build pass. The environment GLB remains an unchanged rollback artifact; its stair gap is applied to a private runtime geometry clone.

Standalone headless Chrome now passes the full route in Medium/normal-motion and Low/reduced-motion configurations. Checks include Q/pause during animated plank placement, immediate reduced-motion placement, focus return, native pointer lock, audio activation, narrow journal/Quick Portfolio layouts, save/reload/reset, and Contact/resume recovery without the legacy cache. Current screenshots and results are linked from `review/engineers-legacy-increment-2-followup/result.json`; the original report records the earlier unavailable-browser session. The in-app browser connection remains unavailable.

Before Increment 3: refine and accept the harbor composition and close-up visual/collision seams, validate real touch behavior, and measure frame/draw/GPU cost. The automated route and screenshots do not establish final art quality, representative device performance or touch acceptance. No new third-party asset or final polished art pass is claimed.
