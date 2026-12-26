# The Forgotten Citadel — a third-person portfolio expedition

Explore Dinuvishruth NV’s work through an original coastal adventure inspired by Uncharted. The approved restoration uses a free, licensed character, shoulder camera and in-place animation within the existing game. `design/concepts/portfolio-exploration-v2.png` remains the environment/material/UI reference. The audit, preservation archive and integration boundaries are recorded in [THIRD_PERSON_OVERHAUL](design/THIRD_PERSON_OVERHAUL.md).

## Run locally

Use Node.js 22.18 or later. V3 is the primary workspace application. Install missing dependencies with `npm.cmd --prefix forgotten-citadel-v3 ci` from the workspace root.

```powershell
cd C:\Users\Dinu\Documents\portfolio\forgotten-citadel-v3
npm.cmd run build
npm.cmd run preview
```

Open **http://127.0.0.1:5174/**. Keep the terminal running and press Ctrl+C to stop it. If preview is already running, rebuilding and refreshing the page loads the new version.

The production build optimizes the two mission models in `dist/` after Vite finishes. It leaves the original GLBs in `public/` available for development. Use the production preview for startup measurements. The [startup performance and typography pass](design/review/startup-performance/REPORT.md) records the loading changes, measurements and limits.

With preview running, set `PREVIEW_URL=http://127.0.0.1:5174/` and run `node scripts/browser-check.mjs` with one of these environment variables. Use a fresh `BROWSER_PROFILE` for each cold run.

- `STARTUP_ONLY=1` checks for duplicate model downloads, verifies the live canvas and records startup timing. The initial still image does not count as a ready scene.
- `DELAY_CHARACTER=1` holds the character download until the harbor appears and checks that an early Start mission click succeeds when the download resumes.
- `PROFILE_STARTUP=1` saves a CPU profile alongside the timing report.

After changing the menu camera or harbor artwork, use `CAPTURE_COAST=1` to export the two WebP previews into `BROWSER_OUTPUT` and copy them to `src/`. If the reflection palette or Three.js cube layout changes, open `/scripts/bake-light.html` on the Vite development server and save its output to `src/world/coastal-light.png`.

For development, `npm.cmd run dev` serves **http://127.0.0.1:5173/**. Build/preview is the reliable route in this restricted Windows session, where esbuild’s development dependency scan can encounter filesystem denials. A clean dependency installation uses `npm.cmd ci`.

Workspace-root `dev`, `build`, `test`, `preview` and `start` now target V3. Explicit root commands are `npm.cmd run dev:v3`, `build:v3`, `test:v3` and `preview:v3`. `start` previews the last build; it does not rebuild. The older application is preserved under the root `dev:legacy`, `start:legacy`, `build:legacy` and `test:legacy` commands. Its hosting manifest is unchanged; V3 is not published by these local commands.

Recovery instructions: [PHASE0_BASELINE](design/PHASE0_BASELINE.md). Latest changes: [required rope crossing and find/carry/place timber puzzle](design/review/required-rope/REPORT.md). With production preview running, `npm.cmd run test:browser` from this project (or `npm.cmd run test:browser:v3` from the workspace) runs the isolated full Chrome route. Add `-- --low` for Low/reduced motion. The default route submits at the wheel with E. Set `JOURNAL_CRANK=1` to submit from the journal or `SHORTCUT_CRANK=1` to test F while targeting a drum at normal motion settings. Harness-only measurements default to `test-results/phase0/<variant>/performance.json`; use `BROWSER_OUTPUT` and `BROWSER_PROFILE` for a separate run.

The [free third-person restoration report](design/review/third-person/REPORT.md) records the current character, animation/camera integration, validation and remaining wardrobe/art limits. The original environment, mission, required rope and portfolio systems are preserved.

## Play

