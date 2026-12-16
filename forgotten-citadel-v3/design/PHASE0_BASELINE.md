# Phase 0: reliable development baseline

Completed locally on 2026-11-29. V3 is the primary application. No gameplay, UI,
movement, physics, camera, traversal, mission, content, art or engine source was
changed. No dependency was upgraded, asset regenerated or deployment performed.

## Protection and Git

Before configuration edits, the workspace and V3 were not repositories. The older
`uncharted-portfolio/.git` had branch `main`, no commits, no remote and untracked
application files. Its status remains unchanged.

A pre-change archive protects both applications, root package configuration,
authoring assets and existing build output:

- [Verified ZIP](../../backups/phase0/pre-phase0-20261129T135459Z.zip)
- [Per-file manifest](../../backups/phase0/pre-change-manifest.json)
- Archive size: 70,375,644 bytes; 166 files.
- SHA-256: `d5e7bc58e3a5211f050132a08cec4dcd2700ec3e804399664148eb68883ba901`.
- Every archived entry was read back and its SHA-256 verified.
- Excluded: Git internals, node_modules, caches, browser profiles/test-results and
  the backups directory. Dependencies can be restored with `npm.cmd ci`.

Extract into a separate directory for recovery/review. Do not blindly overwrite a
newer workspace. The manifest is the pre-change comparison source.

Workspace `git init -b main` succeeded. Staging/commits then failed with
`Unable to create .../.git/index.lock: Permission denied`. A per-command exact
`safe.directory` override addressed the sandbox ownership check, without changing
global Git configuration, but cannot grant index write permission. There is no
baseline commit; the verified archive is the recovery point. The root ignore file
excludes the separate legacy repository, backups and dependencies from future V3
history. Git status currently reports the new workspace files as untracked.

[Preservation evidence](review/phase0/preservation.json) confirms **83 protected
files unchanged**, covering every legacy file in the snapshot, all V3 source,
public assets and Blender authoring sources. The production rebuild also reproduced
the previous output hashes. Package lockfiles are unchanged.

## Commands from the workspace root

Prerequisite: Node >=22.18.0. This validation used Node v24.14.0 and npm 11.9.0.

```powershell
cd C:\Users\Dinu\Documents\portfolio

# Only if installing/restoring dependencies:
npm.cmd --prefix forgotten-citadel-v3 ci

# Development: http://127.0.0.1:5173/
npm.cmd run dev:v3

# Production verification: build, then run preview:
npm.cmd run build:v3
npm.cmd run preview:v3
# Open http://127.0.0.1:5174/

# In another terminal:
npm.cmd run test:v3
npm.cmd run test:browser:v3
npm.cmd run test:browser:v3 -- --low
```

Default `dev`, `build`, `test`, `preview` and `start` now select V3. `start` and
`preview` serve the last production build; neither builds automatically. Ports
are strict. `dev:legacy`, `start:legacy`, `build:legacy` and `test:legacy` preserve
access to the old application on its existing port 4173.

## Deployment configuration

The only existing hosting manifest is
`uncharted-portfolio/.openai/hosting.json`. It identifies the old Sites project and
serves that application's `dist`. It was not changed. V3 builds to
`forgotten-citadel-v3/dist`, uses a relative Vite base, and has no configured
production hosting target. Root command changes do not migrate public hosting.
No live deployment state was queried or inferred in this phase.

## Validation performed

| Check | Fresh result | Evidence |
| --- | --- | --- |
| Production build through root V3 command | PASS: strict TypeScript and Vite; 377 modules | [build.log](review/phase0/build.log), [timing](review/phase0/build-result.json) |
| Existing automated suite | PASS: 34 core/state/content/geometry/traversal + 20 real-Rapier = 54; zero failures/skips | [tests.log](review/phase0/tests.log), [timing](review/phase0/test-result.json) |
| Legacy checks | PASS: syntax/assets/hosting, trail movement/geometry and HTTP smoke | `npm.cmd run test:legacy`; legacy bytes separately hash-verified |
| Development launch | PASS: Vite reported ready in 592 ms; index and transformed main module returned HTTP 200 | [server-smoke.json](review/phase0/server-smoke.json) |
| Production preview | PASS: index and environment GLB returned HTTP 200 with expected content types | Same server smoke record |
| Browser, Medium/normal motion | PASS: complete mission and optional adventure route; zero application console errors | [desktop-result.json](review/phase0/desktop-result.json) |
| Browser, Low/reduced motion | PASS: same route; zero application console errors | [low-result.json](review/phase0/low-result.json) |

