// Run the existing route harness with isolated Phase 0 evidence and save data.
// Start the production preview separately; this command does not build or deploy.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const low = process.argv.includes('--low');
const variant = low ? 'low' : 'desktop';
const root = fileURLToPath(new URL('../', import.meta.url));
const child = spawn(process.execPath, ['scripts/browser-check.mjs'], {
  cwd: root,
  env: {
    ...process.env,
    PREVIEW_URL: process.env.PREVIEW_URL ?? 'http://127.0.0.1:5174/',
    FULL_ROUTE: '1',
    ADVENTURE_ROUTE: '1',
    LOW_GRAPHICS: low ? '1' : '0',
    REDUCED_MOTION: low ? '1' : '0',
    BROWSER_OUTPUT: process.env.BROWSER_OUTPUT ?? `test-results/phase0/${variant}`,
    BROWSER_PROFILE: process.env.BROWSER_PROFILE ?? `test-results/phase0/${variant}-profile`,
  },
  stdio: 'inherit',
  windowsHide: true,
});
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