| Input | Action |
| --- | --- |
| Click the play area, move mouse | Orbit the third-person camera with pointer lock |
| Drag the play area | Look fallback when pointer lock is unavailable; touch look |
| WASD / hold C / hold Shift | Jog / precision walk / sprint |
| Mouse wheel / Settings → Camera distance | Adjust shoulder camera distance |
| Settings → Camera | Third person / first-person fallback |
| Space | Jump |
| E / nearby notebook button | Inspect a discovery |
| E while aiming at a clock drum / crank / workshop artifact | Rotate its symbol / submit the alignment / inspect that project |
| F while facing a drum or the clock desk | Try the alignment without changing any symbols |
| E near the pale rooftop handholds / pillar | Grab the wall / untie the rope, then press E again to push off |
| W / S while climbing; A / D | Climb up / down; shimmy along the wall |
| W / S on the rope; Space | Pump / brake; release with momentum |
| J | Open or close the field journal |
| Q | Open or close Quick Portfolio, with every professional section available |
| Escape | Release the mouse and pause, or close the journal |
| R | Recover at the last checkpoint |
| F3 | Diagnostics |

**Graphics and movement.** Medium is the default and keeps reflections on polished materials. High adds full sky reflections and more detailed shadows. Low keeps the soft contact shading and skips realtime sun shadows. During active play the canvas scales down under sustained load and recovers detail when frame times improve. Text and controls stay at native resolution.

The normal pace is 3.95 m/s. Hold C for precise steps at 1.45 m/s or Shift to sprint at 6.2 m/s. To check local performance, run `node scripts/profile-game.mjs` in this directory with the production preview running. It uses an isolated desktop Chrome profile. Set `PROFILE_OUTPUT` to a new directory to keep earlier results.

Touch devices have a movement stick and jump button. While carrying timber, hold the Sidestep button in place of Jump to keep the panel facing the same way. The pause/settings button remains available at narrow widths. Real touch hardware still needs validation.

While carrying repair timber, movement uses a brisk 2.5 m/s pace with responsive starts and turns. Sprint and jump resume after placing it. Both hands remain on the panel while pausing or reading the journal. Wall climbing alternates planted contacts, with a crouched pull-up onto the roof. See [weight and climbing changes](design/review/weight-and-climb/REPORT.md) and the subsequent [movement response fix](design/review/movement-response/REPORT.md).

The panel's full width now collides with solid obstacles, including the harbor pottery. Back away and turn in open space when it catches; **hold C while moving to keep its facing and sidestep through a tight opening**. The camera can still orbit independently. See [crank, clues and carry collision](design/review/crank-and-carry/REPORT.md).

## Cross the rooftop gap with the rope

After reading Skills at the rooftop workbench, continue toward the broken stone annex at the back of that roof. Approach its pale handholds, press **E**, then hold **W** to climb and pull over the ledge. **A/D** shimmy; **S** climbs down. **Space** pulls up near the lip or jumps away lower down.

On top, face the knot on the stone pillar at the eastern edge. Press **E** to untie it. Once the rope is in your hands, press **E** again to push off. Hold **W** to build momentum, and press **Space** when the prompt says **Release onto the rooftop**. Release on the rising forward arc. You keep your speed and direction as gravity carries you toward the opposite building. Follow its bridge to the clock tower. **S** brakes the swing and **R** recovers at your existing safe checkpoint. The old cross-gap walkway is removed and the roof gap is wider: this rope is the required crossing. On-screen climb, pump, brake and release buttons provide pointer/touch equivalents.

The route uses an authored climbable surface and one controllable pendulum crossing. Q, journal and pause freeze traversal; recovery, reset and reload discard the transient attachment safely. A forward rope release followed by a safe far-roof landing records the crossing; later mission progress requires it. Professional content remains available through Quick Portfolio.

Click **Sound off** to enable original synthesized coastal surf/wind, footsteps, landing sounds and mechanism feedback. Sound is optional and can also be toggled in Settings. Reduced camera motion removes follow damping and discovery camera transitions. The shoulder camera has no walking bob. No Uncharted models, recordings, music or logos are used. The visible credit reads “Inspired by Uncharted.”

## Discover the portfolio