Build wall time was 17,358 ms; Vite's own build stage reported 7.00 s. Automated
test command wall time was 8,496 ms. Build and tests ran concurrently, so these
are operational observations rather than isolated toolchain benchmarks. Browser
command wall times were 98,486 ms and 81,079 ms; these include deliberate waits,
screenshots, dialogs and save/reset checks, and are **not mission playtimes**.

The in-app browser exposed no available connection. The existing separate
headless Chrome harness was used with dedicated test profiles; it does not touch
the user's normal browser or saved expedition. Both variants verified:

- Actual keyboard displacement, first-person eye height and pointer-lock look.
- Stair repair and a walkable completed plank.
- Climb, mantle, rope attachment, pumping/release and grounded far-roof landing.
- Q during climbing/swinging and pause during swinging.
- Wrong clock answer remaining locked, correct answer, gate passage and summit.
- Project content, contact/resume HTTP 200, reload and saved Contact recovery.
- Quick Portfolio, narrow layouts, audio activation and graphics-failure access.
- No request for the old explorer model.

Medium additionally tested Q/pause during animated plank placement. Low settles
the plank immediately under reduced motion, so its `plankPauseAndQuick: false`
means that animated case was intentionally inapplicable, not a failed check.

Full screenshots/logs remain in `test-results/phase0/desktop/` and `low/`.
Representative fresh captures: [climb](../test-results/phase0/desktop/climbing-wall.png),
[rope landing](../test-results/phase0/desktop/rope-landing.png),
[clock](../test-results/phase0/desktop/clock-cipher.png),
[summit](../test-results/phase0/desktop/summit-contact.png).

## Performance baseline and conditions

Raw records: [Medium](review/phase0/desktop-performance.json) and
[Low](review/phase0/low-performance.json). These records distinguish artifact
sizes, observed loading and diagnostic point samples.

- Windows `10.0.26300`; Ryzen 5 6600H, 12 logical processors, about 15.31 GiB RAM.
- Headless Chrome 158.0.8127.88; ANGLE AMD Radeon Graphics, Direct3D11.
- Desktop viewport/drawing buffer 1440x900, device scale factor 1. Narrow layout
  checks used 390x844 on the same desktop, not a real mobile GPU or touch device.
- Sequential Medium/normal-motion and Low/reduced-motion browser runs. No CPU or
  network throttling. Local production preview. HTTP cache disabled and dedicated
  profiles. This is not a cold wide-area-network measurement.
- FPS/calls/triangles are the existing rounded, approximately 4 Hz diagnostics
  immediately before screenshots. They may reflect a preceding frame and include
  automation overhead. No separate shadow-pass cost, GPU time, sustained average,
  p95/p99 frame time or VRAM measurement is claimed.

| Desktop point sample | Medium FPS / calls / triangles | Low FPS / calls / triangles |
| --- | --- | --- |
| Harbor exploration | 165 / 77 / 263,132 | 165 / 80 / 263,168 |
| Damaged stair | 165 / 71 / 263,060 | 165 / 71 / 263,060 |
| Climbing wall | 163 / 64 / 263,156 | 165 / 64 / 263,156 |
| Rope swing | 165 / 31 / 258,638 | 165 / 25 / 258,158 |
| Rope landing | 165 / 19 / 258,010 | 165 / 19 / 258,010 |

Desktop samples ranged **146-168 FPS on Medium** and **161-165 FPS on Low**.
The samples cover different positions/instants, so they are not controlled
side-by-side quality benchmarks. Low currently changes resolution/shadows rather
than geometry density, which explains similar triangle counts.

| Initial loading observation | Medium run | Low run |
| --- | --- | --- |
| Scene-ready first observed | 3,085.4 ms | 3,205.5 ms |
| Completed local subresource transfer | 10,176,762 bytes | 10,176,762 bytes |

Scene-ready means the first poll observing a canvas and no loading overlay,
at 300 ms polling resolution. This is not exact first-frame or time-to-first-input.
Add 1,299 bytes for the initial HTML navigation in each run. The resource total
excludes unfinished/later requests such as the optional resume. **Both initial
loads use default Medium; Low is selected after loading**, so the load times do
not measure Low startup savings. A single observation per variant cannot establish
network/device distributions or meet a release budget.

