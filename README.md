# Portfolio workspace

`forgotten-citadel-v3` is the primary application: The Forgotten Citadel, a
third-person React / Three.js / Rapier portfolio. The older `uncharted-portfolio`
application and its hosting configuration are preserved separately.

## Launch V3

Use Node.js **22.18.0 or later**. Run these commands from this directory:

```powershell
# Only needed when dependencies are missing or restoring a clean checkout:
npm.cmd --prefix forgotten-citadel-v3 ci

# Development, http://127.0.0.1:5173/
npm.cmd run dev:v3
```

For the production baseline, build once and keep preview running:

```powershell
npm.cmd run build:v3
npm.cmd run preview:v3
```

Open **http://127.0.0.1:5174/**. Ports are strict; stop an existing listener before
starting another. `npm.cmd start` previews the last build; it does not rebuild it.
The default `dev`, `build`, `test`, `preview` and `start` commands all target V3.
If the restricted Windows development environment denies Vite dependency scanning,
use build plus preview; do not change the rendering stack.

## Validate

```powershell
npm.cmd run test:v3
# With production preview running in another terminal and Chrome installed:
npm.cmd run test:browser:v3
npm.cmd run test:browser:v3 -- --low
```

Browser checks use disposable profiles and exercise the complete mission including
the required climb/rope route and the replacement character. Evidence is written to
`forgotten-citadel-v3/test-results/phase0/`. `CHROME_PATH`, `PREVIEW_URL`,
`BROWSER_OUTPUT` and `BROWSER_PROFILE` can override local defaults. Low runs use
reduced motion. These headless checks do not replace real-device playtests.

## Legacy application and deployment

`npm.cmd run dev:legacy` / `start:legacy` serve the original app on port 4173.
`build:legacy` and `test:legacy` retain its existing checks. No legacy file is
rewritten by the V3 commands.

The existing `uncharted-portfolio/.openai/hosting.json` identifies the legacy Sites
project and serves **that application's** `dist/`. It is unchanged. V3's output is
`forgotten-citadel-v3/dist/`; this phase does not attach it to the legacy project,
create a production deployment or change public routing. Configure a separate V3
hosting target deliberately in a later release phase.

## Recovery and current baseline

Before Phase 0 edits, `backups/phase0/pre-change-manifest.json` recorded SHA-256
hashes and a verified ZIP of both applications, root package configuration,
authoring assets and existing production output. Dependencies, browser profiles,
test-results, caches and Git internals are excluded. Extract into a **separate
directory** to inspect or recover; reinstall V3 dependencies with `npm.cmd ci`.

Neither the workspace nor V3 initially had Git history. The legacy repository had
no commits and all application files were untracked. Workspace Git initialization
succeeded, but the sandbox denied `.git/index.lock` writes, preventing staging and
commits. The archive is the verified recovery point; no baseline commit is claimed.
The root `.gitignore` keeps backups, dependencies and the independent legacy
repository out of future V3 history. Legacy files remain in the archive and should
accompany a restored workspace because V3's legacy integrity test reads them.

See [V3 architecture](forgotten-citadel-v3/ARCHITECTURE.md),
[game instructions](forgotten-citadel-v3/README.md) and the
[Phase 0 baseline report](forgotten-citadel-v3/design/PHASE0_BASELINE.md).

Latest local work: [required rope crossing and timber search](forgotten-citadel-v3/design/review/required-rope/REPORT.md). The cross-gap walkway is removed; players must swing across. Timber is stored in a separate harbor corner and must be found and carried back to the broken stairs. The earlier arrival, physical clock and project workshop remain. Start a new expedition to try the revised puzzles; existing earned saves are preserved. The active [V3 roadmap](forgotten-citadel-v3/ROADMAP.md) records remaining acceptance work.