1. **Harbor / About:** find the notebook on the stone bench and press E. The arrival screen presents the mission premise; the detailed professional story unlocks at the notebook.
2. **Damaged stair:** the steps have no ready-made solution beside them. Explore the harbor for something long and sturdy. At the supply corner, **Take the timber** with E. The character makes room for the lift automatically. Hold **C** to back away or sidestep before turning; carry it back, look at the missing steps and press E to **Set the timber across**. The two leaves unfold to span the 4.8 m break. A running jump falls short. The pause placement helper appears only after finding and bringing it back; reduced motion skips the placement animation, not the search.
3. **Rooftop workshop / Skills:** climb the repaired steps and inspect the workbench notebook. The old connection to the opposite building is gone. Climb the ruin and use its rope to cross, then follow the eastern bridge to the clock tower.
4. **Clock tower / Projects:** interpret the inscription, aim at each brass drum and press E to cycle its symbol. Aim at the crank and press **E**, or press **F** while facing the controls to test the alignment. The journal shares those dials and closes automatically on success so you can watch the gate open. Wrong attempts retain your symbols. The optional hint leaves the deduction to you. The correct alignment unlocks Projects and starts the eight-second mechanism. **Skip opening** or reduced motion clears the passage after solving.
5. **Hidden workshop:** enter through the raised stone doorway. Three optional exhibits open Examly, Drowsiness Detection System and DealerDesk directly. The stairs on the right lead to the balcony; entering the room is required, reading each exhibit is optional.
6. **Summit / Contact:** climb the side stairs after entering the workshop. Contact, resume, GitHub and LinkedIn unlock over the coastal panorama.

Journal tabs show clues until their chapter is discovered. Opening a tab never grants discovery. Unlocked pages and validated mission facts/checkpoints save locally and survive reloads. Legacy page caches stay readable but do not place the plank or solve the clock. An interrupted placement is discarded on reload and resumes from the last safe checkpoint. **Pause → Start a new expedition → Reset discoveries and restart** clears pages and mission progress. Ordinary recovery preserves settled repairs and discoveries. Blocked storage permits memory-only play.

Increment 2's state, compressed-mesh and physics checks pass. A follow-up fixes Contact recovery from a validated summit save when the older page cache is missing or corrupt. The standalone Chrome route now checks Q/pause during placement and Contact/resume recovery without that cache. See `design/review/engineers-legacy-increment-2-followup/result.json` for current evidence and the remaining art, device and performance acceptance work; the original increment report remains a historical record.

This is a gameplay discovery mechanic, not access control: a static portfolio necessarily ships its content to the browser. Only supplied career/project facts are presented.

## Current implementation

The default shoulder camera follows the interpolated capsule, supports mouse orbit and 1.45–5.5 m requested distance, and uses a 60-degree field of view. A sphere sweep compresses actual distance at walls immediately and eases back out. The character fades when the lens is very close. Journal framing and the existing summit reveal ease into position; reduced motion settles immediately. The optional first-person camera retains its 72-degree field of view and approximately 1.65 m eye height. The existing capsule, jump, slope handling and checkpoints remain in charge, with tighter acceleration and turning response. Journal/pause transitions clear held inputs and release pointer lock; closing the journal restores canvas focus.

The coast uses original textured Blender architecture, sandstone/terracotta, runtime facade details, trellised foliage, a sky/water shader and a working collision route. The arrival composition leads with your name, role and introduction against teal shutters, finer ivy and a cloth canopy. The mechanism's gears, guided chains, bell, dust and lifting stone share one active clock, which freezes during reading, Quick Portfolio and pause. The blocker clears after the complete reveal. Saved solves restore safe clearance; replay resets everything. Character restoration preserves this sequence and all portfolio content.

Interaction prompts sample live movement independently of the slower diagnostics display. Look at the notebook, timber, handholds or rope before pressing E or tapping its prompt. Targets must be inside the current view and unobstructed by solid movement geometry; decorative dressing does not block the visibility query. Buttons and E recheck the same conditions at activation. Placement, climbing, reading and pause suppress new interactions. Quick Portfolio and automatic summit contact remain available independently of targeting.

The mission presents short objectives for searching, repair, rope crossing and the workshop. Use **Need a hint?** for help. The timber search leaves 35 active seconds before a general hint and 80 before a location hint; requested hints remain immediate. Other beats retain 18/40-second hints. Reading, Quick Portfolio and pause stop the hint clock. Exploration time is deliberate: the earlier 2-3 minute pacing target is superseded by this search-focused request and needs new playtesting.

