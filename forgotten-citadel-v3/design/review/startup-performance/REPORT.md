# Startup performance and portfolio typography — 2026-12-24

The arrival screen now paints a coast image while WebGL, the physics engine and
the two models load. Scene-ready time on this machine roughly halved and cold
transfer dropped by about a third. The portfolio also serves its own licensed
typefaces instead of relying on installed system fonts.

## Changes

- Added a post-build step, `scripts/prepare-models.mjs`, that writes meshopt
  compressed copies of both models into `dist/`. The environment drops from
  8,964,996 to 5,138,148 bytes and the character from 5,087,756 to 2,459,176.
  The originals stay in `public/` for development, tests and editing.
- Moved the environment's private geometry cuts into the build. The script and
  the runtime share one `prepareCoastGeometry` entry point, so the production
  export and the development server's source GLB receive identical cuts. The
  exported scene carries `coastPrepared`, and the runtime skips cropping when it
  is set. The always-hidden `ENV_leaves` and `ENV_flowers` batches are dropped at
  build time, leaving 30 of the original 32 meshes.
- Preloaded the models, reflection map, coast stills and two display typefaces
  from `index.html`, and added a Vite plugin that emits a `modulepreload` for the
  engine chunk. The engine downloads alongside the UI without blocking it.
- Replaced the procedural reflection capture with one baked by
  `scripts/bake-light.html`, loaded as `src/world/coastal-light.png` in Three's
  filtered cube layout. This removes the per-start CPU filtering pass.
- Submitted shader programs together through `compileAsync` before the first
  draw, so the driver links programs in parallel instead of compiling
  synchronously at each material's first appearance.
- Split scene readiness from character readiness. The menu camera reveals the
  coast as soon as the harbor is drawable; movement still waits for a mounted
  rig. Pressing Start mission during the character download holds LOADING and
  enters play when the download finishes.
- Added the `.coast-preview` still behind the arrival screen, shown until the
  live scene is ready, in desktop and portrait crops.
- Added `src/typography.css` with Latin WOFF2 subsets for Archivo Black, Water
  Brush and Source Sans 3, each with its OFL license under
  `public/assets/fonts`. Titles use a container-relative size and the original
  `src/title-grain.svg` mask; `PortfolioName` tints the surname.
- Fixed the earned summit panel leaking onto the start menu. The finish panel
  and its landmark notice now require EXPLORING or COMPLETED, so a restored
  summit save shows the normal menu and resumes on Start mission.

## Verification

`npm.cmd test`: **131 passed, 0 failed** — 92 core/state/geometry cases and 39
real-Rapier cases. `npm.cmd run build` passes strict TypeScript, the production
Vite build and the model step. The existing large-engine-chunk warning and the
Rapier initialization deprecation notice remain.

The full keyboard route passes against the production preview on this build:
third-person play, pointer lock, Quick Portfolio, timber search and carry, the
repaired stair, the required rope crossing, pause and Quick Portfolio while
attached, the clock, the workshop, summit contact recovery and sound, with no
page errors. Evidence: `test-results/startup-pass-verify/result.json`.

Cold startup on one Windows host (AMD Ryzen 5 6600H, headless Chrome 159,
HTTP cache disabled, localhost, no throttling, Medium quality):

| Run | Scene ready | First paint | Transfer |
| --- | --- | --- | --- |
| Before | 10,074 ms | not recorded | 15,297,618 B |
| Compressed models | 13,443 ms | 1,840 ms | 8,990,720 B |
| Parallel shader compile | 9,035 ms | 1,528 ms | 8,990,802 B |
| Baked reflection map | 5,067 ms | 1,832 ms | 9,020,729 B |
| Current, with typefaces | 6,175 ms | 2,464 ms | 9,157,719 B |

`DELAY_CHARACTER=1` reaches a visible coast in 4,751 ms after 6,561,253 bytes,
and an early Start mission click succeeds once the held download resumes.

## Limits

These are point samples from one machine on localhost with no network
throttling, not a formal budget or a real-device result. Scene-ready is a
300 ms poll for a live canvas with the loading overlay gone; it is not time to
first input. The initial still image does not count as a ready scene. Frame-time
and texture-memory profiling, real touch hardware and broader desktop coverage
remain open, as does V3 release hosting.