## Build and art artifacts

[artifacts.json](review/phase0/artifacts.json) records exact sizes, hashes and
installed versions. The largest JavaScript chunk is 3,266,760 bytes on disk;
the actual preview response was 1,118,390 encoded-body bytes. The environment is
8,964,996 bytes and contains 138,998 triangles, 32 meshes, 16 materials, eight
images and zero animation clips. Runtime dressing adds 123,076 source triangles.
These counts are distinct from frame telemetry and GPU allocation.

## Existing bugs and limitations retained

1. Vite warns about the engine chunk exceeding 500 kB. Rapier emits an existing
   initialization deprecation warning. Neither failed validation.
2. `ClockGate` removes collision using a wall-clock timeout and continues its
   animation during pause/reading; it is not synchronized with active mission time
   or measured hinge clearance. The baseline route passes, but that does not fix
   or exhaustively test the pause/clearance edge case.
3. Interaction targeting uses proximity/elevation without visibility/facing
   checks. Prompts use 4 Hz diagnostic positions and can lag the motor.
4. The shader sun/dusk and actual scene light/fog/fill are independent. Materials,
   runtime foliage and primitive hands remain an initial art pass.
5. Parts of orbit-camera test coverage concern inactive legacy code. Real touch,
   broader browsers/GPUs, first-person decorative clipping, long-session behavior
   and representative frame-time/memory budgets remain unverified.
6. The physical clock, mechanical reveal and workshop remain future features.
   No unfamiliar-user playtest confirms the 2-3 minute target.
7. Chrome's process log contains Windows update/geolocation permission messages;
   application/browser-page error capture is empty in both runs.
8. Git commits are unavailable under the current metadata permissions; use the
   verified archive until normal repository access is restored. Production V3
   hosting remains unconfigured.

## Files changed and why

Paths below are relative to the workspace unless prefixed with `V3/`, which means
`forgotten-citadel-v3/`.

| Files | Explanation |
| --- | --- |
| `package.json` | Default root scripts now select V3; explicit V3 and legacy aliases; Node requirement. No dependency changes. |
| `.gitignore` (new) | Keep independent legacy repo, backup archives and dependencies out of future root history. |
| `README.md` (new) | Workspace launch/test commands, hosting boundaries and recovery instructions. |
| `V3/package.json` | Add a browser-validation command without changing the build, test suite or dependencies. |
| `V3/scripts/phase0-browser.mjs` (new) | Portable full-route runner; separate Medium/Low profiles/evidence and production-preview default. |
| `V3/scripts/browser-check.mjs` | Add harness-only conditions, loading/resource timing and existing diagnostic snapshots; disable browser cache for repeatable local measurements. Existing route assertions are retained. |
| `V3/README.md` | Correct root commands, mission framing, three projects, gate timing, exported counts and 2-3 minute goal; link current evidence. |
| `V3/ARCHITECTURE.md` | Describe the actual entry/state/physics/camera/art/content/save systems and distinguish inactive/future code. |
| `V3/ASSETS.md` | Correct exported versus source geometry counts and distinguish historical verification from current evidence. |
| `V3/GAME_DESIGN.md`, `V3/ROADMAP.md` | Reflect current implemented route and latest duration target without redesigning the level. |
| `V3/design/REPOSITORY_AUDIT.md` | Mark the dated audit as historical and point to this baseline. |
| `V3/design/ASSET_INVENTORY.md` | Add actual export counts and identify candidate assets/budgets as proposals. |
| `V3/design/ENGINEERS_LEGACY_LEVEL_DESIGN.md` | Label the older schedule/future feature list and the superseding 2-3 minute goal. |
| `V3/design/IMPLEMENTATION_ROADMAP.md` | Point to the current roadmap and distinguish prior implemented increments from future work. |
| `V3/design/MISSION_STATE_MACHINE.md` | Distinguish target graph from actual session states, durable facts and transient traversal. |
| `V3/design/PHASE0_BASELINE.md` (new), `V3/design/review/phase0/` (new) | Human-readable report, command logs/results, hashes, copied browser measurements and scope checks. |

Generated local artifacts: verified ZIP/manifest under `backups/phase0/`, isolated
Chrome results/profiles under `V3/test-results/phase0/`, and initialized root Git
metadata without commits. The production build output was regenerated but its
content hashes remain unchanged. No legacy file, V3 `src/`, public asset or Blender
source was modified.