The harbor reference area has a continuous masonry arch, notebook and smaller lantern. Its timber rack now lives in a separate supply corner near the sea end of the street. Warm material tints and one shared lighting profile connect sky, water, sunlight, fill and fog through the summit dusk. The original GLB and Blender sources remain rollback assets. The [earlier harbor report](design/review/harbor-reference/REPORT.md) records the original art pass; the [route revision](design/review/required-rope/REPORT.md) records the current arrangement.

## Authoring

Editable base environment: `design/blender/forgotten-citadel.blend`. Runtime harbor/traversal additions are authored in TypeScript and are not all present in that Blender file.

```powershell
node scripts/prepare-blender-source.mjs
& D:\blender.exe --background --factory-startup --python-exit-code 1 --python scripts/build-blender-assets.py
node scripts/optimize-glb.mjs
npm.cmd run build
```

The environment builder regenerates its own `.blend` and exports. Save manual Blender edits under another filename before running it. Meshopt decoding is bundled locally; textures are embedded WebP. The old primitive `explorer.glb` remains as retained authoring material and is not imported. Free character sourcing was reopened with the user's approval on 3 December 2026; the replacement uses the separate `adventurer.glb` path.

The environment GLB is about **8.96 MB**. The actual exported GLB contains 32 meshes, 16 materials, 138,998 triangles and eight embedded images; the older 14 groups / 134,958 triangles describe pre-export source geometry. Runtime adventure dressing adds 123,076 source triangles. These are artifact figures, not measured cold-network transfer or memory budgets. Texture normals are luminance-derived approximations, not scanned PBR maps.

## Verification and limits

`npm.cmd test` covers movement, geometry, progression, persistence and real Rapier cases. Third-person coverage adds shoulder orbit/zoom/pitch limits, lens and character visibility, collision recovery, continuous normalized blends, paused presentation, bounded limb IK, tread grounding and precision walking. Existing search, required rope landing, clock, workshop and old-save checks remain. `npm.cmd run build` runs strict TypeScript and Vite. `npm.cmd run check:character` audits the actual shipped GLB's skin, weights, textures and animated channels. The existing engine-chunk warning and Rapier initialization deprecation notice remain.

`scripts/browser-check.mjs` runs installed headless Chrome with a disposable profile when the in-app Browser is unavailable. Set `PREVIEW_URL=http://127.0.0.1:5174/` and `FULL_ROUTE=1` to check the actual keyboard route, mounted replacement rig, shoulder camera, first-person fallback, locked pages, wrong/correct cipher answers, working resume response, save/reload/reset, mouse capture and sound activation. It also captures front/back character views. The normal run explicitly disables the host's reduced-motion preference so placement pause checks exercise the animation. Set `REDUCED_MOTION=1` and `LOW_GRAPHICS=1` for the immediate-placement/Low variant. `BROWSER_OUTPUT` and `BROWSER_PROFILE` choose separate result and profile directories. `EXPECT_CHARACTER=0` is reserved for the historical camera-only restoration test.

The environment is an incremental original game scene; it is not a photorealistic or pixel-identical reproduction of the concept. Broader desktop/touch testing, frame-time/texture-memory profiling, additional environment art and V3 release hosting remain future work. Formal performance budgets and real-device acceptance are not established by the local Phase 0 samples. The resume is an unmodified copy of the user’s existing PDF.

Every full browser check now searches for and carries the timber, repairs the stair, climbs the ruin, tests Q/pause while attached, swings across, then finishes the clock/workshop/summit route. Earlier optional-route evidence remains historical. The original environment GLB and Blender source remain unchanged; the revised art is editable in `src/world/adventureDressing.ts` and `WesternRooftop.tsx`.

## The Engineer's Legacy redesign

The current brief prioritizes exploration and required rope traversal. Earlier 2-3 and 3-5 minute allocations are historical targets. Read [GAME_DESIGN](GAME_DESIGN.md) and [ROADMAP](ROADMAP.md) for current implementation and acceptance limits. Quick Portfolio exposes all professional details independently of mission progress. The three projects remain Examly, Drowsiness Detection System and DealerDesk. Art, real-device and performance acceptance remain open.
